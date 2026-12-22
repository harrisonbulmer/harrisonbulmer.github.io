import { itemSprite } from '../../item-sprites';
import { Icon } from '../../icons';

export function CraftItemArt({id,size=32}:{id:string;size?:number}){
 const file=itemSprite(id);
 return file?<img className="craftitemart" src={file} width={size} height={size} alt="" loading="lazy" draggable={false}/>:
  <span className="craftitemfallback" style={{width:size,height:size}} aria-hidden="true"><Icon name="box" size={size*0.65}/></span>;
}
