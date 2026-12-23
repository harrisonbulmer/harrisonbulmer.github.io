import { compactNumber } from '../compact-number';
import { useState } from 'react';
import { Icon } from '../icons';
import type { Progress } from '../schema';
import { tomeScore, trackersFor, worldCatalog } from '../world-trackers';
import './world-trackers.css';

const artRules:[RegExp,string][]=[
 [/stamp/i,'collection/agile-stamp.png'],[/statue/i,'collection/anvil-statue.png'],
 [/card/i,'cards/amarok-card.png'],[/bubble|alchemy/i,'systems/bubble-green-afk-expexp.png'],
 [/vial/i,'systems/vial-anearful.png'],[/deathnote|kills/i,'world-trackers/face-1.png'],
 [/vault/i,'tracker-art/vault-0.png']
];
function art(name:string){
 const file=artRules.find(([pattern])=>pattern.test(name))?.[1];
 return file?<img className="worldart" src={import.meta.env.BASE_URL+file} alt=""/>:
  <span className="worldfallback"><Icon name={/level|lv|skill/i.test(name)?'chart':/quest|task/i.test(name)?'flag':'book'} size={24}/></span>;
}
const format=compactNumber;
const title=(s:string)=>s.replace(/\s*\(Tap for more info\)/i,'').replace(/\s*\([^)]*\)$/,'').trim();
export function TomePage({progress,update}:{progress:Progress;update:(fn:(p:Progress)=>Progress)=>void}){
 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState<'all'|'unlocked'|'locked'|'unrecorded'>('all');
 const tracker=trackersFor(progress);
 const change=(fn:(t:ReturnType<typeof trackersFor>)=>ReturnType<typeof trackersFor>)=>update(p=>({...p,worldTrackers:fn(trackersFor(p))}));
 const quantity=(id:number)=>id===5?progress.accountLevel:tracker.tomeQuantities[String(id)];
 const stats=worldCatalog.tome.map(s=>{
  const q=quantity(s.id),unlocked=progress.accountLevel>=s.required;
  return {...s,q,unlocked,score:q===undefined?undefined:tomeScore(s,q)};
 });
 const total=stats.reduce((n,s)=>n+(s.unlocked?s.score?.points||0:0),0);
 const unknown=stats.filter(s=>s.unlocked&&s.q===undefined).length;
 const visible=stats.filter(s=>title(s.name).toLowerCase().includes(query.toLowerCase())&&
  (filter==='all'||filter==='unlocked'&&s.unlocked||filter==='locked'&&!s.unlocked||filter==='unrecorded'&&s.unlocked&&s.q===undefined));
 return <>
  <div className="pagehead"><div className="eyebrow">WORLD 4 · THE TOME</div><h1>The Tome</h1><p>Track Tome scores, account-level unlocks and the bonuses purchased with Tome Pages.</p></div>
  <section className="panel worldsummary">
   <div><small>{unknown?'Known score':'Tome score'}</small><strong>{format(total)} pts</strong><span>{unknown?unknown+' unlocked stats need values':'All unlocked stats recorded'}</span></div>
   <div><small>Stats unlocked</small><strong>{stats.filter(s=>s.unlocked).length} / {stats.length}</strong></div>
   <label className="worldnumber">Account level <input type="number" min="0" value={progress.accountLevel} onChange={e=>{const accountLevel=Math.max(0,Math.floor(Number(e.target.value)||0));update(p=>({...p,accountLevel}));}}/></label>
  </section>
  <section className="panel tomebonuses">
   <h2>Tome Page bonuses</h2>
   <p className="muted">Page purchases unlock the second and third bonuses. The displayed values use the known score and exclude other bonus multipliers.</p>
   <div className="tomebonusgrid">{[
    {name:'Damage',icon:0,threshold:0,page:undefined,factor:10},
    {name:'Skill efficiency',icon:1,threshold:4000,page:'second' as const,factor:4},
    {name:'Drop rate',icon:2,threshold:8000,page:'third' as const,factor:2}
   ].map(b=><div className="tomebonus" key={b.name}>
    <img src={import.meta.env.BASE_URL+'world-trackers/tome-'+b.icon+'.png'} alt=""/>
    <div><b>{b.name}</b><small>{b.page&&tracker.tomePages[b.page]!==true?'Page purchase required': '+'+format(b.factor*Math.pow(Math.floor(Math.max(0,total-b.threshold)/100),.7))+'% base'}</small>
     {b.page&&<label className="checkrow"><input type="checkbox" checked={!!tracker.tomePages[b.page]} onChange={e=>{const checked=e.target.checked;change(t=>({...t,tomePages:{...t.tomePages,[b.page!]:checked}}));}}/> Page purchased</label>}
    </div></div>)}</div>
  </section>
  <div className="toolbar worldtoolbar"><input className="listsearch" placeholder="Search Tome stats" value={query} onChange={e=>setQuery(e.target.value)}/>
   <select aria-label="Filter Tome stats" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}>
    <option value="all">All stats</option><option value="unlocked">Unlocked</option><option value="locked">Locked</option><option value="unrecorded">Needs a value</option>
   </select>
  </div>
  <p className="muted">Select a stat to edit its quantity. Import fills supported quantities automatically. Bronze, silver, gold and blue indicate score progress.</p>
  <div className="worldgrid">{visible.map(s=><article className={'panel worldtile '+(!s.unlocked?'worldlocked':'')} key={s.id}>
   <div className="worldtilehead">{art(s.name)}<div><h3>{title(s.name)}</h3><small>{s.unlocked?'Unlocked':'Account level '+s.required+' required'}</small></div></div>
   {s.unlocked&&s.score?<><div className={'worldbar '+s.score.color}><i style={{width:Math.min(100,s.score.fraction*100)+'%'}}/></div>
    <p>{format(s.score.points)} / {format(s.score.max)} points · {format(s.q!)}</p></>:<p>{s.unlocked?'Quantity not recorded':'Locked'}</p>}
   <details><summary>Stat details</summary>
    {s.info!=='filler'&&s.info&&<p>{s.info}</p>}
    <p className="muted">Score curve {s.curve} · Scale {format(s.scale)} · Page position {s.order+1}</p>
    {s.id===5?<p>Edit account level in the summary above.</p>:<label className="worldnumber">Quantity
     <input type="number" min="0" step="any" placeholder="Unknown" value={s.q??''} onChange={e=>{
      const value=e.target.value;change(t=>{const tomeQuantities={...t.tomeQuantities};if(value==='')delete tomeQuantities[String(s.id)];else tomeQuantities[String(s.id)]=Math.max(0,Number(value)||0);return {...t,tomeQuantities};});
     }}/></label>}
   </details>
  </article>)}</div>
  {!visible.length&&<p>No Tome stats match this filter.</p>}
 </>;
}
