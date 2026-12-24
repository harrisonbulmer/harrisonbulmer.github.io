import { useEffect, useMemo, useState } from 'react';
import { analyzeGathering, formatBonus, gatheringData, gatheringSkills, gatheringSnapshotDate, hasEfficiency, skillLevel, sortRecommendations, toolboxBreakdownTotal, type BonusUnit, type GatherSkill, type GatherSort, type Recommendation } from '../gathering-engine';
import { emptyGathering, type Progress, type GatheringProgress } from '../schema';
import { CompactNumberField } from '../CompactNumberField';
import { compactNumber } from '../compact-number';
import { withGatheringDifficulty } from '../gathering-difficulty';
import { itemSprite } from '../item-sprites';
import talentCatalog from '../data/talent-catalog.json';
import './gathering.css';

type Props={skill:GatherSkill;progress:Progress;update:(fn:(p:Progress)=>Progress)=>void};
type GatherCandidate=Recommendation&{guideSkill:GatherSkill;world:number};
const fmt=(n:number|null|undefined)=>n==null?'—':compactNumber(n);
const talentByName=new Map(Object.values(talentCatalog).map(talent=>[talent.name,talent]));
const sortLabels:Record<GatherSort,string>={value:'Best value for cost',overall:'Most over next 10 levels',gains:'Largest estimated gains',cheap:'Cheapest attainable',difficulty:'Easiest to gather'};
export function GatheringPage({skill,progress,update}:Props){
 const [characterId,setCharacterId]=useState('');
 const [query,setQuery]=useState('');
 const [sort,setSort]=useState<GatherSort>('value');
 const [category,setCategory]=useState('All');
 const [recommendationSkill,setRecommendationSkill]=useState<'All'|GatherSkill>(skill);
 const [recommendationWorld,setRecommendationWorld]=useState('All');
 const [reachableOnly,setReachableOnly]=useState(false);
 const [sourceName,setSourceName]=useState('');
 const [sourceAmount,setSourceAmount]=useState(0);
 const [sourceUnit,setSourceUnit]=useState<BonusUnit>('percent');
 const sheepieOwned=(progress.collections?.pets?.['4']||0)>0;
 useEffect(()=>setRecommendationSkill(skill),[skill]);
 const character=progress.characters.find(c=>c.id===characterId)||progress.characters[0];
 const data=gatheringData(skill);
 const state=progress.gathering||emptyGathering();
 const analysis=useMemo(()=>character?analyzeGathering(progress,character,skill):undefined,[progress,character,skill]);
 const importedTalentInputs=useMemo(()=>{
  if(!character)return [];
  const terms=skill==='Choppin'?'choppin|chopping':skill.toLowerCase();
  const target=new RegExp(terms,'i');
  return Object.entries(character.talentPresets?.[0]?.levels||{}).flatMap(([name,level])=>{
   const talent=talentByName.get(name);
   if(!talent||level<=0)return [];
   const description=talent.description||'';
   const broad=/all skill efficiency|efficiency of all specialized skills|skill efficiency/i.test(description);
   const specific=target.test(description)&&/efficien/i.test(description);
   return broad||specific?[{name,level,group:talent.group,description}]:[];
  });
 },[character,skill]);
 const current=analysis?.current;
 const measured=character?state.efficiencies[character.id]?.[skill]:undefined;
 const breakdown=character?state.breakdowns[character.id]?.[skill]:undefined;
 const calculated=character?toolboxBreakdownTotal(state,character.id,skill):undefined;
 const factorProduct=(breakdown?.multipliers||[]).reduce((value,factor)=>value*factor.value,1);
 const sourceGroups=useMemo(()=>{
  const groups=new Map<string,NonNullable<typeof analysis>['sources']>();
  for(const source of analysis?.sources.filter(item=>item.amount>0||item.category==='Alchemy bubble'||item.category==='Equipment'||item.category==='Mining multiplier')||[]){
   groups.set(source.category,[...(groups.get(source.category)||[]),source]);
  }
  return [...groups.entries()];
 },[analysis]);
 const rows=data.rows.filter(r=>(r.name+' '+r.node+' '+r.area).toLowerCase().includes(query.toLowerCase().trim()));
 const [miningView,setMiningView]=useState<'cards'|'table'>('cards');
 const assessed=useMemo(()=>character?withGatheringDifficulty(gatheringSkills.flatMap(guideSkill=>{
  const guide=analyzeGathering(progress,character,guideSkill);
  return guide.recommendations.map(item=>({...item,guideSkill,world:gatheringData(guideSkill).world}));
 }),progress) as GatherCandidate[]:[],[progress,character]);
 const categories=[...new Set(assessed.map(r=>r.category))];
 const worlds=[...new Set(assessed.map(r=>r.world))].sort((a,b)=>a-b);
 const filtered=assessed.filter(r=>(recommendationSkill==='All'||r.guideSkill===recommendationSkill)&&
  (recommendationWorld==='All'||String(r.world)===recommendationWorld)&&
  (category==='All'||r.category===category)&&(!reachableOnly||(r.difficulty?.rank??3)<=2));
 const recommendations=sortRecommendations(filtered,sort) as GatherCandidate[];
 const recommendationsByWorld=worlds.filter(world=>recommendations.some(r=>r.world===world)).map(world=>({world,items:recommendations.filter(r=>r.world===world)}));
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
    <p className="muted">The calculation below uses your Toolbox base and top-level multipliers. Compass also lists tracked bonuses as helpful context; these source notes are not a complete reconstruction of the game’s multiplier tree.</p>
    <div className="efficiency-ledger">
     <div className="efficiency-ledger-head"><div><span>Toolbox calculation</span><small>Base × top-level groups</small></div><strong>{fmt(calculated??measured??current)}</strong></div>
     <div className="efficiency-equation"><div><small>Base efficiency</small><b>{fmt(breakdown?.base)}</b></div><span>×</span>
      {(breakdown?.multipliers||[]).length?(breakdown?.multipliers||[]).map(f=><div className="efficiency-factor" key={f.id}><small>{f.name||'Multiplier group'}</small><b>×{fmt(f.value)}</b></div>):<div className="efficiency-factor empty"><small>Multiplier groups</small><b>None entered</b></div>}
      <span>=</span><div className="efficiency-result"><small>Total</small><b>{fmt(calculated??measured??current)}</b></div></div>
     {breakdown?.base===undefined&&<small className="efficiency-hint">Add the base value and top-level groups from Toolbox above to show the full calculation here.</small>}
     {breakdown?.base!==undefined&&<small className="efficiency-hint">Combined multiplier: ×{fmt(factorProduct)}. Each group is shown once, so enter parent totals rather than nested children.</small>}
    </div>
    {analysis?.core&&<div className="efficiency-input-strip"><div><small>Imported skill level</small><b>{analysis.core.level}</b></div><div><small>{analysis.core.statName}</small><b>{fmt(analysis.core.stat)}</b></div><div><small>Skill power</small><b>{fmt(analysis.core.power)}</b></div><div className="estimate"><small>Partial core estimate</small><b>{fmt(analysis.estimated)}</b></div></div>}
    <div className="efficiency-source-heading"><div><h3>Tracked source notes</h3><small>Individual bonuses from each system · not shares of the total efficiency</small></div><span>{sourceGroups.reduce((n,[,items])=>n+items.length,0)} sources</span></div>
    <div className="efficiency-source-groups">{sourceGroups.map(([group,sources])=><details className="efficiency-source-group" key={group} open>
     <summary><span>{group}</span><small>{sources.length} {sources.length===1?'source':'sources'}</small></summary>
     <div className="efficiency-source-list">{sources.map(source=>{
      return <div className={'efficiency-source '+(!source.active?'inactive':'')} key={source.id}>
       <div className="efficiency-source-main"><div><b>{source.name}</b><small>{source.note||source.category}</small></div>
        <strong>{formatBonus(source.amount,source.unit)}<small>{source.unit==='flat'?' base':source.unit==='multiplier'?' multiplier':''}</small></strong></div>
       <div className="efficiency-source-foot"><small>{source.active?(source.category==='Alchemy bubble'&&sheepieOwned?'Active via Sheepie':'Tracked and active'):'Inactive'}</small>{source.category==='Alchemy bubble'&&<label><input type="checkbox" checked={sheepieOwned||source.active} disabled={sheepieOwned} onChange={e=>{const checked=e.target.checked;change(v=>({...v,activeBubbles:{...v.activeBubbles,[character.id]:{...v.activeBubbles[character.id],[source.id]:checked}}}));}}/> {sheepieOwned?'Active via Sheepie':'Active for this character'}</label>}</div>
      </div>;
     })}</div>
    </details>)}</div>
    {!sourceGroups.length&&<p className="muted">No tracked source notes found yet for this character and skill.</p>}
    {importedTalentInputs.length>0&&<details className="efficiency-source-group imported-talent-group" open>
     <summary><span>Toolbox talent inputs</span><small>{importedTalentInputs.length} active {importedTalentInputs.length===1?'talent':'talents'}</small></summary>
     <div className="efficiency-source-list">{importedTalentInputs.map(talent=><div className="efficiency-source talent-input" key={talent.name}>
      <div className="efficiency-source-main"><div><b>{talent.name}</b><small>{talent.group} · current imported preset</small></div><strong>Lv {talent.level}</strong></div>
      <p>{talent.description}</p><small className="talent-input-note">Source and level found in Toolbox data; effect value is not calculated here.</small>
     </div>)}</div>
    </details>}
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
  {hasEfficiency(skill)&&<section className="panel gatherpanel recommendation-panel">
   <div className="recommendation-heading"><div><span className="recommendation-kicker">NEXT UP · {character?.name||'CHARACTER'}</span><h2>What to do next</h2>
    <p className="muted">Suggestions are grouped by world and ranked using upgrade value, material availability and the best recorded gathering threshold.</p></div>
    <span className="recommendation-total">{recommendations.length} suggestions</span></div>
   <div className="recommendation-filters">
    <label>World <select value={recommendationWorld} onChange={e=>setRecommendationWorld(e.target.value)}><option value="All">All worlds</option>{worlds.map(w=><option value={String(w)} key={w}>World {w}</option>)}</select></label>
    <label>Skill <select value={recommendationSkill} onChange={e=>setRecommendationSkill(e.target.value as 'All'|GatherSkill)}><option value="All">All skills</option>{gatheringSkills.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
    <label>Upgrade source <select value={categories.includes(category)?category:'All'} onChange={e=>setCategory(e.target.value)}><option value="All">All sources</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Sort by <select value={sort} onChange={e=>setSort(e.target.value as GatherSort)}>{Object.entries(sortLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label className="recommendation-reachable"><input type="checkbox" checked={reachableOnly} onChange={e=>setReachableOnly(e.target.checked)}/><span>Reachable now</span></label>
   </div>
   {recommendationsByWorld.map(group=><section className="recommendation-world" key={group.world}>
    <div className="recommendation-world-head"><h3>World {group.world}</h3><span>{group.items.length} {group.items.length===1?'upgrade':'upgrades'}</span></div>
    <div className="recommendation-grid">{group.items.map((r,index)=>{
     const sprite=r.material?itemSprite(r.material):undefined;
     const rank=r.difficulty?.rank??3;
     const readiness=rank===0?'In storage':rank===1?'Threshold met':rank===2?'Within reach':rank===4?'Needs more efficiency':'Check requirements';
     const gain=r.gain>0?fmt(r.gain):'—';
     return <article className={'recommendation-card '+(index===0&&group===recommendationsByWorld[0]?'best':'')} key={r.id+'-'+r.guideSkill}>
      <div className="recommendation-card-top"><div className="recommendation-item-art">{sprite?<img src={sprite} alt=""/>:<span>✦</span>}</div>
       <div className="recommendation-title"><h4>{r.name}</h4><span>{r.guideSkill} · {r.category}</span></div>
       {index===0&&group===recommendationsByWorld[0]&&<span className="recommendation-best">Best match</span>}
      </div>
      <div className="recommendation-gains"><div><small>Next step</small><b>{formatBonus(r.next,r.unit)}{r.unit==='flat'?' base':''}</b></div>
       <div><small>Next 10 levels</small><b>{formatBonus(r.projected,r.unit)}{r.unit==='flat'?' base':''}</b></div>
       <div><small>Est. efficiency gain</small><b>{gain}</b></div></div>
      <div className={'recommendation-readiness rank-'+rank}><span>{readiness}</span><b>{r.difficulty?.character||'No character reading'}</b></div>
      {r.material&&<div className="recommendation-cost"><span>Material</span><b>{r.estimatedCost?'~':''}{fmt(r.cost)} {r.material}</b></div>}
      <p className="recommendation-reason">{r.difficulty?.label||r.note||'Check the upgrade requirements in game.'}{r.difficulty?.skill&&r.difficulty.current!==undefined&&<> · {r.difficulty.skill} {fmt(r.difficulty.current)} / {fmt(r.difficulty.threshold)}</>}</p>
     </article>;
    })}</div>
   </section>)}
   {!recommendations.length&&<div className="recommendation-empty"><b>No suggestions match these filters.</b><span>Try another world or skill, or turn off “Reachable now”.</span></div>}
   <p className="muted recommendation-footnote">“Reachable now” includes materials in storage or above their first chance threshold. Thresholds and costs are estimates: unlock conditions, coins and discounts can change the actual requirement.</p>
  </section>}
 </>;
}
