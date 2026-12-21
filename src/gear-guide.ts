import plans from './data/gear-plans.json';
import items from './data/gear-items.json';
import catalog from './data/planning-catalog.json';

export { plans as gearPlans };
export type GearGoal='Combat'|'Mining'|'Chopping'|'Fishing'|'Catching';
export type GearItem=typeof items[keyof typeof items];
export type GearContext={world:number;combat:number;skill:number;className:string};
export const gearGoals:GearGoal[]=['Combat','Mining','Chopping','Fishing','Catching'];
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const lookup=items as Record<string,GearItem>;
const item=(name:string)=>lookup[norm(name)];
const families:Record<string,string[]>={
 Warrior:['Warrior','Barbarian','Blood Berserker','Death Bringer','Squire','Divine Knight','Royal Guardian'],
 Archer:['Archer','Bowman','Siege Breaker','Hunter','Beast Master','Wind Walker'],
 Mage:['Mage','Wizard','Elemental Sorcerer','Shaman','Bubonic Conjuror','Arcane Cultist'],
 Beginner:['Beginner','Journeyman','Maestro','Voidwalker']
};
export function gearFamily(name:string){return Object.keys(families).find(f=>families[f].some(c=>norm(c)===norm(name)))||'Beginner';}
function fits(i:GearItem,c:GearContext){return i.class==='ALL'||i.class===gearFamily(c.className).toUpperCase();}
function choose(list:(number|string)[][],c:GearContext,level:number){
 return list.filter(([w,n])=>Number(w)<=c.world&&!!item(String(n))&&item(String(n)).level<=level&&fits(item(String(n)),c))
  .map(([,n])=>item(String(n))).at(-1);
}
export function recommendGear(c:GearContext,goal:GearGoal){
 const stage=[...plans.stages].reverse().find(s=>s.world<=c.world&&s.combat<=c.combat);
 const set=catalog.sets.find(s=>s.id===stage?.set);
 const base=(set?.armor||plans.starter).map(item).filter((i):i is GearItem=>!!i&&['HELMET','SHIRT','PANTS','SHOES'].includes(i.type)&&fits(i,c)&&i.level<=c.combat);
 const armor=new Map(base.map(i=>[i.type,i]));
 const skill=goal==='Combat'?undefined:plans.skills[goal];
 const nextTool=skill?.tools.find(([w,n])=>{const i=item(String(n));return i&&fits(i,c)&&(Number(w)>c.world||i.level>c.skill);});
 if(skill)for(const [w,n] of skill.pieces){
  const i=item(String(n));if(i&&Number(w)<=c.world&&i.level<=c.combat&&fits(i,c))armor.set(i.type,i);
 }
 const slots:{slot:string;item:GearItem;reason:string}[]=[];
 for(const [type,label] of [['HELMET','Helmet'],['SHIRT','Chest'],['PANTS','Legs'],['SHOES','Boots']]){
  const i=armor.get(type);if(i)slots.push({slot:label,item:i,reason:skill?.pieces.some(([,n])=>norm(String(n))===norm(i.name))?'Skill efficiency':'Combat armour'});
 }
 if(goal==='Combat'){
  const weapon=choose(plans.combatWeapons[gearFamily(c.className) as keyof typeof plans.combatWeapons],c,c.combat);
  if(weapon)slots.push({slot:'Class weapon',item:weapon,reason:'Class and level matched'});
 }else if(skill){
  const tool=choose(skill.tools,c,c.skill);
  if(tool)slots.push({slot:'Skill tool',item:tool,reason:'Skill level matched'});
  const ring=choose(plans.rings.slice(0,2),c,c.combat);
  if(ring)slots.push({slot:'Ring ×2',item:ring,reason:'Skill efficiency'});
  const pendants=goal==='Fishing'?plans.pendants:plans.pendants.slice(2);
  const pendant=choose(pendants,c,c.combat);
  if(pendant)slots.push({slot:'Pendant',item:pendant,reason:'Optional skill bonus'});
 }
 return {stage,set,slots,skillStat:skill?.stat,nextTool:nextTool?{world:Number(nextTool[0]),item:item(String(nextTool[1]))}:undefined};
}
