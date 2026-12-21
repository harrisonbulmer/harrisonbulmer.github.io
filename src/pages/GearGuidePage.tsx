import { useState } from 'react';
import type { Progress } from '../schema';
import { gearGoals, gearPlans, recommendGear, type GearContext, type GearGoal, type GearItem } from '../gear-guide';
import { NumberField } from '../NumberField';
import { TrackerArt } from '../components/TrackerArt';
import { highestWorld } from '../planner-engine';
import './gear-guide.css';

function GearArt({item}:{item:GearItem}){
 if(item.art==='profile')return <img className="gearart" src={import.meta.env.BASE_URL+'profile-items/'+item.id+'.png'} alt="" loading="lazy"/>;
 if(item.art==='tracker')return <TrackerArt name={'recipe-'+item.id} size={48}/>;
 return <span className="gearart gearblank" aria-hidden="true">◇</span>;
}
function bonusText(b:GearItem['bonuses'][number]){
 const label=b.label.replaceAll('_',' ').replaceAll('%','').trim().toLowerCase()
  .replace(/efficinc(y|ey)/g,'efficiency').replace(/efficincy/g,'efficiency').replace(/fishin /g,'fishing ');
 return '+'+b.value+(b.label.includes('%')?'% ':' ')+label;
}
export function GearGuidePage({progress,initialCharacter}:{progress:Progress;initialCharacter?:string|null}){
 const [characterId,setCharacterId]=useState(initialCharacter||progress.characters[0]?.id||'');
 const [goal,setGoal]=useState<GearGoal>('Combat');
 const [preview,setPreview]=useState<Omit<GearContext,'className'>|null>(null);
 const [stageChoice,setStageChoice]=useState('auto');
 const character=progress.characters.find(c=>c.id===characterId)||progress.characters[0];
 const world=Math.max(1,Math.min(7,highestWorld(progress)||character?.world||1));
 const recorded={world,combat:character?.combat||1,skill:goal==='Combat'?0:character?.skills[goal]||0};
 const values=preview||recorded;
 const context={...values,className:character?.className||'Beginner'};
 const result=recommendGear(context,goal);
 const change=(patch:Partial<typeof recorded>)=>{setPreview({...values,...patch});setStageChoice('custom');};
 const selectStage=(choice:string)=>{
  setStageChoice(choice);
  if(choice==='auto'){setPreview(null);return;}
  if(choice==='custom')return;
  const stage=gearPlans.stages[Number(choice)];
  if(stage)setPreview({world:stage.world,combat:stage.combat,skill:stage.skill});
 };
 const next=gearPlans.stages.find(s=>s.world>values.world||s.combat>values.combat&&s.world<=values.world);
 return <><div className="pagehead"><div className="eyebrow">CHARACTER PLANNING</div><h1>Gear guide</h1>
  <p>Suggested combat and skill equipment by world, class and level.</p></div>
  <section className="panel planningpanel"><h2>Choose a loadout</h2>
   <div className="tabs petfilters">{gearGoals.map(g=><button key={g} className={goal===g?'chosen':''} onClick={()=>{setGoal(g);setPreview(null);setStageChoice('auto');}}>{g}</button>)}</div>
   <div className="gearcontrols">
    <label>Character<select value={character?.id||''} onChange={e=>{setCharacterId(e.target.value);setPreview(null);setStageChoice('auto');}}>
     {!character&&<option value="">No characters</option>}{progress.characters.map(c=><option key={c.id} value={c.id}>{c.name} · {c.className}</option>)}</select></label>
    <label>Progression stage<select value={stageChoice} onChange={e=>selectStage(e.target.value)}>
     <option value="auto">Recorded progress</option><option value="custom">Custom preview</option>
     {gearPlans.stages.map((s,i)=><option key={i} value={i}>World {s.world} · {s.label} · Lv. {s.combat}</option>)}</select></label>
    <label>World<select value={values.world} onChange={e=>change({world:Number(e.target.value)})}>
     {Array.from({length:7},(_,i)=><option key={i} value={i+1}>World {i+1}</option>)}</select></label>
    <label>Combat level<NumberField value={values.combat} min={1} onValue={combat=>change({combat})}/></label>
    {goal!=='Combat'&&<label>{goal} level<NumberField value={values.skill} onValue={skill=>change({skill})}/></label>}
   </div>
   {preview&&<p className="muted">Preview only. <button className="textbutton" onClick={()=>selectStage('auto')}>Return to recorded progress</button></p>}
   {!character&&<p className="muted">Add a character to personalise the guide.</p>}
  </section>
  <section className="panel planningpanel"><div className="gearheading"><div><div className="eyebrow">RECOMMENDED LOADOUT</div>
   <h2>{goal==='Combat'?'Combat':goal+' efficiency'} · {result.stage?.label||'Starter'}</h2></div></div>
   <p className="muted">{goal==='Combat'?'Prioritise enough accuracy and defence to push your current map, then damage.':`Prioritise ${result.skillStat}, relevant efficiency bonuses and a higher skill tool. Compare actual efficiency in game.`}</p>
   <div className="geargrid">{result.slots.map(({slot,item,reason})=><a className="gearcard" key={slot} href={item.url} target="_blank" rel="noreferrer">
    <div className="gearcardhead"><GearArt item={item}/><div><small>{slot}</small><b>{item.name}</b></div></div>
    <span>Level {item.level}{item.class!=='ALL'?' · '+item.class.toLowerCase():''}</span>
    <small>{reason}</small>
    {!!item.power&&<small>+{item.power} weapon power</small>}
    {!!item.defence&&<small>+{item.defence} defence</small>}
    {Object.entries(item.stats).filter(([,n])=>n>0).map(([s,n])=><small key={s}>+{n} {s}</small>)}
    {item.bonuses.map((b,i)=><small className="gearbonus" key={i}>{bonusText(b)}</small>)}
   </a>)}</div>
   {goal==='Combat'&&result.set&&<p className="muted">Set bonus · {result.set.bonus}. Activate the full set or hand it in at the Armour Smithy. Some sets require a tool or weapon.</p>}
   {result.nextTool&&<p className="muted">Next tool target · <a href={result.nextTool.item.url} target="_blank" rel="noreferrer">{result.nextTool.item.name}</a> · Skill level {result.nextTool.item.level} · World {result.nextTool.world}</p>}
   {next&&<p className="muted">Next combat armour milestone · {next.label} · World {next.world}, combat level {next.combat}.</p>}
  </section>
  <section className="panel planningpanel"><h2>Before crafting</h2>
   <p className="muted">These are suggested milestones. Recipe, boss and task unlocks may still be needed. Class-restricted pieces are replaced with available armour. Later gear can outperform skill pieces depending on upgrades and account bonuses.</p>
   <p><a href="https://www.digitaltq.com/wiki/idleon/equipment-sets" target="_blank" rel="noreferrer">Equipment sets reference ↗</a> · <a href="https://idleon.guide/mining-build/" target="_blank" rel="noreferrer">Skilling guide ↗</a></p>
  </section>
 </>;
}
