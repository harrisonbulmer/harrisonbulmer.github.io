import { useId, useState } from 'react';
import itemIndex from '../data/toolbox-index.json';
import { itemSprite } from '../item-sprites';
import type { Character } from '../schema';
import { Icon } from '../icons';

type Equipment=NonNullable<Character['equipment']>;
type Slot={group:keyof Equipment;index:number;label:string};
const names=itemIndex.itemNames as Record<string,string>;
const equipmentHints=['EquipmentHats1','EquipmentBows1','EquipmentShirts1','EquipmentPendant1','EquipmentPants1','EquipmentRings1','EquipmentShoes1','EquipmentRings1'];
const toolHints=['EquipmentTools2','EquipmentToolsHatchet3','FishingRod2','CatchingNet1','TrapBoxSet1','WorshipSkull1','DNAgun1'];
const options=[...new Set(Object.values(names))].sort();

// Keep the original EquipOrder indices when presenting the game’s sections.
function slots(group:keyof Equipment,start:number,min:number,items:string[],label:string):Slot[]{
 let last=start+min;
 for(let i=start;i<items.length;i++)if(items[i])last=Math.max(last,i+1);
 return Array.from({length:last-start},(_,i)=>({group,index:start+i,label:label+' '+(i+1)}));
}

export function EquipmentPreview({equipment,onChange}:{equipment:Character['equipment'];onChange?:(value:Equipment)=>void}) {
 const gear=equipment||{armor:[],tools:[],food:[]};
 const [editing,setEditing]=useState<Slot|null>(null);
 const listId=useId();
 const armor=Array.from({length:8},(_,index):Slot=>({group:'armor',index,label:'Equipment '+(index+1)}));
 // The first eight armor entries are equipment. Later entries are specials.
 const specials=slots('armor',8,4,gear.armor,'Special');
 const tools=slots('tools',0,8,gear.tools,'Tool');
 const food=slots('food',0,8,gear.food,'Food');
 const change=(slot:Slot,value:string)=>{
  if(!onChange)return;
  const next=Array.from({length:Math.max(gear[slot.group].length,slot.index+1)},(_,i)=>i===slot.index?value:gear[slot.group][i]||'');
  onChange({...gear,[slot.group]:next});
 };
 const tile=(slot:Slot)=>{
  const name=gear[slot.group][slot.index]||'';
  const hint=slot.group==='tools'?toolHints[slot.index]:slot.group==='armor'?equipmentHints[slot.index]:undefined;
  const path=itemSprite(name||hint||'');
  const content=<>{path?<img src={path} alt="" loading="lazy"/>:!name&&slot.group==="tools"&&slot.index===7?<svg viewBox="0 0 48 48" width="78%" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" d="M6 10Q15 17 28 9C44 2 43 18 25 23S9 44 26 38L39 32"/></svg>:<Icon name={name?'box':'plus'} size={22}/>}
   {name&&<span>{name}</span>}</>;
  const key=slot.group+'-'+slot.index;
  return onChange?<button key={key} type="button" className={'equipmenttile '+(!name?'empty':'')+(editing?.group===slot.group&&editing.index===slot.index?' active':'')}
   title={slot.label+': '+(name||'Empty')} aria-label={slot.label+': '+(name||'Empty')} onClick={()=>setEditing(slot)}>{content}</button>:
   <div key={key} tabIndex={name?0:undefined} className={'equipmenttile '+(!name?'empty':'')} title={slot.label+': '+(name||'Empty')} aria-label={slot.label+': '+(name||'Empty')}>{content}</div>;
 };
 return <div className="equipmentpreview">
  <div className="equipmentpair">
   <div className="equipmentsection"><div className="equipmenttiles">{tools.map(tile)}</div><small>Tools</small></div>
   <div className="equipmentsection"><div className="equipmenttiles">{armor.map(tile)}</div><small>Equipment</small></div>
  </div>
  <div className="equipmentlower">
   <div className="equipmentsection"><small>Specials</small><div className="equipmenttiles">{specials.map(tile)}</div></div>
   <div className="equipmentsection"><small>Food</small><div className="equipmenttiles">{food.map(tile)}</div></div>
  </div>
  {onChange&&editing&&<div className="equipmentedit">
   <label>{editing.label}<input list={listId} value={gear[editing.group][editing.index]||''} placeholder="Empty" onChange={e=>change(editing,e.target.value)}/></label>
   <datalist id={listId}>{options.map(n=><option key={n} value={n}/>)}</datalist>
   <button className="secondary" onClick={()=>change(editing,'')}>Clear</button>
   <button className="secondary" onClick={()=>setEditing(null)}>Done</button>
  </div>}
 </div>;
}
