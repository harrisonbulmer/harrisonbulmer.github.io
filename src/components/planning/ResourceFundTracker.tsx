import { useState } from 'react';
import { compactNumber } from '../../compact-number';
import { catalog } from '../../planning-engine';
import { emptyCollections } from '../../schema';
import { PlanningHeading, type TrackerProps } from './shared';

export function ResourceFundTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();const [tab,setTab]=useState(0);
 const fund=catalog.resourceFund[tab];
 const materials=[...new Set(fund.upgrades.map(u=>u.material))].map(material=>({material,upgrades:fund.upgrades.filter(u=>u.material===material)}));
 const columns=Math.max(0,...materials.map(m=>m.upgrades.length));
 return <><PlanningHeading title="Resource Fund" description="Review each material’s upgrades and mark purchased bonuses."/>
  <div className="tabs">{catalog.resourceFund.map(f=><button key={f.tab} className={tab===f.tab?'chosen':''} onClick={()=>setTab(f.tab)}>{f.name}</button>)}</div>
  <section className="panel planningpanel planningtablewrap"><h2>{fund.name} · {fund.upgrades.filter(u=>c.resourceFund[u.id]).length} / {fund.upgrades.length} purchased</h2>
   <table className="planningtable fundmatrix"><thead><tr><th>Resource</th>{Array.from({length:columns},(_,i)=>{
    const costs=[...new Set(materials.flatMap(m=>m.upgrades[i]?[m.upgrades[i].cost]:[]))];
    return <th key={i}>Upgrade {i+1}<small>{costs.map(compactNumber).join(' / ')} resources</small></th>;
   })}</tr></thead>
    <tbody>{materials.map(m=><tr key={m.material}><th scope="row">{m.material}</th>{Array.from({length:columns},(_,i)=>{
     const u=m.upgrades[i];if(!u)return <td key={i}/>;
     const purchased=!!c.resourceFund[u.id];return <td key={i}><label className={'fundcell '+(purchased?'purchased':'')}>
      <input type="checkbox" checked={purchased} aria-label={m.material+' upgrade '+(i+1)+' purchased'} onChange={e=>{const checked=e.target.checked;update(p=>({...p,resourceFund:{...p.resourceFund,[u.id]:checked}}));}}/>
      <span><b>{u.name}</b><small>{u.bonus} · {u.effect}</small></span>
     </label></td>;
    })}</tr>)}</tbody></table>
  </section></>;
}
