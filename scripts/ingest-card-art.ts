import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { api } from './wiki-catalog';

const refresh=process.argv.includes('--refresh');
const directory='public/cards';
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const original=(src:string)=>new URL(src,'https://idleon.wiki').href.replace(/\/thumb\//,'/').replace(/(\.(?:png|gif|webp))\/[^/]+$/i,'$1');
const assets=new Map<string,string>();
const groups:Record<string,string>={};
async function main(){
 const snapshot=JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8')) as {entries:{id:string;kind:string}[]};
 const ids=new Set(snapshot.entries.filter(e=>e.kind==='card').map(e=>e.id));
 const data=await api({action:'parse',prop:'text',page:'Cards'},refresh);
 const $=load(data.parse?.text||'');
 $('table').each((_,table)=>{
  const rows=$(table).find('tr').toArray();
  const headers=$(rows[0]).find('th,td').map((_,c)=>$(c).text().trim()).get();
  if(!headers.includes('Tier Requirements')||!headers.includes('Img'))return;
  const group=$(table).parent().parent().prev().text().replace(/\s+/g,' ').trim();
  for(const row of rows.slice(1)){
   const cells=$(row).find('td');
   const id=slug(cells.eq(0).find('a').first().text().trim());
   const src=cells.eq(1).find('img').first().attr('src');
   if(ids.has(id)){
    if(group)groups[id]=group;
    if(src)assets.set(id+'.png',original(src));
    else if(id==='burned-tunnel-card')assets.set(id+'.png','https://idleon.wiki/images/d/dd/Burned_Tunnel.png');
   }
   for(let star=1;star<=6;star++){
    const icon=cells.eq(3+star).find('img').first().attr('src');
    if(icon)assets.set('star-'+star+'.png',original(icon));
   }
  }
 });
 await mkdir(directory,{recursive:true});
 const downloaded:Record<string,string>={};
 let next=0,last=0;
 const jobs=[...assets];
 async function worker(){
  while(next<jobs.length){
   const [file,url]=jobs[next++];
   try{
    if(!refresh){try{await access(directory+'/'+file);downloaded[file]=url;continue;}catch{/* download */}}
    const start=Math.max(Date.now(),last+550);last=start;
    await new Promise(r=>setTimeout(r,Math.max(0,start-Date.now())));
    const response=await fetch(url,{headers:{'User-Agent':'IdleonCompass/1.0 (local card art importer)'},signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes[0]!==0x89||bytes[1]!==0x50)throw Error('Expected PNG');
    await writeFile(directory+'/'+file,bytes);downloaded[file]=url;
   }catch(e){console.warn('Could not import '+file,String(e));}
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 await writeFile('src/data/card-art.json',JSON.stringify(downloaded,null,2)+'\n');
 await writeFile('src/data/card-groups.json',JSON.stringify(groups,null,2)+'\n');
 await writeFile(directory+'/manifest.json',JSON.stringify(Object.keys(downloaded).sort())+'\n');
 console.log('Imported '+Object.keys(downloaded).length+' of '+assets.size+' card and star sprites.');
 if(!Object.keys(downloaded).length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
