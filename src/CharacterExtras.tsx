import type { Character, Entry } from './schema';
import { useState } from 'react';
import { NumberField } from './NumberField';
export const statNames=['Strength','Agility','Wisdom','Luck','Health','Mana','Min damage','Max damage','Accuracy','Mastery (%)','Defence','Critical chance (%)','Critical damage (%)','Movement speed (%)','Drop rate','Class EXP multiplier','Combat AFK gains (%)','Skill AFK gains (%)'];
export function CharacterExtras({character,cards,update}:{character:Character;cards:Entry[];update:(patch:Partial<Character>)=>void}) {
 const loadouts=character.cardLoadouts||[];
 const [customStat,setCustomStat]=useState('');
 const names=[...new Set([...statNames,...Object.keys(character.statValues||{})])];
 function changeLoadout(index:number,patch:Partial<(typeof loadouts)[number]>){
  update({cardLoadouts:loadouts.map((l,i)=>i===index?{...l,...patch}:l)});
 }
 return <>
  <details className="extraform"><summary>Character stats</summary><div className="calcfields">
   {names.map(name=><label key={name}>{name}<NumberField step="any" placeholder="—" value={character.statValues?.[name]}
    onValue={n=>update({statValues:{...character.statValues,[name]:n}})} onClear={()=>{const values={...character.statValues};delete values[name];update({statValues:values});}}/></label>)}
  </div><div className="customstat"><input placeholder="Custom stat name" value={customStat} onChange={e=>setCustomStat(e.target.value)}/>
   <button className="secondary" onClick={()=>{const name=customStat.trim();if(name&&!names.includes(name))update({statValues:{...character.statValues,[name]:0}});setCustomStat('');}}>Add stat</button></div></details>
  <details className="extraform"><summary>Card loadouts</summary>
   {loadouts.map((l,i)=><div className="loadout" key={i}>
    <label>Loadout name<input value={l.name} onChange={e=>changeLoadout(i,{name:e.target.value})}/></label>
    {l.cardIds.map((id,slot)=><label key={slot}>Card {slot+1}<select value={id} onChange={e=>changeLoadout(i,{cardIds:l.cardIds.map((v,j)=>j===slot?e.target.value:v)})}>
     <option value="">Empty slot</option>{id&&!cards.some(c=>c.id===id)&&<option value={id}>Unknown card</option>}
     {cards.map(c=><option key={c.id} value={c.id} disabled={l.cardIds.includes(c.id)&&id!==c.id}>{c.name}</option>)}
    </select></label>)}
    {l.cardIds.length<8&&<button className="secondary" onClick={()=>changeLoadout(i,{cardIds:[...l.cardIds,'']})}>Add slot</button>}
    <button className="danger" onClick={()=>update({cardLoadouts:loadouts.filter((_,j)=>j!==i)})}>Remove loadout</button>
   </div>)}
   <button className="secondary" onClick={()=>update({cardLoadouts:[...loadouts,{name:'Loadout '+(loadouts.length+1),cardIds:[]}]})}>Add loadout</button>
  </details>
 </>;
}
