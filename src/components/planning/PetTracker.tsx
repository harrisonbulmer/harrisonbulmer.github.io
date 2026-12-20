import { useState } from 'react';
import { catalog } from '../../planning-engine';
import { NumberField } from '../../NumberField';
import { emptyCollections } from '../../schema';
import { TrackerArt } from '../TrackerArt';
import { PlanningHeading, type TrackerProps } from './shared';
export function PetTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 const groupOf=(p:typeof catalog.pets[number])=>p.bundle?'Bundle · '+p.bundle:p.group;
 const groups=[...new Set(catalog.pets.map(groupOf))];
 const [filter,setFilter]=useState('All');
 return <><PlanningHeading title="Pet Collection" description="Track companion copies and perks by bundle and collection group."/>
  <div className="tabs petfilters">{['All',...groups].map(g=><button key={g} className={filter===g?'chosen':''} onClick={()=>setFilter(g)}>{g}</button>)}</div>
  {groups.filter(g=>filter==='All'||filter===g).map(g=><section className="panel planningpanel" key={g}><h2>{g}</h2><div className="petgrid">
   {catalog.pets.filter(p=>groupOf(p)===g).map(p=><div className={'petentry '+(!c.pets[p.index]?'petmissing':'')} key={p.index}>
    <div className="artrow"><TrackerArt name={'pet-'+p.index} size={54}/><b>{p.name}</b></div><small>{p.effect}</small>
    <label>Copies <NumberField value={c.pets[p.index]||0} onValue={n=>update(x=>({...x,pets:{...x.pets,[p.index]:n}}))}/></label>
   </div>)}
  </div></section>)}
 </>;
}
