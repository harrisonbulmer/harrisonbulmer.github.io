import { load } from 'cheerio';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const names=['Orion','Poppy','Bubba'] as const;
type WikiData={parse:{title:string;text:string}};
type UpgradeRow={id:string;name:string;effect:string;formula:string;group:string;unlock:number|null;unlockMega?:number;max:number|null};
// Poppy's catch thresholds are listed in the linked supplementary upgrade table.
const poppyUnlocks:Record<string,number>={'Tasty Fishbait':0,'Quick Reeling':500,'Shiny Lure':2500,'Bonuses from Poppy':30000,'Fishy Discount':250000,'Juicy Worm':3000000,'Fisheroo Reset':25000000,'Fishing Buddy':600000000,'Lightning Quickness':4000000000,'Fisheroo Investing':14000000000,'Multihook Fishing':80000000000,'Greatest Catch':400000000000};
const tarUnlocks:Record<string,number>={'Super Yummy bait':1,'Bonus Catching':1,'Bluefin Frenzy':1,'Fishy Reductions':2,'Super Tarbait':2,'Tarrific Resets':2,'Mongo Multipliers':3,'King Worm':3};
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function amount(s:string):number|null {
 const match=s.replaceAll(',','').match(/([\d.]+)\s*([KMBT])?/i);
 return match ? Number(match[1])*({K:1e3,M:1e6,B:1e9,T:1e12}[match[2]?.toUpperCase()||'']||1):null;
}
async function main(){
 const games=[];
 for(const name of names){
  const url=new URL('https://idleon.wiki/api.php');
  url.search=new URLSearchParams({action:'parse',format:'json',formatversion:'2',prop:'text',page:name,redirects:'1'}).toString();
  const cache='.wiki-cache/minigame-'+name+'.json';
  let data:WikiData|undefined;
  if(!process.argv.includes('--refresh'))try{data=JSON.parse(await readFile(cache,'utf8'));}catch{/* fetch */}
  if(!data){
   const response=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'IdleonCompass/1.0 (local wiki snapshot tool)'}});
   if(!response.ok)throw new Error('Wiki HTTP '+response.status);
   data=await response.json() as WikiData;
   if(!data?.parse?.text)throw new Error('Missing page '+name);
   await mkdir('.wiki-cache',{recursive:true});await writeFile(cache,JSON.stringify(data));
   await new Promise(r=>setTimeout(r,1600));
  }
  const $=load(data.parse.text);$('style,script').remove();
  const upgrades:UpgradeRow[]=[];
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   if(!rows.length)return;
   const headers=$(rows[0]).find('th,td').map((_,c)=>clean($(c).text())).get();
   if(name==='Orion' ? headers[1]!=='Name'||!headers.includes('Feathers to Unlock') : !headers.includes('Upgrade')||!headers.includes('Effect'))return;
   const group=upgrades.length?'secondary':'main';
   for(const row of rows.slice(1)){
    const cells=$(row).find('td').toArray();
    if(!cells.length)continue;
    const nameIndex=1;
    const title=clean($(cells[nameIndex]).text());
    const effectCell=$(cells[cells.length-1]).clone();
    const formula=effectCell.find('[data-cost-what="next"]').attr('data-cost-formula')||'';
    const maxRaw=effectCell.find('[data-cost-what="next"]').attr('data-cost-max');
    effectCell.find('.gt-calc-block,.gt-cell-label').remove();
    const effect=clean(effectCell.text()).replace(/Click the upgrade again.*$/,'').replace(/Or, Hold Down.*$/,'').trim();
    const unlock=name==='Orion'?amount(clean($(cells[2]).text()).replace(/^Feathers to Unlock/i,'')):name==='Poppy'&&group==='main'?(poppyUnlocks[title]??null):null;
    if(title)upgrades.push({id:slug(title),name:title,effect,formula,group,unlock:name==='Orion'&&title==='Feather Generation'?0:unlock,
     ...(name==='Poppy'&&group==='secondary'&&tarUnlocks[title]?{unlockMega:tarUnlocks[title]}:{}),max:maxRaw?Number(maxRaw):null});
   }
  });
  if(!upgrades.length)throw new Error('No upgrades parsed for '+name);
  games.push({id:name.toLowerCase(),name,source:'https://idleon.wiki/wiki/'+encodeURIComponent(data.parse.title.replaceAll(' ','_')),
   ...(name==='Poppy'?{unlockSource:'https://idleontoolbox.com/wiki/kangaroo/upgrades'}:{}),upgrades});
 }
 await writeFile('src/data/minigames.json',JSON.stringify(games,null,2)+'\n');
 console.log(games.map(g=>g.name+': '+g.upgrades.length).join(', '));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
