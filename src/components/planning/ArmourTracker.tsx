import { useEffect, useRef, useState } from 'react';
import { catalog } from '../../planning-engine';
import { emptyCollections } from '../../schema';
import { TrackerArt } from '../TrackerArt';
import { PlanningHeading, type TrackerProps } from './shared';

type SetEntry=typeof catalog.sets[number];
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const recipeArt=new Map(catalog.recipes.map(r=>[normalize(r.name),r.id]));
function PieceArt({name}:{name:string}){
 const id=recipeArt.get(normalize(name));
 return id?<TrackerArt name={'recipe-'+id} size={32}/>:<span className="pieceplaceholder" aria-hidden="true">◇</span>;
}
function requiredCount(s:SetEntry){return s.armor.length+s.requiredTools+s.requiredWeapon;}
function gatheredCount(s:SetEntry,pieces:Record<string,boolean>){
 const has=(name:string)=>!!pieces[s.id+':'+name];
 return s.armor.filter(has).length+Math.min(s.requiredTools,s.tools.filter(has).length)+Math.min(s.requiredWeapon,s.weapons.filter(has).length);
}
function SetDialog({set,close,props}:{set:SetEntry;close:()=>void;props:TrackerProps}){
 const ref=useRef<HTMLDialogElement>(null);
 const c=props.progress.collections||emptyCollections();
 useEffect(()=>{const d=ref.current;d?.showModal();return()=>{if(d?.open)d.close();};},[]);
 const section=(title:string,names:string[])=>names.length>0&&<section className="armourpieces"><h3>{title}</h3>
  {names.map(name=><label className="armourpiece" key={name}><input type="checkbox" checked={!!c.armorPieces[set.id+':'+name]}
   onChange={e=>{const checked=e.target.checked;props.update(p=>({...p,armorPieces:{...p.armorPieces,[set.id+':'+name]:checked}}));}}/>
   <PieceArt name={name}/><span>{name}</span></label>)}</section>;
 return <dialog ref={ref} className="collectioneditor armourdialog" aria-label={set.name} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
  <div className="collectioneditorbody"><div className="collectioneditorhead"><div><div className="eyebrow">ARMOUR SMITHY</div><h2>{set.name}</h2></div>
   <button className="secondary" onClick={close}>Close</button></div>
   <p className="armourbonus">{set.bonus}</p>
   {section('Armour pieces',set.armor)}
   {set.requiredTools>0&&section('Choose '+set.requiredTools+' matching tool(s)',set.tools)}
   {set.requiredWeapon>0&&section('Choose '+set.requiredWeapon+' matching weapon(s)',set.weapons)}
   <label className="armourhanded"><input type="checkbox" checked={!!c.armorSets[set.id]} onChange={e=>{const checked=e.target.checked;props.update(p=>({...p,armorSets:{...p.armorSets,[set.id]:checked}}));}}/> Handed in to the Smithy</label>
  </div></dialog>;
}
export function ArmourTracker(props:TrackerProps){
 const c=props.progress.collections||emptyCollections();
 const [selected,setSelected]=useState<SetEntry|null>(null);
 const [filter,setFilter]=useState('All');
 const sets=catalog.sets.filter(s=>filter==='All'||(filter==='Handed in'?!!c.armorSets[s.id]:!c.armorSets[s.id]));
 return <><PlanningHeading title="Armour Smithy" description="Open a set to check off gathered pieces and record its hand-in."/>
  <section className="panel planningpanel"><h2>{catalog.sets.filter(s=>c.armorSets[s.id]).length} / {catalog.sets.length} sets handed in</h2>
   <div className="tabs">{['All','Handed in','Missing'].map(f=><button key={f} className={filter===f?'chosen':''} onClick={()=>setFilter(f)}>{f}</button>)}</div>
   <div className="armourgrid">{sets.map(s=>{const count=gatheredCount(s,c.armorPieces),total=requiredCount(s);
    return <button className={'armourcard '+(c.armorSets[s.id]?'handed':'')} key={s.id} onClick={()=>setSelected(s)}>
     <div className="armourart">{s.armor.slice(0,4).map(n=><PieceArt name={n} key={n}/>)}</div><b>{s.name}</b>
     <span>{s.bonus}</span><small>{c.armorSets[s.id]?'Handed in':count+' / '+total+' gathered'}</small>
     <i className="armourprogress"><i style={{width:(c.armorSets[s.id]?100:100*count/Math.max(1,total))+'%'}}/></i>
    </button>;})}</div>
  </section>{selected&&<SetDialog set={selected} close={()=>setSelected(null)} props={props}/>}
 </>;
}
