import { useMemo, useState } from 'react';
import type { Entry, Planner, Progress } from './schema';
import { accountTasks, activities, defaultPlanner, filteredCollections, highestWorld, type Activity, type CollectionFilters, type Task } from './planner-engine';
import { Icon } from './icons';
import { GoalManager } from './GoalManager';
import './planner.css';

export function NextSteps({progress,entries,onPlanner,onTask,compact=false,onOpen}:{progress:Progress;entries:Entry[];onPlanner:(p:Planner)=>void;onTask:(t:Task)=>void;compact?:boolean;onOpen?:()=>void}){
 const plan=progress.planner||defaultPlanner();
 const [worldFilter,setWorldFilter]=useState(0);
 const [activity,setActivity]=useState<Activity|'All'>('All');
 const [kind,setKind]=useState<CollectionFilters['kind']>('All');
 const [includeSpecial,setIncludeSpecial]=useState(true);
 const [limit,setLimit]=useState(30);
 const world=Math.min(highestWorld(progress),7);
 const selectedWorld=worldFilter<=world?worldFilter:0;
 const suggestions=useMemo(()=>accountTasks(progress,entries),[progress,entries]);
 const collections=useMemo(()=>filteredCollections(progress,entries,{world:selectedWorld,activity,kind,includeSpecial}),[progress,entries,selectedWorld,activity,kind,includeSpecial]);
 const other=selectedWorld===0&&activity==='All'&&kind==='All'?suggestions.filter(t=>!t.id.startsWith('collect-')):[];
 const shown=compact?suggestions.slice(0,3):collections.slice(0,limit);
 const rows=(tasks:Task[])=> <div className="tasklist">{tasks.map((t,i)=><div className="taskrow" key={t.id}>
  <span className="tasknumber">{i+1}</span><div className="taskbody"><b>{t.title}</b>
   {t.sourceWorld&&<div className="taskmeta"><span>World {t.sourceWorld}</span><span>{t.activity}</span><span>{t.destination}</span></div>}
   <p>{t.reason}</p></div>
  <div className="taskactions"><button className="textbutton" onClick={()=>onTask(t)}>{t.entryId?'View source':'Review'} <Icon name="arrow" size={16}/></button>
   {!compact&&<button className="muted" onClick={()=>onPlanner({...plan,hidden:[...plan.hidden,t.id]})}>Hide</button>}</div>
 </div>)}</div>;
 const resetLimit=()=>setLimit(30);
 return <section className={compact?'panel nextpanel':'nextpage'}>
  <div className="panelhead"><div><div className="eyebrow">PROGRESS PLANNER</div><h2>{compact?'What to do next':'Next steps'}</h2></div>
   {compact&&<button className="textbutton" onClick={onOpen}>Open planner <Icon name="arrow" size={16}/></button>}</div>
  {compact?rows(shown):<>
   <p className="muted">{world?'Find missing collectibles in World '+world+' and earlier.':'Set your character worlds or account milestones to see collectible suggestions.'} Some sources require extra unlocks.</p>
   <section className="panel plannerfilters">
    <div className="panelhead"><div><div className="eyebrow">COLLECTION FILTERS</div><h2>Find something to get</h2></div></div>
    <div className="filterfields">
     <label>World<select value={selectedWorld} onChange={e=>{setWorldFilter(Number(e.target.value));resetLimit();}}>
      <option value={0}>All unlocked worlds</option>{Array.from({length:world},(_,i)=><option key={i+1} value={i+1}>World {i+1}</option>)}
     </select></label>
     <label>Activity<select value={activity} onChange={e=>{setActivity(e.target.value as Activity|'All');resetLimit();}}>
      <option value="All">All activities</option>{activities.map(a=><option key={a} value={a}>{a}</option>)}
     </select></label>
     <label>Collection<select value={kind} onChange={e=>{setKind(e.target.value as CollectionFilters['kind']);resetLimit();}}>
      <option value="All">All collections</option><option value="stamp">Stamps</option><option value="card">Cards</option><option value="statue">Statues</option>
     </select></label>
    </div>
    <label className="checkrow"><input type="checkbox" checked={includeSpecial} onChange={e=>{setIncludeSpecial(e.target.checked);resetLimit();}}/> Include bosses and special activities</label>
    <button className="textbutton" onClick={()=>{setWorldFilter(0);setActivity('All');setKind('All');setIncludeSpecial(true);resetLimit();}}>Clear filters</button>
   </section>
   <div className="panelhead collectionresultshead"><div><div className="eyebrow">MISSING COLLECTIBLES</div><h2>{collections.length} suggestions</h2></div></div>
   {rows(shown)}
   {!collections.length&&<p className="muted">No missing collectibles match these filters. Try another activity or world.</p>}
   {collections.length>limit&&<button className="secondary loadmore" onClick={()=>setLimit(n=>n+30)}>Show more ({collections.length-limit} remaining)</button>}
   {other.length>0&&<section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">PLANNER</div><h2>Other suggestions</h2></div></div>{rows(other)}</section>}
   <div className="toolbar"><label className="planfield">Mini-game focus <select value={plan.focus} onChange={e=>onPlanner({...plan,focus:e.target.value as Planner['focus']})}>{['Balanced','Progression','Permanent bonuses'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label className="checkrow"><input type="checkbox" checked={plan.includeResets} onChange={e=>onPlanner({...plan,includeResets:e.target.checked})}/> Include reset suggestions</label></div>
   {plan.hidden.length>0&&<button className="secondary" onClick={()=>onPlanner({...plan,hidden:[]})}>Restore hidden suggestions</button>}
   <GoalManager progress={progress} entries={entries} plan={plan} onPlanner={onPlanner}/>
  </>}
 </section>;
}
