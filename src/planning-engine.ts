import catalog from './data/planning-catalog.json';
export { catalog };
export type Recipe=typeof catalog.recipes[number];
export function craftTotals(chosen:Record<string,number>){
 const recipes=new Map(catalog.recipes.map(r=>[r.id,r]));
 const order:string[]=[],seen=new Set<string>(),visiting=new Set<string>(),cycles=new Set<string>();
 const names=new Map<string,string>();
 function visit(id:string){
  if(visiting.has(id)){cycles.add(id);return;}
  if(seen.has(id))return;
  visiting.add(id);
  const r=recipes.get(id);
  if(r){names.set(id,r.name);for(const m of r.materials){names.set(m.id,m.name);visit(m.id);}}
  visiting.delete(id);seen.add(id);order.push(id);
 }
 const demand:Record<string,number>={};
 for(const [id,n] of Object.entries(chosen))if(n>0&&recipes.has(id)){demand[id]=n;visit(id);}
 const raw:{id:string;name:string;amount:number}[]=[];
 for(const id of order.reverse()){
  const n=demand[id]||0;if(!n)continue;
  const r=recipes.get(id);
  if(!r||cycles.has(id)){raw.push({id,name:names.get(id)||id,amount:n});continue;}
  const batches=Math.ceil(n/r.output);
  for(const m of r.materials)demand[m.id]=(demand[m.id]||0)+batches*m.amount;
 }
 return {raw:raw.sort((a,b)=>a.name.localeCompare(b.name)),cycles:[...cycles]};
}
type VaultDiscounts={vaultDiscount:number;vaultDarts:number;vaultCompanion:number;vaultMax?:Record<string,number>};
export function vaultCost(index:number,level:number,levels:Record<string,number>,discounts:VaultDiscounts){
 const u=catalog.vault[index];if(!u)return 0;
 // Toolbox applies the vault discount only to upgrades 0–32.
 const vaultLevel=index===13?level:levels['13']||0;
 const vaultReduction=1/(1+vaultLevel*catalog.vault[13].bonus/100);
 const darts=1/(1+discounts.vaultDarts/100);
 const companion=Math.max(0.1,1-discounts.vaultCompanion/100);
 const sushi=Math.max(0.1,1-discounts.vaultDiscount/100);
 const factor=(index<33?Math.max(0.001,vaultReduction*darts):Math.max(0.01,darts)*Math.pow(1.1,Math.max(0,index-61)))*companion*sushi;
 return factor*(level+(u.base+level)*Math.pow(u.scale,level));
}
export function vaultRemaining(index:number,levels:Record<string,number>,discounts:VaultDiscounts){
 const u=catalog.vault[index];let total=0;
 const max=discounts.vaultMax?.[index]||u.max;
 for(let l=Math.min(levels[index]||0,max);l<max;l++)total+=vaultCost(index,l,levels,discounts);
 return total;
}
export const formatAmount=(n:number)=>Number.isFinite(n)?(n>=1e9? n.toExponential(3):new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(n)):'—';
export const alchemyUpgrades=[
 ...['Power','Quicc','High-IQ','Kazam'].flatMap((name,i)=>['Speed','New bubble chance','Boost requirement'].map((label,j)=>({id:`cauldron-${i}-${j}`,group:name,label,max:[150,125,100][j]}))),
 ...['Water Drops','Liquid N2','Trench H2O','Toxic Hg'].flatMap((name,i)=>['Regeneration','Capacity'].map((label,j)=>({id:`liquid-${i}-${j}`,group:name,label,max:[100,80][j]}))),
 ...['Vial attempts','Vial RNG'].map((label,j)=>({id:`vial-${j}`,group:'Vials',label,max:[15,45][j]})),
 ...['Brew speed','Extra EXP'].map((label,j)=>({id:`player-${j}`,group:'Player',label,max:undefined}))
];
