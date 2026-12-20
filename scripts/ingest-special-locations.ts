import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { api } from './wiki-catalog';
import { applyCollectionSources, type LocationIndex } from './wiki-locations';
import { snapshotSchema } from '../src/schema';

const names=['Blunder Hills','Yum Yum Desert','Frostbite Tundra','Hyperion Nebula',"Smolderin' Plateau",'Spirited Valley','Shimmerfin Deep'];
const key=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const path='src/data/special-locations.json';
async function main(){
 const snapshot=snapshotSchema.parse(JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8')));
 let special:LocationIndex={};
 try{special=JSON.parse(await readFile(path,'utf8'));}catch{/* first run */}
 const refresh=process.argv.includes('--refresh');
 for(const e of snapshot.entries.filter(e=>e.kind==='card'&&(refresh||!e.world))){
  const name=e.name.replace(/ Card$/i,'');
  const k=key(name);
  if(special[k]&&!refresh)continue;
  try{
   const page=await api({action:'parse',prop:'text',page:name},refresh);
   const $=load(page.parse?.text||'');
   const world=$('.pi-data').filter((_,el)=>$(el).find('.pi-data-label').text().trim()==='World').first().find('.pi-data-value').text().trim();
   const type=$('.pi-data').filter((_,el)=>$(el).find('.pi-data-label').text().trim()==='Type').first().find('.pi-data-value').text().trim();
   const w=names.findIndex(n=>key(n)===key(world));
   if(w>=0&&/monster|boss/i.test(type))special[k]=[{label:'Defeating '+name,world:w+1,ref:'https://idleon.wiki/wiki/'+encodeURIComponent(name.replaceAll(' ','_'))}];
  }catch(error){console.warn('Could not read '+name,String(error));}
  await writeFile(path,JSON.stringify(special,null,2)+'\n');
 }
 const index:LocationIndex=JSON.parse(await readFile('src/data/source-locations.json','utf8'));
 const extra=JSON.parse(await readFile('src/data/collection-sources.json','utf8'));
 snapshot.entries=applyCollectionSources(snapshot.entries,{...index,...special},extra);
 await writeFile('src/data/wiki.snapshot.json',JSON.stringify(snapshot,null,2)+'\n');
 console.log('Verified '+Object.keys(special).length+' additional card locations.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
