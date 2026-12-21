import fs from 'node:fs/promises';

const root='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/';
const cache='.wiki-cache/planning';
await fs.mkdir(cache,{recursive:true});
async function read(name){
 const file=cache+'/'+name+'.json';
 try{if(process.argv.includes('--refresh'))throw Error();return JSON.parse((await fs.readFile(file,'utf8')).replace(/^\uFEFF/,''));}catch{}
 const res=await fetch(root+name+'.json');if(!res.ok)throw Error(name+' HTTP '+res.status);
 const data=await res.json();await fs.writeFile(file,JSON.stringify(data));
 await new Promise(r=>setTimeout(r,1000));return data;
}
const shared=await read('shared-data'),items=await read('items');
const names=[1,3,6,8,10,12,14],maps=[3,25,33,34,35,44];
const clean=s=>String(s||'').replaceAll('_',' ');
const munchers=shared.oreMunchers.map((upgrades,index)=>({
 index,name:clean(items['Ore'+names[index]]?.displayName).replace(/ Ore$/,'')+' Ore Muncher',
 icon:'Ore'+names[index],map:maps[index]===undefined?'':clean(shared.mapNames[maps[index]]),
 upgrades:upgrades.map((u,j)=>{
  const oreIndex=2*index+1+Math.floor(j/3);
  return {name:clean(u.name),description:clean(u.description),bonus:u.bonus,baseCost:u.baseCost,costGrowth:u.costGrowth,
   ore:'Ore'+oreIndex,oreName:clean(items['Ore'+oreIndex]?.displayName),rank:[0,0,5,15,25][j]};
 })
}));
if(munchers.some(m=>m.upgrades.length!==5||m.upgrades.some(u=>!u.oreName)))throw Error('Unexpected muncher catalog');
await fs.writeFile('src/data/ore-munchers.json',JSON.stringify({source:'https://idleontoolbox.com/wiki/muncherupgrade',munchers},null,2)+'\n');
console.log('Generated '+munchers.length+' Ore Munchers.');
