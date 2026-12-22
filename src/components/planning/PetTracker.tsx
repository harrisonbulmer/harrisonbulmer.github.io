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
 const [filter,setFilter]=useState('Auto');
 const owned=catalog.pets.filter(p=>(c.pets[p.index]||0)>0).length;
 const active=filter==='Auto'?(owned?'Owned':'All'):filter;
 const visible=catalog.pets.filter(p=>active==='All'||(active==='Owned'?!!c.pets[p.index]:groupOf(p)===active));
 const setCopies=(index:number,n:number)=>update(p=>{
  const petUpgraded:Record<string,boolean>={...p.petUpgraded,...(!n?{[index]:false}:{})};
  const snake=catalog.pets.find(x=>x.index===99);
  return {...p,pets:{...p.pets,[index]:n},petTradable:{...p.petTradable,[index]:Math.min(n,p.petTradable[index]||0)},petUpgraded,
   ...(index===99&&snake?{vaultCompanion:n?(petUpgraded[99]?snake.upgradedBonus:snake.bonus):0}:{})};
 });
 return <><PlanningHeading title="Pet Collection" description="Track companion copies and perks by bundle and collection group."/>
  <section className="panel planningpanel"><h2>{owned} / {catalog.pets.length} companions owned</h2>
   <p className="muted">{Object.values(c.pets).reduce((a,b)=>a+b,0)} total copies recorded.</p></section>
  <div className="tabs petfilters">{['All','Owned',...groups].map(g=><button key={g} className={active===g?'chosen':''} onClick={()=>setFilter(g)}>{g}</button>)}</div>
  {!visible.length&&<p className="muted">No owned companions recorded. Import a Toolbox support export or select All to enter copies.</p>}
  {groups.filter(g=>visible.some(p=>groupOf(p)===g)).map(g=><section className="panel planningpanel" key={g}><h2>{g}</h2><div className="petgrid">
   {visible.filter(p=>groupOf(p)===g).map(p=><div className={'petentry '+(!c.pets[p.index]?'petmissing':'')} key={p.index}>
    <div className="artrow"><TrackerArt name={'pet-'+p.index} size={48}/><b>{p.name}</b></div>
    <small className="peteffect"><b>{c.petUpgraded[p.index]?'Upgraded bonus':'Base bonus'}</b> · {(c.petUpgraded[p.index]?p.upgradedEffect||p.effect:p.effect).replaceAll('{','').replaceAll('}','')}</small>
    {!!c.petUpgraded[p.index]&&p.upgradedEffect===p.effect&&<small>This upgrade has the same listed effect.</small>}
    {!!c.pets[p.index]&&<b className="pettradecount">{c.petTradable[p.index]===undefined?'Tradable count unknown':`Tradeable ${c.petTradable[p.index]}/${c.pets[p.index]}`}</b>}
    <label>Copies <NumberField aria-label={p.name+' copies'} value={c.pets[p.index]||0} onValue={n=>setCopies(p.index,n)}/></label>
    {!!c.pets[p.index]&&<label>Tradeable copies <NumberField aria-label={p.name+' tradeable copies'} max={c.pets[p.index]} value={c.petTradable[p.index]||0} onValue={n=>update(x=>({...x,petTradable:{...x.petTradable,[p.index]:n}}))}/></label>}
    {!!c.pets[p.index]&&<label className="petupgrade"><input type="checkbox" checked={!!c.petUpgraded[p.index]} onChange={e=>{
     const checked=e.target.checked;update(x=>({...x,petUpgraded:{...x.petUpgraded,[p.index]:checked},
      ...(p.index===99?{vaultCompanion:checked?p.upgradedBonus:p.bonus}:{})}));
    }}/> Upgraded</label>}
   </div>)}
  </div></section>)}
 </>;
}
