import assert from 'node:assert/strict';
import './test-shared-worker';
import extraSprites from '../src/data/item-sprites.json';
import itemIndex from '../src/data/toolbox-index.json';
import craftSprites from '../src/data/craft-art.json';
import printerSprites from '../src/data/printer-art.json';
import { importPets } from '../src/import/pets';
import { emptyCollections } from '../src/schema';
import { readFile } from 'node:fs/promises';
import { snapshotSchema, progressSchema } from '../src/schema';
import { parseCatalogPage, parseItemPage } from './wiki-catalog';
import { models } from '../src/data/stats';
import { classOptions } from '../src/data/classes';
import { games, defaultGame, defaultPlanner, evaluateCost, unlocked, upgradeCost, gameAdvice, gameActivities, accountTasks, goalProgress, highestWorld, accessibleSources, filteredCollections, sourceActivity } from '../src/planner-engine';
import { enrichLocations, type LocationIndex } from './wiki-locations';
import systemsCatalog from '../src/data/alchemy-construction.json';
import { emptySystems, printSuggestions } from '../src/systems-engine';
import { importToolbox } from '../src/toolbox-import';
import { catalog, craftTotals, vaultRemaining, vaultCost } from '../src/planning-engine';
import { recommendGear } from '../src/gear-guide';
import { muncherCost, muncherPlanCost, muncherExpRequired, muncherExpPerHour } from '../src/ore-muncher-engine';
import { emptyOreMunchers } from '../src/schema';
import { importStorage } from '../src/import/storage';
import { occupiedInventorySlots } from '../src/character-inventory';
import { craftStorageLookup } from '../src/craft-storage';
const noChest=craftStorageLookup();
assert.equal(noChest('Copper','Copper Ore'),undefined);
const chestStock=craftStorageLookup({items:[
 {raw:'Copper',amount:12,slot:0},{raw:'Copper',amount:8,slot:5},{raw:'Iron',amount:3,slot:9}
]});
assert.equal(chestStock('Copper','Copper Ore'),20);
assert.equal(chestStock('unknown-id','Copper Ore'),20);
assert.equal(chestStock('Gold','Gold Ore'),0);
const occupiedFixture=occupiedInventorySlots([
 {raw:'Copper',amount:3,slot:0},{raw:'Blank',amount:8,slot:16},
 {raw:'LockedInvSpace',amount:1,slot:17},{raw:'Iron',amount:0,slot:18},
 {raw:'0',amount:2,slot:32},{raw:'Gold',amount:1,slot:48}
]);
assert.deepEqual([...new Set([...occupiedFixture.keys()].map(slot=>Math.floor(slot/16)))],[0,3]);
import { goldenFoodStacks, importGoldenFood } from '../src/import/golden-food';
import { importCharacters } from '../src/import/characters';
import { importWorldTrackers } from '../src/import/world-trackers';
import { skullProgress, tomeScore, worldCatalog } from '../src/world-trackers';
import { navigation, navigationGroups } from '../src/navigation';
const equippedFixture=importCharacters({
 Lv0_0:[1],EquipOrder_0:[[],[],['FoodG1','FoodG2']],EquipQTY_0:[[],[],[123,456]]
},['Tester'],[0],progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''}),new Map(),[]);
assert.deepEqual(equippedFixture.characters[0].equipment?.foodQuantities,[123,456]);
const inventoryFixture=importCharacters({
 Lv0_0:[1],InventoryOrder_0:JSON.stringify(['Copper','Blank','FoodG1','LockedInvSpace']),ItemQTY_0:JSON.stringify([50,0,12,0])
},['Tester'],[0],progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''}),new Map(),[]);
assert.deepEqual(inventoryFixture.characters[0].inventory,[{raw:'Copper',amount:50,slot:0},{raw:'FoodG1',amount:12,slot:2}]);
assert.equal(inventoryFixture.characters[0].inventoryCapacity,3);

assert.deepEqual(goldenFoodStacks(['FoodG1','Copper','FoodG1','PeanutG'],[10,99,20,3]),{FoodG1:30,PeanutG:3});
assert.deepEqual(importGoldenFood({ChestOrder:['FoodG1'],ChestQuantity:[40],InventoryOrder_2:['FoodG1'],ItemQTY_2:[5]},[2],['char-2']),
 {storage:{FoodG1:40},inventories:{'char-2':{FoodG1:5}}});
