import art from '../data/tracker-art.json';
const files:Record<string,string>=art;
export function hasTrackerArt(key:string){return !!files[key];}
export function TrackerArt({name,size=36}:{name:string;size?:number}){
 if(!hasTrackerArt(name))return null;
 return <img className="trackerart" src={import.meta.env.BASE_URL+'tracker-art/'+name+'.png'} width={size} height={size} alt="" loading="lazy" draggable={false}/>;
}
