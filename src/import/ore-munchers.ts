import type { OreMuncherProgress } from '../schema';
import { list, level } from './values';
import { oreMunchers } from '../ore-muncher-engine';
export function importOreMunchers(raw:Record<string,any>,p:OreMuncherProgress){
 const research=list(raw.Research),progress=list(research[19]),levels=list(research[20]);
 let ranks=0,upgrades=0;
 for(const m of oreMunchers){
  const rank=progress[2*m.index],exp=progress[2*m.index+1];
  if(rank!==undefined){p.ranks[m.index]=level(rank);ranks++;}
  if(exp!==undefined){const n=Number(exp);if(Number.isFinite(n)&&n>=0)p.experience[m.index]=n;}
  m.upgrades.forEach((_,u)=>{const i=5*m.index+u;if(levels[i]!==undefined){p.levels[i]=level(levels[i]);upgrades++;}});
 }
 return {ranks,upgrades};
}