import storageChests from '../src/data/storage-chests.json';

const storageFixture=importStorage({
 ChestOrder:JSON.stringify(['Copper','Blank','Iron','LockedInvSpace','Copper']),
 ChestQuantity:JSON.stringify([123,0,45,0,7]),
 InvStorageUsed:JSON.stringify({'0':'3','5':'4','100':'3'})
});
assert.deepEqual(storageFixture?.items,[{raw:'Copper',amount:123,slot:0},{raw:'Iron',amount:45,slot:2},{raw:'Copper',amount:7,slot:4}]);
assert.equal(storageFixture?.capacity,4);
assert.equal(storageFixture?.chests?.['100'],3);
assert.equal(importStorage({}),undefined);
assert.equal(new Set(storageChests.map(c=>c.id)).size,storageChests.length);
assert.equal(storageChests.find(c=>c.id===0)?.slots,3);
assert.equal(progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:'',storage:storageFixture}).storage?.items.length,3);

const snapshot=snapshotSchema.parse(JSON.parse(await readFile('src/data/wiki.snapshot.json','utf8')));
const profileArt=JSON.parse(await readFile('src/data/profile-art.json','utf8')) as string[];
const classArt=JSON.parse(await readFile('src/data/class-art.json','utf8')) as Record<string,number>;
assert.equal(classArt['warrior'],7);
for(const id of Object.values(classArt))assert.equal((await readFile('public/class-icons/'+id+'.png'))[0],0x89,'Class icon PNG');
for(const id of profileArt)assert.equal((await readFile('public/profile-items/'+id+'.png'))[0],0x89,id+' equipment PNG');
const spriteIds=new Set([...extraSprites,...printerSprites,...profileArt,...Object.keys(craftSprites),'DungWeaponBow1']);
assert.deepEqual(Object.keys(itemIndex.itemNames).filter(id=>!spriteIds.has(id)),[]);
for(const id of extraSprites)assert.equal((await readFile('public/item-sprites/'+id+'.png')).readUInt32BE(0),0x89504e47,id);
const talentCatalog=JSON.parse(await readFile('src/data/talent-catalog.json','utf8'));
assert.equal(talentCatalog[0].name,'Health Booster');
const imported=importToolbox({charNames:['Tester'],data:{
 Lv0_0:[50,12,0,8],CharacterClass_0:7,CurrentMap_0:0,
 PVStatList_0:[20,10,8,4],EquipOrder_0:[['Copper'],['Iron'],[]],SL_0:{0:12},CardEquip_0:['mushG'],
 StatueLevels_0:[[8,0]],StuG:[2],StampLv:[[10],[],[]],
 CauldronInfo:[[5],[],[],[],[3]],TowerInfo:[2],Cards0:{mushG:20},
 Print:[0,0,0,0,0,'Copper',100,0,0,0,0,0,0,0,0,'Copper',250,'OakTree',300]
}},progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:'Keep notes'}),snapshot.entries,'2026-01-01T00:00:00.000Z');
assert.equal(imported.progress.characters[0].combat,50);
assert.equal(imported.progress.characters[0].skills.Chopping,8);
assert.equal(imported.progress.characters[0].statValues?.Strength,20);
assert.equal(imported.progress.characters[0].equipment?.armor[0],'Copper Ore');
assert.equal(imported.progress.characters[0].talentPresets?.[0].levels['Health Booster'],12);
assert.equal(imported.progress.characters[0].cardLoadouts?.[0].cardIds[0],'green-mushroom-card');
assert.equal(progressSchema.parse(JSON.parse(JSON.stringify(imported.progress))).characters[0].talentPresets?.[0].levels['Health Booster'],12);
assert.equal(imported.progress.levels['sword-stamp'],10);
assert.equal(imported.progress.levels['power-statue'],8);
assert.equal(imported.progress.tiers['power-statue'],'Onyx');
assert.equal(imported.progress.systems?.bubbles['bubble-orange-roid-ragin'],5);
assert.equal(imported.progress.systems?.vials['vial-copper-corona'],3);
assert.equal(imported.progress.systems?.buildings['building-3d-printer'],2);
assert.equal(imported.progress.systems?.printerGrid?.rows[imported.progress.characters[0].id].printing[0].rate,250);
assert.equal(imported.progress.notes,'Keep notes');
assert.throws(()=>importToolbox({hello:'world'},imported.progress,snapshot.entries));
const options:Array<number|string>=Array(380).fill(0);options[379]=',COPPER_SET';
const expanded=importToolbox({playerNames:{0:'Real Name',1:'Second'},companion:{l:['0,1,0,0,0','0,0,0,0,0','2,1,0,0,0']},data:{
 Lv0_0:[20],Lv0_1:[30],StampLv:[[14],[],[]],CauldronInfo:[[9],[],[],[],[4]],
 CauldronP2W:[[2,3,4],[5,6],[7,8],[9,10]],UpgVault:[12,3],ResFund:[[1,0],[1]],OptionsListAccount:options
}},progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''}),snapshot.entries);
assert.deepEqual(expanded.progress.characters.map(c=>c.name),['Real Name','Second']);
assert.equal(expanded.progress.levels[snapshot.entries.find(e=>e.name==='Sword Stamp')!.id],14);
assert.equal(expanded.progress.systems?.bubbles['bubble-orange-roid-ragin'],9);
assert.equal(expanded.progress.systems?.vials['vial-copper-corona'],4);
assert.equal(expanded.progress.collections?.vault['0'],12);
assert.equal(expanded.progress.collections?.alchemyUpgrades['cauldron-0-1'],3);
assert.equal(expanded.progress.collections?.alchemyUpgrades['vial-1'],8);
assert.equal(expanded.progress.collections?.resourceFund['0-0'],true);
assert.equal(expanded.progress.collections?.armorSets.COPPER_SET,true);
assert.equal(expanded.progress.collections?.pets['0'],2);
const parsedPets=importToolbox({parsedData:{account:{companions:{list:[
 {index:0,copies:3,level:1},{index:2,copies:2,level:0}
]}}}},expanded.progress,snapshot.entries);
assert.equal(parsedPets.progress.collections?.pets['0'],3);
assert.equal(parsedPets.progress.collections?.pets['2'],2);
assert.equal(parsedPets.progress.collections?.petUpgraded['0'],true);
const standalonePets=importToolbox({l:{'0':'0,1,0,0,0','1':'0,0,0,0,0'}},expanded.progress,snapshot.entries);
assert.equal(standalonePets.progress.collections?.pets['0'],2);
const noPets=importToolbox({data:{Lv0_0:[10]}},expanded.progress,snapshot.entries);
assert.equal(noPets.petStatus.found,false);
assert.equal(noPets.progress.collections?.pets['0'],2);
assert.ok(catalog.recipes.length>400&&catalog.vault.length>80);
const helmet=catalog.recipes.find(r=>r.id==='EquipmentHats17')!;
const rawCraft=craftTotals({[helmet.id]:2});
assert.ok(rawCraft.raw.some(r=>r.id==='Copper'&&r.amount===40));
const sharedCraft=craftTotals({'EquipmentHats17':2,'EquipmentHats20':1});
assert.ok(sharedCraft.raw.some(r=>r.id==='Copper'&&r.amount===140));
assert.ok(sharedCraft.raw.some(r=>r.id==='Iron'&&r.amount===60));
assert.equal(sharedCraft.cycles.length,0);
const vaultDiscounts={vaultDiscount:0,vaultDarts:0,vaultCompanion:0};
const muncher=emptyOreMunchers();
assert.equal(muncherCost(muncher,0,0),100);
assert.equal(muncherExpRequired(0),5);
muncher.ranks[0]=100;
assert.equal(muncherCost(muncher,0,0),50);
assert.ok(Math.abs(muncherPlanCost(muncher,0,0,2)-(50+50*1.15))<0.00001);
muncher.levels[1]=10;
assert.equal(muncherExpPerHour(muncher),1.1);
const research:any[]=[];research[19]=[7,42];research[20]=[3,4];
const importedMuncher=importToolbox({data:{Research:research}},expanded.progress,snapshot.entries).progress.collections!.oreMunchers;
assert.equal(importedMuncher.ranks[0],7);
assert.equal(importedMuncher.experience[0],42);
assert.equal(importedMuncher.levels[1],4);
const combatGuide=recommendGear({world:1,combat:40,skill:0,className:'Warrior'},'Combat');
assert.equal(combatGuide.stage?.label,'Amarok');
assert.ok(combatGuide.slots.some(s=>s.slot==='Class weapon'));
const miningGuide=recommendGear({world:2,combat:40,skill:10,className:'Warrior'},'Mining');
assert.ok(miningGuide.slots.some(s=>s.item.name==='Viking Cap'));
assert.ok(miningGuide.slots.filter(s=>s.slot==='Skill tool').every(s=>s.item.level<=10));
const mageMining=recommendGear({world:2,combat:40,skill:10,className:'Mage'},'Mining');
assert.ok(!mageMining.slots.some(s=>s.item.name==='Viking Cap'));
assert.equal(vaultRemaining(0,{},vaultDiscounts)>vaultRemaining(0,{'0':1},vaultDiscounts),true);
assert.ok(vaultCost(0,1,{},vaultDiscounts)>vaultCost(0,0,{},vaultDiscounts));
assert.ok(systemsCatalog.bubbles.length>100&&systemsCatalog.vials.length>70&&systemsCatalog.buildings.length>20);
assert.equal(systemsCatalog.vialCosts.length,13);
for(const list of [systemsCatalog.bubbles,systemsCatalog.vials,systemsCatalog.buildings]){
 assert.equal(new Set(list.map(e=>e.id)).size,list.length);
 for(const entry of list){
  assert.ok(entry.image,entry.name);
  assert.equal((await readFile('public/systems/'+entry.image))[0],0x89,entry.name);
 }
}
const systemsProgress=progressSchema.parse({version:1,characters:[{id:'miner',name:'Miner',className:'Warrior',world:3,map:'',combat:10,skills:{Mining:25},preset:'',notes:''}],levels:{},milestones:{},checks:{},notes:'',systems:{...emptySystems(),vials:{'vial-copper-corona':2},printerSlots:[{id:'slot',characterId:'miner',item:'Oak Logs',rate:100,active:true}]}});
assert.equal(progressSchema.parse(JSON.parse(JSON.stringify(systemsProgress))).systems?.printerSlots[0].rate,100);
const suggestions=printSuggestions(systemsProgress,snapshot.entries,systemsCatalog.bubbles,systemsCatalog.vials,systemsCatalog.buildings);
assert.ok(suggestions.some(s=>s.item==='Copper Ore'&&s.characterId==='miner'));
assert.ok(!suggestions.some(s=>s.item==='Oak Logs'));
const art=JSON.parse(await readFile('src/data/card-art.json','utf8')) as Record<string,string>;
const cardGroups=JSON.parse(await readFile('src/data/card-groups.json','utf8')) as Record<string,string>;
for(const card of snapshot.entries.filter(e=>e.kind==='card')){
 assert.ok(art[card.id+'.png'],card.name+' art');
 assert.ok(cardGroups[card.id],card.name+' group');
}
for(const file of Object.keys(art)){
 const bytes=await readFile('public/cards/'+file);
 assert.equal(bytes[0],0x89,file+' PNG');
}
for(let star=1;star<=6;star++)assert.ok(art['star-'+star+'.png']);
const collectionArt=JSON.parse(await readFile('src/data/collection-art.json','utf8')) as Record<string,string>;
for(const entry of snapshot.entries.filter(e=>e.kind==='stamp'||e.kind==='statue')){
 const file=entry.id+'.png';
 assert.ok(collectionArt[file],entry.name+' art');
 assert.equal((await readFile('public/collection/'+file))[0],0x89,file+' PNG');
}
assert.deepEqual(JSON.parse(await readFile('public/collection/manifest.json','utf8')),Object.keys(collectionArt).sort());
assert.equal(new Set(snapshot.entries.map(e=>e.id)).size,snapshot.entries.length);
for(const kind of ['item','stamp','statue','card'] as const) assert.ok(snapshot.entries.some(e=>e.kind===kind),kind);
const stamp=parseCatalogPage('Stamps','<table><tr><th>Name</th><th>Bonus</th><th>Source</th></tr><tr><td>Test Stamp</td><td>Bonus+1</td><td>SourceMr Pigibank</td></tr></table>')[0];
assert.equal(stamp.name,'Test Stamp');
assert.equal(stamp.world,0);
assert.equal(stamp.facts?.bonus,'+1');
const locations=JSON.parse(await readFile('src/data/source-locations.json','utf8')) as LocationIndex;
const catchStamp=snapshot.entries.find(e=>e.name==='Agile Stamp')!;
const ocean=snapshot.entries.find(e=>e.name==='Oceanman Statue')!;
const fly=snapshot.entries.find(e=>e.name==='Fly Card')!;
assert.equal(enrichLocations(catchStamp,locations).world,2);
assert.ok(catchStamp.locations?.some(l=>l.label==='Catching Flies'&&l.world===2));
assert.equal(enrichLocations(ocean,locations).world,2);
assert.equal(enrichLocations(fly,locations).world,2);
assert.equal(snapshot.entries.find(e=>e.name==='Mana Stamp')?.world,1);
const mixed=enrichLocations({...stamp,sources:[{label:'Mining Plat, Choppin Oak Tree, Fishing Small Fish, Fishing Equinox Fish, Fishing Trench Fish, Catching Flies',note:''}]},locations);
for(const [label,world] of [['Mining Platinum Ore',1],['Chopping Oak Tree',1],['Fishing Small Fish',2],['Fishing Equinox Fish',3],['Fishing Trench Fish',7],['Catching Flies',2]] as const){
 assert.ok(mixed.locations?.some(l=>l.label===label&&l.world===world),label);
}
assert.equal(snapshot.entries.find(e=>e.name==='Trench Fish Card')?.world,7);
const item=parseItemPage('Food','<table><tr><th>Name</th><th>Image</th><th>Description</th><th>Source</th></tr><tr><td>Pie</td><td></td><td>DescriptionFood</td><td>SourceShop</td></tr></table>')[0];
assert.equal(item.sources[0].label,'Shop');
assert.equal(models.accuracy.calculate([100,100]),100);
assert.equal(models.accuracy.calculate([0,100]),0);
assert.equal(models.mastery.calculate([100,35]),35);
assert.equal(models.nestedDrop.calculate([334,1235]),412490);
assert.ok(Number.isNaN(models.defence.calculate([0,10])));
assert.ok(classOptions.includes('Voidwalker') && classOptions.includes('Royal Guardian'));
assert.equal(progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''}).accountLevel,0);
assert.equal(evaluateCost('(1 + L) * 4 * pow(1.06, L)',0),4);
assert.equal(evaluateCost('L + pow(1.07, L)',0),1);
assert.equal(evaluateCost('unknown(L)',1),null);
for(const game of games)for(const u of game.upgrades)if(u.formula)assert.notEqual(evaluateCost(u.formula,2),null,u.name);
const poppy=games.find(g=>g.id==='poppy')!,bubba=games.find(g=>g.id==='bubba')!;
const game={...defaultGame(),runTotal:2500,currency:1000,rate:10,discount:10};
const quick=poppy.upgrades.find(u=>u.name==='Quick Reeling')!;
assert.equal(unlocked(game,poppy,quick),true);
assert.equal(upgradeCost(game,poppy,quick),135);
assert.ok(gameAdvice(poppy,game,defaultPlanner()).every(a=>a.role!=='Reset'));
assert.equal(unlocked(game,bubba,bubba.upgrades[2]),false);
assert.equal(unlocked({...game,visibleThrough:2},bubba,bubba.upgrades[2]),true);
assert.equal(gameActivities(bubba,{...game,upgrades:{'happi-boi':{level:1}}})[0].id,'pat');
const progress=progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''});
assert.equal(accountTasks(progress,snapshot.entries)[0].id,'roster');
const goal={id:'g',kind:'stamp' as const,targetId:stamp.id,target:5};
const availableStamp={...stamp,locations:[{label:'Buy at Blunder Hills',world:1}]};
const withGoal={...progress,milestones:{'Unlock World 2':true},planner:{...defaultPlanner(),goals:[goal]}};
assert.equal(accountTasks(withGoal,[availableStamp])[0].id,'goal-g');
assert.equal(goalProgress(goal,{...withGoal,levels:{[stamp.id]:5}},[stamp]).current,5);
assert.ok(!accountTasks({...withGoal,levels:{[stamp.id]:5}},[availableStamp]).some(t=>t.id==='goal-g'));
assert.equal(progressSchema.parse(withGoal).planner?.goals[0].target,5);
assert.equal(highestWorld(withGoal),2);
const future={...availableStamp,id:'future',name:'Future Stamp',locations:[{label:'Buy at Shimmerfin Grove',world:7}]};
const card={...availableStamp,id:'card-test',name:'Test Card',kind:'card' as const,locations:[{label:'Catching Flies',world:2}]};
const boss={...availableStamp,id:'boss-test',locations:[{label:'Defeating Amarok',world:1}]};
assert.equal(accessibleSources(future,2).length,0);
assert.equal(accessibleSources(boss,2).length,0);
const localTasks=accountTasks({...progress,milestones:{'Unlock World 2':true}},[availableStamp,future,card,boss]);
assert.ok(localTasks.some(t=>t.title==='Get Test Card'));
assert.ok(localTasks.some(t=>t.title==='Get Test Stamp'));
assert.ok(!localTasks.some(t=>t.entryId==='future'||t.entryId==='boss-test'||t.id.startsWith('world-')||t.id==='statue-review'));
const filterProgress={...progress,milestones:{'Unlock World 2':true}};
const multi={...availableStamp,id:'multi',name:'Multi Stamp',locations:[
 {label:'Defeating Green Mushroom',world:1},{label:'Catching Flies',world:2},{label:'Mining Copper Ore',world:1}
]};
const filter={world:1,activity:'Combat' as const,kind:'All' as const,includeSpecial:true};
assert.equal(sourceActivity('Chopping Oak Tree'),'Woodcutting');
assert.equal(sourceActivity('Quest from Hamish'),'Quests');
assert.equal(filteredCollections(filterProgress,[multi,future,boss],filter).length,2);
assert.equal(filteredCollections(filterProgress,[multi],{...filter,world:2}).length,0);
assert.equal(filteredCollections(filterProgress,[multi],{...filter,world:2,activity:'Catching'})[0].sourceWorld,2);
assert.equal(filteredCollections({...filterProgress,levels:{multi:1}},[multi],filter).length,0);
assert.equal(filteredCollections(filterProgress,[boss],{...filter,includeSpecial:false}).length,0);
assert.equal(filteredCollections(filterProgress,[multi],{...filter,activity:'Woodcutting'}).length,0);
// Toolbox can serialize sparse preset slots as numbered objects or nulls.
const sparseImport=importToolbox({charNames:['Hansen2002'],data:{Lv0_0:[10],SL_0:{1:2},SLpre_0:{0:{1:2},8:{1:3}},CardPreset_0:{3:['mushG']}}},
 progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''}),snapshot.entries);
