import fs from 'node:fs/promises';
import { load } from 'cheerio';
import { z } from 'zod';

const skills=[
 ['Mining','Mining',1],['Choppin','Choppin',1],['Fishing','Fishing',2],['Catching','Catching',2],
 ['Trapping','Trapping',3],['Worship','Worship',3],['Farming','Farming',6],['Spelunking','Spelunking',7]
];
const cache='.wiki-cache/planning';
await fs.mkdir(cache,{recursive:true});
const index=JSON.parse(await fs.readFile('src/data/toolbox-index.json','utf8')).itemNames;
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const ids=new Map(Object.entries(index).map(([id,name])=>[normalize(name),id]));
const number=s=>{
 if(!s)return null;
 const m=s.replaceAll(',','').match(/^\s*([\d.]+)\s*([KMBT])?/i);
 return m?Number(m[1])*({K:1e3,M:1e6,B:1e9,T:1e12}[m[2]?.toUpperCase()]||1):null;
};
const results=[];
for(const [name,page,world] of skills){
 const file=cache+'/wiki-'+page+'.html';
 let html;
 if(!process.argv.includes('--refresh'))try{html=await fs.readFile(file,'utf8');}catch{}
 if(!html){
  const response=await fetch('https://idleon.wiki/wiki/'+page);
  if(!response.ok)throw Error(page+': '+response.status);
  html=await response.text();await fs.writeFile(file,html);
  await new Promise(resolve=>setTimeout(resolve,1000));
 }
 const $=load(html),rows=[];
 $('tr').each((i,tr)=>{
  const row=$(tr),title=row.find('.gt-title').first().text().trim();
  const cells=new Map();
  row.find('td').each((j,td)=>{
   const key=$(td).find('.gt-cell-label').first().text().trim();
   if(!key)return;
   const value=$(td).find('.gt-cell-value').first();
   cells.set(key,{text:value.text().trim().replace(/\s+/g,' '),exact:value.find('[data-simple-tooltip]').first().attr('data-simple-tooltip')});
  });
  const get=k=>cells.get(k)?.text;
  const numeric=k=>{const v=cells.get(k);return number(v?.exact&&/^[\d,.]+$/.test(v.exact)?v.exact:v?.text);};
  const product=get('Product')||get('Reward')||(name==='Fishing'?title:undefined);
  if(!product||!title) return;
  if(!cells.has('100%')&&!cells.has('Min. Efficiency')&&!cells.has('Charge Req'))return;
  rows.push({id:ids.get(normalize(product))||'',name:product,node:title,area:get('Area')||'',
   first:numeric('First Chance'),full:numeric('100%'),minimum:numeric('Min. Efficiency'),
   xp:numeric('XP')??numeric('Base EXP'),skillLevel:numeric('Skill Req'),charge:numeric('Charge Req'),
   depth:get('Depth')||'',type:get('Type')||''});
 });
 if(name==='Trapping'){
  const sharedFile=cache+'/shared-data.json';
  let sharedText;
  if(!process.argv.includes('--refresh'))try{sharedText=await fs.readFile(sharedFile,'utf8');}catch{}
  if(!sharedText){
   const response=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/shared-data.json');
   if(!response.ok)throw Error('Trapping data: '+response.status);
   sharedText=await response.text();await fs.writeFile(sharedFile,sharedText);
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
  const shared=JSON.parse(sharedText);
  for(const trap of shared.trappingInfo){
   const product=index[trap.critterName]||trap.critterName;
   rows.push({id:trap.critterName,name:product,node:'Trap',area:shared.mapNames[trap.mapId]?.replaceAll('_',' ')||'',
    first:null,full:null,minimum:trap.efficiencyReq,xp:trap.exp,skillLevel:null,charge:null,depth:'',type:'Bonus critter threshold'});
  }
 }
 if(name==='Farming'){
  $('table').each((i,t)=>{
   const trs=$(t).find('tr').toArray();
   if(!$(trs[0]).text().includes('Base Exp')||!$(trs[0]).text().includes('Evo-Chance'))return;
   for(const tr of trs.slice(1)){
    const cells=$(tr).find('td').toArray().map(td=>$(td).text().trim().replace(/\s+/g,' '));
    if(cells.length<4)continue;
    rows.push({id:ids.get(normalize(cells[0]))||'',name:cells[0],node:'Crop',area:'',first:null,full:null,minimum:null,
     xp:number(cells[3].replace(/^Base Exp/i,'')),skillLevel:null,charge:null,depth:'',type:'Time '+cells[2].replace(/^Time to collect/i,'')});
   }
  });
 }
 results.push({name,world,source:'https://idleon.wiki/wiki/'+page,rows});
}
const nullableNumber=z.number().finite().nonnegative().nullable();
const schema=z.object({source:z.string(),fetchedAt:z.string().datetime(),skills:z.array(z.object({
 name:z.string(),world:z.number().int().positive(),source:z.string().url(),
 rows:z.array(z.object({id:z.string(),name:z.string().min(1),node:z.string(),area:z.string(),
  first:nullableNumber,full:nullableNumber,minimum:nullableNumber,xp:nullableNumber,
  skillLevel:nullableNumber,charge:nullableNumber,depth:z.string(),type:z.string()})).min(1)
})).min(1)});
const output=schema.parse({source:'IdleOn Wiki; trapping thresholds from Idleon Toolbox',fetchedAt:new Date().toISOString(),skills:results});
await fs.writeFile('src/data/gathering.json',JSON.stringify(output,null,1)+'\n');
console.log(results.map(s=>s.name+': '+s.rows.length).join(', '));
// Stamp curves and base costs are published by Idleon Toolbox.
const stampFile=cache+'/stamps.json';
let stampText;
if(!process.argv.includes('--refresh'))try{stampText=await fs.readFile(stampFile,'utf8');}catch{}
if(!stampText){
 const response=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/stamps.json');
 if(!response.ok)throw Error('Stamp data: '+response.status);
 stampText=await response.text();await fs.writeFile(stampFile,stampText);
 await new Promise(resolve=>setTimeout(resolve,1000));
}
const stampCatalog=JSON.parse(stampText);
const wiki=JSON.parse(await fs.readFile('src/data/wiki.snapshot.json','utf8'));
const stampNames=new Map(wiki.entries.filter(e=>e.kind==='stamp').map(e=>[normalize(e.name),e.id]));
const stampCurves=Object.values(stampCatalog).flatMap(group=>Object.values(group))
 .filter(s=>/efficiency/i.test(s.effect)&&stampNames.has(normalize(s.displayName)))
 .map(s=>({id:stampNames.get(normalize(s.displayName)),func:s.func,x1:s.x1,x2:s.x2,stat:s.stat,
  baseMatCost:s.baseMatCost,powMatBase:s.powMatBase,reqItemMultiplicationLevel:s.reqItemMultiplicationLevel,
  material:s.itemReq[0]?.name.replaceAll('_',' ')||''}));
z.array(z.object({id:z.string(),func:z.enum(['add','decay']),x1:z.number(),x2:z.number(),
 stat:z.string(),baseMatCost:z.number(),powMatBase:z.number(),reqItemMultiplicationLevel:z.number(),material:z.string()})).parse(stampCurves);
await fs.writeFile('src/data/gathering-stamps.json',JSON.stringify(stampCurves,null,2)+'\n');
