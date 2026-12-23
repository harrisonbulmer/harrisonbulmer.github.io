import { useMemo, useState } from 'react';
import type { Progress } from '../schema';
import { skullProgress, trackersFor, worldCatalog } from '../world-trackers';
import './world-trackers.css';

const format=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:0});
export function DeathNotePage({progress,update}:{progress:Progress;update:(fn:(p:Progress)=>Progress)=>void}){
 const [world,setWorld]=useState(1);
 const [sort,setSort]=useState<'quickest'|'name'>('quickest');
 const [missing,setMissing]=useState(false);
 const tracker=trackersFor(progress);
 const change=(fn:(t:ReturnType<typeof trackersFor>)=>ReturnType<typeof trackersFor>)=>update(p=>({...p,worldTrackers:fn(trackersFor(p))}));
 const worlds=[...new Set(worldCatalog.death.map(m=>m.world))].sort((a,b)=>a-b);
 const rows=useMemo(()=>worldCatalog.death.filter(m=>m.world===world).map(m=>{
  const kills=tracker.deathKills[m.id];
  return {...m,kills,skull:kills===undefined?undefined:skullProgress(kills,!!tracker.eclipseUnlocked)};
 }),[world,tracker.deathKills,tracker.eclipseUnlocked]);
 const ordered=rows.filter(r=>!missing||r.skull?.next||!r.skull).sort((a,b)=>
  (sort==='quickest'?((a.skull?.next?.remaining??Infinity)-(b.skull?.next?.remaining??Infinity)||0):0)||a.name.localeCompare(b.name));
 const bonus=rows.reduce((n,r)=>n+(r.skull?.rank||0),0);
 const known=rows.filter(r=>r.kills!==undefined).length;
 const next=rows.filter(r=>r.skull?.next).sort((a,b)=>a.skull!.next!.remaining-b.skull!.next!.remaining)[0];
 return <>
  <div className="pagehead"><div className="eyebrow">WORLD 3 · CONSTRUCTION</div><h1>Death Note</h1><p>Track monster kills and find the nearest skull upgrade in each world.</p></div>
  <div className="tabs" aria-label="Death Note worlds">{worlds.map(w=><button key={w} className={world===w?'chosen':''} onClick={()=>setWorld(w)}>World {w}</button>)}</div>
  <section className="panel worldsummary">
   <div><small>World {world} base multikill bonus</small><strong>+{format(bonus)}%</strong></div>
   <div><small>Monsters tracked</small><strong>{known} / {rows.length}</strong></div>
   <div><small>Closest known upgrade</small><strong>{next?next.name:'No tracked upgrade'}</strong>{next&&<span>{format(next.skull!.next!.remaining)} kills to go</span>}</div>
  </section>
  <div className="toolbar">
   <label>Sort <select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="quickest">Next upgrade · fewest kills</option><option value="name">Name</option></select></label>
   <label className="checkrow"><input type="checkbox" checked={missing} onChange={e=>setMissing(e.target.checked)}/> Upgrades remaining</label>
   <label className="checkrow"><input type="checkbox" checked={!!tracker.eclipseUnlocked} onChange={e=>change(t=>({...t,eclipseUnlocked:e.target.checked}))}/> Eclipse skulls unlocked</label>
  </div>
  <p className="muted">Bonus shown is the sum of tracked skull ranks. Edit kills directly when the import cannot determine a count. The sort uses kills remaining, without assuming a farming speed.</p>
  <div className="worldgrid">{ordered.map(r=><article className="panel worldtile" key={r.id}>
   <div className="worldtilehead">
    {r.face!==null?<img src={import.meta.env.BASE_URL+'world-trackers/face-'+r.face+'.png'} alt=""/>:<span className="worldfallback">☠</span>}
    <div><h3>{r.name}</h3><small>{r.skull?'Skull bonus +'+r.skull.rank+'%':'Kills not tracked'}</small></div>
   </div>
   {r.skull&&<><div className="worldbar"><i style={{width:r.skull.percent+'%'}}/></div>
    <p>{r.skull.next?format(r.skull.next.remaining)+' kills to +'+r.skull.next.rank+'%':'Maximum unlocked skull reached'}</p></>}
   <label className="worldnumber">Total kills <input type="number" min="0" step="1" placeholder="Unknown" value={r.kills??''}
    onChange={e=>{const value=e.target.value;change(t=>{const deathKills={...t.deathKills};if(value==='')delete deathKills[r.id];else deathKills[r.id]=Math.max(0,Math.floor(Number(value)||0));return {...t,deathKills};});}}/></label>
  </article>)}</div>
  {!ordered.length&&<p>No matching monsters in this world.</p>}
 </>;
}
