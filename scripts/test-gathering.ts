import assert from 'node:assert/strict';
import { analyzeGathering, gatheringData, gatheringSkills, sortRecommendations } from '../src/gathering-engine';
import { progressSchema } from '../src/schema';
import { navigation, navigationGroups } from '../src/navigation';

const progress=progressSchema.parse({
 version:1,characters:[{id:'c',name:'Miner',className:'Warrior',world:2,map:'',combat:50,
 skills:{Mining:20,Chopping:15},preset:'',notes:'',statValues:{Strength:50,Wisdom:30},
 equipment:{armor:['Rex Ring'],tools:['Copper Pickaxe'],food:[]},
 cardLoadouts:[{name:'Mining',cardIds:['iron-ore-card']}] }],
 levels:{'pickaxe-stamp':10,'multitool-stamp':2,'iron-ore-card':3},
 milestones:{},checks:{},notes:'',
 gathering:{efficiencies:{c:{Mining:1234}}}
});
const mining=gatheringData('Mining').rows.find(r=>r.name==='Copper Ore')!;
assert.deepEqual([mining.first,mining.full,mining.xp],[7,250,2]);
for(const skill of gatheringSkills)assert.ok(gatheringData(skill).rows.length>0);
assert.equal(new Set(navigationGroups.flatMap(g=>g.pages)).size,navigation.length);
const a=analyzeGathering(progress,progress.characters[0],'Mining');
assert.equal(a.current,1234);
assert.equal(a.sources.find(x=>x.id==='pickaxe-stamp')?.amount,10);
assert.equal(a.sources.find(x=>x.id==='multitool-stamp')?.amount,20);
assert.equal(a.sources.find(x=>x.category==='Equipment')?.amount,5);
assert.equal(a.sources.find(x=>x.category==='Equipped card')?.amount,15);
assert.equal(a.core?.power,16);
assert.ok(a.recommendations.every(r=>!r.name.includes('EXP Gain')));
const cheapest=sortRecommendations(a.recommendations,'cheap')[0];
assert.ok(cheapest.cost!==undefined);
assert.ok(progressSchema.safeParse(JSON.parse(JSON.stringify(progress))).success);
assert.equal(analyzeGathering(progress,progress.characters[0],'Choppin').sources.find(x=>x.id==='hatchet-stamp')?.amount,0);
console.log('Gathering data and efficiency checks passed.');