assert.equal(sparseImport.progress.characters[0].talentPresets?.length,3);
assert.equal(sparseImport.progress.characters[0].cardLoadouts?.length,1);
assert.doesNotThrow(()=>progressSchema.parse(sparseImport.progress));
const legacy=structuredClone(sparseImport.progress);
legacy.characters[0].talentPresets=JSON.parse('[null,{"name":"Current","levels":{}}]');
assert.equal(progressSchema.parse(legacy).characters[0].talentPresets?.length,1);
const petCounts=emptyCollections();
importPets({}, {companion:{l:['1,1,0,0,0','1,1,0,0,0','1,1,0,0,0','1,0,0,0,0']}},petCounts);
assert.equal(petCounts.pets['1'],4);
assert.equal(petCounts.petTradable['1'],3);
const worldFixture=progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''});
const green=worldCatalog.death.find(m=>m.id==='mushG')!;
const red=worldCatalog.death.find(m=>m.id==='mushR')!;
const kla:unknown[]=[];kla[green.map]=[green.goal-10];kla[red.map]=[-25];
assert.equal(importWorldTrackers({Lv0_0:[100,5,6],KLA_0:kla,StampLv:[[2,3]],CauldronInfo:[[1],[2],[3],[4],[5]],OptLacc:[...Array(196).fill(0),1,0]},[0],worldFixture),2);
assert.equal(worldFixture.worldTrackers?.deathKills.mushG,10);
assert.equal(worldFixture.worldTrackers?.deathKills.mushR,25);
assert.equal(worldFixture.accountLevel,100);
assert.equal(worldFixture.worldTrackers?.tomeQuantities['0'],5);
assert.equal(worldFixture.worldTrackers?.tomeQuantities['22'],10);
assert.equal(worldFixture.worldTrackers?.tomePages.second,true);
assert.deepEqual(skullProgress(25000,false).next,{kills:100000,rank:2,remaining:75000});
assert.equal(skullProgress(1000000001,true).rank,20);
assert.equal(skullProgress(1000000001,false).rank,10);
assert.equal(tomeScore({...worldCatalog.tome[0],curve:2,scale:100,points:100},50).points,50);
assert.equal(new Set(navigationGroups.flatMap(g=>g.pages)).size,navigation.length);
assert.equal(worldCatalog.tome.length,124);
console.log('Data, parser, calculator, backup and planner checks passed.');
