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
 const setCopies=(index:number,n:number)=>update(p=>{
  const petUpgraded:Record<string,boolean>={...p.petUpgraded,...(!n?{[index]:false}:{})};
  const snake=catalog.pets.find(x=>x.index===99);
  return {...p,pets:{...p.pets,[index]:n},petUpgraded,
   ...(index===99&&snake?{vaultCompanion:n?(petUpgraded[99]?snake.upgradedBonus:snake.bonus):0}:{})};
 });
 return <><PlanningHeading title="Pet Collection" description="Track companion copies and perks by bundle and collection group."/>
  <div className="tabs petfilters">{['All',...groups].map(g=><button key={g} className={filter===g?'chosen':''} onClick={()=>setFilter(g)}>{g}</button>)}</div>
  {groups.filter(g=>filter==='All'||filter===g).map(g=><section className="panel planningpanel" key={g}><h2>{g}</h2><div className="petgrid">
   {catalog.pets.filter(p=>groupOf(p)===g).map(p=><div className={'petentry '+(!c.pets[p.index]?'petmissing':'')} key={p.index}>
    <div className="artrow"><TrackerArt name={'pet-'+p.index} size={48}/><b>{p.name}</b></div><small>{p.effect}</small>
    <label>Copies <NumberField aria-label={p.name+' copies'} value={c.pets[p.index]||0} onValue={n=>setCopies(p.index,n)}/></label>
    {!!c.pets[p.index]&&<label className="petupgrade"><input type="checkbox" checked={!!c.petUpgraded[p.index]} onChange={e=>{
     const checked=e.target.checked;update(x=>({...x,petUpgraded:{...x.petUpgraded,[p.index]:checked},
      ...(p.index===99?{vaultCompanion:checked?p.upgradedBonus:p.bonus}:{})}));
    }}/> Upgraded</label>}
   </div>)}
  </div></section>)}
 </>;
}
