import gathering from './data/gathering.json';
import snapshot from './data/wiki.snapshot.json';
import alchemy from './data/alchemy-construction.json';
import gear from './data/gear-items.json';
import toolboxGearEfficiency from './data/toolbox-gear-efficiency.json';
import stampCurves from './data/gathering-stamps.json';
import { catalog } from './planning-engine';
import { craftStorageLookup } from './craft-storage';
import { compactNumber } from './compact-number';
import { emptyGathering, type Character, type GatheringProgress, type Progress } from './schema';

export const gatheringSkills=['Mining','Choppin','Fishing','Catching','Trapping','Worship','Farming','Spelunking'] as const;
export type GatherSkill=typeof gatheringSkills[number];
export const isGatherSkill=(s:string):s is GatherSkill=>(gatheringSkills as readonly string[]).includes(s);
export const gatheringData=(skill:GatherSkill)=>gathering.skills.find(s=>s.name===skill)!;
export const gatheringSnapshotDate=gathering.fetchedAt;
export type BonusUnit='flat'|'percent'|'multiplier';
export type Contribution={id:string;name:string;category:string;amount:number;unit:BonusUnit;active:boolean;note?:string};
export type GatheringDifficulty={rank:number;label:string;effort?:number;skill?:GatherSkill;character?:string;current?:number;threshold?:number};
export type Recommendation={id:string;name:string;category:string;unit:BonusUnit;next:number;projected:number;gain:number;cost?:number;material?:string;affordable?:boolean;estimatedCost?:boolean;note?:string;difficulty?:GatheringDifficulty};
export type GatherAnalysis={sources:Contribution[];recommendations:Recommendation[];current?:number;estimated?:number;core?:{statName:string;stat:number;power:number;level:number}};
const aliases:Record<GatherSkill,RegExp>={
 Mining:/\bmining\b/i,Choppin:/\bchopp(?:in'?|ing)\b/i,Fishing:/\bfishing\b/i,Catching:/\bcatching\b/i,
 Trapping:/\btrapping\b/i,Worship:/\bworship(?:ping)?\b/i,Farming:/\bfarming\b/i,Spelunking:/\bspelunking\b/i
};
export const skillLevel=(c:Character,s:GatherSkill)=>c.skills[s]??(s==='Choppin'?c.skills.Chopping:undefined)??0;
export const hasEfficiency=(s:GatherSkill)=>s!=='Farming';
export const formatBonus=(n:number,u:BonusUnit)=>'+'+compactNumber(n)+(u==='percent'||u==='multiplier'?'%':'');
export function analyzeGathering(p:Progress,c:Character,s:GatherSkill):GatherAnalysis{
 const state=p.gathering||emptyGathering(), sources:Contribution[]=[], recommendations:Recommendation[]=[];
 if(!hasEfficiency(s))return {sources,recommendations};
 const matches=(text:string)=>/efficien/i.test(text)&&(aliases[s].test(text)||/all skill efficiency|total skill efficiency|efficiency for all skills/i.test(text));
 const stored=craftStorageLookup(p.storage);
 const add=(id:string,name:string,category:string,amount:number,unit:BonusUnit,active=true,note?:string)=>{
  if(Number.isFinite(amount)&&amount>=0)sources.push({id,name,category,amount,unit,active,note});
 };
 const recommend=(r:Omit<Recommendation,'gain'>)=>{
  if(!Number.isFinite(r.next)||r.next<=0)return;
  recommendations.push({...r,gain:0});
 };
 for(const e of snapshot.entries){
  const bonus=e.facts?.bonus||'';
  if(e.kind!=='stamp'||!matches(bonus))continue;
  const curve=stampCurves.find(x=>x.id===e.id);
  if(!curve)continue;
  const level=p.levels[e.id]||0;
  const unit:BonusUnit=bonus.includes('}%')?'percent':'flat';
  const scale=curve.stat==='FishEffPerLv'?skillLevel(c,'Fishing'):1;
  const value=(n:number)=>scale*(curve.func==='add'?curve.x1*n:curve.x1*n/(curve.x2+n));
  add(e.id,e.name,'Stamp',value(level),unit,true,'Account stamp level '+level+(scale!==1?' · scaled by Fishing level':''));
  const tier=Math.max(0,Math.round(level/curve.reqItemMultiplicationLevel)-1);
  const cost=level>0?Math.max(1,Math.floor(curve.baseMatCost*Math.pow(curve.powMatBase,Math.pow(tier,.8)))):undefined;
  const owned=cost===undefined?undefined:stored('',curve.material);
  recommend({id:e.id,name:e.name,category:'Stamp',unit,next:value(level+1)-value(level),projected:value(level+10)-value(level),
   cost,material:curve.material,estimatedCost:cost!==undefined,affordable:owned===undefined?undefined:owned>=cost!,
   note:level?'Next level · base material cost excludes discounts and coins':'Unlock and upgrade · projection assumes 10 levels'});
 }
 for(const tab of catalog.resourceFund)for(const u of tab.upgrades){
  if(!matches(u.effect))continue;
  const unit:BonusUnit=u.effect.includes('}x')?'multiplier':u.effect.includes('{%')?'percent':'flat';
  const owned=!!p.collections?.resourceFund[u.id];
  if(owned)add(u.id,u.name,'Resource Fund',u.bonus,unit);
  else{
   const amount=stored('',u.material);
   recommend({id:'fund-'+u.id,name:u.name,category:'Resource Fund',unit,next:u.bonus,projected:u.bonus,
    cost:u.cost,material:u.material,affordable:amount===undefined?undefined:amount>=u.cost,
    note:'One purchase · check unlock requirements in game'});
  }
 }
 for(const v of alchemy.vials){
  if(!matches(v.description))continue;
  const m=v.description.match(/\{([\d.]+) per level\}%/i);
  if(!m)continue;
  const per=Number(m[1]),level=p.systems?.vials[v.id]||0;
  add(v.id,v.name,'Vial',per*level,'percent',level>0,'Account vial level '+level);
  recommend({id:v.id,name:v.name,category:'Vial',unit:'percent',next:per,projected:per*10,note:'Next level · vial attempts and cost vary'});
 }
 for(const b of alchemy.bubbles){
  if(!matches(b.description))continue;
  const level=p.systems?.bubbles[b.id]||0;
  const linear=b.description.match(/\{([\d.]+) \+ ([\d.]+) per level\}%/i);
  const decay=b.description.match(/\{([\d.]+) × level ÷ \(([\d.]+) \+ level\)\}%/i);
  if(!linear&&!decay)continue;
  const value=(l:number)=>l<=0?0:linear?Number(linear[1])+Number(linear[2])*l:
   Number(decay![1])*l/(Number(decay![2])+l);
  const sheepieOwned=(p.collections?.pets?.['4']||0)>0;
  const active=sheepieOwned||!!state.activeBubbles[c.id]?.[b.id];
  add(b.id,b.name,'Alchemy bubble',value(level),'percent',active,sheepieOwned?'Counted active by the owned Sheepie pet.':'Enable if equipped or made passive for this character.');
  const next=value(level+1)-value(level);
  recommend({id:b.id,name:b.name,category:'Alchemy bubble',unit:'percent',next,projected:value(level+10)-value(level),
   note:sheepieOwned?'Active via Sheepie':active?'Active on selected character':'Requires activation on selected character'});
 }
 const loadouts=c.cardLoadouts||[];
 const selected=loadouts[Math.min(state.cardLoadouts[c.id]||0,Math.max(0,loadouts.length-1))];
 const cardIds=new Set(selected?.cardIds.filter(Boolean)||[]);
 for(const e of snapshot.entries){
  const bonus=e.facts?.bonus||'';
  if(e.kind!=='card'||!matches(bonus))continue;
  const tier=bonus.match(/\{([\d.]+) per tier\}%/i);
  if(!tier)continue;
  const rank=p.levels[e.id]||0,per=Number(tier[1]),equipped=cardIds.has(e.id);
  if(equipped&&rank>0)add('card-'+e.id,e.name,'Equipped card',per*rank,'percent',true,'Selected card loadout · rank '+rank);
  if(equipped&&rank>0&&rank<(e.facts?.values?.length||0)){
   recommend({id:'card-'+e.id,name:e.name,category:'Card',unit:'percent',next:per,projected:per*Math.min(10,(e.facts?.values?.length||0)-rank),
    note:'Next card tier · drop requirements vary'});
  }
 }
 const gearIndex=gear as Record<string,typeof gear[keyof typeof gear]>;
 const equipment=[...(c.equipment?.armor||[]),...(c.equipment?.tools||[])];
 const normalize=(n:string)=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
 const toolboxGearIndex=new Map(toolboxGearEfficiency.items.map(item=>[normalize(item.name),item]));
 const gearBonuses=(name:string)=>{
  const local=gearIndex[normalize(name)]?.bonuses||[];
  const remote=(toolboxGearIndex.get(normalize(name))?.bonuses||{}) as Record<string,number>;
  const merged=new Map<string,number>();
  for(const bonus of local)merged.set(bonus.label,bonus.value);
  for(const [label,value] of Object.entries(remote))merged.set(label,Math.max(merged.get(label)||0,value));
  return [...merged.entries()];
 };
 const specificLabel=s==='Mining'?'%_MINING_EFFICINCY':s==='Choppin'?'%_CHOP_EFFICIENCY':undefined;
 for(const [slot,name] of equipment.entries()){
  if(!name)continue;
  const bonuses=gearBonuses(name);
  const amount=bonuses.filter(([label])=>label==='%_SKILL_EFFICIENCY'||label===specificLabel).reduce((n,[,value])=>n+value,0);
  if(amount>0)add('gear-'+slot,name,'Equipment',amount,'percent',true,'Equipped item bonus · '+bonuses.filter(([label])=>label==='%_SKILL_EFFICIENCY'||label===specificLabel).map(([label,value])=>label.replace('%_','').replaceAll('_',' ').toLowerCase()+' +'+value+'%').join(' · '));
 }
 if(s==='Mining'){
  const sumLabel=(label:string)=>equipment.filter(Boolean).reduce((total,name)=>total+(gearBonuses(name).find(([key])=>key===label)?.[1]||0),0);
  const miningEfficiency=sumLabel('%_MINING_EFFICINCY');
  const miningMulti=sumLabel('%_MINING_EFF_MULTI');
  const extraMining=sumLabel('%_EXTRA_MINING_EFF');
  const gearNames=(label:string)=>equipment.filter(Boolean).flatMap(name=>{
   const value=gearBonuses(name).find(([key])=>key===label)?.[1]||0;
   return value>0?[name+' +'+value+'%']:[];
  });
  add('gear-mining-efficiency','Mining efficiency from gear','Equipment',miningEfficiency,'percent',true,
   gearNames('%_MINING_EFFICINCY').join(' · ')||'No equipped item has a direct mining efficiency bonus in the Toolbox item data. Main stat and pickaxe power still affect base mining efficiency.');
  add('gear-mining-multi','Gear (Mining Eff multi)','Mining multiplier',miningMulti,'multiplier',true,
   gearNames('%_MINING_EFF_MULTI').join(' · ')||'No equipped item has a Mining Eff multi bonus in the Toolbox item data.');
  add('gear-mining-extra','Gear (Extra Mining Eff)','Mining multiplier',extraMining,'multiplier',true,
   gearNames('%_EXTRA_MINING_EFF').join(' · ')||'No equipped item has an Extra Mining Eff bonus in the Toolbox item data.');
 }
 // Hunter family bonus, before The Family Guy and other character-specific modifiers.
 const hunterClasses=['Hunter','Beast Master'];
 const hunters=p.characters.filter(x=>hunterClasses.includes(x.className));
 const hunter=hunters.reduce<Character|undefined>((best,x)=>!best||x.combat>best.combat?x:best,undefined);
 if(hunter){
  const family=(level:number)=>{const n=Math.max(0,level-29);return 30*n/(100+n);};
  add('hunter-family','Hunter family','Family bonus',family(hunter.combat),'percent',true,'Unbuffed estimate from '+hunter.name);
  recommend({id:'hunter-family',name:'Hunter family bonus',category:'Family bonus',unit:'percent',
   next:family(hunter.combat+1)-family(hunter.combat),projected:family(hunter.combat+10)-family(hunter.combat),
   note:'Level '+hunter.name+' · unbuffed estimate'});
 }
 for(const item of state.sources[c.id]?.[s]||[])add(item.id,item.name,'Manual source',item.amount,item.unit);
 // A partial core estimate uses only known values. The full game calculation has many additional modifiers.
 const statName=s==='Choppin'||s==='Worship'?'Wisdom':s==='Catching'||s==='Trapping'?'Agility':'Strength';
 const toolSlot:Partial<Record<GatherSkill,number>>={Mining:0,Choppin:1,Fishing:2,Catching:3,Trapping:4,Worship:5};
 const slot=toolSlot[s],toolName=slot===undefined?'':c.equipment?.tools[slot]||'';
 const tool=gearIndex[normalize(toolName)];
 const toolPower=tool&&slot!==undefined?((s==='Fishing'||s==='Catching'?3:4)+2*tool.power):undefined;
 const stat=c.statValues?.[statName],power=state.powers[c.id]?.[s]??toolPower,level=skillLevel(c,s);
 let estimated:number|undefined;
 if(stat!==undefined&&power!==undefined&&s!=='Spelunking'){
  const active=sources.filter(x=>x.active&&x.category!=='Manual source');
  const flat=active.filter(x=>x.unit==='flat').reduce((a,x)=>a+x.amount,0);
  const groups=new Map<string,number>();
  for(const x of active.filter(x=>x.unit!=='flat')){
   const group=x.unit==='multiplier'?x.id:x.category==='Family bonus'||x.category==='Equipment'?'all-skill':
    x.category==='Resource Fund'?'fund-percent':x.category;
   groups.set(group,(groups.get(group)||0)+x.amount);
  }
  const multiplier=[...groups.values()].reduce((n,v)=>n*(1+v/100),1);
  const base=s==='Mining'?12:s==='Choppin'?8:s==='Trapping'||s==='Worship'?10:0;
  const adjusted=stat+(s==='Choppin'?2:s==='Mining'||s==='Trapping'||s==='Worship'?1:0);
  estimated=base+(Math.pow(power,1.3)+Math.pow(adjusted,.6)+flat)*(1+level/(s==='Trapping'?100:200))*
   (1+Math.pow(stat/100,.35))*(1+power/100)*multiplier;
 }
 const current=toolboxBreakdownTotal(state,c.id,s)??state.efficiencies[c.id]?.[s];
 // Normalize different bonus units against their known group. This is a comparison estimate.
 for(const r of recommendations){
  const group=sources.filter(x=>x.active&&x.unit===r.unit).reduce((a,x)=>a+x.amount,0);
  const denom=r.unit==='flat'?Math.max(1,group):100+group;
  r.gain=(current??0)*r.next/denom;
 }
 return {sources,recommendations,current,estimated,core:estimated===undefined||stat===undefined||power===undefined?undefined:{statName,stat,power,level}};
}
export type GatherSort='value'|'overall'|'gains'|'cheap'|'difficulty';
export function sortRecommendations(items:Recommendation[],sort:GatherSort){
 const rank=(r:Recommendation)=>r.difficulty?.rank??3;
 const value=(r:Recommendation)=>{
  const effort=r.difficulty?.effort;
  return r.cost!==undefined&&r.cost>0&&effort!==undefined&&Number.isFinite(effort)?r.gain/(r.cost*effort):-Infinity;
 };
 const score=(r:Recommendation)=>sort==='value'?value(r):sort==='overall'?r.projected:r.gain;
 return [...items].sort((a,b)=>{
  if(sort==='cheap'||sort==='difficulty'||sort==='value'){
   if(sort==='value'){
    const availability=(r:Recommendation)=>rank(r)<=2?0:rank(r)===3?1:2;
    return availability(a)-availability(b)||(value(b)-value(a)||0)||b.gain-a.gain||a.name.localeCompare(b.name);
   }
   const byRank=rank(a)-rank(b);
   if(byRank)return byRank;
   if(sort==='difficulty')return ((a.difficulty?.effort??Infinity)-(b.difficulty?.effort??Infinity)||0)||
    ((a.cost??Infinity)-(b.cost??Infinity)||0)||a.name.localeCompare(b.name);
   return ((a.cost??Infinity)-(b.cost??Infinity)||0)||b.gain-a.gain||a.name.localeCompare(b.name);
  }
  return score(b)-score(a)||a.name.localeCompare(b.name);
 });
}
export type GatherState=GatheringProgress;
export function toolboxBreakdownTotal(state:GatheringProgress,characterId:string,skill:GatherSkill):number|undefined{
 const breakdown=state.breakdowns[characterId]?.[skill];
 if(breakdown?.base===undefined)return undefined;
 return breakdown.base*breakdown.multipliers.reduce((value,factor)=>value*factor.value,1);
}
