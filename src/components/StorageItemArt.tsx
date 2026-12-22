import index from '../data/toolbox-index.json';
import { itemSprite } from '../item-sprites';
import { Icon } from '../icons';

const names=index.itemNames as Record<string,string>;
export const storageItemName=(raw:string)=>names[raw]||raw.replaceAll('_',' ');

export function StorageItemArt({raw}:{raw:string}){
 const path=itemSprite(raw);
 return path?<img src={path} alt="" loading="lazy" className="storageart"/>:
  <span className="storageart storageartfallback"><Icon name="box" size={23}/></span>;
}
