import { useMemo, useState } from 'react';
import type { Character, Entry } from './schema';
import { NumberField } from './NumberField';
import { Icon } from './icons';
import { statNames } from './CharacterExtras';
import { CardSprite, rankName } from './CardCollection';
import talentData from './data/talent-catalog.json';
import itemIndex from './data/toolbox-index.json';
import profileArt from './data/profile-art.json';
import './character-profile.css';

const talentCatalog=talentData as Record<string,{name:string;group:string;description:string}>;
const talentList=Object.values(talentCatalog).sort((a,b)=>a.name.localeCompare(b.name));
const gearArt=new Map(profileArt.map(id=>[itemIndex.itemNames[id as keyof typeof itemIndex.itemNames]?.toLowerCase(),id]));
const gearNames=[...gearArt.keys()].filter((n):n is string=>!!n).sort();
function GearArt({name}:{name:string}){
 const id=gearArt.get(name.toLowerCase());
 return id?<img className="profilegearart" src={import.meta.env.BASE_URL+'profile-items/'+id+'.png'} alt="" loading="lazy"/>:
  <span className="profilegearfallback"><Icon name={name?'box':'plus'} size={22}/></span>;
}
const standardSkills=['Mining','Smithing','Chopping','Fishing','Alchemy','Catching','Trapping','Construction','Worship','Cooking','Breeding','Laboratory','Sailing','Divinity','Gaming','Farming','Sneaking','Summoning','Spelunking','Research'];
type Tab='Overview'|'Skills'|'Stats'|'Equipment'|'Talents'|'Cards';
type Props={character:Character;characters:Character[];cards:Entry[];ranks:Record<string,number>;update:(patch:Partial<Character>)=>void;select:(id:string)=>void;back:()=>void;edit:()=>void;onGuide:()=>void};
export function CharacterProfile({character:c,characters,cards,ranks,update,select,back,edit,onGuide}:Props){
 const [tab,setTab]=useState<Tab>('Overview');
 const [talentPreset,setTalentPreset]=useState(0);
 const [talentSearch,setTalentSearch]=useState('');
 const [addSkill,setAddSkill]=useState('');
 const [addStat,setAddStat]=useState('');
 const [addTalent,setAddTalent]=useState('');
 const skills=[...new Set([...standardSkills,...Object.keys(c.skills)])];
 const stats=[...new Set([...statNames,...Object.keys(c.statValues||{})])];
 const presets=c.talentPresets||[];
 const p=presets[Math.min(talentPreset,Math.max(0,presets.length-1))];
 const loadouts=c.cardLoadouts||[];
 const equipment=c.equipment||{armor:[],tools:[],food:[]};
 const cardMap=useMemo(()=>new Map(cards.map(e=>[e.id,e])),[cards]);
 const changePreset=(index:number,patch:Partial<(typeof presets)[number]>)=>update({talentPresets:presets.map((v,i)=>i===index?{...v,...patch}:v)});
 const changeLoadout=(index:number,patch:Partial<(typeof loadouts)[number]>)=>update({cardLoadouts:loadouts.map((v,i)=>i===index?{...v,...patch}:v)});
 const changeGear=(group:keyof typeof equipment,slots:string[])=>update({equipment:{...equipment,[group]:slots}});
 const maxSkill=Math.max(1,...Object.values(c.skills));
 return <div className="profileview">
  <div className="profiletoolbar"><button className="textbutton" onClick={back}>← All characters</button>
   <label>Character<select value={c.id} onChange={e=>select(e.target.value)}>{characters.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label></div>
  <section className="panel profilehero"><span className="profileavatar">{c.name[0]?.toUpperCase()||'?'}</span>
   <div><div className="eyebrow">CHARACTER PROFILE</div><h1>{c.name}</h1><p>{c.className} · Combat Lv. {c.combat} · World {c.world}</p></div>
   <button className="secondary" onClick={edit}><Icon name="edit" size={16}/> Edit character</button></section>
  <div className="tabs profiletabs">{(['Overview','Skills','Stats','Equipment','Talents','Cards'] as Tab[]).map(t=><button key={t} className={tab===t?'chosen':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='Overview'&&<div className="profilecolumns">
   <section className="panel profilepanel"><h2>Character details</h2><div className="profilefacts">
    <div><small>Class</small><b>{c.className}</b></div><div><small>Combat level</small><b>{c.combat}</b></div>
    <div><small>World</small><b>{c.world}</b></div><div><small>Map</small><b>{c.map||'Not recorded'}</b></div>
    <div><small>Preset</small><b>{c.preset||'Not recorded'}</b></div></div>
    <label>Notes<textarea value={c.notes} onChange={e=>update({notes:e.target.value})} placeholder="Character notes"/></label></section>
   <section className="panel profilepanel"><h2>Skill overview</h2>
    {Object.entries(c.skills).sort((a,b)=>b[1]-a[1]).map(([name,value])=><div className="profileskillbar" key={name}>
     <span>{name}</span><div className="progressbar"><i style={{width:value/maxSkill*100+'%'}}/></div><b>{value}</b></div>)}
    <button className="textbutton" onClick={()=>setTab('Skills')}>Edit skills →</button></section>
  </div>}
  {tab==='Skills'&&<section className="panel profilepanel"><h2>Skill levels</h2><div className="profilefieldgrid">
   <label>Combat<NumberField value={c.combat} onValue={combat=>update({combat})}/></label>
   {skills.map(s=><label key={s}>{s}<NumberField value={c.skills[s]} placeholder="—" onValue={n=>update({skills:{...c.skills,[s]:n}})}
    onClear={()=>{const next={...c.skills};delete next[s];update({skills:next});}}/></label>)}
  </div><div className="customstat"><input placeholder="Custom skill" value={addSkill} onChange={e=>setAddSkill(e.target.value)}/>
   <button className="secondary" onClick={()=>{if(addSkill.trim())update({skills:{...c.skills,[addSkill.trim()]:c.skills[addSkill.trim()]||0}});setAddSkill('');}}>Add skill</button></div></section>}
  {tab==='Stats'&&<section className="panel profilepanel"><h2>Recorded stats</h2><p className="muted">Enter values from the game. Empty fields are unrecorded.</p>
   <div className="profilefieldgrid">{stats.map(s=><label key={s}>{s}<NumberField step="any" placeholder="—" value={c.statValues?.[s]}
    onValue={n=>update({statValues:{...c.statValues,[s]:n}})} onClear={()=>{const next={...c.statValues};delete next[s];update({statValues:next});}}/></label>)}</div>
   <div className="customstat"><input placeholder="Custom stat" value={addStat} onChange={e=>setAddStat(e.target.value)}/>
    <button className="secondary" onClick={()=>{if(addStat.trim())update({statValues:{...c.statValues,[addStat.trim()]:c.statValues?.[addStat.trim()]||0}});setAddStat('');}}>Add stat</button></div>
  </section>}
  {tab==='Equipment'&&<section className="panel profilepanel"><h2>Equipment</h2><button className="secondary" onClick={onGuide}>View recommended gear</button><p className="muted">Edit the items in each recorded equipment slot.</p>
   <datalist id="equipment-options">{gearNames.map(n=><option key={n} value={n}/>)}</datalist>
   {(['armor','tools','food'] as const).map(group=><div className="profilegroup" key={group}><h3>{group[0].toUpperCase()+group.slice(1)}</h3>
    <div className="profilefieldgrid">{equipment[group].map((item,i)=><label className="profilegear" key={i}><GearArt name={item}/>Slot {i+1}<input list="equipment-options" value={item} placeholder="Empty" onChange={e=>changeGear(group,equipment[group].map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
    <button className="secondary" onClick={()=>changeGear(group,[...equipment[group],''])}>Add slot</button></div>)}
  </section>}
  {tab==='Talents'&&<section className="panel profilepanel"><h2>Talent presets</h2>
   <div className="toolbar"><select value={p?Math.min(talentPreset,presets.length-1):''} onChange={e=>setTalentPreset(Number(e.target.value))}>
    {!presets.length&&<option value="">No presets</option>}{presets.map((v,i)=><option key={i} value={i}>{v.name}</option>)}</select>
    <button className="secondary" onClick={()=>{update({talentPresets:[...presets,{name:'Preset '+(presets.length+1),levels:{}}]});setTalentPreset(presets.length);}}>Add preset</button></div>
   {p&&<><label>Preset name<input value={p.name} onChange={e=>changePreset(talentPreset,{name:e.target.value})}/></label>
    <input className="listsearch" placeholder="Filter talents..." value={talentSearch} onChange={e=>setTalentSearch(e.target.value)}/>
    <div className="profilefieldgrid">{Object.entries(p.levels).filter(([name])=>name.toLowerCase().includes(talentSearch.toLowerCase())).map(([name,value])=>{
     const talent=talentList.find(t=>t.name===name);
     return <label className="profiletalent" key={name} title={talent?.description}><b>{name}</b><small>{talent?.group||'Custom talent'}</small>
      <NumberField value={value} onValue={n=>changePreset(talentPreset,{levels:{...p.levels,[name]:n}})}/></label>;
    })}</div>
    <div className="customstat"><input list="talent-options" placeholder="Add talent" value={addTalent} onChange={e=>setAddTalent(e.target.value)}/>
     <datalist id="talent-options">{talentList.map(t=><option key={t.name} value={t.name}>{t.group}</option>)}</datalist>
     <button className="secondary" onClick={()=>{if(addTalent.trim())changePreset(talentPreset,{levels:{...p.levels,[addTalent.trim()]:p.levels[addTalent.trim()]||0}});setAddTalent('');}}>Add talent</button></div>
    <button className="danger" onClick={()=>{update({talentPresets:presets.filter((_,i)=>i!==talentPreset)});setTalentPreset(0);}}>Remove preset</button></>}
  </section>}
  {tab==='Cards'&&<section className="panel profilepanel"><h2>Card loadouts</h2>
   {loadouts.map((l,i)=><div className="profilegroup" key={i}><label>Loadout name<input value={l.name} onChange={e=>changeLoadout(i,{name:e.target.value})}/></label>
    <div className="profilecards">{Array.from({length:8},(_,slot)=>{
     const id=l.cardIds[slot]||'',entry=cardMap.get(id);
     return <div className="profilecard" key={slot}>{entry?<CardSprite entry={entry} rank={ranks[id]||0} small/>:<span className="profilecardempty">+</span>}
      <select aria-label={'Card slot '+(slot+1)} value={id} onChange={e=>{const ids=Array.from({length:8},(_,j)=>j===slot?e.target.value:l.cardIds[j]||'');changeLoadout(i,{cardIds:ids});}}>
       <option value="">Empty slot</option>{cards.map(card=><option key={card.id} value={card.id}>{card.name}</option>)}</select>
      {entry&&<small>{rankName(ranks[id]||0)}</small>}</div>;
    })}</div><button className="danger" onClick={()=>update({cardLoadouts:loadouts.filter((_,j)=>j!==i)})}>Remove loadout</button></div>)}
   <button className="secondary" onClick={()=>update({cardLoadouts:[...loadouts,{name:'Loadout '+(loadouts.length+1),cardIds:[]}]})}>Add loadout</button>
  </section>}
 </div>;
}
