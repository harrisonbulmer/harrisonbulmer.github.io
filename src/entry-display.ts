import type { Entry } from './schema';
export function entryWorldLabel(entry:Entry){
 const label=(world:number)=>world?'World '+world:'Location unverified';
 if(!entry.locations?.length)return label(entry.world);
 const worlds=[...new Set(entry.locations.map(l=>l.world))].sort((a,b)=>a-b);
 return worlds.length===1?label(worlds[0]):'Earliest known · World '+worlds[0]+' · '+worlds.length+' worlds';
}
export function entryIcon(kind:string){return ({item:'box',monster:'mountain',npc:'users',vendor:'box',recipe:'flask',stamp:'stamp',statue:'statue',card:'cards'} as Record<string,string>)[kind]||'box';}
