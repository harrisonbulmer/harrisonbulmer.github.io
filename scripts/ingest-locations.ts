import { readFile, writeFile } from 'node:fs/promises';
import { api } from './wiki-catalog';
import { buildLocationIndex, applyCollectionSources, type LocationIndex } from './wiki-locations';
import { snapshotSchema } from '../src/schema';

const refresh=process.argv.includes('--refresh');
const offline=process.argv.includes('--offline');
const indexPath='src/data/source-locations.json';
const pages=['Worlds','Bestiary',...['Blunder Hills','Yum Yum Desert','Frostbite Tundra','Hyperion Nebula',"Smolderin' Plateau",'Spirited Valley','Shimmerfin Deep'].map(n=>'Quests/'+n),'Mining','Choppin','Catching','Trapping','Worship','Fishing'];
async function main(){
 let index:ReturnType<typeof buildLocationIndex>;
 if(offline)index=JSON.parse(await readFile(indexPath,'utf8'));
 else {
  const html:Record<string,string>={};
  for(const page of pages){
   const data=await api({action:'parse',prop:'text',page},refresh);
   if(!data.parse?.text)throw Error('Missing location page '+page);
   html[page]=data.parse.text;
  }
  index=buildLocationIndex(html);
  if(Object.keys(index).length<100)throw Error('Unexpectedly small location index');
  await writeFile(indexPath,JSON.stringify(index,null,2)+'\n');
 }
 const path='src/data/wiki.snapshot.json';
 const snapshot=snapshotSchema.parse(JSON.parse(await readFile(path,'utf8')));
 const special:LocationIndex=JSON.parse(await readFile('src/data/special-locations.json','utf8'));
 const extra:Record<string,string>=JSON.parse(await readFile('src/data/collection-sources.json','utf8'));
 snapshot.entries=applyCollectionSources(snapshot.entries,{...index,...special},extra);
 await writeFile(path,JSON.stringify(snapshot,null,2)+'\n');
 console.log('Updated collection locations from '+Object.keys(index).length+' indexed source names.');
}
main().catch(e=>{console.error('Location update failed.',e);process.exitCode=1;});
