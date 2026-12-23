import fs from 'node:fs/promises';

// Public Toolbox game tables, cached alongside the other imported catalogs.
const cache='.wiki-cache/planning';
async function read(name){
 const file=cache+'/'+name+'.json';
 try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{}
 const response=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/'+name+'.json');
 if(!response.ok)throw Error(name+': '+response.status);
 const data=await response.json();await fs.mkdir(cache,{recursive:true});await fs.writeFile(file,JSON.stringify(data));
 await new Promise(resolve=>setTimeout(resolve,1000));return data;
}
const data=await read('shared-data'),monsters=await read('monsters');
const pages=data.ninjaExtraInfo[32];
const death=data.deathNote.map(m=>{
 const map=data.mapEnemies[m.rawName];
 return {id:m.rawName,name:m.name.replaceAll('_',' '),world:m.world+1,map,goal:Number(data.mapPortals[map]?.[0])||0,face:monsters[m.rawName]?.MonsterFace??null};
});
const tome=data.tomeData.map((t,id)=>{
 const order=pages.indexOf(String(id));
 return {id,name:t.name.replaceAll('_',' ').trim(),info:t.info.replaceAll('_',' ').trim(),scale:t.x1,curve:t.x2,points:t.x3,order,
  required:350+40*order+5*Math.max(0,order-35)+10*Math.max(0,order-60)+10*Math.max(0,order-80)+15*Math.max(0,order-100)};
}).sort((a,b)=>a.order-b.order);
await fs.writeFile('src/data/world-trackers.json',JSON.stringify({source:'https://github.com/Morta1/IdleonToolbox',death,tome},null,1)+'\n');
if(process.argv.includes('--art')){
 const root='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/public/data/';
 await fs.mkdir('public/world-trackers',{recursive:true});
 const faces=[...new Set(death.map(m=>m.face).filter(f=>f!==null))];
 let failures=0;
 async function worker(){
  for(;;){const face=faces.pop();if(face===undefined)return;
   const file='public/world-trackers/face-'+face+'.png';
   try{await fs.access(file);continue;}catch{}
   try{const r=await fetch(root+'Mface'+face+'.png');if(!r.ok)throw Error();await fs.writeFile(file,Buffer.from(await r.arrayBuffer()));}
   catch{failures++;}await new Promise(resolve=>setTimeout(resolve,150));
  }
 }
 await Promise.all(Array.from({length:5},worker));console.log('Face downloads failed:',failures);
}
