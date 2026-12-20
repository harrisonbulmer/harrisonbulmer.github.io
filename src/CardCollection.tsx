import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from './schema';
import artData from './data/card-art.json';
import groupData from './data/card-groups.json';
import { Icon } from './icons';
import './cards.css';

const art:Record<string,string>=artData;
const groups:Record<string,string>=groupData;
const asset=(file:string)=>import.meta.env.BASE_URL+'cards/'+file;
export const rankName=(rank:number)=>rank===0?'Missing':rank===1?'Base (0 stars)':(rank-1)+' '+(rank===2?'star':'stars');
export function CardSprite({entry,rank,small=false}:{entry:Entry;rank:number;small?:boolean}){
 const file=entry.id+'.png',star=rank>1?'star-'+(rank-1)+'.png':'';
 return <span className={'cardsprite'+(rank===0?' unowned':'')+(small?' smallsprite':'')} aria-hidden="true">
  {art[file]?<img className={'cardface'+(entry.id==='burned-tunnel-card'?' cardfallback':'')} src={asset(file)} alt="" loading="lazy" draggable={false}/>:<span className="cardplaceholder">?</span>}
  {star&&art[star]&&<img className="cardstars" src={asset(star)} alt="" draggable={false}/>}
 </span>;
}
export function CardCollection({entries,levels,onPick}:{entries:Entry[];levels:Record<string,number>;onPick:(e:Entry)=>void}){
 const cards=useMemo(()=>entries.filter(e=>e.kind==='card'),[entries]);
 const names=useMemo(()=>[...new Set(cards.map(e=>groups[e.id]||'Other cards'))],[cards]);
 const [group,setGroup]=useState('Blunder Hills');
 const [status,setStatus]=useState<'All'|'Owned'|'Missing'>('All');
 const [query,setQuery]=useState('');
 const active=names.includes(group)?group:'All cards';
 const filtered=cards.filter(e=>(query.trim()||active==='All cards'||(groups[e.id]||'Other cards')===active)&&
  (status==='All'||(status==='Owned'?(levels[e.id]||0)>0:!(levels[e.id]||0)))&&
  (e.name+' '+(e.facts?.bonus||e.description)).toLowerCase().includes(query.trim().toLowerCase()));
 const owned=cards.filter(e=>(levels[e.id]||0)>0).length;
 const sections=active==='All cards'||query.trim()?names.filter(n=>filtered.some(e=>(groups[e.id]||'Other cards')===n)):[active];
 return <>
  <div className="pagehead"><div className="eyebrow">COLLECTION</div><h1>Cards</h1><p>Select a card to set its star rank. Missing cards are greyed out.</p></div>
  <section className="cardbook panel">
   <div className="cardbookhead"><div><div className="eyebrow">CARD COLLECTION</div><h2>{owned} / {cards.length} collected</h2></div>
    <div className="progressbar"><i style={{width:(owned/Math.max(1,cards.length)*100)+'%'}}/></div></div>
   <div className="cardgroupnav" aria-label="Card sets">
    {['All cards',...names].map(n=><button key={n} className={active===n&&!query?'chosen':''} onClick={()=>{setGroup(n);setQuery('');}}>{n}</button>)}
   </div>
   <div className="cardtools"><input className="listsearch" placeholder="Search all cards..." value={query} onChange={e=>setQuery(e.target.value)}/>
    <div className="tabs">{(['All','Owned','Missing'] as const).map(s=><button key={s} className={status===s?'chosen':''} onClick={()=>setStatus(s)}>{s}</button>)}</div></div>
   {!filtered.length&&<p className="muted">No cards match these filters.</p>}
   {sections.map(n=>{
    const list=filtered.filter(e=>(groups[e.id]||'Other cards')===n);
    return <section className="cardset" key={n}><div className="cardsettitle"><h3>{n}</h3><small>{cards.filter(e=>(groups[e.id]||'Other cards')===n&&(levels[e.id]||0)>0).length} / {cards.filter(e=>(groups[e.id]||'Other cards')===n).length}</small></div>
     <div className="cardtiles">{list.map(e=><button className="cardtile" key={e.id} onClick={()=>onPick(e)} title={e.name+' · '+rankName(levels[e.id]||0)} aria-label={e.name+', '+rankName(levels[e.id]||0)+', change rank'}>
      <CardSprite entry={e} rank={levels[e.id]||0}/><span>{e.name.replace(/ Card$/,'')}</span></button>)}</div></section>;
   })}
  </section>
 </>;
}

export function CardPicker({entry,rank,onChange,onClose,onDetails}:{entry:Entry;rank:number;onChange:(rank:number)=>void;onClose:()=>void;onDetails:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;dialog?.showModal();return()=>{if(dialog?.open)dialog.close();};},[]);
 return <dialog className="cardpicker" ref={ref} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-labelledby="card-picker-title">
  <div className="pickercontent"><div className="pickerhead"><div className="pickerart"><CardSprite entry={entry} rank={rank||1}/></div>
   <div><div className="eyebrow">CARD RANK</div><h2 id="card-picker-title">{entry.name}</h2><p>{rankName(rank)}</p></div>
   <button className="iconbutton" onClick={onClose} aria-label="Close card rank picker"><Icon name="close"/></button></div>
   <p className="muted">Choose the rank you have collected.</p>
   <div className="rankoptions">{Array.from({length:8},(_,r)=><button key={r} className={'rankoption '+(rank===r?'selectedrank':'')} aria-pressed={rank===r}
    onClick={()=>{onChange(r);onClose();}}>
    <CardSprite entry={entry} rank={r} small/><span>{rankName(r)}</span>
   </button>)}</div>
   {rank>0&&entry.facts?.values?.[rank-1]&&<p className="pickerbonus">Current tier value · {entry.facts.values[rank-1]}</p>}
   <p className="muted">{entry.facts?.bonus||entry.description}</p>
   {entry.id==='burned-tunnel-card'&&<p className="muted">The wiki lacks this card’s sprite. The tunnel image is shown as a substitute.</p>}
   <button className="textbutton" onClick={onDetails}>View source details <Icon name="arrow" size={15}/></button>
  </div>
 </dialog>;
}
