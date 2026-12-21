import data from './data/alchemy-construction.json';

export const bubbleGoals=['Balanced','Combat','Mining','Chopping','Fishing','Catching','Account bonuses'] as const;
export type BubbleGoal=typeof bubbleGoals[number];
// Priorities are practical starting points. Availability is determined by the player's levels.
const priorities:Record<Exclude<BubbleGoal,'Balanced'>,string[]>={
 Combat:['Shaquracy','Fmj','Brittley Spears','Quick Slap','Bow Power','Name I Guess','Bappity Boopity'],
 Mining:['Orange Bargain','Hearty Diggy','Stronk Tools','Wyoming Blood','Roid Ragin'],
 Chopping:['Purple Bargain','Hocus Choppus','Le Brain Tools','Molto Loggo'],
 Fishing:['Orange Bargain','Stronk Tools','Sploosh Sploosh','Reely Smart'],
 Catching:['Green Bargain','Sanic Tools','Cuz I Catch Em All','Bug²'],
 'Account bonuses':['Orange Bargain','Green Bargain','Purple Bargain','Yellow Bargain','Stamp Tramp','Sample It','Diamond Chef','Quickdraw Quiver']
};
const balanced=['Orange Bargain','Green Bargain','Purple Bargain','Yellow Bargain','Shaquracy','Fmj','Brittley Spears','Sample It','Diamond Chef','Quick Slap'];
export function recommendBubbles(levels:Record<string,number>,goal:BubbleGoal){
 const order=goal==='Balanced'?balanced:[...priorities[goal],...balanced];
 const rank=(name:string)=>{const i=order.indexOf(name);return i<0?999:i;};
 return data.bubbles.filter(b=>(levels[b.id]||0)>0&&rank(b.name)<999)
  .sort((a,b)=>rank(a.name)-rank(b.name)||(levels[a.id]||0)-(levels[b.id]||0));
}
