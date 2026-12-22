import classes from '../data/class-art.json';
export function ClassIcon({name}:{name:string}) {
 const id=(classes as Record<string,number>)[name.trim().toLowerCase()];
 return id!==undefined?<img className="classicon" src={import.meta.env.BASE_URL+'class-icons/'+id+'.png'} alt={name+' class'} loading="lazy"/>:
  <span className="classicon classfallback" aria-label={name+' class'}>{name[0]?.toUpperCase()||'?'}</span>;
}
