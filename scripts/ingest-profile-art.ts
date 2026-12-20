import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
const index=JSON.parse(await readFile('src/data/toolbox-index.json','utf8')) as {itemNames:Record<string,string>};
const snapshot=JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8')) as {entries:{name:string;kind:string;category:string}[]};
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const wanted=new Set(snapshot.entries.filter(e=>e.kind==='item'&&['Weapons','Helmets','Shirts','Pants','Shoes','Pendants','Rings','Trophies','Keychains','Tools','Food'].includes(e.category)).map(e=>norm(e.name)));
const raw=Object.entries(index.itemNames).filter(([id,name])=>wanted.has(norm(name))&&/^[a-z0-9_-]+$/i.test(id)).map(([id])=>id);
await mkdir('public/profile-items',{recursive:true});
const saved:string[]=[];
let next=0,last=0;
async function worker(){
 while(next<raw.length){
  const id=raw[next++],file='public/profile-items/'+id+'.png';
  try{await access(file);saved.push(id);continue;}catch{/* fetch */}
  const start=Math.max(Date.now(),last+150);last=start;
  await new Promise(r=>setTimeout(r,Math.max(0,start-Date.now())));
  try{
   const r=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/public/data/'+encodeURIComponent(id)+'.png',{signal:AbortSignal.timeout(20000)});
   if(!r.ok)continue;
   const bytes=Buffer.from(await r.arrayBuffer());
   if(bytes[0]!==0x89||bytes[1]!==0x50)continue;
   await writeFile(file,bytes);saved.push(id);
  }catch{/* fallback icon */}
 }
}
await Promise.all(Array.from({length:6},worker));
await writeFile('src/data/profile-art.json',JSON.stringify(saved.sort())+'\n');
await writeFile('public/profile-items/manifest.json',JSON.stringify(saved)+'\n');
console.log('Bundled '+saved.length+' equipment sprites.');
