import { useId, useState } from 'react';
import itemIndex from '../data/toolbox-index.json';
import { itemSprite } from '../item-sprites';
import type { Character } from '../schema';
import { Icon } from '../icons';
import goldenFoods from '../data/golden-food.json';

type Equipment=NonNullable<Character['equipment']>;
type Group='armor'|'tools'|'food';
type Slot={group:Group;index:number;label:string};
const goldenNames=new Set(goldenFoods.map(f=>f.name.toLowerCase()));
const names=itemIndex.itemNames as Record<string,string>;
const equipmentHints=['EquipmentHats1','EquipmentBows1','EquipmentShirts1','EquipmentPendant1','EquipmentPants1','EquipmentRings1','EquipmentShoes1','EquipmentRings1'];
const toolHints=['EquipmentTools2','EquipmentToolsHatchet3','FishingRod2','CatchingNet1','TrapBoxSet1','WorshipSkull1','DNAgun1'];
const specialHints=['EquipmentKeychain0','EquipmentKeychain0','Trophy1','EquipmentKeychain0','EquipmentKeychain0','Trophy1','EquipmentKeychain0','EquipmentKeychain0'];
const options=[...new Set(Object.values(names))].sort();

// Keep the original EquipOrder indices when presenting the game’s sections.
function slots(group:Group,start:number,min:number,items:string[],label:string):Slot[]{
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
 const specials=Array.from({length:8},(_,i):Slot=>({group:'armor',index:i+8,label:'Special '+(i+1)}));
 const tools=slots('tools',0,8,gear.tools,'Tool');
 const food=slots('food',0,8,gear.food,'Food');
 const change=(slot:Slot,value:string)=>{
  if(!onChange)return;
  const next=Array.from({length:Math.max(gear[slot.group].length,slot.index+1)},(_,i)=>i===slot.index?value:gear[slot.group][i]||'');
  onChange({...gear,[slot.group]:next,...(slot.group==='food'&&gear.food[slot.index]!==value?{
   foodQuantities:Array.from({length:Math.max(gear.foodQuantities?.length||0,slot.index+1)},(_,i)=>i===slot.index?0:gear.foodQuantities?.[i]||0)
  }:{})});
 };
 const tile=(slot:Slot)=>{
  const name=gear[slot.group][slot.index]||'';
  const hint=slot.group==='tools'?toolHints[slot.index]:slot.group==='armor'?(slot.index>=8?specialHints[slot.index-8]:equipmentHints[slot.index]):undefined;
  const path=itemSprite(name||hint||'');
  const golden=slot.group==='food'&&goldenNames.has(name.toLowerCase());
  const quantity=gear.foodQuantities?.[slot.index];
  const content=<>{path?<img src={path} alt="" loading="lazy"/>:!name&&slot.group==="tools"&&slot.index===7?<svg viewBox="0 0 48 48" width="78%" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" d="M6 10Q15 17 28 9C44 2 43 18 25 23S9 44 26 38L39 32"/></svg>:<Icon name={name?'box':'plus'} size={22}/>}
   {name&&<span>{name}{golden&&' · '+(quantity===undefined?'Quantity unknown':quantity.toLocaleString())}</span>}
   {golden&&<b className="foodquantity" title={quantity===undefined?'Quantity unknown':quantity.toLocaleString()}>
    {quantity===undefined?'?':quantity>=100000?quantity.toLocaleString(undefined,{notation:'compact',maximumFractionDigits:1}):quantity.toLocaleString()}
   </b>}</>;
  const key=slot.group+'-'+slot.index;
  return onChange?<button key={key} type="button" className={'equipmenttile '+(!name?'empty':'')+(editing?.group===slot.group&&editing.index===slot.index?' active':'')}
   title={slot.label+': '+(name||'Empty')} aria-label={slot.label+': '+(name||'Empty')} onClick={()=>setEditing(slot)}>{content}</button>:
   <div key={key} tabIndex={name?0:undefined} className={'equipmenttile '+(!name?'empty':'')} title={slot.label+': '+(name||'Empty')} aria-label={slot.label+': '+(name||'Empty')}>{content}</div>;
 };
 return <div className="equipmentpreview">
  <div className="equipmentpair">
   <div className="equipmentsection"><div className="equipmenttiles">{armor.map(tile)}</div><small>Equipment</small></div>
   <div className="equipmentsection"><div className="equipmenttiles">{tools.map(tile)}</div><small>Tools</small></div>
  </div>
  <div className="equipmentlower">
   <div className="equipmentsection"><small>Specials</small><div className="equipmenttiles">{specials.map(tile)}</div></div>
   <div className="equipmentsection"><small>Food</small><div className="equipmenttiles">{food.map(tile)}</div></div>
  </div>
  {onChange&&editing&&<div className="equipmentedit">
   <label>{editing.label}<input list={listId} value={gear[editing.group][editing.index]||''} placeholder="Empty" onChange={e=>change(editing,e.target.value)}/></label>
   {editing.group==='food'&&goldenNames.has((gear.food[editing.index]||'').toLowerCase())&&
    <label>Equipped quantity<input type="number" min={0} step={1} value={gear.foodQuantities?.[editing.index]??''}
     onChange={e=>{const value=Math.max(0,Math.floor(Number(e.target.value)||0));onChange({...gear,foodQuantities:Array.from({length:Math.max(gear.food.length,editing.index+1)},(_,i)=>i===editing.index?value:gear.foodQuantities?.[i]||0)});}}/></label>}
   <datalist id={listId}>{options.map(n=><option key={n} value={n}/>)}</datalist>
   <button className="secondary" onClick={()=>change(editing,'')}>Clear</button>
   <button className="secondary" onClick={()=>setEditing(null)}>Done</button>
  </div>}
 </div>;
}
