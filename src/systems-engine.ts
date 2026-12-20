import type { Character, Entry, Progress, SystemsProgress } from './schema';
import { highestWorld, sourceActivity } from './planner-engine';
import locations from './data/source-locations.json';

export type SystemEntry={id:string;name:string;category:string;description:string;sourceUrl:string;materials:string[];liquid?:string;score?:string;maxLevel?:number;cost?:string;image?:string};
export const emptySystems=():SystemsProgress=>({bubbles:{},vials:{},buildings:{},activeBuilding:'',constructionNotes:'',printerSlots:[]});
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const locationIndex:Record<string,{label:string;world:number}[]>=locations;
export function materialLocations(name:string,items:Entry[]):{label:string;world:number}[]{
 const item=items.find(e=>e.kind==='item'&&normalize(e.name)===normalize(name));
 return item?.locations?.length?item.locations:locationIndex[name.toLowerCase()]||[];
}
export type PrintSuggestion={item:string;reason:string;source:string;world:number;characterId:string;priority:number};
export function printSuggestions(progress:Progress,items:Entry[],bubbles:SystemEntry[],vials:SystemEntry[],buildings:SystemEntry[]):PrintSuggestion[]{
 const systems=progress.systems||emptySystems(), world=highestWorld(progress);
 if(world<3)return [];
 const wanted=new Map<string,{item:string;reason:string;priority:number}>();
 const add=(item:string,reason:string,priority:number)=>{
  const key=normalize(item);
  if(!key)return;
  const old=wanted.get(key);
  if(!old||priority>old.priority)wanted.set(key,{item,reason,priority});
 };
 for(const v of vials)for(const m of v.materials)add(m,(systems.vials[v.id]?'Upgrade ':'Unlock ')+v.name,systems.vials[v.id]?2:4);
 for(const b of bubbles)for(const m of b.materials)if(m!==b.liquid)add(m,(systems.bubbles[b.id]?'Upgrade ':'Unlock ')+b.name,systems.bubbles[b.id]?3:1);
 for(const b of buildings.filter(b=>b.id===systems.activeBuilding))for(const m of b.materials)add(m,'Build '+b.name,5);
 const printing=new Set((systems.printerGrid?Object.values(systems.printerGrid.rows).flatMap(r=>r.printing):systems.printerSlots.filter(s=>s.active)).map(s=>normalize(s.item)));
 const results:PrintSuggestion[]=[];
 for(const item of items){
  if(item.kind!=='item')continue;
  const goal=wanted.get(normalize(item.name));
  if(printing.has(normalize(item.name)))continue;
  const known=item.locations?.length?item.locations:locationIndex[item.name.toLowerCase()]||[];
  const loc=known.filter(l=>l.world<=world&&['Mining','Woodcutting','Catching','Fishing','Trapping','Combat','Worship'].includes(sourceActivity(l.label))).sort((a,b)=>a.world-b.world)[0];
  if(!loc)continue;
  const activity=sourceActivity(loc.label);
  const skill=activity==='Woodcutting'?'Chopping':activity;
  const best=[...progress.characters].sort((a,b)=>characterSkill(b,skill)-characterSkill(a,skill))[0];
  if(!goal&&(!best||characterSkill(best,skill)<1||activity==='Combat'||activity==='Worship'))continue;
  results.push({...(goal||{reason:'Gathering resource for future upgrades',priority:0}),item:item.name,source:loc.label,world:loc.world,characterId:best?.id||''});
 }
 return results.sort((a,b)=>b.priority-a.priority||a.world-b.world||a.item.localeCompare(b.item)).slice(0,30);
}
function characterSkill(c:Character,skill:string){return skill==='Combat'?c.combat:c.skills[skill]||0;}
