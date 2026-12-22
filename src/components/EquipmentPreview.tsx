import itemIndex from '../data/toolbox-index.json';
import profileArt from '../data/profile-art.json';
import type { Character } from '../schema';
import { Icon } from '../icons';

const names=itemIndex.itemNames as Record<string,string>;
const sprites=new Map(profileArt.map(id=>[names[id]?.toLowerCase(),id]));
export function EquipmentPreview({equipment}:{equipment:Character['equipment']}) {
 const items=[...(equipment?.armor||[]),...(equipment?.tools||[]),...(equipment?.food||[])].filter(Boolean);
 return <div className="equipmentpreview"><b>Equipped items</b>{items.length?<div className="equipmenttiles">{items.map((name,i)=>{
  const id=sprites.get(name.toLowerCase());return <div className="equipmenttile" key={i}>
   {id?<img src={import.meta.env.BASE_URL+'profile-items/'+id+'.png'} alt="" loading="lazy"/>:<Icon name="box" size={24}/>}
   <span>{name}</span></div>;
 })}</div>:<small className="muted">No equipment recorded.</small>}</div>;
}
