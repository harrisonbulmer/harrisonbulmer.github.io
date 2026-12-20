import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from './schema';
import { NumberField } from './NumberField';
import { Icon } from './icons';
import artwork from './data/collection-art.json';
import { statueIndex } from './statue-index';
import { TrackerArt, hasTrackerArt } from './components/TrackerArt';
import './collection-book.css';

const art:Record<string,string>=artwork;
type Tier='Normal'|'Gold'|'Onyx'|'Zenith';
const worlds=(e:Entry)=>[...new Set(e.locations?.map(l=>l.world)||[])].sort((a,b)=>a-b);
const firstWorld=(e:Entry)=>worlds(e)[0]||e.world||0;
export function CollectionSprite({entry,level,tier='Normal'}:{entry:Entry;level:number;tier?:string}){
 const file=entry.id+'.png';
 const ix=entry.kind==='statue'?statueIndex(entry.name):undefined;
 const grade=({Gold:'G',Onyx:'O',Zenith:'Z'} as Record<string,string>)[tier];
 const sprite=ix!==undefined&&grade?'statue-'+grade+'-'+(ix+1):'';
 return <span className={'collectionsprite'+(level===0?' unowned':'')}>
  {sprite&&hasTrackerArt(sprite)?<TrackerArt name={sprite} size={60}/>:art[file]?<img src={import.meta.env.BASE_URL+'collection/'+file} alt="" loading="lazy" draggable={false}/>:<Icon name={entry.kind==='stamp'?'stamp':'statue'} size={34}/>}
 </span>;
}
export function CollectionBook({kind,entries,levels,tiers,onPick}:{kind:'stamp'|'statue';entries:Entry[];levels:Record<string,number>;tiers:Record<string,string>;onPick:(e:Entry)=>void}){
 const [world,setWorld]=useState('All');
 const [category,setCategory]=useState('All');
 const [status,setStatus]=useState('All');
 const [query,setQuery]=useState('');
 const list=useMemo(()=>entries.filter(e=>e.kind===kind),[entries,kind]);
 const categories=[...new Set(list.map(e=>e.category))];
 const availableWorlds=[...new Set(list.flatMap(e=>worlds(e).length?worlds(e):[e.world||0]))].sort((a,b)=>a-b);
 const filtered=list.filter(e=>(world==='All'||(worlds(e).length?worlds(e):[e.world||0]).includes(Number(world)))&&
  (category==='All'||e.category===category)&&(status==='All'||(status==='Missing'?!(levels[e.id]||0):!!levels[e.id]))&&
  (e.name+' '+e.category+' '+(e.facts?.bonus||'')+' '+e.sources.map(s=>s.label).join(' ')+' '+(e.locations||[]).map(l=>l.label).join(' ')).toLowerCase().includes(query.trim().toLowerCase()));
 const group=(e:Entry)=>kind==='stamp'?e.category:(firstWorld(e)?'World '+firstWorld(e):'World unverified');
 const groups=[...new Set(filtered.map(group))];
 const owned=list.filter(e=>(levels[e.id]||0)>0).length;
 const title=kind==='stamp'?'Stamps':'Statues';
 return <>
  <div className="pagehead"><div className="eyebrow">COLLECTION</div><h1>{title}</h1><p>Select an entry to see where it comes from and edit your progress.</p></div>
  <section className="panel collectionbook">
   <div className="collectionbookhead"><div><div className="eyebrow">YOUR COLLECTION</div><h2>{owned} / {list.length} collected</h2></div>
    <div className="progressbar"><i style={{width:owned/Math.max(1,list.length)*100+'%'}}/></div></div>
   <div className="collectiontools">
    <input className="listsearch" placeholder={'Search '+title.toLowerCase()+'...'} value={query} onChange={e=>setQuery(e.target.value)}/>
    <select aria-label="Filter by source world" value={world} onChange={e=>setWorld(e.target.value)}><option>All</option>{availableWorlds.map(w=><option key={w} value={w}>{w?'World '+w:'World unverified'}</option>)}</select>
    {kind==='stamp'&&<select aria-label="Filter by stamp category" value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{categories.map(c=><option key={c}>{c}</option>)}</select>}
    <div className="tabs">{['All','Collected','Missing'].map(s=><button key={s} className={status===s?'chosen':''} onClick={()=>setStatus(s)}>{s}</button>)}</div>
   </div>
   {!filtered.length&&<p className="muted">No entries match these filters.</p>}
   {groups.map(g=><section className="collectionset" key={g}>
    <div className="collectionsethead"><h3>{g}</h3><small>{filtered.filter(e=>group(e)===g&&(levels[e.id]||0)>0).length} / {filtered.filter(e=>group(e)===g).length}</small></div>
    <div className="collectiontiles">{filtered.filter(e=>group(e)===g).map(e=><button className="collectiontile" key={e.id} onClick={()=>onPick(e)} aria-label={e.name+', '+((levels[e.id]||0)?'level '+levels[e.id]:'missing')+', edit and view sources'}>
     <CollectionSprite entry={e} level={levels[e.id]||0} tier={tiers[e.id]}/><span>{e.name}</span>
     <small>{levels[e.id]?'Lv. '+levels[e.id]:'Missing'}</small>
    </button>)}</div>
   </section>)}
  </section>
 </>;
}
export function CollectionEditor({entry,level,tier,onLevel,onTier,onClose}:{entry:Entry;level:number;tier:string;onLevel:(n:number)=>void;onTier:(t:Tier)=>void;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;d?.showModal();return()=>{if(d?.open)d.close();};},[]);
 return <dialog className="collectioneditor" ref={ref} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-labelledby="collection-editor-title">
  <div className="collectioneditorbody">
   <div className="collectioneditorhead"><CollectionSprite entry={entry} level={level||1} tier={tier}/>
    <div><div className="eyebrow">{entry.kind.toUpperCase()}</div><h2 id="collection-editor-title">{entry.name}</h2><p className="muted">{entry.category}</p></div>
    <button className="iconbutton" onClick={onClose} aria-label="Close"><Icon name="close"/></button>
   </div>
   {entry.facts?.bonus&&<p className="collectionbonus">{entry.facts.bonus}</p>}
   <div className="collectioneditfields">
    <label>Level <NumberField value={level} onValue={onLevel}/></label>
    {entry.kind==='statue'&&<label>Tier <select value={tier||'Normal'} onChange={e=>onTier(e.target.value as Tier)}>{['Normal','Gold','Onyx','Zenith'].map(t=><option key={t}>{t}</option>)}</select></label>}
   </div>
   <p className="muted">Level 0 means missing. Changes save automatically.</p>
   <h3>Where to get it</h3>
   {!!entry.locations?.length&&<div className="collectionlocations">{entry.locations.map((l,i)=><div key={i}><b>{l.label} · World {l.world}</b>{l.ref&&<a href={l.ref} target="_blank" rel="noreferrer">Source ↗</a>}</div>)}</div>}
   {entry.sources.map((s,i)=><div className="collectionsource" key={i}><b>{s.label}</b><small>{s.note}</small>{s.ref&&<a href={s.ref} target="_blank" rel="noreferrer">Wiki source ↗</a>}</div>)}
   {!entry.locations?.length&&!entry.sources.length&&<p className="muted">Source details are not yet available.</p>}
   <div className="collectioneditorfoot"><a className="textbutton" href={entry.sourceUrl} target="_blank" rel="noreferrer">Open wiki page ↗</a><button className="primary" onClick={onClose}>Done</button></div>
  </div>
 </dialog>;
}
