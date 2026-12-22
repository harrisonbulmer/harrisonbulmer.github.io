import type { Character } from '../schema';
import { NumberField } from '../NumberField';
import { EquipmentPreview } from './EquipmentPreview';
import { CharacterInventory } from './CharacterInventory';

export function CharacterCardDetails({character:c,view,onUpdate}:{character:Character;view:'Skills'|'Equipment'|'Inventory';onUpdate:(patch:Partial<Character>)=>void}) {
 return <div className="charcardtabs">
 {view==='Skills'?<div aria-label={c.name+' skills'} className="skillgrid">{Object.entries(c.skills).map(([s,v])=><label key={s}>{s}<NumberField value={v} onValue={n=>onUpdate({skills:{...c.skills,[s]:n}})}/></label>)}</div>
  :view==='Equipment'?<div aria-label={c.name+' equipment'}><EquipmentPreview equipment={c.equipment}/></div>
  :<CharacterInventory character={c}/>}
 </div>;
}
