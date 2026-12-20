import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { load } from 'cheerio';
import { entrySchema, type Entry } from '../src/schema';

const clean = (text:string) => text.replace(/\s+/g,' ').trim();
const slug = (name:string) => name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pageUrl = (name:string) => 'https://idleon.wiki/wiki/'+encodeURIComponent(name.replaceAll(' ','_'));
const wait = (ms:number) => new Promise(r=>setTimeout(r,ms));
let lastRequest=0;
let oldestFetch=Infinity;
export function catalogFetchedAt(){return Number.isFinite(oldestFetch)?new Date(oldestFetch).toISOString():null;}
export async function api(params:Record<string,string>, refresh:boolean):Promise<any> {
 const url=new URL('https://idleon.wiki/api.php');
 url.search=new URLSearchParams({format:'json',formatversion:'2',...params}).toString();
 const path='.wiki-cache/catalog-'+createHash('sha256').update(url.href).digest('hex')+'.json';
 if(!refresh) { try { const data=JSON.parse(await readFile(path,'utf8')); oldestFetch=Math.min(oldestFetch,(await stat(path)).mtimeMs); return data; } catch { /* fetch */ } }
 await wait(Math.max(0,1500-(Date.now()-lastRequest)));
 lastRequest=Date.now();
 const response=await fetch(url,{headers:{'User-Agent':'IdleonCompass/1.0 (local wiki snapshot tool)'},signal:AbortSignal.timeout(30000)});
 if(!response.ok) throw new Error('Wiki HTTP '+response.status);
 const data=await response.json() as any;
 if(data.error) throw new Error(data.error.info || 'Wiki API error');
 await mkdir('.wiki-cache',{recursive:true});
 await writeFile(path,JSON.stringify(data));
 oldestFetch=Math.min(oldestFetch,Date.now());
 return data;
}
function make(name:string,kind:Entry['kind'],category:string,world:number,extra:Partial<Entry>={}):Entry {
 return entrySchema.parse({id:slug(name),name,kind,category,world,description:'',sourceUrl:pageUrl(name),sources:[],uses:[],...extra});
}
function cellText(text:string,label:string) { return clean(text).replace(new RegExp('^'+label+'\\s*','i'),'').trim(); }
export function parseCatalogPage(page:'Stamps'|'Statues'|'Cards',html:string):Entry[] {
 const $=load(html); $('style,script').remove();
 const entries:Entry[]=[];
 let stampTable=0;
 $('table').each((_,table)=>{
  const rows=$(table).find('tr').toArray();
  if(!rows.length)return;
  const header=$(rows[0]).find('th,td').map((_,c)=>clean($(c).text())).get();
  if(page==='Stamps' && header[0]==='Name' && header[1]==='Bonus' && header[2]==='Source') {
   const category=['Combat','Skills','Misc','Unobtainable'][stampTable++] || 'Stamps';
   for(const row of rows.slice(1)){
    const cells=$(row).find('td').toArray();
    const name=clean($(cells[0]).text()), bonus=cellText($(cells[1]).text(),'Bonus'), source=cellText($(cells[2]).text(),'Source');
    if(!name.endsWith('Stamp'))continue;
    const href=$(cells[2]).find('a[href^="/wiki/"]').first().attr('href');
    const world=0;
    entries.push(make(name,'stamp',category,world,{
     description:bonus,facts:{bonus},sources:source && source!=='—'?[{label:source,note:'Stamp unlock source',...(href?{ref:new URL(href,'https://idleon.wiki').href}:{})}]:[]
    }));
   }
  }
  if(page==='Statues' && header[0]==='Name' && header.includes('Sell Price') && header.includes('Source')) {
   for(const row of rows.slice(1)) {
    const c=$(row).find('td').toArray();const name=clean($(c[0]).text());
    if(!name.endsWith('Statue'))continue;
    const source=cellText($(c[5]).text(),'Source');
    const href=$(c[5]).find('a[href^="/wiki/"]').first().attr('href');
    entries.push(make(name,'statue','Statues',0,{description:'Turn in at the Town Marble to increase the statue bonus.',
     sources:source?[{label:source,note:'Wiki farming sources',...(href?{ref:new URL(href,'https://idleon.wiki').href}:{})}]:[]}));
   }
  }
  if(page==='Cards' && header[0]==='Name' && header.includes('Tier Requirements') && header.includes('Dropchance')) {
   for(const row of rows.slice(1)) {
    const c=$(row).find('td').toArray();const name=clean($(c[0]).text());
    if(!name.endsWith('Card') || c.length<12)continue;
    const bonus=cellText($(c[2]).text(),'Effect');
    const values=c.slice(3,10).map(el=>clean($(el).text()).replace(/^Base\s*/,''));
    const requirements=cellText($(c[10]).text(),'Tier Requirements');
    const chanceCell=$(c[11]).clone();
    const percent=chanceCell.find('.tooltip').attr('title');
    chanceCell.find('.text-only').remove();
    const dropChance=cellText(chanceCell.text(),'Dropchance')+(percent?' ('+percent+')':'');
    entries.push(make(name,'card','Cards',0,{description:bonus,facts:{bonus,values,requirements,dropChance}}));
   }
  }
 });
 return entries;
}
export function parseItemPage(page:string,html:string):Entry[] {
 const $=load(html); $('style,script').remove();
 const entries:Entry[]=[];
 $('table').each((_,table)=>{
  const rows=$(table).find('tr').toArray();
  if(!rows.length)return;
  const headers=$(rows[0]).find('th,td').map((_,c)=>clean($(c).text())).get();
  if(headers[0]!=='Name' || !['Image','Img'].includes(headers[1]))return;
  const sourceIndex=headers.indexOf('Source'), descriptionIndex=headers.indexOf('Description');
  if(sourceIndex<0)return;
  for(const row of rows.slice(1)){
   const cells=$(row).find('td').toArray();
   const name=clean($(cells[0]).text());
   if(!name || /\b(card|stamp|statue)$/i.test(name))continue;
   const source=cellText($(cells[sourceIndex]).text(),'Source');
   const description=descriptionIndex>=0?cellText($(cells[descriptionIndex]).text(),'Description'):'';
   const href=$(cells[sourceIndex]).find('a[href^="/wiki/"]').first().attr('href');
   const stats=['Level','WP','Def','Skillpower'].flatMap(label=>{
    const index=headers.indexOf(label);
    return index>=0&&cells[index]?[label+': '+clean($(cells[index]).text())]:[];
   });
   entries.push(make(name,'item',page,0,{description:description || stats.join(' · ') || page+' entry',
    sources:source && source!=='—'?[{label:source,note:'Wiki source',...(href?{ref:new URL(href,'https://idleon.wiki').href}:{})}]:[]}));
  }
 });
 return entries;
}
export async function buildCatalog(refresh=false):Promise<Entry[]> {
 const entries:Entry[]=[];
 for(const page of ['Stamps','Statues','Cards'] as const) {
  const data=await api({action:'parse',prop:'text',page},refresh);
  if(!data.parse?.text)throw new Error('Missing wiki page '+page);
  entries.push(...parseCatalogPage(page,data.parse.text));
 }
 const itemPages=['Resources','Weapons','Helmets','Shirts','Pants','Shoes','Pendants','Rings','Trophies','Keychains','Tools','Food','Quest Items'];
 for(const page of itemPages) {
  const data=await api({action:'parse',prop:'text',page},refresh);
  if(data.parse?.text) entries.push(...parseItemPage(page,data.parse.text));
 }
 return [...new Map(entries.map(e=>[e.id,e])).values()];
}
