import art from '../../data/craft-art.json';
import { Icon } from '../../icons';

const files=art as Record<string,string>;
export function CraftItemArt({id,size=32}:{id:string;size?:number}){
 const file=files[id];
 return file?<img className="craftitemart" src={import.meta.env.BASE_URL+file} width={size} height={size} alt="" loading="lazy" draggable={false}/>:
  <span className="craftitemfallback" style={{width:size,height:size}} aria-hidden="true"><Icon name="box" size={size*0.65}/></span>;
}
