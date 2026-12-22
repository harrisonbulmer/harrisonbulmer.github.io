import type { Character } from './schema';

export function occupiedInventorySlots(items:Character['inventory']){
 return new Map((items||[])
  .filter(item=>item.amount>0&&!!item.raw.trim()&&!/^(blank|lockedinvspace|0|null|undefined)$/i.test(item.raw.trim()))
  .map(item=>[item.slot,item] as const));
}

