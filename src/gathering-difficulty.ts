import { analyzeGathering, gatheringData, gatheringSkills, type GatherSkill, type GatheringDifficulty, type Recommendation } from './gathering-engine';
import type { Progress } from './schema';

const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
type ResourceMatch={skill:GatherSkill;first:number;full:number};
export function withGatheringDifficulty(items:Recommendation[],progress:Progress):Recommendation[]{
 const resources=new Map<string,ResourceMatch[]>();
 for(const skill of gatheringSkills)for(const row of gatheringData(skill).rows){
  const first=row.first??row.minimum,full=row.full??row.minimum;
  if(first===null||full===null)continue;
  const key=normalize(row.name),list=resources.get(key)||[];
  list.push({skill,first,full});resources.set(key,list);
 }
 const readings=new Map<GatherSkill,{name:string;value:number}[]>();
 const read=(skill:GatherSkill)=>{
  let values=readings.get(skill);
  if(!values){
   values=progress.characters.flatMap(c=>{
    const recorded=progress.gathering?.efficiencies[c.id]?.[skill];
    const value=recorded??analyzeGathering(progress,c,skill).current;
    return value===undefined?[]:[{name:c.name,value}];
   });
   readings.set(skill,values);
  }
  return values;
 };
 return items.map(item=>{
  const unknown:GatheringDifficulty={rank:3,label:item.cost===undefined?'Cost unknown':'Gathering difficulty unknown'};
  if(item.affordable===true)return {...item,difficulty:{rank:0,label:'Material in storage',effort:1}};
  const matches=item.material?resources.get(normalize(item.material))||[]:[];
  const candidates:GatheringDifficulty[]=[];
  for(const match of matches)for(const r of read(match.skill)){
   const {first,full}=match;
   const rank=r.value>=full?1:r.value>=first?2:4;
   const label=rank===1?(full===first?'Threshold met':'At 100% threshold'):rank===2?'Below 100% threshold':'Below minimum threshold';
   candidates.push({rank,label,skill:match.skill,character:r.name,current:r.value,threshold:rank===4?first:full,
    effort:rank===4?undefined:Math.max(1,full/Math.max(1,r.value))});
  }
  const best=candidates.sort((a,b)=>a.rank-b.rank||
   (a.rank===4?(b.current! / Math.max(1,b.threshold!))-(a.current! / Math.max(1,a.threshold!)):(a.effort??Infinity)-(b.effort??Infinity)))[0];
  return {...item,difficulty:best||unknown};
 });
}
