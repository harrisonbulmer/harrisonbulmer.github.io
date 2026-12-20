import { useState } from 'react';
import type { Entry, Goal, Planner, Progress } from './schema';
import { goalProgress } from './planner-engine';
import { NumberField } from './NumberField';
import { rankName } from './CardCollection';
export function GoalManager({progress,entries,plan,onPlanner}:{progress:Progress;entries:Entry[];plan:Planner;onPlanner:(p:Planner)=>void}){
 const [kind,setKind]=useState<Goal['kind']>('combat');
 const [targetId,setTargetId]=useState('');
 const [skill,setSkill]=useState('');
 const [target,setTarget]=useState(50);
 const characterKind=kind==='combat'||kind==='skill';
 const entryKind=kind==='stamp'||kind==='statue'||kind==='card';
 const options=characterKind?progress.characters.map(c=>({id:c.id,name:c.name})):entryKind?entries.filter(e=>e.kind===kind).map(e=>({id:e.id,name:e.name})):[];
 const max=kind==='card'?7:kind==='world'?20:undefined;
 const valid=Number.isInteger(target)&&target>0&&(!max||target<=max)&&(kind==='world'||options.some(o=>o.id===targetId))&&(kind!=='skill'||!!skill.trim());
 const add=()=>{if(!valid)return;const goal:Goal={id:globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random(),kind,targetId:kind==='world'?'':targetId,target,...(kind==='skill'?{skill:skill.trim()}:{})};
  onPlanner({...plan,goals:[...plan.goals,goal]});setTargetId('');setSkill('');};
 return <section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">YOUR PRIORITIES</div><h2>Personal goals</h2></div></div>
  {plan.goals.map(g=>{const info=goalProgress(g,progress,entries);return <div className="taskrow" key={g.id}>
   <div className="taskbody"><b>{info.label}</b><p>{info.current>=g.target?'Complete':g.kind==='card'?rankName(info.current)+' / '+rankName(g.target):info.current+' / '+g.target}</p>
    <div className="progressbar"><i style={{width:Math.min(100,info.current/g.target*100)+'%'}}/></div></div>
   <button className="textbutton" onClick={()=>onPlanner({...plan,goals:plan.goals.filter(x=>x.id!==g.id)})}>Remove</button></div>;})}
  <details className="extraform"><summary>Add a personal goal</summary><div className="calcfields">
   <label>Goal type<select value={kind} onChange={e=>{const k=e.target.value as Goal['kind'];setKind(k);setTargetId('');setSkill('');setTarget(k==='card'?1:k==='world'?2:50);}}>
    {([['combat','Character level'],['skill','Skill level'],['world','World reached'],['stamp','Stamp level'],['statue','Statue level'],['card','Card tier']] as const).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   {kind!=='world'&&<label>{characterKind?'Character':'Collection entry'}<select value={targetId} onChange={e=>setTargetId(e.target.value)}>
    <option value="">Choose…</option>{options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}
   {kind==='skill'&&<label>Skill name<input list="goal-skills" value={skill} onChange={e=>setSkill(e.target.value)}/><datalist id="goal-skills">{Object.keys(progress.characters.find(c=>c.id===targetId)?.skills||{}).map(s=><option key={s} value={s}/>)}</datalist></label>}
   {kind==='card'?<label>Target rank<select value={target} onChange={e=>setTarget(Number(e.target.value))}>
    {Array.from({length:7},(_,i)=><option key={i} value={i+1}>{rankName(i+1)}</option>)}</select></label>:
    <label>Target<NumberField min={1} max={max} value={target} onValue={setTarget}/></label>}
  </div><button className="primary" disabled={!valid} onClick={add}>Add goal</button></details>
 </section>;
}
