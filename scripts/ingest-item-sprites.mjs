import fs from 'node:fs';
const read=name=>JSON.parse(fs.readFileSync('src/data/'+name+'.json','utf8'));
const existing=new Set([...read('profile-art'),...read('printer-art'),...Object.keys(read('craft-art'))]);
const ids=Object.keys(read('toolbox-index').itemNames).filter(id=>!existing.has(id)&&/^[\w-]+$/.test(id));
const dest='public/item-sprites/';
fs.mkdirSync(dest,{recursive:true});
let count=0;
async function worker(){
 for(const id of idsQueue){
  if(fs.existsSync(dest+id+'.png'))continue;
  try{
   const res=await fetch('https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/public/data/'+id+'.png',{signal:AbortSignal.timeout(15000)});
   if(!res.ok)throw Error(String(res.status));
   const bytes=Buffer.from(await res.arrayBuffer());
   if(bytes.readUInt32BE(0)!==0x89504e47)throw Error('Invalid PNG');
   fs.writeFileSync(dest+id+'.png',bytes);
   if(++count%200===0)console.log(count);
  }catch(e){console.warn(id,e.message);if(!count&&e.message==='fetch failed')throw e}
  await new Promise(r=>setTimeout(r,150));
 }
}
const idsQueue=ids.values();
await Promise.all(Array.from({length:6},worker));
const found=ids.filter(id=>fs.existsSync(dest+id+'.png'));
fs.writeFileSync('src/data/item-sprites.json',JSON.stringify(found)+'\n');
console.log(found.length,'available',ids.filter(id=>!found.includes(id)));
