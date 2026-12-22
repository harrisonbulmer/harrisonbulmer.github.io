import { useState } from 'react';
import type { Character, Progress } from '../schema';
import { Icon } from '../icons';
import { NumberField } from '../NumberField';
import { characterCSV, download } from '../storage';
import { CharacterCardDetails } from '../components/CharacterCardTabs';
import { ClassIcon } from '../components/ClassIcon';
import { GoldenFoodTracker } from '../components/GoldenFoodTracker';
import '../components/equipment-preview.css';
type Props={progress:Progress;onUpdate:(id:string,patch:Partial<Character>)=>void;onProgress:(p:Progress)=>void;onEdit:(id:string)=>void;onProfile:(id:string)=>void;onNew:()=>void};
export function CharactersPage({progress,onUpdate,onProgress,onEdit,onProfile,onNew}:Props){
 const [world,setWorld]=useState('All');
 const [view,setView]=useState<'Skills'|'Equipment'|'Inventory'>('Skills');
 return <><div className="pagehead"><div className="eyebrow">YOUR ROSTER</div><h1>Characters</h1><p>Manage your character levels, locations and account milestones.</p></div>
  <div className="toolbar"><select value={world} onChange={e=>setWorld(e.target.value)}><option>All</option>{[...new Set(progress.characters.map(c=>c.world))].sort((a,b)=>a-b).map(w=><option key={w} value={w}>World {w}</option>)}</select><div className="spacer"/>
   <button className="secondary" onClick={()=>download('idleon-characters.csv',characterCSV(progress),'text/csv')}><Icon name="download" size={16}/> CSV</button><button className="primary" onClick={onNew}><Icon name="plus" size={17}/> Add character</button></div>
  <div className="tabs character-view-tabs" role="tablist" aria-label="All character details">
   {(['Skills','Equipment','Inventory'] as const).map(t=><button key={t} role="tab" aria-selected={view===t} className={view===t?'chosen':''} onClick={()=>setView(t)}>{t}</button>)}
  </div>
  <div className="charactergrid">{progress.characters.filter(c=>world==='All'||c.world===Number(world)).map((c,i)=><section className="panel charcard" key={c.id}>
   <div className="charhead"><span className={'avatar av'+i%4}><ClassIcon name={c.className}/></span><div><h3><button className="profilelink" onClick={()=>onProfile(c.id)}>{c.name}</button></h3><small>{c.className} · World {c.world}</small></div><button className="iconbutton" onClick={()=>onEdit(c.id)} aria-label={'Edit '+c.name}><Icon name="edit" size={18}/></button></div>
   <label>Combat level <NumberField value={c.combat} onValue={v=>onUpdate(c.id,{combat:v})}/></label>
   <CharacterCardDetails character={c} view={view} onUpdate={patch=>onUpdate(c.id,patch)}/>
   <div className="muted">{c.map||'No map recorded'} · {c.preset||'No preset'}</div><button className="secondary profileopen" onClick={()=>onProfile(c.id)}>View profile <Icon name="arrow" size={16}/></button>
  </section>)}</div>
  <GoldenFoodTracker progress={progress}/>
  <section className="panel accountpanel"><h2>Account milestones</h2><label>Account level<NumberField className="accountlevel" value={progress.accountLevel} onValue={v=>onProgress({...progress,accountLevel:v})}/></label>
   {[2,3,4,5,6,7].map(w=>{const m='Unlock World '+w;return <label className="checkrow" key={m}><input type="checkbox" checked={!!progress.milestones[m]} onChange={e=>onProgress({...progress,milestones:{...progress.milestones,[m]:e.target.checked}})}/>{m}</label>;})}
   <label>Account notes<textarea value={progress.notes} onChange={e=>onProgress({...progress,notes:e.target.value})}/></label>
  </section>
 </>;
}
