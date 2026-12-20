import { readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { api } from './wiki-catalog';
import { applyCollectionSources, type LocationIndex } from './wiki-locations';
import { snapshotSchema } from '../src/schema';

const path='src/data/wiki.snapshot.json';
const sourcePath='src/data/collection-sources.json';
const refresh=process.argv.includes('--refresh');
async function main(){
 const snapshot=snapshotSchema.parse(JSON.parse(await readFile(path,'utf8')));
 const index:LocationIndex=JSON.parse(await readFile('src/data/source-locations.json','utf8'));
 const special:LocationIndex=JSON.parse(await readFile('src/data/special-locations.json','utf8'));
 let extra:Record<string,string>={};
 try{extra=JSON.parse(await readFile(sourcePath,'utf8'));}catch{/* first run */}
 for(const e of snapshot.entries.filter(e=>['stamp','card'].includes(e.kind)&&(refresh||!e.world))){
  if(extra[e.id]&&!refresh)continue;
  try{
   const page=await api({action:'parse',prop:'text',page:e.name},refresh);
   const $=load(page.parse?.text||'');
   const source=$('.pi-data').filter((_,el)=>$(el).find('.pi-data-label').text().trim()==='Source').first().find('.pi-data-value').text().replace(/\s+/g,' ').trim();
   if(source)extra[e.id]=source;
  }catch(error){console.warn('Could not read '+e.name, String(error));}
  await writeFile(sourcePath,JSON.stringify(extra,null,2)+'\n');
 }
 snapshot.entries=applyCollectionSources(snapshot.entries,{...index,...special},extra);
 await writeFile(path,JSON.stringify(snapshot,null,2)+'\n');
 console.log('Updated '+Object.keys(extra).length+' individual collection sources.');
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/ingest-collection-sources.ts'))main().catch(e=>{console.error(e);process.exitCode=1;});
