import { useState } from 'react';
import { NumberField } from '../../NumberField';
import { emptyCollections, type OreMuncherProgress } from '../../schema';
import { oreMunchers, muncherLevel, muncherCost, muncherPlanCost, muncherBonus, muncherExpRequired, muncherExpPerHour, muncherCostMulti } from '../../ore-muncher-engine';
import { formatAmount } from '../../planning-engine';
import { PlanningHeading, type TrackerProps } from './shared';
import './ore-munchers.css';

function OreArt({ore}:{ore:string}){
 return <img className="oreart" src={import.meta.env.BASE_URL+'printer-items/'+ore+'.png'} alt="" width={32} height={32}/>;
}
function effectText(description:string,bonus:number){
 return description.replace(/}x/g,(1+bonus/100).toFixed(2)+'x').replaceAll('{',String(bonus)).replaceAll('$',String(bonus)).replaceAll('}','');
}
export function OreMuncherTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections(),p=c.oreMunchers;
 const [tab,setTab]=useState(0),[additional,setAdditional]=useState(5);
 const change=(fn:(p:OreMuncherProgress)=>OreMuncherProgress)=>update(x=>({...x,oreMunchers:fn(x.oreMunchers)}));
 const visible=oreMunchers.filter(m=>m.index===tab);
 const totals=new Map<string,{name:string;amount:number}>();
 for(const m of visible)for(const [u,up] of m.upgrades.entries()){
  if(!up.bonus||(p.ranks[m.index]||0)<up.rank)continue;
  const old=totals.get(up.ore);
  totals.set(up.ore,{name:up.oreName,amount:(old?.amount||0)+muncherPlanCost(p,m.index,u,additional)});
 }
 const expRate=muncherExpPerHour(p);
 return <><PlanningHeading title="Ore Munchers" description="Track ranks, upgrade levels and ore costs for each muncher."/>
  <section className="panel planningpanel"><h2>Cost and EXP settings</h2>
   <div className="planningrow orecontrols">
    <label>Event Shop bonus 70 <NumberField step="any" value={p.eventDiscount} onValue={n=>change(v=>({...v,eventDiscount:n}))}/></label>
    <label>External EXP multiplier <NumberField step="any" value={p.externalExpMulti} onValue={n=>change(v=>({...v,externalExpMulti:n}))}/></label>
    <label>Plan additional levels <NumberField value={additional} max={100} onValue={setAdditional}/></label>
   </div>
   <p className="muted">EXP rate · {formatAmount(expRate)} per AFK hour. Include companion, Arcade and Research bonuses in the external multiplier. Event Shop bonus adjusts feed costs.</p>
  </section>
  <div className="tabs petfilters" aria-label="Ore Munchers">
   {oreMunchers.map(m=><button key={m.index} className={tab===m.index?'chosen':''} onClick={()=>setTab(m.index)}>{m.name.replace(' Ore Muncher','')}</button>)}</div>
  {visible.map(m=>{
   const rank=p.ranks[m.index]||0,exp=p.experience[m.index]||0,required=muncherExpRequired(rank);
   const hours=expRate>0?Math.max(0,required-exp)/expRate:Infinity;
   return <section key={m.index} className="panel planningpanel">
    <div className="artrow"><OreArt ore={m.icon}/><div><h2>{m.name}</h2><small className="muted">{m.map||'Location unconfirmed'}</small></div></div>
    <div className="planningrow orecontrols">
     <label>Rank <NumberField value={rank} max={500} onValue={n=>change(v=>({...v,ranks:{...v.ranks,[m.index]:n}}))}/></label>
     <label>Current EXP <NumberField step="any" value={exp} onValue={n=>change(v=>({...v,experience:{...v.experience,[m.index]:n}}))}/></label>
     <span className="levelpill">Next rank · {formatAmount(required)} EXP</span>
    </div>
    <p className="muted">Estimated hours to next rank · {formatAmount(hours)} · Feed cost multiplier · {formatAmount(muncherCostMulti(p,rank))}×</p>
    <div className="planningtablewrap"><table className="planningtable oretable"><thead><tr><th>Upgrade</th><th>Level</th><th>Next cost</th><th>Next {additional} levels</th></tr></thead><tbody>
     {m.upgrades.map((u,j)=>{
      const level=muncherLevel(p,m.index,j),unlocked=rank>=u.rank;
      return <tr key={j} className={!unlocked?'orelocked':''}><td><b>{u.name}</b>
       <small>{u.bonus?effectText(u.description,muncherBonus(p,m.index,j)):'No active bonus in snapshot'}</small>
       {!unlocked&&<small>Requires rank {u.rank}</small>}</td>
       <td><NumberField aria-label={u.name+' level'} value={level} max={10000} onValue={n=>change(v=>({...v,levels:{...v.levels,[m.index*5+j]:n}}))}/></td>
       <td><span className="orecost"><OreArt ore={u.ore}/>{formatAmount(muncherCost(p,m.index,j))}</span><small>{u.oreName}</small></td>
       <td>{unlocked&&u.bonus?<><span className="orecost"><OreArt ore={u.ore}/>{formatAmount(muncherPlanCost(p,m.index,j,additional))}</span><small>{u.oreName}</small></>:'—'}</td>
      </tr>;
     })}
    </tbody></table></div>
   </section>;
  })}
  <section className="panel planningpanel"><h2>Planned ore totals</h2>
   <p className="muted">Totals cover unlocked upgrades in the selected view. Costs use current ranks and discounts.</p>
   <div className="oretotals">{[...totals.entries()].map(([ore,t])=><div key={ore}><OreArt ore={ore}/><span><b>{t.name}</b><small>{formatAmount(t.amount)}</small></span></div>)}</div>
   <a href="https://idleontoolbox.com/wiki/muncherupgrade" target="_blank" rel="noreferrer">Toolbox upgrade reference ↗</a>
  </section>
 </>;
}
