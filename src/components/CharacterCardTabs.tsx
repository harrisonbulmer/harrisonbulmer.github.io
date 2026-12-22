import { useState } from 'react';
import type { Character } from '../schema';
import { NumberField } from '../NumberField';
import { EquipmentPreview } from './EquipmentPreview';

export function CharacterCardTabs({character:c,onUpdate}:{character:Character;onUpdate:(patch:Partial<Character>)=>void}) {
 const [tab,setTab]=useState<'Skills'|'Equipment'>('Skills');
 return <div className="charcardtabs"><div className="equipgroups main" role="tablist" aria-label={c.name+' details'}>
  {(['Skills','Equipment'] as const).map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}
 </div>
 {tab==='Skills'?<div role="tabpanel" aria-label="Skills" className="skillgrid">{Object.entries(c.skills).map(([s,v])=><label key={s}>{s}<NumberField value={v} onValue={n=>onUpdate({skills:{...c.skills,[s]:n}})}/></label>)}</div>
  :<div role="tabpanel" aria-label="Equipment"><EquipmentPreview equipment={c.equipment}/></div>}
 </div>;
}
