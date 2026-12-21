import { useState } from 'react';
import { bubbleGoals, recommendBubbles, type BubbleGoal } from '../alchemy-recommendations';
import type { SystemEntry } from '../systems-engine';

export function AlchemyRecommendations({levels,onSelect}:{levels:Record<string,number>;onSelect:(entry:SystemEntry)=>void}){
 const [goal,setGoal]=useState<BubbleGoal>('Balanced');
 const bubbles=recommendBubbles(levels,goal);
 return <section className="panel planningpanel"><h2>Bubble upgrade order</h2>
  <p className="muted">Suggested priorities for unlocked bubbles. Choose a goal to focus the list. Check material costs and equipped big bubbles in game before upgrading.</p>
  <div className="tabs petfilters">{bubbleGoals.map(g=><button key={g} className={goal===g?'chosen':''} onClick={()=>setGoal(g)}>{g}</button>)}</div>
  <ol className="bubblerecommendations">{bubbles.map(b=><li key={b.id}><button onClick={()=>onSelect(b)}>
   {b.image&&<img src={import.meta.env.BASE_URL+'systems/'+b.image} alt="" width={36} height={36}/>}
   <span><b>{b.name}</b><small>{b.category} · Level {levels[b.id]}</small></span><span>Review →</span>
  </button></li>)}</ol>
  {!bubbles.length&&<p className="muted">Unlock or import bubbles to see recommendations.</p>}
 </section>;
}
