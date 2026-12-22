import craft from './data/craft-art.json';
import printer from './data/printer-art.json';
import profile from './data/profile-art.json';
import extra from './data/item-sprites.json';
import index from './data/toolbox-index.json';

const paths=new Map(Object.entries<string>(craft));
for(const [folder,ids] of [['printer-items',printer],['profile-items',profile],['item-sprites',extra]] as const){
 for(const id of ids)paths.set(id,folder+'/'+id+'.png');
}
// Toolbox lists the dungeon Wooden Spear without a separate image.
paths.set('DungWeaponBow1',paths.get('TestObj1')!);
const normalize=(name:string)=>name.replaceAll('_',' ').trim().toLowerCase();
const byName=new Map<string,string>();
for(const [id,name] of Object.entries(index.itemNames)){
 if(paths.has(id))byName.set(normalize(name),id);
}
export function itemSprite(id:string){
 const path=paths.get(id)??paths.get(byName.get(normalize(id))||'');
 return path?import.meta.env.BASE_URL+path:undefined;
}
