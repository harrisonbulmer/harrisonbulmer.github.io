import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry, Progress, SystemsProgress } from './schema';
import { emptySystems, printSuggestions, materialLocations, type SystemEntry } from './systems-engine';
import { NumberField } from './NumberField';
import { Icon } from './icons';
import { getPrinterGrid, PrinterGridView } from './PrinterGrid';
import { AlchemyUpgradeTracker } from './PlanningTrackers';
import { AlchemyRecommendations } from './components/AlchemyRecommendations';
import type { CollectionProgress } from './schema';
import data from './data/alchemy-construction.json';
import './systems-workspace.css';

const catalog=data as {bubbles:SystemEntry[];vials:SystemEntry[];buildings:SystemEntry[]};
type Update=(fn:(s:SystemsProgress)=>SystemsProgress)=>void;
type Props={progress:Progress;items:Entry[];update:Update};
function Sprite({entry,level}:{entry:SystemEntry;level:number}){
 return <span className={'systemsprite'+(!level?' unowned':'')}>{entry.image?
  <img src={import.meta.env.BASE_URL+'systems/'+entry.image} alt="" loading="lazy"/>:<Icon name="flask" size={32}/>}</span>;
}
function EntryEditor({entry,kind,level,close,save,items}:{entry:SystemEntry;kind:string;level:number;close:()=>void;save:(n:number)=>void;items:Entry[]}){
 const ref=useRef<HTMLDialogElement>(null);
 const nextVialCost=kind==='Vials'?data.vialCosts.find(c=>c.level===level+1):undefined;
 useEffect(()=>{const d=ref.current;d?.showModal();return()=>{if(d?.open)d.close();};},[]);
 return <dialog ref={ref} className="collectioneditor" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}} aria-label={entry.name}>
  <div className="collectioneditorbody">
   <div className="collectioneditorhead"><Sprite entry={entry} level={level||1}/><div><div className="eyebrow">{kind}</div><h2>{entry.name}</h2><p className="muted">{entry.category}</p></div>
    <button className="iconbutton" onClick={close} aria-label="Close"><Icon name="close"/></button></div>
   <p>{entry.description}</p>
   <div className="collectioneditfields"><label>Level <NumberField value={level} onValue={save}/></label></div>
   <p className="muted">Level 0 means locked. Changes save automatically.</p>
   <h3>{kind==='Vials'?'Unlock material':'Materials'}</h3>
   {entry.materials.length?entry.materials.map(m=><div className="collectionsource" key={m}>
    <b>{m}</b>{materialLocations(m,items).map(l=><small key={l.label+l.world}>{l.label} · World {l.world}</small>)}
    <a href={'https://idleon.wiki/wiki/'+encodeURIComponent(m.replaceAll(' ','_'))} target="_blank" rel="noreferrer">Material wiki ↗</a>
   </div>):<p className="muted">No material recorded.</p>}
   {entry.liquid&&<p>Liquid · {entry.liquid}</p>}
   {entry.score&&<p>Vial score · {entry.score}</p>}
   {nextVialCost&&level>0&&<p>Next level · {nextVialCost.material} material and {nextVialCost.liquid} {entry.liquid||'liquid'}</p>}
   {entry.maxLevel!==undefined&&<p>Base maximum level · {entry.maxLevel}</p>}
   {entry.cost&&<p className="muted">{entry.cost}</p>}
   {kind==='Vials'&&<p className="muted">Drop the listed material at the cauldron to attempt the unlock. The tile uses the material’s artwork.</p>}
   <div className="collectioneditorfoot"><a className="textbutton" href={entry.sourceUrl} target="_blank" rel="noreferrer">Wiki details ↗</a><button className="primary" onClick={close}>Done</button></div>
  </div>
 </dialog>;
}
function SystemCollection({kind,entries,levels,setLevel,items}:{kind:string;entries:SystemEntry[];levels:Record<string,number>;setLevel:(id:string,n:number)=>void;items:Entry[]}){
 const [category,setCategory]=useState('All'),[filter,setFilter]=useState('All'),[query,setQuery]=useState('');
 const [selected,setSelected]=useState<SystemEntry|null>(null);
 const categories=[...new Set(entries.map(e=>e.category))];
 const list=entries.filter(e=>(category==='All'||e.category===category)&&(filter==='All'||(filter==='Locked'?!(levels[e.id]||0):!!levels[e.id]))&&
  (e.name+' '+e.materials.join(' ')+' '+e.description).toLowerCase().includes(query.toLowerCase().trim()));
 return <section className="panel systemcollection">
  <div className="collectionbookhead"><div><div className="eyebrow">COLLECTION</div><h2>{entries.filter(e=>levels[e.id]>0).length} / {entries.length} unlocked</h2></div>
   <div className="progressbar"><i style={{width:entries.filter(e=>levels[e.id]>0).length/Math.max(1,entries.length)*100+'%'}}/></div></div>
  <div className="collectiontools"><input className="listsearch" placeholder={'Search '+kind.toLowerCase()+'...'} value={query} onChange={e=>setQuery(e.target.value)}/>
   {categories.length>1&&<select value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{categories.map(c=><option key={c}>{c}</option>)}</select>}
   <div className="tabs">{['All','Unlocked','Locked'].map(f=><button key={f} className={f===filter?'chosen':''} onClick={()=>setFilter(f)}>{f}</button>)}</div></div>
  {[...new Set(list.map(e=>e.category))].map(c=><section className="collectionset" key={c}><div className="collectionsethead"><h3>{c}</h3></div>
   <div className="collectiontiles">{list.filter(e=>e.category===c).map(e=><button key={e.id} className="collectiontile" onClick={()=>setSelected(e)}>
    <Sprite entry={e} level={levels[e.id]||0}/><span>{e.name}</span><small>{levels[e.id]?'Lv. '+levels[e.id]:'Locked'}</small></button>)}</div></section>)}
  {!list.length&&<p className="muted">No entries match these filters.</p>}
  {selected&&<EntryEditor entry={selected} kind={kind} level={levels[selected.id]||0} save={n=>setLevel(selected.id,n)} close={()=>setSelected(null)} items={items}/>}
 </section>;
}
export function AlchemyWorkspace({progress,update,items,updateCollections}:Props&{updateCollections:(fn:(c:CollectionProgress)=>CollectionProgress)=>void}){
 const s=progress.systems||emptySystems();
 const [tab,setTab]=useState<'Bubbles'|'Vials'|'Upgrades'|'Upgrade order'>('Bubbles');
 const [recommended,setRecommended]=useState<SystemEntry|null>(null);
 const key=tab==='Bubbles'?'bubbles':'vials';
 return <><div className="pagehead"><div className="eyebrow">WORLD 2</div><h1>Alchemy</h1><p>Track cauldron bubbles and vials, and see the materials needed to unlock them.</p></div>
  <div className="tabs systemtabs">{(['Bubbles','Vials','Upgrades','Upgrade order'] as const).map(t=><button key={t} className={tab===t?'chosen':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {tab==='Bubbles'&&<p className="muted">Bubbles unlock in cauldron order. Materials shown are for upgrading the bubble.</p>}
  {tab==='Vials'&&<p className="muted">Select a vial to see its unlock material and liquid. Vial tiles show the associated material.</p>}
  {tab==='Upgrade order'?<AlchemyRecommendations levels={s.bubbles} onSelect={setRecommended}/>:tab==='Upgrades'?<AlchemyUpgradeTracker progress={progress} update={updateCollections}/>:<SystemCollection key={key} kind={tab} entries={catalog[key]} levels={s[key]} items={items} setLevel={(id,n)=>update(p=>({...p,[key]:{...p[key],[id]:n}}))}/>}
  {recommended&&<EntryEditor entry={recommended} kind="Bubbles" level={s.bubbles[recommended.id]||0} items={items}
   close={()=>setRecommended(null)} save={n=>update(p=>({...p,bubbles:{...p.bubbles,[recommended.id]:n}}))}/>}
 </>;
}
export function ConstructionWorkspace({progress,update,items}:Props){
 const s=progress.systems||emptySystems();
 return <><div className="pagehead"><div className="eyebrow">WORLD 3</div><h1>Construction</h1><p>Track building levels, towers and shrines.</p></div>
  <section className="panel systemsettings"><h2>Current project</h2><label>Building
   <select value={s.activeBuilding} onChange={e=>update(p=>({...p,activeBuilding:e.target.value}))}>
    <option value="">No project selected</option>{catalog.buildings.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
   <label>Notes<textarea value={s.constructionNotes} onChange={e=>update(p=>({...p,constructionNotes:e.target.value}))} placeholder="Cog layout, build rate or next upgrade"/></label>
  </section>
  <SystemCollection kind="Construction" entries={catalog.buildings} levels={s.buildings} items={items} setLevel={(id,n)=>update(p=>({...p,buildings:{...p.buildings,[id]:n}}))}/>
 </>;
}
export function PrinterWorkspace({progress,items,update}:Props){
 const s=progress.systems||emptySystems();
 const suggestions=useMemo(()=>printSuggestions(progress,items,catalog.bubbles,catalog.vials,catalog.buildings),[progress,items]);
 const grid=getPrinterGrid(s,progress.characters);
 return <><div className="pagehead"><div className="eyebrow">WORLD 3</div><h1>3D Printer</h1><p>Record your current prints and plan your next samples.</p></div>
  <PrinterGridView grid={grid} characters={progress.characters} onChange={printerGrid=>update(p=>({...p,printerGrid}))}
   request={null} onRequestHandled={()=>{}}/>
  <section className="panel systemsettings"><div className="eyebrow">NEXT SAMPLES</div><h2>Suggested materials</h2>
   <p className="muted">Based on your recorded world, alchemy materials and selected construction project. Check that the sample is available in game before printing.</p>
   {suggestions.map(r=><div className="printsuggestion" key={r.item}><div><b>{r.item}</b><small>{r.reason} · {r.source} (World {r.world})</small>
    {r.characterId&&<small>Suggested character · {progress.characters.find(c=>c.id===r.characterId)?.name} (highest relevant skill)</small>}</div>
    </div>)}
   {!suggestions.length&&<p className="muted">No matching suggestions yet. Record World 3 progress and check your collection levels or construction project.</p>}
  </section>
 </>;
}
