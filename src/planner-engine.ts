import gamesData from './data/minigames.json';
import type { MiniGame, Planner, Progress, Entry, Goal } from './schema';
export type MiniDefinition={id:string;name:string;source:string;unlockSource?:string;upgrades:{id:string;name:string;effect:string;formula:string;group:string;unlock:number|null;unlockMega?:number;max:number|null}[]};
export type Upgrade=MiniDefinition['upgrades'][number];
export const games:MiniDefinition[]=gamesData;
export const defaultPlanner=():Planner=>({focus:'Balanced',includeResets:false,hidden:[],games:{},goals:[]});
export const defaultGame=():MiniGame=>({tracked:true,currency:0,runTotal:0,rate:0,discount:0,secondaryCurrency:0,secondaryRate:0,resets:0,mega:0,upgrades:{}});
export function upgradeState(game:MiniGame,def:MiniDefinition,u:Upgrade){
 return game.upgrades[u.id] || {level:0,unlocked: u===def.upgrades[0] ? true : undefined};
}
// The wiki's cost expressions use L, arithmetic, parentheses and pow.
export function evaluateCost(formula:string,level:number):number|null {
 try {
  const tokens=formula.match(/\d*\.?\d+(?:e[+-]?\d+)?|[A-Za-z]+|[()+*/,\-]/gi)||[];
  if(tokens.join('').toLowerCase()!==formula.replace(/\s/g,'').toLowerCase())return null;
  let i=0;
  const take=(t:string)=>{if(tokens[i]!==t)throw Error('Unexpected token');i++;};
  function atom():number{
   const t=tokens[i++];
   if(t==='-')return -atom();
   if(t==='('){const n=sum();take(')');return n;}
   if(t==='L')return level;
   if(t==='pow'){take('(');const a=sum();take(',');const b=sum();take(')');return Math.pow(a,b);}
   const n=Number(t);if(!Number.isFinite(n))throw Error('Invalid number');return n;
  }
  function product():number{let n=atom();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++];const b=atom();n=op==='*'?n*b:n/b;}return n;}
  function sum():number{let n=product();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++];const b=product();n=op==='+'?n+b:n-b;}return n;}
  const value=sum();
  return i===tokens.length&&Number.isFinite(value)&&value>=0?value:null;
 }catch{return null;}
}
export function unlocked(game:MiniGame,def:MiniDefinition,u:Upgrade){
 const s=upgradeState(game,def,u);
 if(s.level>0)return true;
 if(s.unlocked!==undefined)return s.unlocked;
 if(def.id==='bubba')return def.upgrades.indexOf(u)<=(game.visibleThrough??0);
 if(u.unlockMega!==undefined)return game.mega>=u.unlockMega;
 return u.unlock!==null ? game.runTotal>=u.unlock : false;
}
export function gameActivities(def:MiniDefinition,game:MiniGame):{id:string;title:string;note:string}[]{
 const has=(name:string)=>{const u=def.upgrades.find(x=>x.name.toLowerCase()===name.toLowerCase());return !!u&&upgradeState(game,def,u).level>0;};
 if(def.id==='orion')return has('Shiny Feathers')?[{id:'shiny',title:'Collect shiny feathers',note:'Check the shiny meter and collect when ready.'}]:[];
 if(def.id==='poppy')return [
  ...(has('Shiny Lure')?[{id:'shiny',title:'Catch a shiny fish',note:'Check the shiny meter before collecting.'}]:[]),
  ...(game.mega>0?[{id:'tar',title:'Review the Tar Pit',note:'Spend tar fish on unlocked upgrades and check the next megafish.'}]:[])
 ];
 return [
  ...(has('Happi Boi')?[{id:'pat',title:'Pat Bubba',note:'Use available pats to raise happiness.'}]:[]),
  ...(has('Dice Roll')?[{id:'dice',title:'Review dice rolls',note:'Upgrades can reroll dice. Check the current roll and available dice upgrades.'}]:[]),
  ...(has('Smoker')?[{id:'smoke',title:'Check the Smoker',note:'Review the elapsed time and collect smoked meat when ready.'}]:[]),
  ...(has('Fun Gifts')?[{id:'gift',title:'Review gifts',note:'Choose and use available gifts in the game.'}]:[]),
  ...(has('Charisma')?[{id:'charisma',title:'Review Charisma Chart',note:'Check available attribute upgrades.'}]:[])
 ];
}
export function gameGuidance(def:MiniDefinition,game:MiniGame):string[]{
 const has=(name:string)=>{const u=def.upgrades.find(x=>x.name.toLowerCase()===name.toLowerCase());return !!u&&upgradeState(game,def,u).level>0;};
 if(def.id==='orion')return [
  has('Feather Generation')?'Compare generation and multiplier prices as you build feathers.':'Start with Feather Generation and record its level after buying it.',
  ...(has('Feather Cheapener')?[ 'Cheapener reduces future costs. Compare it with production upgrades as prices rise.' ]:[]),
  ...(game.runTotal>=1000?['Bonuses of Orion gives account-wide bonuses. Compare its price with the next restart or mega reset.']:[]),
  ...(game.mega>0?['Review your unlocked megafeathers before deciding on another reset.']:[])
 ];
 if(def.id==='poppy')return [
  has('Tasty Fishbait')?'Compare catch size and reeling speed as your fish rate grows.':'Start with Tasty Fishbait to generate fish.',
  ...(game.runTotal>=30000?['Bonuses from Poppy improves account-wide stats. Consider it when pursuing permanent bonuses.']:[]),
  ...(has('Fisheroo Reset')?['Review your Fisheroo bonus allocation after a reset. Your current run may change.']:[]),
  ...(game.mega>0?['Use the Tar Pit to improve fish production and reduce costs as its upgrades unlock.']:[])
 ];
 return [
  has('1st Slice')?'Compare slice production, meat multipliers and discounts using your current levels.':'Start with 1st Slice to produce meat.',
  ...(has('Happi Boi')?['Use available pats for happiness. Record them in Activity checks.']:[]),
  ...(has('Charisma')?['Review the Charisma Chart as its attributes level up.']:[]),
  ...(has('Smoker')?['Smoker rewards waiting. Check the in-game timer before collecting.']:[]),
  'Bubba has no small reset. Megaflesh resets the activity for a permanent bonus.'
 ];
}
export function upgradeCost(game:MiniGame,def:MiniDefinition,u:Upgrade):number|null{
 const s=upgradeState(game,def,u);
 if(s.nextCost!==undefined)return s.nextCost;
 const raw=evaluateCost(u.formula,s.level);
 return raw===null?null:raw*(1-game.discount/100);
}
export type Role='Production'|'Discount'|'Permanent bonus'|'Reset'|'Utility';
export function roleFor(name:string):Role{
 const n=name.toLowerCase();
 if(['feather restart','the great mega reset','fisheroo reset','greatest catch','megaflesh'].includes(n))return 'Reset';
 if(/bonuses of orion|bonuses from poppy|bubba boon/.test(n))return 'Permanent bonus';
 if(/cheapener|discount|bargain|cost saver|perma sale|reductions/.test(n))return 'Discount';
 if(/generation|multiplier|production|shiny feathers|fishbait|reeling|lure|worm|fishing buddy|quickness|multihook|slice|happi boi|meat|buyer grin|dice|frenzy|tarbait|king worm/.test(n))return 'Production';
 return 'Utility';
}
function productionGain(def:MiniDefinition,game:MiniGame,u:Upgrade):number|null {
 const level=(name:string)=>{const item=def.upgrades.find(x=>x.name.toLowerCase()===name.toLowerCase());return item?upgradeState(game,def,item).level:0;};
 const n=u.name.toLowerCase();
 if(def.id==='orion'){
  const base=level('Feather Generation')+5*level('Super Feather Production');
  if(n==='feather generation')return base>0?1/base:null;
  if(n==='super feather production')return base>0?5/base:null;
  if(n==='feather multiplier')return .05/(1+.05*level(u.name));
 }
 if(def.id==='poppy'&&u.group==='main'){
  const base=10*level('Tasty Fishbait')+50*level('Juicy Worm')+200*level('Multihook Fishing');
  if(n==='tasty fishbait')return base>0?10/base:null;
  if(n==='juicy worm')return base>0?50/base:null;
  if(n==='multihook fishing')return base>0?200/base:null;
  if(n==='quick reeling')return .05/(1+.05*level(u.name));
 }
 if(def.id==='bubba'){
  const base=level('1st Slice')+6*level('2nd Slice')+50*level('3rd Slice');
  if(n==='1st slice')return base>0?1/base:null;
  if(n==='2nd slice')return base>0?6/base:null;
  if(n==='3rd slice')return base>0?50/base:null;
  const bonus=({ 'good meat':.02,'great meat':.08,'best meat':.25 } as Record<string,number>)[n];
  if(bonus)return bonus/(1+.02*level('Good Meat')+.08*level('Great Meat')+.25*level('Best Meat'));
 }
 return null;
}
export type Advice={upgrade:Upgrade;role:Role;cost:number;affordable:boolean;eta:number;currency:number;reason:string;gain:number|null;payback:number|null};
export function gameAdvice(def:MiniDefinition,game:MiniGame,planner:Pick<Planner,'focus'|'includeResets'>):Advice[]{
 const priorities:Record<Role,number>=planner.focus==='Permanent bonuses'
  ? {'Permanent bonus':5,Discount:4,Production:3,Utility:2,Reset:1}
  : {Discount:5,Production:4,'Permanent bonus':3,Utility:2,Reset:1};
 return def.upgrades.flatMap(u=>{
  const state=upgradeState(game,def,u),role=roleFor(u.name);
  if(!unlocked(game,def,u)||(u.max!==null&&u.max!==999&&state.level>=u.max)||(role==='Reset'&&!planner.includeResets))return [];
  const cost=upgradeCost(game,def,u);
  if(cost===null)return [];
  const currency=u.group==='secondary'?game.secondaryCurrency:game.currency;
  const rate=u.group==='secondary'?game.secondaryRate:game.rate;
  const affordable=currency>=cost;
  const eta=affordable?0:rate>0?(cost-currency)/rate:Infinity;
  const reason:Record<Role,string>={
   Production:'Improves production or a production mechanic.',
   Discount:'Reduces future upgrade costs.',
   'Permanent bonus':'Improves a bonus outside this activity.',
   Reset:'Resets progress in this activity. Review what is retained before using it.',
   Utility:'Unlocks or improves a supporting mechanic.'
  };
  const gain=productionGain(def,game,u);
  const payback=gain!==null&&rate>0?cost/(rate*gain):null;
  const explanation=reason[role]+(gain!==null?' Estimated base production gain: '+(gain*100).toFixed(1)+'%.':'');
  return [{upgrade:u,role,cost,affordable,eta,currency,reason:explanation,gain,payback}];
 }).sort((a,b)=>Number(b.affordable)-Number(a.affordable)||
  (a.affordable&&b.affordable?priorities[b.role]-priorities[a.role]||
   (a.role==='Production'&&b.role==='Production'?a.cost/(a.gain||.000001)-b.cost/(b.gain||.000001):a.cost-b.cost)
   :a.eta-b.eta||priorities[b.role]-priorities[a.role]));
}
export type Destination='Characters'|'Stamps'|'Statues'|'Cards'|'Mini-games'|'Systems';
export type Task={id:string;title:string;reason:string;destination:Destination;entryId?:string;gameId?:string;priority:number;sourceWorld?:number;activity?:Activity};
function trackedCharacters(p:Progress){
 const demos:Record<string,{name:string;className:string;world:number;combat:number;map:string;skills:Record<string,number>}>={
  'demo-1':{name:'Aster',className:'Warrior',world:2,combat:68,map:'Yum Yum Desert',skills:{Mining:35,Chopping:12,Fishing:18}},
  'demo-2':{name:'Juniper',className:'Mage',world:2,combat:54,map:'World 2 town',skills:{Mining:12,Chopping:32,Fishing:10}},
  'demo-3':{name:'Pip',className:'Archer',world:1,combat:39,map:'Blunder Hills',skills:{Mining:16,Chopping:14,Fishing:22}}
 };
 return p.characters.filter(c=>{
  const d=demos[c.id];
  return !d||c.notes!=='Sample character'||c.name!==d.name||c.className!==d.className||c.world!==d.world||
   c.combat!==d.combat||c.map!==d.map||JSON.stringify(c.skills)!==JSON.stringify(d.skills);
 });
}
export function highestWorld(p:Progress){
 const milestones=Array.from({length:6},(_,i)=>i+2).filter(w=>p.milestones['Unlock World '+w]);
 return Math.max(0,...trackedCharacters(p).map(c=>c.world),...milestones);
}
type CollectionSource=NonNullable<Entry['locations']>[number];
export const activities=['Combat','Woodcutting','Mining','Catching','Fishing','Trapping','Worship','Smithing','Alchemy','Construction','Refinery','Cooking','Breeding','Laboratory','Sailing','Gaming','Divinity','Farming','Sneaking','Summoning','Spelunking','Quests','Shops','Dungeons','Other'] as const;
export type Activity=typeof activities[number];
export type CollectionFilters={world:number;activity:Activity|'All';kind:'All'|'stamp'|'card'|'statue';includeSpecial:boolean};
export function sourceActivity(label:string):Activity{
 if(/^Defeating /i.test(label))return 'Combat';
 if(/^Chopping /i.test(label))return 'Woodcutting';
 if(/^Quest from /i.test(label))return 'Quests';
 if(/^Buy at /i.test(label))return 'Shops';
 if(/^Dungeon:/i.test(label))return 'Dungeons';
 const skill=activities.find(a=>!['Combat','Woodcutting','Quests','Shops','Dungeons','Other'].includes(a)&&
  (label.toLowerCase()===a.toLowerCase()||label.toLowerCase().startsWith(a.toLowerCase()+' ')));
 return skill||'Other';
}
const difficultBoss=/^Defeating (?:(?:Chaotic|Radiant|Gilded|Blighted|Blitzkrieg|Sacrilegious|Sovereign) )?(?:Amarok|Efaunt|Chizoar|Massive Troll|Troll|Kattlekruk|Emperor|Baba Yaga|Dr Defecaus|Biggie Hours|King Doot|Dilapidated Slush|Mutated Mush|Domeo Magmus|Demented Spiritlord|Verminous)$/i;
function sourceRank(s:CollectionSource){
 if(/^Buy at /i.test(s.label))return 0;
 if(/^(Mining|Chopping|Fishing|Catching|Trapping|Worship|Defeating) /i.test(s.label))return /^Defeating Crystal /i.test(s.label)?4:1;
 if(/^Quest from /i.test(s.label))return 2;
 return 3;
}
export function accessibleSources(e:Entry,world:number):CollectionSource[]{
 return (e.locations||[]).filter(s=>s.world>0&&s.world<=world&&!difficultBoss.test(s.label)&&
  !/^(Dungeon:|Spelunking |Island Expeditions|Arcade \()/i.test(s.label))
  .sort((a,b)=>sourceRank(a)-sourceRank(b)||b.world-a.world);
}
function sourceHint(e:Entry,s:CollectionSource){
 const npc=s.label.match(/^Quest from (.+)$/i)?.[1];
 const quest=npc?e.sources.flatMap(x=>x.label.split(/,\s*/)).find(x=>x.startsWith(npc+' — ')):undefined;
 const note=/^Defeating Crystal /i.test(s.label)?' Crystal monsters are rare.'
  :/^Quest from /i.test(s.label)?' Check the quest prerequisites.':'';
 return (quest?'Quest from '+quest:s.label)+' (World '+s.world+').'+note;
}
export function filteredCollections(p:Progress,entries:Entry[],filters:CollectionFilters):Task[]{
 const highest=Math.min(highestWorld(p),7);
 const hidden=new Set(p.planner?.hidden||[]);
 const tasks:Task[]=[];
 for(const e of entries){
  if(!['stamp','card','statue'].includes(e.kind)||(filters.kind!=='All'&&e.kind!==filters.kind)||
   (p.levels[e.id]||0)>0||hidden.has('collect-'+e.id))continue;
  const matches=(e.locations||[]).filter(s=>{
   if(s.world<1||s.world>highest||(filters.world>0&&s.world!==filters.world))return false;
   if(filters.activity!=='All'&&sourceActivity(s.label)!==filters.activity)return false;
   if(!filters.includeSpecial&&(difficultBoss.test(s.label)||/^(Dungeon:|Island Expeditions|Arcade \()/i.test(s.label)))return false;
   return true;
  }).sort((a,b)=>b.world-a.world||sourceRank(a)-sourceRank(b));
  const source=matches[0];if(!source)continue;
  const activity=sourceActivity(source.label);
  const special=difficultBoss.test(source.label)||activity==='Dungeons'||/^(Island Expeditions|Arcade \()/i.test(source.label);
  tasks.push({id:'collect-'+e.id,title:'Get '+e.name,
   reason:sourceHint(e,source)+(special?' Check the activity unlock requirements.':'')+' Your tracker shows it as missing.',
   destination:e.kind==='stamp'?'Stamps':e.kind==='card'?'Cards':'Statues',entryId:e.id,
   sourceWorld:source.world,activity,priority:source.world*10-sourceRank(source)-(special?5:0)});
 }
 return tasks.sort((a,b)=>b.priority-a.priority||a.title.localeCompare(b.title));
}
function collectionTasks(p:Progress,entries:Entry[],world:number):Task[]{
 const hidden=new Set(p.planner?.hidden||[]);
 const tasks:Task[]=[];
 for(const kind of ['stamp','card'] as const){
  const byWorld=new Map<number,{entry:Entry;source:CollectionSource}[]>();
  for(const e of entries){
   if(e.kind!==kind||(p.levels[e.id]||0)>0||hidden.has('collect-'+e.id))continue;
   const source=accessibleSources(e,world)[0];if(!source)continue;
   const list=byWorld.get(source.world)||[];list.push({entry:e,source});byWorld.set(source.world,list);
  }
  const useful=(e:Entry)=>/drop rate|drop chance|class exp|damage|accuracy|efficiency|afk gains/i.test(e.facts?.bonus||e.description)?0:1;
  for(const list of byWorld.values())list.sort((a,b)=>sourceRank(a.source)-sourceRank(b.source)||useful(a.entry)-useful(b.entry)||a.entry.name.localeCompare(b.entry.name));
  let count=0;
  while(count<6){
   let added=false;
   for(let w=world;w>=1&&count<6;w--){
    const next=byWorld.get(w)?.shift();if(!next)continue;
    const {entry:e,source}=next;
    tasks.push({id:'collect-'+e.id,title:'Get '+e.name,reason:sourceHint(e,source)+' Your tracker shows it as missing.',
     destination:kind==='stamp'?'Stamps':'Cards',entryId:e.id,priority:95-count*2-(kind==='card'?1:0)});
    count++;added=true;
   }
   if(!added)break;
  }
 }
 return tasks;
}
export function goalProgress(goal:Goal,p:Progress,entries:Entry[]):{label:string;current:number;destination:Destination;entryId?:string}{
 if(goal.kind==='world')return {label:'Reach World '+goal.target,current:Math.max(0,...trackedCharacters(p).map(c=>c.world)),destination:'Characters'};
 if(goal.kind==='combat'||goal.kind==='skill'){
  const c=p.characters.find(x=>x.id===goal.targetId);
  return {label:(c?.name||'Character')+' · '+(goal.kind==='combat'?'Combat':goal.skill||'Skill')+' '+goal.target,
   current:goal.kind==='combat'?(c?.combat||0):(c?.skills[goal.skill||'']||0),destination:'Characters'};
 }
 const e=entries.find(x=>x.id===goal.targetId&&x.kind===goal.kind);
 const destination=goal.kind==='stamp'?'Stamps':goal.kind==='statue'?'Statues':'Cards';
 const target=goal.kind==='card'?(goal.target===1?'Base':(goal.target-1)+' stars'):'level '+goal.target;
 return {label:(e?.name||'Unknown entry')+' · '+target,current:p.levels[goal.targetId]||0,destination,...(e?{entryId:e.id}:{})};
}
export function accountTasks(p:Progress,entries:Entry[]):Task[]{
 const plan=p.planner||defaultPlanner(),tasks:Task[]=[];
 const chars=trackedCharacters(p);
 const highest=highestWorld(p);
 for(const goal of plan.goals){
  if(goal.kind==='world'&&goal.target>highest)continue;
  if(['stamp','statue','card'].includes(goal.kind)){
   const e=entries.find(x=>x.id===goal.targetId&&x.kind===goal.kind);
   if(!e||!(e.locations||[]).some(s=>s.world<=highest))continue;
  }
  const g=goalProgress(goal,p,entries);
  if(g.current<goal.target)tasks.push({id:'goal-'+goal.id,title:g.label,reason:'Personal goal · '+g.current+' / '+goal.target+' recorded.',
   destination:g.destination,entryId:g.entryId,priority:110});
 }
 if(!chars.length)tasks.push({id:'roster',title:'Set up your character roster',reason:'Add your real characters and their world and skill levels to personalize suggestions.',destination:'Characters',priority:100});
 tasks.push(...collectionTasks(p,entries,Math.min(highest,7)));
 for(const def of games){
  const requiredWorld:Record<string,number>={orion:1,poppy:2,bubba:3};
  if(highest<(requiredWorld[def.id]||1))continue;
  const g=plan.games[def.id];if(!g?.tracked)continue;
  const next=gameAdvice(def,g,plan)[0];if(!next)continue;
  tasks.push({id:'game-'+def.id+'-'+next.upgrade.id,title:def.name+': '+next.upgrade.name,
   reason:next.affordable?'Your recorded balance covers the estimated next cost. '+next.reason:'Next candidate costs '+compact(next.cost)+'. '+next.reason,
   destination:'Mini-games',gameId:def.id,priority:next.affordable?45:35});
 }
 return tasks.filter(t=>!plan.hidden.includes(t.id)).sort((a,b)=>b.priority-a.priority);
}
export function compact(n:number){return Number.isFinite(n)?new Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:2}).format(n):'—';}
export function duration(seconds:number){
 if(!Number.isFinite(seconds))return 'Rate needed';
 if(seconds<=0)return 'Now';
 if(seconds<60)return Math.ceil(seconds)+' sec';
 if(seconds<3600)return Math.ceil(seconds/60)+' min';
 if(seconds<86400)return (seconds/3600).toFixed(1)+' hr';
 return (seconds/86400).toFixed(1)+' days';
}
