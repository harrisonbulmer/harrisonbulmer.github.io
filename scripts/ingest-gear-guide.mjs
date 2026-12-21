import fs from 'node:fs/promises';

// Run ingest:planning first to populate the public Toolbox item cache.
const read=async path=>JSON.parse(await fs.readFile(path,'utf8'));
const items=await read('.wiki-cache/planning/items.json');
const plans=await read('src/data/gear-plans.json');
const catalog=await read('src/data/planning-catalog.json');
const profileArt=new Set(await read('src/data/profile-art.json'));
const trackerArt=await read('src/data/tracker-art.json');
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const byName=new Map();
for(const item of Object.values(items)){
 if(item.itemType==='Equip'&&item.displayName&&!byName.has(norm(item.displayName)))byName.set(norm(item.displayName),item);
}
const sets=Object.fromEntries(catalog.sets.map(s=>[s.id,s]));
const names=new Set([...plans.starter,...[...plans.rings,...plans.pendants,...Object.values(plans.skills).flatMap(s=>[...s.pieces,...s.tools]),
 ...Object.values(plans.combatWeapons).flat()].map(([,n])=>n)]);
for(const stage of plans.stages)for(const name of sets[stage.set]?.armor||[])names.add(name);
const result={};
for(const name of names){
 const i=byName.get(norm(name));
 if(!i)throw Error('Unknown equipment: '+name);
 const id=i.rawName;
 const slug=i.displayName.toLowerCase().replace(/[^a-z0-9_ ]/g,'').replace(/[ _]+/g,'-');
 result[norm(name)]={name:i.displayName.replaceAll('_',' '),type:i.Type,level:Number(i.lvReqToEquip)||0,
  class:i.Class||'ALL',power:Number(i.Weapon_Power)||0,defence:Number(i.Defence)||0,
  stats:{STR:Number(i.STR)||0,AGI:Number(i.AGI)||0,WIS:Number(i.WIS)||0,LUK:Number(i.LUK)||0},
  bonuses:[1,2].flatMap(n=>typeof i['UQ'+n+'txt']==='string'?[{label:i['UQ'+n+'txt'],value:i['UQ'+n+'val']}]:[]),
  art:profileArt.has(id)?'profile':trackerArt['recipe-'+id]?'tracker':'',id,
  url:'https://idleontoolbox.com/wiki/item/'+slug};
}
await fs.writeFile('src/data/gear-items.json',JSON.stringify(result,null,2)+'\n');
console.log('Generated '+Object.keys(result).length+' equipment entries.');
