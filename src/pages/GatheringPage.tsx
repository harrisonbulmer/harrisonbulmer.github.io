import { useMemo, useState } from 'react';
import { analyzeGathering, formatBonus, gatheringData, gatheringSnapshotDate, hasEfficiency, skillLevel, sortRecommendations, toolboxBreakdownTotal, type BonusUnit, type GatherSkill, type GatherSort } from '../gathering-engine';
import { emptyGathering, type Progress, type GatheringProgress } from '../schema';
import { CompactNumberField } from '../CompactNumberField';
import { compactNumber } from '../compact-number';
import { withGatheringDifficulty } from '../gathering-difficulty';
import { itemSprite } from '../item-sprites';
import './gathering.css';

type Props={skill:GatherSkill;progress:Progress;update:(fn:(p:Progress)=>Progress)=>void};
const fmt=(n:number|null|undefined)=>n==null?'—':compactNumber(n);
const sortLabels:Record<GatherSort,string>={value:'Best value for cost',overall:'Most over next 10 levels',gains:'Largest estimated gains',cheap:'Cheapest attainable',difficulty:'Easiest to gather'};
export function GatheringPage({skill,progress,update}:Props){
 const [characterId,setCharacterId]=useState('');
 const [query,setQuery]=useState('');
 const [sort,setSort]=useState<GatherSort>('value');
 const [category,setCategory]=useState('All');
 const [sourceName,setSourceName]=useState('');
 const [sourceAmount,setSourceAmount]=useState(0);
 const [sourceUnit,setSourceUnit]=useState<BonusUnit>('percent');
 const character=progress.characters.find(c=>c.id===characterId)||progress.characters[0];
 const data=gatheringData(skill);
 const state=progress.gathering||emptyGathering();
 const analysis=useMemo(()=>character?analyzeGathering(progress,character,skill):undefined,[progress,character,skill]);
 const current=analysis?.current;
 const measured=character?state.efficiencies[character.id]?.[skill]:undefined;
 const breakdown=character?state.breakdowns[character.id]?.[skill]:undefined;
 const calculated=character?toolboxBreakdownTotal(state,character.id,skill):undefined;
 const rows=data.rows.filter(r=>(r.name+' '+r.node+' '+r.area).toLowerCase().includes(query.toLowerCase().trim()));
 const [miningView,setMiningView]=useState<'cards'|'table'>('cards');
 const assessed=useMemo(()=>withGatheringDifficulty(analysis?.recommendations||[],progress),[analysis,progress]);
 const categories=[...new Set(assessed.map(r=>r.category))];
 const recommendations=sortRecommendations(assessed.filter(r=>category==='All'||r.category===category),sort);
 function change(fn:(s:GatheringProgress)=>GatheringProgress){
  update(p=>({...p,gathering:fn(p.gathering||emptyGathering())}));
 }
 function setReading(field:'efficiencies'|'powers',n:number|undefined){
  if(!character)return;
  change(s=>{
   const values={...s[field][character.id]};
   if(n===undefined)delete values[skill];else values[skill]=n;
   return {...s,[field]:{...s[field],[character.id]:values}};
  });
 }
 function setBreakdownBase(n:number|undefined){
  if(!character)return;
  change(s=>({...s,breakdowns:{...s.breakdowns,[character.id]:{
   ...s.breakdowns[character.id],[skill]:{base:n,multipliers:s.breakdowns[character.id]?.[skill]?.multipliers||[]}
  }}}));
 }
 function setMultiplier(id:string,patch:Partial<{name:string;value:number}>){
  if(!character)return;
  change(s=>({...s,breakdowns:{...s.breakdowns,[character.id]:{...s.breakdowns[character.id],[skill]:{
   base:s.breakdowns[character.id]?.[skill]?.base,
   multipliers:(s.breakdowns[character.id]?.[skill]?.multipliers||[]).map(f=>f.id===id?{...f,...patch}:f)
  }}}}));
 }
 function addMultiplier(){
  if(!character)return;
  const id=globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random();
  change(s=>({...s,breakdowns:{...s.breakdowns,[character.id]:{...s.breakdowns[character.id],[skill]:{
   base:s.breakdowns[character.id]?.[skill]?.base,
   multipliers:[...(s.breakdowns[character.id]?.[skill]?.multipliers||[]),{id,name:'Toolbox multiplier',value:1}]
  }}}}));
 }
 function removeMultiplier(id:string){
  if(!character)return;
  change(s=>({...s,breakdowns:{...s.breakdowns,[character.id]:{...s.breakdowns[character.id],[skill]:{
   base:s.breakdowns[character.id]?.[skill]?.base,
   multipliers:(s.breakdowns[character.id]?.[skill]?.multipliers||[]).filter(f=>f.id!==id)
  }}}}));
 }
 function addSource(){
  if(!character||!sourceName.trim())return;
  const id=globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random();
  change(s=>({...s,sources:{...s.sources,[character.id]:{...s.sources[character.id],
   [skill]:[...(s.sources[character.id]?.[skill]||[]),{id,name:sourceName.trim().slice(0,120),amount:sourceAmount,unit:sourceUnit}]}}}));
  setSourceName('');setSourceAmount(0);
 }
 function removeSource(id:string){
  if(!character)return;
  change(s=>({...s,sources:{...s.sources,[character.id]:{...s.sources[character.id],
   [skill]:(s.sources[character.id]?.[skill]||[]).filter(x=>x.id!==id)}}}));
 }
 return <>
  {skill==='Mining'?<div className="mininghero">
   <div className="mininghero-copy"><div className="eyebrow">WORLD 1 · GATHERING</div><h1>Mining</h1>
    <p>Choose an ore, check its efficiency target and see how close your character is to mining it at full chance.</p>
    <small>Wiki snapshot · {new Date(gatheringSnapshotDate).toLocaleDateString()}</small></div>
   <div className="mininghero-stats">
    <div className="mininghero-stat"><span>Character</span><strong>{character?.name||'No character selected'}</strong><small>Mining level {character?skillLevel(character,'Mining'):'—'}</small></div>
    <div className="mininghero-stat"><span>Current total</span><strong>{fmt(current)}</strong><small>{calculated!==undefined?'Toolbox breakdown':measured!==undefined?'In-game total':'Add a Toolbox breakdown'}</small></div>
    <div className="mininghero-stat"><span>Ore types</span><strong>{data.rows.length}</strong><small>Across the mining progression</small></div>
   </div>
  </div>:<div className="pagehead"><div className="eyebrow">GATHERING GUIDE · WORLD {data.world}</div><h1>{skill}</h1>
   <p>Explore {skill.toLowerCase()} rewards, track efficiency and plan upgrades for your characters.</p>
   <small className="muted">Data snapshot · {new Date(gatheringSnapshotDate).toLocaleDateString()}</small></div>}
  <section className={'panel gathercontrols '+(skill==='Mining'?'mining-character-bar':'')}>
   <label>Character <select value={character?.id||''} onChange={e=>setCharacterId(e.target.value)}>
    {!character&&<option value="">No characters</option>}{progress.characters.map(c=><option key={c.id} value={c.id}>{c.name} · {c.className}</option>)}
   </select></label>
   <div><small>Skill level</small><strong>{character?skillLevel(character,skill):'—'}</strong></div>
   {hasEfficiency(skill)&&skill!=='Mining'&&<div><small>Current efficiency</small><strong>{fmt(current)}</strong><small>{calculated!==undefined?'Calculated from Toolbox base and multipliers':measured!==undefined?'In-game reading':'Add a Toolbox breakdown or in-game total'}</small></div>}
  </section>
  {hasEfficiency(skill)&&character&&<section className="panel gatherpanel">
   <h2>Toolbox efficiency breakdown</h2>
   <p className="muted">Enter the base efficiency and each top-level multiplier shown by Toolbox. The total is base × the multipliers below. Only add top-level factors so nested details are not counted twice.</p>
   <div className="gatherfields">
    <label>Base {skill.toLowerCase()} efficiency <CompactNumberField value={breakdown?.base} placeholder="From Toolbox" onValue={setBreakdownBase} onClear={()=>setBreakdownBase(undefined)}/></label>
    <div className="gatherbreakdowntotal"><small>Total after multipliers</small><strong>{fmt(calculated)}</strong></div>
   </div>
   <div className="gathertablewrap"><table className="gathertable"><thead><tr><th>Multiplier source / group</th><th>Multiplier (×)</th><th/></tr></thead><tbody>
    {(breakdown?.multipliers||[]).map(f=><tr key={f.id}><td><input aria-label="Multiplier source name" value={f.name} onChange={e=>setMultiplier(f.id,{name:e.target.value.slice(0,120)})}/></td>
     <td><CompactNumberField aria-label={f.name+' multiplier'} value={f.value} onValue={value=>setMultiplier(f.id,{value})}/></td>
     <td><button className="secondary" onClick={()=>removeMultiplier(f.id)}>Remove</button></td></tr>)}
   </tbody></table></div>
   <button className="secondary" onClick={addMultiplier}>Add Toolbox multiplier</button>
   <p className="muted">You can record individual top-level values such as an overall group multiplier. Leave nested child values out when the parent group already includes them.</p>
   <h3>In-game total override</h3>
   <div className="gatherfields">
    <label>Efficiency shown in game <CompactNumberField value={measured} placeholder="Optional" onValue={n=>setReading('efficiencies',n)} onClear={()=>setReading('efficiencies',undefined)}/></label>
   </div>
   <p className="muted">This exact total takes precedence when entered. Character stats and tool power can provide a partial core estimate below, but they do not include the full game multiplier tree.</p>
   {analysis?.estimated!==undefined&&<p className="muted">Partial core estimate · {fmt(analysis.estimated)} · not a total-efficiency value</p>}
   <details className="gatherdetails">
    <summary>Partial estimate inputs</summary>
   <div className="gatherfields">
    {skill!=='Spelunking'&&<label>Override total skill power <CompactNumberField value={state.powers[character.id]?.[skill]} placeholder={analysis?.core?fmt(analysis.core.power):'Optional'} onValue={n=>setReading('powers',n)} onClear={()=>setReading('powers',undefined)}/></label>}
    {!!character.cardLoadouts?.length&&<label>Card loadout <select value={Math.min(state.cardLoadouts[character.id]||0,character.cardLoadouts.length-1)}
     onChange={e=>{const index=Number(e.target.value);change(s=>({...s,cardLoadouts:{...s.cardLoadouts,[character.id]:index}}));}}>
     {character.cardLoadouts.map((l,i)=><option value={i} key={i}>{l.name}</option>)}</select></label>}
   </div>
   <p className="muted">The estimate uses the saved main stat and recognized tool or an optional power override. Other game modifiers are omitted.</p>
   {analysis?.core&&<p className="muted">Estimate inputs · {analysis.core.statName} {fmt(analysis.core.stat)} · skill level {analysis.core.level} · total power {fmt(analysis.core.power)}</p>}
   </details>
   <details className="gatherdetails" open>
    <summary>Where efficiency comes from</summary>
    <p className="muted">Known bonuses from tracked stamps, Resource Fund, vials, selected cards, gear and family levels. Activate conditional bubbles below when equipped or passive. Bonuses belong to different calculation groups.</p>
    <div className="gathertablewrap"><table className="gathertable"><thead><tr><th>Source</th><th>Bonus</th><th>Status</th></tr></thead>
     <tbody>{analysis?.sources.filter(s=>s.amount>0||s.category==='Alchemy bubble').map(s=><tr key={s.id}>
      <td><b>{s.name}</b><small>{s.category}{s.note?' · '+s.note:''}</small></td><td>{formatBonus(s.amount,s.unit)} {s.unit==='flat'?'base':s.unit==='multiplier'?'multiplier bonus':''}</td>
      <td>{s.category==='Alchemy bubble'?<label><input type="checkbox" checked={s.active} onChange={e=>{const checked=e.target.checked;change(v=>({...v,activeBubbles:{...v.activeBubbles,[character.id]:{...v.activeBubbles[character.id],[s.id]:checked}}}));}}/> Active</label>:s.active?'Included':'Inactive'}</td>
     </tr>)}</tbody></table></div>
    {!analysis?.sources.length&&<p className="muted">No tracked bonuses found yet.</p>}
    <h3>Additional sources</h3>
    <p className="muted">Record other bonuses such as cards, gear, talents or prayers here. These are displayed for reference and excluded from the partial estimate.</p>
    {(state.sources[character.id]?.[skill]||[]).map(s=><div className="gathermanual" key={s.id}><span>{s.name} · {formatBonus(s.amount,s.unit)} {s.unit}</span>
     <button className="secondary" onClick={()=>removeSource(s.id)}>Remove</button></div>)}
    <form className="gatherfields" onSubmit={e=>{e.preventDefault();addSource();}}>
     <label>Source name <input value={sourceName} maxLength={120} onChange={e=>setSourceName(e.target.value)} placeholder="e.g. Equipped card"/></label>
     <label>Amount <CompactNumberField value={sourceAmount} onValue={setSourceAmount}/></label>
     <label>Bonus type <select value={sourceUnit} onChange={e=>setSourceUnit(e.target.value as BonusUnit)}><option value="flat">Base</option><option value="percent">Percent</option><option value="multiplier">Multiplier bonus %</option></select></label>
     <button className="secondary" disabled={!sourceName.trim()} type="submit">Add source</button>
    </form>
   </details>
  </section>}
  <section className="panel gatherpanel">
   <div className="gatherheading"><div><h2>{skill==='Farming'?'Crops':skill==='Worship'?'Souls':skill==='Spelunking'?'Chapters':skill==='Mining'?'Ore progression':'Resources'}</h2><p className="muted">{data.rows.length} entries · <a href={data.source} target="_blank" rel="noreferrer">Idleon Wiki ↗</a></p></div>
    <input aria-label="Filter resources" placeholder="Filter resources…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   {skill==='Mining'&&<div className="mining-view-switch" role="group" aria-label="Mining resource layout">
    <button className={miningView==='cards'?'active':''} aria-pressed={miningView==='cards'} onClick={()=>setMiningView('cards')}>Ore cards</button>
    <button className={miningView==='table'?'active':''} aria-pressed={miningView==='table'} onClick={()=>setMiningView('table')}>Table</button>
   </div>}
   {skill==='Fishing'&&<p className="muted">Minimum efficiency depends on the fishing depth. Fish selection also depends on the pool and depth.</p>}
   {skill==='Trapping'&&<p className="muted">The threshold shown is for bonus critters. Trap type and collection time also affect rewards.</p>}
   {skill==='Worship'&&<p className="muted">Soul rewards depend on charge and tower defense progress. The table shows level and charge requirements.</p>}
   {skill==='Farming'&&<p className="muted">Crops use growing time and evolution chances. Farming has no comparable gathering efficiency threshold.</p>}
   {skill==='Spelunking'&&<p className="muted">Thresholds describe chapter discovery. Character efficiency can be entered from the game.</p>}
   {skill==='Mining'&&miningView==='cards'?<div className="mining-ore-grid">{rows.map((r,i)=>{
    const sprite=r.id?itemSprite(r.id):undefined,full=r.full??0,first=r.first??0;
    const pct=current!==undefined&&full>0?Math.min(100,current/full*100):undefined;
    const status=current===undefined?'Add current efficiency':current>=full?'Full chance target met':current>=first?'First chance reached':'Below first chance';
    const statusClass=current===undefined?'unknown':current>=full?'complete':current>=first?'partial':'blocked';
    return <article className={'mining-ore-card '+statusClass} key={r.name+'-'+i}>
     <div className="mining-ore-top"><div className="mining-ore-art">{sprite?<img src={sprite} alt=""/>:<span>⛏</span>}</div>
      <div className="mining-ore-title"><h3>{r.name}</h3><span>{r.node}{r.area?' · '+r.area:''}</span></div>
      <span className="mining-ore-tier">ORE {String(i+1).padStart(2,'0')}</span></div>
     <div className="mining-ore-values"><div><span>First chance</span><b>{fmt(first)}</b></div><div><span>100% target</span><b>{fmt(full)}</b></div><div><span>Base XP</span><b>{fmt(r.xp)}</b></div></div>
     <div className="mining-ore-progress"><div><span>{status}</span><b>{pct===undefined?'—':fmt(pct)+'%'}</b></div><i><em style={{width:(pct??0)+'%'}}/></i></div>
     {current!==undefined&&current<first&&<small className="mining-ore-gap">{fmt(first-current)} efficiency to first chance</small>}
    </article>;
   })}</div>:<div className="gathertablewrap"><table className="gathertable"><thead><tr><th>{skill==='Farming'?'Crop':'Resource / location'}</th>
    {skill==='Farming'?<th>Grow time</th>:skill==='Worship'?<><th>Level</th><th>Charge</th></>:skill==='Fishing'||skill==='Trapping'?<th>Minimum efficiency</th>:<><th>Base / first chance</th><th>100% rate</th></>}
    <th>Base XP</th>{hasEfficiency(skill)&&skill!=='Worship'&&<th>Efficiency progress</th>}</tr></thead>
    <tbody>{rows.map((r,i)=>{
     const sprite=r.id?itemSprite(r.id):undefined;
     const target=r.full??r.minimum;
     const pct=current!==undefined&&target!=null&&target>0?Math.min(100,current/target*100):undefined;
     return <tr key={r.name+'-'+i}><td><div className="gatherresource">{sprite&&<img src={sprite} alt=""/>}<span><b>{r.name}</b><small>{[r.node,r.area,r.depth,r.type!=='Crop'&&skill!=='Farming'?r.type:''].filter(Boolean).join(' · ')}</small></span></div></td>
      {skill==='Farming'?<td>{r.type.replace('Time ','')}</td>:skill==='Worship'?<><td>{fmt(r.skillLevel)}</td><td>{fmt(r.charge)}</td></>:skill==='Fishing'||skill==='Trapping'?<td>{fmt(r.minimum)}</td>:<><td>{fmt(r.first)}</td><td>{fmt(r.full)}</td></>}
      <td>{fmt(r.xp)}</td>{hasEfficiency(skill)&&skill!=='Worship'&&<td>{pct===undefined?'—':<div className="gatherbarcell"><div className="gatherbar"><i style={{width:pct+'%'}}/></div><small>{fmt(pct)}%</small></div>}</td>}
     </tr>;
    })}</tbody></table></div>}
   {!rows.length&&<p>No matching resources.</p>}
   <p className="muted">{current===undefined?'Add an in-game total or Toolbox breakdown to show your efficiency against these targets.':'Efficiency progress compares your total with each target. It is not the actual chance.'} Values are from the linked wiki tables.</p>
  </section>
  {hasEfficiency(skill)&&<section className="panel gatherpanel">
   <h2>Upgrade recommendations</h2>
   <p className="muted">Best value compares estimated gain with cost and gathering difficulty. Largest gains ranks the bonus alone. Projections use 10 additional levels for repeatable upgrades and one purchase for Resource Fund.</p>
   <div className="gatherfields"><label>Sort <select value={sort} onChange={e=>setSort(e.target.value as GatherSort)}>{Object.entries(sortLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Source type <select value={categories.includes(category)?category:'All'} onChange={e=>setCategory(e.target.value)}><option>All</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
   <div className="gathertablewrap"><table className="gathertable"><thead><tr><th>Upgrade</th><th>Next bonus</th><th>Projected bonus</th><th>Cost / difficulty</th></tr></thead>
    <tbody>{recommendations.map(r=><tr key={r.id}><td><b>{r.name}</b><small>{r.category} · {r.note}</small></td>
     <td>{formatBonus(r.next,r.unit)} {r.unit==='flat'?'base':''}</td><td>{formatBonus(r.projected,r.unit)} {r.unit==='flat'?'base':''}</td>
     <td>{r.cost!==undefined?<><b>{r.estimatedCost?'~':''}{fmt(r.cost)} {r.material}</b><small>{r.estimatedCost?'Base material cost · ':''}{r.difficulty?.label}</small>
      {r.difficulty?.character&&<small>{r.difficulty.character} · {r.difficulty.skill} · {fmt(r.difficulty.current)} / {fmt(r.difficulty.threshold)}</small>}</>:<><b>{current!==undefined?'~'+fmt(r.gain)+' efficiency':'Unknown cost'}</b><small>{current!==undefined?'Estimated next gain':'Check in game'}</small></>}</td>
    </tr>)}</tbody></table></div>
   {!recommendations.length&&<p>No matching tracked upgrades.</p>}
   <p className="muted">Difficulty uses the best recorded character for each material and its gathering threshold. Best value penalizes materials below the 100% threshold and places unknown or unreachable costs last. Stamp estimates exclude coins and discounts. Gathering time and unlock requirements can vary.</p>
   <p className="muted">The full efficiency total uses the Toolbox base and top-level multipliers you enter above. Source bonuses detected by Compass remain a separate reference list because they do not include every game multiplier.</p>
  </section>}
 </>;
}
