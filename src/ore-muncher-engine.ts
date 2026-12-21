import data from './data/ore-munchers.json';
import type { OreMuncherProgress } from './schema';
export const oreMunchers=data.munchers;
export type MuncherUpgrade=typeof oreMunchers[number]['upgrades'][number];
export const muncherLevel=(p:OreMuncherProgress,m:number,u:number)=>p.levels[m*5+u]||0;
export const muncherExpRequired=(rank:number)=>rank*rank+5*Math.pow(1.12,rank)+3*rank;
export function muncherCostMulti(p:OreMuncherProgress,rank:number){
 const bonus=(m:number,u:number)=>muncherLevel(p,m,u)*(oreMunchers[m]?.upgrades[u]?.bonus||0);
 return Math.max(0.001,1/(1+rank*(1+bonus(1,1))/100)/(1+bonus(3,1)/100)/(1+bonus(5,1)/100)/(1+2*p.eventDiscount));
}
export function muncherCost(p:OreMuncherProgress,m:number,u:number,level=muncherLevel(p,m,u)){
 const upgrade=oreMunchers[m].upgrades[u];
 return muncherCostMulti(p,p.ranks[m]||0)*upgrade.baseCost*Math.pow(upgrade.costGrowth,level);
}
export function muncherPlanCost(p:OreMuncherProgress,m:number,u:number,additional:number){
 const growth=oreMunchers[m].upgrades[u].costGrowth;
 const first=muncherCost(p,m,u);
 return growth===1?first*additional:first*(Math.pow(growth,additional)-1)/(growth-1);
}
export function muncherExpPerHour(p:OreMuncherProgress){
 const own=[0,2,4,6].reduce((sum,m)=>sum+muncherLevel(p,m,1)*oreMunchers[m].upgrades[1].bonus,0);
 return p.externalExpMulti*(1+own/100);
}
export function muncherBonus(p:OreMuncherProgress,m:number,u:number){
 return muncherLevel(p,m,u)*oreMunchers[m].upgrades[u].bonus;
}
