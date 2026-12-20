export type ModelId = 'accuracy'|'damage'|'mastery'|'defence'|'luckDrop'|'cardDrop'|'food'|'experience'|'nestedDrop'|'strengthHp'|'primaryCurve'|'speedCurve'|'wisdomMana'|'efficiencyRatio';
type Field = {label:string;initial:number;min?:number};
type Model = {formula:string;fields:Field[];calculate:(v:number[])=>number;unit:string};
export const models:Record<ModelId,Model> = {
 accuracy:{formula:'Hit chance = 142.5 × accuracy / required accuracy − 42.5',fields:[{label:'Your accuracy',initial:100},{label:'Accuracy for 100% hits',initial:150}],calculate:([a,r])=>{if(r<=0)return NaN;const x=142.5*a/r-42.5;return x<5?0:Math.min(100,x);},unit:'%'},
 damage:{formula:'Max damage ≈ (weapon power² / 9 + flat damage) × damage multiplier',fields:[{label:'Weapon power',initial:30},{label:'Flat damage',initial:100},{label:'Damage multiplier',initial:1.5}],calculate:([w,f,m])=>(w*w/9+f)*m,unit:'damage'},
 mastery:{formula:'Minimum damage = maximum damage × mastery / 100',fields:[{label:'Maximum damage',initial:1000},{label:'Mastery (%)',initial:35}],calculate:([d,m])=>d*m/100,unit:'damage'},
 defence:{formula:'Damage taken ≈ max(0, floor(0.6 + (attack − 2.5 × defence^0.8) / (1 + defence^2.5 / attack / 100)))',fields:[{label:'Monster attack',initial:100},{label:'Your defence',initial:30}],calculate:([a,d])=>a<=0?NaN:Math.max(0,Math.floor(.6+(a-2.5*d**.8)/(1+d**2.5/a/100))),unit:'damage'},
 luckDrop:{formula:'Luck contribution = 1.4 × [(LUK + 1)^0.37 − 1] / 40 below 1,000 LUK. At 1,000 or above use 1.4 × [0.5 × (LUK − 1,000) / (LUK + 2,500) + 0.297].',fields:[{label:'Luck',initial:100}],calculate:([l])=>1.4*(l<1000?((l+1)**.37-1)/40:.5*(l-1000)/(l+2500)+.297),unit:'wiki bonus units'},
 cardDrop:{formula:'Card drop multiplier = 1.2 + (sum of card drop bonuses / 100) × (1 + talent multiplier / 100)',fields:[{label:'Sum of bonuses (%)',initial:50},{label:'Talent multiplier bonus (%)',initial:0}],calculate:([b,t])=>1.2+b/100*(1+t/100),unit:'×'},
 food:{formula:'Food per hour ≈ damage per hit × region factor / min(food healing, max HP)',fields:[{label:'Damage per hit',initial:10},{label:'Region factor (300, 500 or 600)',initial:300},{label:'Food healing',initial:100},{label:'Max HP',initial:200}],calculate:([d,r,f,h])=>Math.min(f,h)<=0?NaN:d*r/Math.min(f,h),unit:'food/hour'},
 experience:{formula:'Class EXP = base EXP × class EXP multiplier',fields:[{label:'Base EXP',initial:100},{label:'EXP multiplier',initial:1.5}],calculate:([e,m])=>e*m,unit:'EXP'},
 nestedDrop:{formula:'Combined chance = (1 / first denominator) × (1 / second denominator)',fields:[{label:'First roll denominator',initial:334,min:1},{label:'Second roll denominator',initial:1235,min:1}],calculate:([a,b])=>a*b,unit:'1 in'},
 strengthHp:{formula:'Strength scaling component ≈ STR^1.05',fields:[{label:'Strength',initial:100}],calculate:([s])=>s**1.05,unit:'scaling units'},
 primaryCurve:{formula:'Community estimate: (x + 1)^0.37 − 1, divided by 40 below 1,000. At 1,000 or above use 0.5 × (x − 1,000) / (x + 2,500) + 0.255.',fields:[{label:'Primary stat',initial:100}],calculate:([x])=>x<1000?((x+1)**.37-1)/40:.5*(x-1000)/(x+2500)+.255,unit:'scaling units'},
 speedCurve:{formula:'Community estimate: [(AGI + 1)^0.4 − 1] / 88 below 1,000 AGI. At 1,000 or above use [0.5 × (AGI − 1,000) / (AGI + 2,500) + 0.371] / 2.2.',fields:[{label:'Agility',initial:100}],calculate:([x])=>x<1000?((x+1)**.4-1)/88:(.5*(x-1000)/(x+2500)+.371)/2.2,unit:'scaling units'},
 wisdomMana:{formula:'Base mana contribution = Wisdom × 1',fields:[{label:'Wisdom',initial:100}],calculate:([x])=>x,unit:'base mana'},
 efficiencyRatio:{formula:'Efficiency ratio = your efficiency / required efficiency',fields:[{label:'Your skill efficiency',initial:500},{label:'Required efficiency',initial:250}],calculate:([a,b])=>b>0?a/b:NaN,unit:'×'}
};
export type Stat = {name:string;group:'Primary'|'Combat'|'Skilling';description:string;source:string;model?:ModelId;note?:string};
const combat='Game_Mechanics_Combat';
const wiki=(page:string,anchor='')=>'https://idleon.wiki/wiki/'+page+(anchor?'#'+anchor:'');
const community='https://hackmd.io/dQ1q71q3TsaQoRbLKEKUSw';
export const stats:Stat[] = [
 {name:'Strength (STR)',group:'Primary',description:'Warrior damage, Archer accuracy, maximum health and critical damage.',source:wiki('Strength'),model:'strengthHp',note:'Community estimate of one scaling component. Total HP includes other bonuses. '+community},
 {name:'Agility (AGI)',group:'Primary',description:'Archer damage, Mage accuracy, movement speed and critical chance.',source:wiki('Agility'),model:'speedCurve',note:'Community estimate of the movement-speed contribution. Other bonuses affect the final speed.'},
 {name:'Wisdom (WIS)',group:'Primary',description:'Mage damage, Warrior accuracy, maximum mana and boss damage.',source:wiki('Wisdom'),model:'wisdomMana',note:'This is the base contribution described by the wiki.'},
 {name:'Boss damage from Wisdom',group:'Primary',description:'Wisdom contributes to boss damage.',source:wiki('Wisdom'),model:'primaryCurve',note:'Community estimate of the primary-stat contribution.'},
 {name:'Critical damage from Strength',group:'Primary',description:'Strength contributes to critical damage.',source:wiki('Strength'),model:'primaryCurve',note:'Community estimate of the primary-stat contribution.'},
 {name:'Critical chance from Agility',group:'Primary',description:'Agility contributes to critical chance.',source:wiki('Agility'),model:'primaryCurve',note:'Community estimate of the primary-stat contribution.'},
 {name:'Class EXP from Luck',group:'Primary',description:'Luck contributes to class experience gain.',source:wiki('Luck'),model:'primaryCurve',note:'Community estimate of the primary-stat contribution.'},
 {name:'Luck (LUK)',group:'Primary',description:'Beginner damage and accuracy, drop rate and class experience.',source:wiki('Drop_Rate','Luck'),model:'luckDrop'},
 {name:'Accuracy',group:'Combat',description:'Determines the chance to hit a monster relative to its accuracy requirement.',source:wiki(combat,'Accuracy'),model:'accuracy',note:'The result is limited to 0–100%. Chances below 5% count as zero.'},
 {name:'Damage',group:'Combat',description:'A hit rolls between minimum and maximum damage. Weapon power, flat bonuses and multipliers contribute.',source:wiki(combat,'Damage'),model:'damage',note:'The wiki gives a simplified formula. Individual bonus groups and talents can change the full calculation.'},
 {name:'Mastery',group:'Combat',description:'Raises the minimum hit relative to maximum damage.',source:wiki(combat,'Mastery'),model:'mastery'},
 {name:'Health (HP)',group:'Combat',description:'The amount of damage a character can sustain. Strength and bonuses affect maximum HP.',source:wiki(combat,'Health')},
 {name:'Mana (MP)',group:'Combat',description:'Used for abilities. Wisdom, talents and other bonuses affect maximum mana.',source:wiki(combat,'Mana')},
 {name:'Defence',group:'Combat',description:'Reduces incoming damage from monsters.',source:wiki('Game_Mechanics','Defence'),model:'defence',note:'The wiki notes that certain talents can modify the result.'},
 {name:'Critical chance',group:'Combat',description:'Chance for a hit to be critical. Agility contributes to it.',source:wiki('Agility')},
 {name:'Critical damage',group:'Combat',description:'Damage multiplier for critical hits. Strength contributes to it.',source:wiki('Strength')},
 {name:'Movement speed',group:'Combat',description:'Controls movement speed. Agility and other bonuses contribute.',source:wiki('Agility')},
 {name:'Drop rate',group:'Combat',description:'Improves the chance to roll loot tables. Luck contributes to drop rate.',source:wiki('Drop_Rate','Luck'),model:'luckDrop',note:'This calculator covers the Luck contribution only.'},
 {name:'Rare drop chance',group:'Combat',description:'A rare table must be rolled before an item on that table can be selected.',source:wiki('Drop_Rate','How_Drop_Rate_Works'),model:'nestedDrop',note:'Combines two independent 1-in-N rolls without other modifiers.'},
 {name:'Class EXP multiplier',group:'Combat',description:'Multiplies the base class experience from monsters.',source:wiki(combat,'Class_Exp_-_Experience_multiplier'),model:'experience'},
 {name:'Combat AFK gains',group:'Combat',description:'Affects the rate of kills credited while away. Damage, accuracy and survivability also matter.',source:wiki('Game_Mechanics','Fighting_AFK_gains')},
 {name:'Survivability',group:'Combat',description:'Combines incoming damage, health and food for AFK combat.',source:wiki(combat,'Survivability')},
 {name:'Multikill',group:'Combat',description:'Can increase main-drop quantities when damage reaches additional tiers.',source:wiki('Multikill')},
 {name:'Food consumption',group:'Combat',description:'Food usage depends on damage taken, healing and the region.',source:wiki('Game_Mechanics','Food_Consumption'),model:'food'},
 {name:'Card drop multiplier',group:'Combat',description:'Combines several card-drop bonuses and a talent multiplier.',source:wiki('Cards','Card_Drop_Chance'),model:'cardDrop'},
 {name:'Skill efficiency ratio',group:'Skilling',description:'Compares your efficiency to a resource requirement. Actual success and gains depend on the skill and resource.',source:wiki('Mining'),model:'efficiencyRatio'},
 ...[
  ['Mining efficiency','Mining','Determines the efficiency of mining a given ore deposit.'],
  ['Choppin efficiency','Choppin','Determines efficiency when harvesting logs.'],
  ['Fishing efficiency','Fishing','Affects success when catching fish at fishing spots.'],
  ['Catching efficiency','Catching','Affects success when catching insects.'],
  ['Smithing production speed','Smithing','Affects the rate of anvil production.'],
  ['Alchemy brew speed','Alchemy','Affects brewing progress in alchemy cauldrons.'],
  ['Trapping efficiency','Trapping','Affects trapping outcomes for critters.'],
  ['Worship efficiency','Worship','Affects soul gathering during worship.'],
  ['Construction build speed','Construction','Affects construction progress.'],
  ['Prowess','Game Mechanics','A skilling-related stat that can affect efficiency thresholds.'],
  ['Skill EXP multiplier','Game Mechanics','Multiplies experience earned from skilling.'],
  ['Skill AFK gains','Game Mechanics','Affects the rate of gains from away-time skilling.']
 ].map(([name,page,description]):Stat=>({name,group:'Skilling',description,source:wiki(page.replaceAll(' ','_'),page==='Game Mechanics'?'Skill_Stats':'')}))
];
