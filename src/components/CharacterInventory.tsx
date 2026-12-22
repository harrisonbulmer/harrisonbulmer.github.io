import { useState } from 'react';
import type { Character } from '../schema';
import { StorageItemArt, storageItemName } from './StorageItemArt';
import './character-inventory.css';

export function CharacterInventory({character}:{character:Character}){
 const [query,setQuery]=useState('');
 const [selected,setSelected]=useState<number|null>(null);
 const items=character.inventory;
 const filtered=items?.filter(i=>storageItemName(i.raw).toLowerCase().includes(query.trim().toLowerCase()))||[];
 const active=items?.find(i=>i.slot===selected);
 return <div className="characterinventory" aria-label={character.name+' inventory'}>
  {items===undefined?<p className="muted">Re-import your Toolbox JSON to see this character’s inventory.</p>:<>
   <p className="muted">{items.length.toLocaleString()} occupied slots · {items.reduce((sum,i)=>sum+i.amount,0).toLocaleString()} items</p>
   <input aria-label={'Search '+character.name+' inventory'} placeholder="Search inventory…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="characterinventorygrid">{filtered.map(i=><button key={i.slot} className={'storagecell '+(selected===i.slot?'selected':'')}
    aria-expanded={selected===i.slot} onClick={()=>setSelected(selected===i.slot?null:i.slot)}>
    <StorageItemArt raw={i.raw}/><span><b>{storageItemName(i.raw)}</b><small>{i.amount.toLocaleString()}</small></span>
   </button>)}</div>
   {!filtered.length&&<p className="muted">{items.length?'No matching items.':'Inventory is empty.'}</p>}
   {active&&<div className="characterinventorydetail"><b>{storageItemName(active.raw)}</b>
    <p>Slot {active.slot+1} · {active.amount.toLocaleString()} carried</p>
    <a href={'https://idleon.wiki/wiki/'+encodeURIComponent(storageItemName(active.raw).replaceAll(' ','_'))} target="_blank" rel="noreferrer">View on wiki ↗</a>
   </div>}
  </>}
 </div>;
}
