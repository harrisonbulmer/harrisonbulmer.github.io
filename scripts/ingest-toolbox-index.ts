import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
const base='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/';
async function get(path:string){
 const r=await fetch(base+path,{signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error(path+' HTTP '+r.status);
 return r.json() as Promise<any>;
}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const title=(s:string)=>s.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
async function main(){
 const [shared,stamps,bubbles,vials,cards,items]=await Promise.all([
  get('data/website-data/shared-data.json'),get('data/website-data/stamps.json'),
  get('data/website-data/cauldrons.json'),get('data/website-data/vials.json'),
  get('data/website-data/cards.json'),get('data/website-data/items.json')
 ]);
 const stampIndex:Record<string,{group:number;index:number}>={};
 ['combat','skills','misc'].forEach((g,group)=>{
  for(const [i,e] of Object.entries(stamps[g]||{}) as [string,any][])if(e.displayName)stampIndex[norm(e.displayName)]={group,index:Number(i)};
 });
 const bubbleIndex:Record<string,{group:number;index:number}>={};
 ['power','quicc','high-iq','kazam'].forEach((g,group)=>{
  (bubbles[g]||[]).forEach((e:any,index:number)=>{if(e.bubbleName)bubbleIndex[norm(e.bubbleName)+'-'+group]={group,index};});
 });
 const vialIndex:Record<string,number>={};
 for(const [i,e] of Object.entries(vials) as [string,any][])if(e.name)vialIndex[norm(e.name)]=Number(i);
 const statueIndex:Record<string,number>={};
 for(const e of shared.statues||[])if(e.name)statueIndex[norm(e.name+' Statue')]=e.index;
 const buildingIndex:Record<string,number>={};
 for(const [n,e] of Object.entries(shared.towers||{}) as [string,any][])buildingIndex[norm(n)]=e.index;
 const cardIndex:Record<string,{raw:string;perTier:number}>={};
 for(const [raw,e] of Object.entries(cards) as [string,any][])if(e.displayName)cardIndex[norm(e.displayName+' Card')]={raw,perTier:e.perTier||5};
 const itemNames:Record<string,string>={};
 for(const [raw,e] of Object.entries(items) as [string,any][])if(e.displayName)itemNames[raw]=title(e.displayName);
 const classes=(shared.classes||[]).map((c:string)=>title(c));
 const maps=Object.fromEntries(Object.entries(shared.mapNames||{}).map(([i,n])=>[i,title(String(n))]));
 await writeFile('src/data/toolbox-index.json',JSON.stringify({stampIndex,bubbleIndex,vialIndex,statueIndex,buildingIndex,cardIndex,itemNames,classes,maps},null,0)+'\n');
 const snapshot=JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8'));
 const locations=JSON.parse(await readFile('src/data/source-locations.json','utf8'));
 const wanted=new Set(snapshot.entries.filter((e:any)=>e.kind==='item'&&(locations[e.name.toLowerCase()]||e.category==='Materials')).map((e:any)=>norm(e.name)));
 const sprites=Object.entries(itemNames).filter(([raw,name])=>wanted.has(norm(name))&&/^[a-z0-9_-]+$/i.test(raw)).slice(0,450);
 await mkdir('public/printer-items',{recursive:true});
 const saved:string[]=[];
 let index=0,last=0;
 async function worker(){
  while(index<sprites.length){
   const [raw]=sprites[index++],file='public/printer-items/'+raw+'.png';
   try{await access(file);saved.push(raw);continue;}catch{/* fetch */}
   const start=Math.max(Date.now(),last+150);last=start;
   await new Promise(r=>setTimeout(r,Math.max(0,start-Date.now())));
   try{
    const r=await fetch(base+'public/data/'+encodeURIComponent(raw)+'.png',{signal:AbortSignal.timeout(20000)});
    if(!r.ok)continue;
    const b=Buffer.from(await r.arrayBuffer());
    if(b[0]!==0x89||b[1]!==0x50)continue;
    await writeFile(file,b);saved.push(raw);
   }catch{/* a missing sprite uses the generic icon */}
  }
 }
 await Promise.all(Array.from({length:6},worker));
 await writeFile('src/data/printer-art.json',JSON.stringify(saved.sort())+'\n');
 await writeFile('public/printer-items/manifest.json',JSON.stringify(saved.sort())+'\n');
 console.log('Mapped Toolbox catalog and saved '+saved.length+' printer sprites.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
