import { useState } from 'react';
import itemIndex from '../data/toolbox-index.json';
import profileArt from '../data/profile-art.json';
import craftArt from '../data/craft-art.json';
import type { Character } from '../schema';
import { Icon } from '../icons';

const names=itemIndex.itemNames as Record<string,string>;
const sprites=new Map<string,string>();
for(const [id,path] of Object.entries(craftArt))if(names[id])sprites.set(names[id].toLowerCase(),path);
for(const id of profileArt)if(names[id])sprites.set(names[id].toLowerCase(),'profile-items/'+id+'.png');
const groups=['Gear','Specials','Skill equipment','Food'] as const;
type Group=typeof groups[number];

export function EquipmentPreview({equipment}:{equipment:Character['equipment']}) {
 const [group,setGroup]=useState<Group>('Gear');
 const items=group==='Gear'?(equipment?.armor||[]).slice(0,8):group==='Specials'?(equipment?.armor||[]).slice(8):group==='Skill equipment'?equipment?.tools||[]:equipment?.food||[];
 const pages=Math.max(1,Math.ceil(items.length/8));
 return <div className="equipmentpreview">
  <div className="equipgroups" role="tablist" aria-label="Equipment sections">{groups.map(g=><button key={g} role="tab" aria-selected={group===g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
  <div className="equippages" role="tabpanel" aria-label={group}>{Array.from({length:pages},(_,page)=><div className="equipmenttiles" key={page}>
   {Array.from({length:8},(_,slot)=>{const name=items[page*8+slot]||'';const path=sprites.get(name.toLowerCase());return <div className={'equipmenttile '+(!name?'empty':'')} key={slot} title={name||'Empty slot'}>
    {path?<img src={import.meta.env.BASE_URL+path} alt="" loading="lazy"/>:<Icon name="box" size={24}/>}
    <span>{name||'Empty'}</span></div>;})}
  </div>)}</div>
 </div>;
}
