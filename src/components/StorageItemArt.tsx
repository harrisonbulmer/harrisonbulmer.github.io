import index from '../data/toolbox-index.json';
import craft from '../data/craft-art.json';
import printer from '../data/printer-art.json';
import profile from '../data/profile-art.json';
import { Icon } from '../icons';

const names=index.itemNames as Record<string,string>;
const printerSet=new Set(printer),profileSet=new Set(profile);
export const storageItemName=(raw:string)=>names[raw]||raw.replaceAll('_',' ');

export function StorageItemArt({raw}:{raw:string}){
 const path=(craft as Record<string,string>)[raw]||
  (printerSet.has(raw)?'printer-items/'+raw+'.png':profileSet.has(raw)?'profile-items/'+raw+'.png':'');
 return path?<img src={import.meta.env.BASE_URL+path} alt="" loading="lazy" className="storageart"/>:
  <span className="storageart storageartfallback"><Icon name="box" size={23}/></span>;
}
