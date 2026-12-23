import { compactNumber } from '../compact-number';
import { useMemo, useState } from 'react';
import type { Entry, StorageProgress } from '../schema';
import chests from '../data/storage-chests.json';
import { StorageItemArt, storageItemName } from '../components/StorageItemArt';
import './storage.css';

const format=compactNumber;
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const otherSources=[
 {name:'More Storage Space',slots:'+9 per purchase',source:'Gem Shop',url:'https://idleon.wiki/wiki/Gem_Shop'},
 {name:'Chest Space',slots:'+2 per level',source:'World 3 Construction',url:'https://idleon.wiki/wiki/Construction'},
 {name:'Storage Slots',slots:'Up to +24',source:'Upgrade Vault',url:'https://idleon.wiki/wiki/Upgrade_Vault'},
 {name:'Storage Chest',slots:'+12',source:'Event Shop',url:'https://idleon.wiki/wiki/Storage#Storage_Chests'},
 {name:'Storage Vault',slots:'+16',source:'Event Shop',url:'https://idleon.wiki/wiki/Storage#Storage_Chests'},
 {name:'Bundles',slots:'Varies by bundle',source:'Pack bonuses',url:'https://idleon.wiki/wiki/Storage#Storage_Chests'}
];

export function StoragePage({storage,entries,onImport}:{storage?:StorageProgress;entries:Entry[];onImport:()=>void}){
 const [tab,setTab]=useState<'items'|'slots'>('items');
 const [query,setQuery]=useState('');
 const [selected,setSelected]=useState<number|null>(null);
 const [missing,setMissing]=useState(false);
 const [sort,setSort]=useState<'slot'|'name'|'amount'>('slot');
 const [itemSlot,setItemSlot]=useState<number|null>(null);
 const items=storage?.items||[];
 const filtered=useMemo(()=>items.filter(i=>normalize(storageItemName(i.raw)).includes(normalize(query)))
  .sort((a,b)=>sort==='name'?storageItemName(a.raw).localeCompare(storageItemName(b.raw)):sort==='amount'?b.amount-a.amount:a.slot-b.slot),[items,query,sort]);
 const activeItem=items.find(i=>i.slot===itemSlot);
 const entry=activeItem?entries.find(e=>e.kind==='item'&&normalize(e.name)===normalize(storageItemName(activeItem.raw))):undefined;
 const owned=storage?.chests;
 const unlocked=(id:number)=>!!owned&&Object.prototype.hasOwnProperty.call(owned,String(id));
 const count=owned?chests.filter(c=>unlocked(c.id)).length:null;
 const visibleChests=chests.filter(c=>(!missing||!owned||!unlocked(c.id))&&normalize(c.name+' '+c.source+' '+c.method).includes(normalize(query)));

 return <>
  <div className="pagehead"><div className="eyebrow">ACCOUNT SYSTEMS</div><h1>Storage</h1>
   <p>Browse your account chest and find sources for additional storage slots.</p></div>
  <div className="tabs storagetabs" aria-label="Storage sections">
   <button className={tab==='items'?'chosen':''} aria-pressed={tab==='items'} onClick={()=>{setTab('items');setQuery('');}}>Stored items</button>
   <button className={tab==='slots'?'chosen':''} aria-pressed={tab==='slots'} onClick={()=>{setTab('slots');setQuery('');}}>Slot sources</button>
  </div>
  {tab==='items'?<>
   <section className="panel storagepanel">
    <div className="storagestats">
     <div><strong>{storage?format(items.length):'—'}</strong><span>Occupied slots</span></div>
     <div><strong>{storage?.capacity!==undefined?format(storage.capacity):'—'}</strong><span>Open slots</span></div>
     <div><strong>{storage?format(items.reduce((n,i)=>n+i.amount,0)):'—'}</strong><span>Total items</span></div>
    </div>
    {!storage?<div className="storageempty"><p>Import a Toolbox JSON containing your chest to see its contents.</p><button className="primary" onClick={onImport}>Open Toolbox import</button></div>:<>
     <div className="storagetools"><input aria-label="Search stored items" placeholder="Search stored items…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Sort stored items" value={sort} onChange={e=>setSort(e.target.value as typeof sort)}>
       <option value="slot">Chest order</option><option value="name">Name</option><option value="amount">Quantity</option>
      </select></div>
     {filtered.length?<div className="storagegrid">{filtered.map(i=><button key={i.slot} className={'storagecell '+(itemSlot===i.slot?'selected':'')} onClick={()=>setItemSlot(itemSlot===i.slot?null:i.slot)} aria-expanded={itemSlot===i.slot}>
      <StorageItemArt raw={i.raw}/><span><b>{storageItemName(i.raw)}</b><small>{format(i.amount)}</small></span>
     </button>)}</div>:<p className="muted">No matching items.</p>}
    </>}
   </section>
   {activeItem&&tab==='items'&&<section className="panel storagepanel storagedetail">
    <StorageItemArt raw={activeItem.raw}/><div><h2>{storageItemName(activeItem.raw)}</h2>
     <p>Chest slot {activeItem.slot+1} · {format(activeItem.amount)} stored</p>
     {entry?.sources.length?<ul>{entry.sources.map((s,i)=><li key={i}><b>{s.label}</b>{s.note&&' · '+s.note}</li>)}</ul>:null}
     <a href={entry?.sourceUrl||'https://idleon.wiki/wiki/'+encodeURIComponent(storageItemName(activeItem.raw).replaceAll(' ','_'))} target="_blank" rel="noreferrer">View item on wiki ↗</a>
    </div>
   </section>}
  </>:<>
   <section className="panel storagepanel">
    <h2>Storage chests</h2>
    <p className="muted">{count===null?'Import InvStorageUsed in a Toolbox export to identify used chests.':count+' / '+chests.length+' listed chests used.'} Select a chest for its source.</p>
    <div className="storagetools"><input aria-label="Search slot sources" placeholder="Search chests or sources…" value={query} onChange={e=>setQuery(e.target.value)}/>
     <label><input type="checkbox" checked={missing} onChange={e=>setMissing(e.target.checked)}/> Missing only</label></div>
    <div className="storagechests">{visibleChests.map(c=><div className={'storagechest '+(owned?(unlocked(c.id)?'collected':'uncollected'):'unknown')} key={c.id}>
     <button onClick={()=>setSelected(selected===c.id?null:c.id)} aria-expanded={selected===c.id}>
      <StorageItemArt raw={c.raw}/><span><b>{c.name}</b><small>{owned?(unlocked(c.id)?'Used':'Not used'):'Status unknown'}</small></span><strong>+{c.slots}</strong>
     </button>
     {selected===c.id&&<div className="storagechestdetail"><p><b>{c.method}</b> · {c.source}</p>
      <p>Use the chest once to add {c.slots} account storage slots.</p>
      <a href={c.url} target="_blank" rel="noreferrer">View source guide ↗</a></div>}
    </div>)}</div>
    {!visibleChests.length&&<p className="muted">No matching chests.</p>}
   </section>
   <section className="panel storagepanel"><h2>Other slot sources</h2>
    <p className="muted">These upgrades also add space. Availability depends on your account and purchases.</p>
    <div className="storagechests">{otherSources.filter(s=>normalize(s.name+' '+s.source).includes(normalize(query))).map(s=><div className="storagechest" key={s.name}>
     <button onClick={()=>setSelected(selected===-1-otherSources.indexOf(s)?null:-1-otherSources.indexOf(s))} aria-expanded={selected===-1-otherSources.indexOf(s)}>
      <span><b>{s.name}</b><small>{s.source}</small></span><strong>{s.slots}</strong></button>
     {selected===-1-otherSources.indexOf(s)&&<div className="storagechestdetail"><p>Available through {s.source}.</p><a href={s.url} target="_blank" rel="noreferrer">More on Idleon Wiki ↗</a></div>}
    </div>)}</div>
   </section>
  </>}
 </>;
}
