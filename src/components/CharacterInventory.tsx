import { compactNumber } from '../compact-number';
import { useState } from 'react';
import type { Character } from '../schema';
import { StorageItemArt, storageItemName } from './StorageItemArt';
import { occupiedInventorySlots } from '../character-inventory';
import './character-inventory.css';

export function CharacterInventory({character}:{character:Character}){
 const [selected,setSelected]=useState<number|null>(null);
 const [page,setPage]=useState(0);
 const items=character.inventory;
 const capacity=character.inventoryCapacity??Math.max(0,...(items||[]).map(i=>i.slot+1));
 const pageCount=Math.max(1,Math.ceil(capacity/16));
 const pageItems=occupiedInventorySlots(items);
 const populatedPages=new Set([...pageItems.keys()].map(slot=>Math.floor(slot/16)));
 const currentPage=populatedPages.has(page)?page:populatedPages.size?Math.min(...populatedPages):0;
 const active=items?.find(i=>i.slot===selected);
 return <div className="characterinventory" aria-label={character.name+' inventory'}>
  {items===undefined?<p className="muted">Re-import your Toolbox JSON to see this character’s inventory.</p>:<>
   <p className="muted">{compactNumber(items.length)} occupied slots · {compactNumber(items.reduce((sum,i)=>sum+i.amount,0))} items</p>
   <div className="characterinventorytabs" aria-label={character.name+' inventory pages'}>
    {Array.from({length:pageCount},(_,i)=>populatedPages.has(i)?
     <button key={i} aria-pressed={currentPage===i} title={'Inventory page '+(i+1)} onClick={()=>{setPage(i);setSelected(null);}}>{i+1}</button>:
     <span key={i} className="inventorytabempty" aria-disabled="true" title="Empty inventory page">{i+1}</span>)}
   </div>
   <div className="characterinventorygrid">{Array.from({length:16},(_,index)=>{
    const slot=currentPage*16+index,i=pageItems.get(slot);
    if(!i)return <div key={slot} className={'inventoryblank '+(slot>=capacity?'locked':'')} aria-label={slot>=capacity?'Locked slot':'Empty slot'}/>;
    return <button key={slot} className={'inventorytile '+(selected===slot?'selected':'')}
     aria-expanded={selected===slot} title={storageItemName(i.raw)} onClick={()=>setSelected(selected===slot?null:slot)}>
     <StorageItemArt raw={i.raw}/><small>{compactNumber(i.amount)}</small>
    </button>;
   })}</div>
   {active&&<div className="characterinventorydetail"><b>{storageItemName(active.raw)}</b>
    <p>Slot {active.slot+1} · {compactNumber(active.amount)} carried</p>
    <a href={'https://idleon.wiki/wiki/'+encodeURIComponent(storageItemName(active.raw).replaceAll(' ','_'))} target="_blank" rel="noreferrer">View on wiki ↗</a>
   </div>}
  </>}
 </div>;
}
