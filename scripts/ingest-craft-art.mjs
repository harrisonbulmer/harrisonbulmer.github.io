import fs from 'node:fs/promises';

const read=async p=>JSON.parse((await fs.readFile(p,'utf8')).replace(/^\uFEFF/,''));
const catalog=await read('src/data/planning-catalog.json');
const tracker=await read('src/data/tracker-art.json');
const printer=new Set(await read('public/printer-items/manifest.json'));
const paths=new Set(await read('.wiki-cache/planning/toolbox-paths.json'));
const ids=new Set(catalog.recipes.flatMap(r=>[r.id,...r.materials.map(m=>m.id)]));
const manifest={},jobs=[];
await fs.mkdir('public/craft-items',{recursive:true});
for(const id of ids){
 if(!/^[\w-]+$/.test(id))continue;
 if(tracker['recipe-'+id])manifest[id]='tracker-art/recipe-'+id+'.png';
 else if(printer.has(id))manifest[id]='printer-items/'+id+'.png';
 else if(paths.has('public/data/'+id+'.png'))jobs.push(id);
}
let failures=0;
async function worker(){
 for(;;){
  const id=jobs.shift();if(!id)return;
  const dest='public/craft-items/'+id+'.png';
  try{await fs.access(dest);}catch{
   try{
    const r=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/public/data/'+id+'.png');
    if(!r.ok)throw Error(String(r.status));
    await fs.writeFile(dest,Buffer.from(await r.arrayBuffer()));
   }catch{failures++;continue;}
   await new Promise(r=>setTimeout(r,150));
  }
  manifest[id]='craft-items/'+id+'.png';
 }
}
await Promise.all(Array.from({length:6},worker));
await fs.writeFile('src/data/craft-art.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Mapped '+Object.keys(manifest).length+' craft sprites; '+failures+' downloads failed.');
if(failures)process.exitCode=1;
