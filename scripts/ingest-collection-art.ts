import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { api } from './wiki-catalog';

const refresh=process.argv.includes('--refresh');
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const original=(src:string)=>new URL(src,'https://idleon.wiki').href.replace(/\/thumb\//,'/').replace(/(\.(?:png|gif|webp))\/[^/]+$/i,'$1');
async function main(){
 const snapshot=JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8')) as {entries:{id:string;kind:string}[]};
 const ids=new Set(snapshot.entries.filter(e=>e.kind==='stamp'||e.kind==='statue').map(e=>e.id));
 const assets=new Map<string,string>();
 for(const page of ['Stamps','Statues']){
  const data=await api({action:'parse',prop:'text',page},refresh);
  const $=load(data.parse?.text||'');
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   const header=$(rows[0]).find('th,td').map((_,c)=>$(c).text().trim()).get();
   if(!(page==='Stamps'&&header.join('|')==='Name|Bonus|Source') &&
      !(page==='Statues'&&header.join('|')==='Name|Image|Type|Description|Sell Price|Source'))return;
   for(const row of rows.slice(1)){
    const cells=$(row).find('td');
    const id=slug(cells.eq(0).text().trim());
    const image=cells.eq(0).find('img').first().attr('src')||cells.eq(1).find('img').first().attr('src');
    if(ids.has(id)&&image)assets.set(id+'.png',original(image));
   }
  });
 }
 await mkdir('public/collection',{recursive:true});
 const downloaded:Record<string,string>={};
 let next=0,last=0;
 const jobs=[...assets];
 async function worker(){
  while(next<jobs.length){
   const [file,url]=jobs[next++];
   try{
    if(!refresh){try{await access('public/collection/'+file);downloaded[file]=url;continue;}catch{/* fetch */}}
    const start=Math.max(Date.now(),last+550);last=start;
    await new Promise(r=>setTimeout(r,Math.max(0,start-Date.now())));
    const response=await fetch(url,{headers:{'User-Agent':'IdleonCompass/1.0 (local collection artwork importer)'},signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes[0]!==0x89||bytes[1]!==0x50)throw Error('Expected PNG');
    await writeFile('public/collection/'+file,bytes);downloaded[file]=url;
   }catch(error){console.warn('Could not import '+file,String(error));}
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 await writeFile('src/data/collection-art.json',JSON.stringify(downloaded,null,2)+'\n');
 await writeFile('public/collection/manifest.json',JSON.stringify(Object.keys(downloaded).sort())+'\n');
 console.log('Imported '+Object.keys(downloaded).length+' of '+ids.size+' collection sprites.');
 if(!Object.keys(downloaded).length)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
