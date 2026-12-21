import fs from 'node:fs/promises';
import path from 'node:path';

// Public Toolbox catalogs, with anvil tab assignments from the game and anvil reference.
const root='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/';
const cache='.wiki-cache/planning';
await fs.mkdir(cache,{recursive:true});
async function read(name){
 const file=path.join(cache,name+'.json');
 try { if(!process.argv.includes('--refresh')) return JSON.parse(await fs.readFile(file,'utf8')); } catch {}
 const response=await fetch(root+name+'.json');
 if(!response.ok)throw Error(name+': HTTP '+response.status);
 const data=await response.json(); await fs.writeFile(file,JSON.stringify(data));
 await new Promise(resolve=>setTimeout(resolve,1000)); return data;
}
const shared=await read('shared-data'), crafts=await read('crafts'), items=await read('items');
const fund=await read('resourceFund'), companions=await read('companions');
const title=s=>String(s||'').replaceAll('_',' ');
const itemName=id=>title(items[id]?.displayName||id);
const anvil=JSON.parse(await fs.readFile('src/data/anvil-tabs.json','utf8')).tabs;
const normalize=s=>title(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const recipes=[];
for(const c of Object.values(crafts)){
 if(!c.rawName||!c.itemName||/^Anvil_Tab_/.test(c.itemName)||!Array.isArray(c.materials)||!c.materials.length)continue;
 const toolTab=shared.toolRecipes?.[c.rawName]?.[0];
 const recipeTab=toolTab!==undefined?toolTab+1:anvil[normalize(c.itemName)]||0;
 recipes.push({id:c.rawName,name:title(c.itemName),tab:recipeTab,station:recipeTab?'Anvil':'Other',output:Math.max(1,Number(c.itemQuantity)||1),
  materials:c.materials.map(m=>({id:m.rawName||m.itemName,name:title(m.itemName||itemName(m.rawName)),amount:Math.max(1,Number(m.itemQuantity)||1)}))});
}
const bars=new Map(Object.entries(items).filter(([,v])=>v.Type==='BAR').map(([id,v])=>[v.displayName,id]));
for(const [id,ore] of Object.entries(items)){
 if(/^Ore\d+$/.test(id)||ore.Type!=='ORE'||!ore.desc_line1?.startsWith('Smelt_down_[')||!ore.displayName?.endsWith('_Ore')||!(ore.Amount>0))continue;
 const bar=bars.get(ore.displayName.replace(/_Ore$/,'_Bar'));
 if(bar&&!recipes.some(r=>r.id===bar))recipes.push({id:bar,name:itemName(bar),tab:0,station:'Forge',output:1,materials:[{id,name:itemName(id),amount:ore.Amount}]});
}
const pets=companions.flatMap((p,index)=>{
 if(!p?.name||/filler|unused/i.test(p.name))return [];
 const group=shared.companionGroups.find(g=>g.indices.includes(index))?.name||'Other pets';
 const bundle=Object.values(shared.bundles||{}).find(b=>b.companionIndex===index)?.name;
 return [{index,name:title(p.name),group,bundle:bundle?title(bundle):'',effect:title(p.effect),upgradedEffect:title(p.upgradedEffect),bonus:Number(p.bonus)||0,upgradedBonus:Number(p.upgradedBonus)||0}];
});
const sets=shared.equipmentSets.map(s=>({id:s.setName,name:title(s.setName),bonus:title(s.description2||s.description).replaceAll('{',String(s.bonusValue)).replaceAll('}',String(1+s.bonusValue/100)).replaceAll('|',' '),
 armor:s.armors.map(itemName),tools:s.tools.map(itemName),weapons:s.weapons.map(itemName),requiredTools:s.requiredTools,requiredWeapon:s.requiredWeapon}));
const resourceFund=fund.map((f,tab)=>({tab,name:['Mining','Chopping','Fishing','Catching','Class'][tab],upgrades:f.upgrades.map((u,index)=>({id:tab+'-'+index,index,name:title(u.name),material:itemName(u.rawName),cost:u.cost,bonus:u.bonus,effect:title(f.bonuses[u.kind])}))}));
const vault=shared.upgradeVault.map((u,index)=>({index,name:title(u.name),description:title(u.description),base:u.x1,scale:u.x2,bonus:u.x5,max:u.maxLevel,unlock:u.unlockLevel}));
if(!recipes.length||!pets.length||!sets.length||!vault.length||fund.length!==5)throw Error('Unexpected catalog shape');
await fs.writeFile('src/data/planning-catalog.json',JSON.stringify({source:root,fetchedAt:new Date().toISOString(),recipes,resourceFund,sets,pets,vault},null,1)+'\n');
console.log(`Generated ${recipes.length} recipes, ${pets.length} pets, ${sets.length} sets and ${vault.length} vault upgrades.`);
