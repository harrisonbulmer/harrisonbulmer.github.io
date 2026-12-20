import type { Character, Entry } from '../schema';
import { classOptions } from '../data/classes';
import { CharacterExtras } from '../CharacterExtras';
import { NumberField } from '../NumberField';
import { Icon } from '../icons';
type Props={character:Character;cards:Entry[];onUpdate:(patch:Partial<Character>)=>void;onClose:()=>void;onDelete:()=>void};
export function CharacterEditor({character:c,cards,onUpdate,onClose,onDelete}:Props){
 return <div className="overlay" onMouseDown={onClose}><aside className="drawer" onMouseDown={e=>e.stopPropagation()}>
  <div className="drawerhead"><span className="eyebrow">CHARACTER DETAILS</span><button className="iconbutton" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div><h2>Edit character</h2>
  <div className="formstack"><label>Name<input value={c.name} onChange={e=>onUpdate({name:e.target.value})}/></label><label>Class<input list="class-options" value={c.className} onChange={e=>onUpdate({className:e.target.value})}/><datalist id="class-options">{classOptions.map(v=><option key={v} value={v}/>)}</datalist></label>
   <label>World<NumberField min={1} max={20} value={c.world} onValue={world=>onUpdate({world})}/></label><label>Map<input value={c.map} onChange={e=>onUpdate({map:e.target.value})}/></label><label>Combat level<NumberField value={c.combat} onValue={combat=>onUpdate({combat})}/></label>
   {Object.entries(c.skills).map(([s,v])=><label key={s}>{s}<NumberField value={v} onValue={n=>onUpdate({skills:{...c.skills,[s]:n}})}/></label>)}
   <button className="secondary" onClick={()=>{const s=window.prompt('Skill name');if(s?.trim())onUpdate({skills:{...c.skills,[s.trim()]:c.skills[s.trim()]||0}});}}>Add skill</button>
   <label>Preset<input value={c.preset} onChange={e=>onUpdate({preset:e.target.value})}/></label><label>Notes<textarea value={c.notes} onChange={e=>onUpdate({notes:e.target.value})}/></label>
   <CharacterExtras character={c} cards={cards} update={onUpdate}/>
   <button className="primary" onClick={onClose}>Done</button><button className="danger" onClick={()=>{if(window.confirm('Delete this character?'))onDelete();}}><Icon name="trash" size={16}/> Delete character</button>
  </div>
 </aside></div>;
}
