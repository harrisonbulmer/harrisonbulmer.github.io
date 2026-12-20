import { access, mkdir, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { api } from './wiki-catalog';

const refresh=process.argv.includes('--refresh');
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const original=(s:string)=>new URL(s,'https://idleon.wiki').href.replace(/\/thumb\//,'/').replace(/(\.(?:png|gif|webp))\/[^/]+$/i,'$1');
type SystemEntry={id:string;name:string;category:string;description:string;sourceUrl:string;materials:string[];liquid?:string;score?:string;maxLevel?:number;cost?:string;image?:string};
const entries:{bubbles:SystemEntry[];vials:SystemEntry[];buildings:SystemEntry[]}={bubbles:[],vials:[],buildings:[]};
const vialCosts:{level:number;material:string;liquid:string}[]=[];
const images=new Map<string,string>();
function add(group:keyof typeof entries,entry:SystemEntry,src?:string){
 if(!entry.name||entries[group].some(e=>e.id===entry.id))return;
 if(src){entry.image=entry.id+'.png';images.set(entry.image,original(src));}
 entries[group].push(entry);
}
async function page(name:string){return load((await api({action:'parse',prop:'text',page:name},refresh)).parse?.text||'');}
async function main(){
 for(const [color,cauldron] of [['Orange','Power'],['Green','Quicc'],['Purple','High-IQ'],['Yellow','Kazam']]){
  const name='Alchemy/'+cauldron+' Cauldron', $=await page(name);
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   if($(rows[0]).find('th,td').map((_,c)=>clean($(c).text())).get().join('|')!=='Icon|Name|Materials|Description')return;
   for(const row of rows.slice(1)){
    const c=$(row).find('td'), title=clean(c.eq(1).find('div').first().text()||c.eq(1).text());
    if(!title||title==='Bubble')continue;
    const materials=[...new Set(c.eq(2).find('a[title]').map((_,a)=>$(a).attr('title')||'').get())];
    const liquid=materials.pop();
    add('bubbles',{id:'bubble-'+slug(color+' '+title),name:title,category:color,description:clean(c.eq(3).find('.gt-cell-value').text()||c.eq(3).text().replace(/^Description/,'')),materials:[...new Set(materials)],liquid,sourceUrl:'https://idleon.wiki/wiki/'+name.replaceAll(' ','_')},c.eq(0).find('img').first().attr('src'));
   }
  });
 }
 {
  const $=await page('Alchemy/Vials');
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   const header=$(rows[0]).find('th,td').map((_,c)=>clean($(c).text())).get().join('|');
   if(header==='Vial Level||Required Material|Required Liquid|Total Materials|Total Liquid'){
    for(const row of rows.slice(1)){
     const c=$(row).find('td'), level=Number(c.eq(0).text().match(/Level\s*(\d+)/)?.[1]);
     if(level)vialCosts.push({level,material:clean(c.eq(2).text().replace(/^Required Material/,'')),liquid:clean(c.eq(3).text().replace(/^Required Liquid/,''))});
    }
    return;
   }
   if(header!=='Name|Item|Score+|Liquid|Description')return;
   for(const row of rows.slice(1)){
    const c=$(row).find('td'), title=clean(c.eq(0).find('.gt-cell-value').text()||c.eq(0).text().replace(/^Name/,''));
    const item=clean(c.eq(1).text());
    add('vials',{id:'vial-'+slug(title),name:title,category:'Vials',description:clean(c.eq(4).find('.gt-cell-value').text()||c.eq(4).text().replace(/^Description/,'')),materials:[item],liquid:clean(c.eq(3).text().replace(/^Liquid/,'')),score:clean(c.eq(2).text().replace(/^Score\+/,'')),sourceUrl:'https://idleon.wiki/wiki/Alchemy/Vials'},c.eq(1).find('img').first().attr('src'));
   }
  });
 }
 {
  const $=await page('Construction');
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   if(rows.length!==1)return;
   const c=$(rows[0]).find('td'), title=clean(c.eq(1).find('h4 .mw-headline').text());
   if(!title)return;
   const details=clean(c.eq(1).text()), cost=clean(c.eq(2).text()).replace(/(Base Cost:|Cost To Max:|Cost for \d+ More Levels:|Total:)/g,' · $1');
   const max=details.match(/Max Con\. Level:\s*([\d,]+)/i);
   const description=clean(c.eq(1).find('p').text());
   add('buildings',{id:'building-'+slug(title),name:title,category:/Shrine$/i.test(title)?'Shrines':/Mage|Lobber|Roller|Malone|Stormcaller|Starter|Cosplayer|Elder|Voidinator/i.test(title)?'Towers':'Buildings',description,materials:[...new Set(c.eq(2).find('a[title]').map((_,a)=>$(a).attr('title')||'').get())],maxLevel:max?Number(max[1].replaceAll(',','')):undefined,cost,sourceUrl:'https://idleon.wiki/wiki/Construction#'+title.replaceAll(' ','_')},c.eq(0).find('img').first().attr('src'));
  });
 }
 if(entries.bubbles.length<100||entries.vials.length<70||entries.buildings.length<20)throw Error('Unexpected wiki table coverage');
 await mkdir('public/systems',{recursive:true});
 const downloaded=new Set<string>();
 let next=0,last=0;
 const jobs=[...images];
 async function worker(){
  while(next<jobs.length){
   const [file,url]=jobs[next++];
   try{
    if(!refresh){try{await access('public/systems/'+file);downloaded.add(file);continue;}catch{/* fetch */}}
    const start=Math.max(Date.now(),last+550);last=start;
    await new Promise(r=>setTimeout(r,Math.max(0,start-Date.now())));
    const response=await fetch(url,{headers:{'User-Agent':'IdleonCompass/1.0 local artwork importer'},signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes[0]!==0x89||bytes[1]!==0x50)throw Error('Expected PNG');
    await writeFile('public/systems/'+file,bytes);downloaded.add(file);
   }catch(e){console.warn(file,String(e));}
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 for(const list of Object.values(entries))for(const entry of list)if(entry.image&&!downloaded.has(entry.image))delete entry.image;
 await writeFile('src/data/alchemy-construction.json',JSON.stringify({...entries,vialCosts},null,2)+'\n');
 await writeFile('src/data/system-art.json',JSON.stringify(Object.fromEntries(jobs.filter(([f])=>downloaded.has(f))),null,2)+'\n');
 await writeFile('public/systems/manifest.json',JSON.stringify([...downloaded].sort())+'\n');
 console.log('Imported',Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,v.length])),downloaded.size+' sprites');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
