import assert from 'node:assert/strict';
import { analyzeGathering, gatheringData, gatheringSkills, sortRecommendations, toolboxBreakdownTotal } from '../src/gathering-engine';
import { progressSchema } from '../src/schema';
import { navigation, navigationGroups } from '../src/navigation';
import { compactNumber, parseCompactNumber } from '../src/compact-number';
import { withGatheringDifficulty } from '../src/gathering-difficulty';
import type { Recommendation } from '../src/gathering-engine';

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
assert.equal(compactNumber(159e6),'159m');
assert.equal(compactNumber(159e9),'159b');
assert.equal(compactNumber(159e12),'159t');
assert.equal(compactNumber(1.59e22),'1.59e+22');
assert.equal(parseCompactNumber('159M'),159e6);
assert.equal(parseCompactNumber('1.59e+22'),1.59e22);
assert.equal(parseCompactNumber('bad'),undefined);
const rec=(id:string,material:string,cost:number,gain:number):Recommendation=>({id,name:id,material,cost,gain,next:gain,projected:gain,category:'Test',unit:'flat'});
const assessed=withGatheringDifficulty([rec('cheap','Iron Ore',1,100),rec('value','Copper Ore',10,80),rec('gain','Copper Ore',100,150)],
 {...progress,gathering:{...progress.gathering!,efficiencies:{c:{Mining:20}}}});
assert.equal(assessed[0].difficulty?.rank,4);
assert.equal(assessed[1].difficulty?.rank,2);
assert.equal(sortRecommendations(assessed,'value')[0].id,'value');
assert.equal(sortRecommendations(assessed,'gains')[0].id,'gain');
assert.ok(navigationGroups.find(g=>g.label==='World 1')?.pages.includes('Mining'));
assert.ok(navigationGroups.find(g=>g.label==='World 2')?.pages.includes('Catching'));
const toolboxBreakdown=progressSchema.parse({...progress,gathering:{
 breakdowns:{c:{Mining:{base:543802.16,multipliers:[{id:'group-1',name:'Group 1.1',value:604246.37}]}}}
}});
assert.equal(toolboxBreakdownTotal(toolboxBreakdown.gathering!,'c','Mining'),543802.16*604246.37);
assert.equal(analyzeGathering(toolboxBreakdown,toolboxBreakdown.characters[0],'Mining').current,543802.16*604246.37);
const partialOnly=progressSchema.parse({...progress,gathering:{powers:{c:{Mining:16}}}});
assert.equal(analyzeGathering(partialOnly,partialOnly.characters[0],'Mining').current,undefined);
assert.ok(analyzeGathering(partialOnly,partialOnly.characters[0],'Mining').estimated!==undefined);
console.log('Gathering data and efficiency checks passed.');
