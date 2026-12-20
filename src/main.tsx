import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon, Landscape } from './icons';
import { snapshotSchema, progressSchema, type Character, type Entry, type Progress } from './schema';
import rawSnapshot from './data/wiki.snapshot.json';
import seed from './data/seed.json';
import { systems } from './data/systems';
import { classOptions } from './data/classes';
import { StatsReference } from './StatsReference';
import { CharacterExtras } from './CharacterExtras';
import { stats } from './data/stats';
import { NextSteps } from './NextSteps';
import { MiniGames } from './MiniGames';
import type { Task } from './planner-engine';
import type { Planner } from './schema';
import { NumberField } from './NumberField';
import { CardCollection, CardPicker, rankName } from './CardCollection';
import { CollectionBook, CollectionEditor } from './CollectionBook';
import { AlchemyWorkspace, ConstructionWorkspace, PrinterWorkspace } from './SystemsWorkspace';
import { emptySystems } from './systems-engine';
import type { SystemsProgress } from './schema';
import { ToolboxImport } from './ToolboxImport';
import { CharacterProfile } from './CharacterProfile';
import { CookieControls } from './CookieControls';
import { readTheme, saveTheme, type Theme } from './theme';
import { rememberPage, savedPage } from './preferences';
import { loadProgress, saveProgress, download, characterCSV } from './storage';
import './style.css';
import './dark-mode.css';

let snapshot: import('./schema').Snapshot;
try { snapshot = snapshotSchema.parse(rawSnapshot); } catch { snapshot = snapshotSchema.parse(seed); }
const entries = snapshot.entries;
const initial:Progress = {version:1,characters:[
 {id:'demo-1',name:'Aster',className:'Warrior',world:2,map:'Yum Yum Desert',combat:68,skills:{Mining:35,Chopping:12,Fishing:18},preset:'Combat',notes:'Sample character'},
 {id:'demo-2',name:'Juniper',className:'Mage',world:2,map:'World 2 town',combat:54,skills:{Mining:12,Chopping:32,Fishing:10},preset:'Chopping',notes:'Sample character'},
 {id:'demo-3',name:'Pip',className:'Archer',world:1,map:'Blunder Hills',combat:39,skills:{Mining:16,Chopping:14,Fishing:22},preset:'Fishing',notes:'Sample character'}
],levels:{},milestones:{},checks:{},tiers:{},accountLevel:0,notes:''};
type Page = 'Overview'|'Next steps'|'Mini-games'|'Characters'|'Item index'|'Stamps'|'Statues'|'Cards'|'Alchemy'|'Construction'|'3D Printer'|'Toolbox import'|'Stats'|'Systems';
const isIndexPage=(page:Page)=>['Item index'].includes(page);
const nav:{name:Page,icon:string}[] = [{name:'Overview',icon:'home'},{name:'Next steps',icon:'flag'},{name:'Mini-games',icon:'sun'},{name:'Characters',icon:'users'},{name:'Item index',icon:'box'},{name:'Stamps',icon:'stamp'},{name:'Statues',icon:'statue'},{name:'Cards',icon:'cards'},{name:'Alchemy',icon:'flask'},{name:'Construction',icon:'layers'},{name:'3D Printer',icon:'box'},{name:'Toolbox import',icon:'download'},{name:'Stats',icon:'chart'},{name:'Systems',icon:'layers'}];
function uid(){return globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random();}
function number(v:string){return Math.max(0,Math.floor(Number(v)||0));}
function App(){
 const [theme,setTheme]=useState<Theme>(readTheme);
 React.useLayoutEffect(()=>{document.documentElement.dataset.theme=theme;saveTheme(theme);},[theme]);
 const [progress,setProgress] = useState<Progress>(initial);
 const [loaded,setLoaded] = useState(false);
 const [page,setPage] = useState<Page>(()=>nav.find(n=>n.name===savedPage())?.name || 'Overview');
 const [cookieSettings,setCookieSettings] = useState(false);
 const [query,setQuery] = useState('');
 const [searchOpen,setSearchOpen] = useState(false);
 const [selected,setSelected] = useState<Entry|null>(null);
 const [cardEditing,setCardEditing] = useState<Entry|null>(null);
 const [collectionEditing,setCollectionEditing] = useState<Entry|null>(null);
 const [editing,setEditing] = useState<string|null>(null);
 const [profileId,setProfileId]=useState<string|null>(null);
 const [filter,setFilter] = useState('All');
 const [world,setWorld] = useState('All');
 const [kind,setKind] = useState('All');
 const [listQuery,setListQuery] = useState('');
 const [online,setOnline] = useState(navigator.onLine);
 const [message,setMessage] = useState('');
 const [systemTab,setSystemTab] = useState('All');
 const [visibleCount,setVisibleCount] = useState(60);
 const [statFocus,setStatFocus] = useState('Accuracy');
 const [miniFocus,setMiniFocus] = useState('orion');
 const searchRef = useRef<HTMLInputElement>(null);
 const importRef = useRef<HTMLInputElement>(null);
 useEffect(()=>{loadProgress().then(p=>{if(p)setProgress(p);setLoaded(true);});},[]);
 useEffect(()=>{if(loaded) saveProgress(progress).catch(()=>setMessage('Local saving failed. Please export a backup.'));},[progress,loaded]);
 useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t);},[message]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{const target=e.target as HTMLElement; if((e.key==='/' && !['INPUT','TEXTAREA','SELECT'].includes(target.tagName)) || ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();searchRef.current?.focus();setSearchOpen(true);} if(e.key==='Escape'){setSearchOpen(false);setSelected(null);setEditing(null);}};
  const sync=()=>setOnline(navigator.onLine);
  window.addEventListener('keydown',key);window.addEventListener('online',sync);window.addEventListener('offline',sync);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('online',sync);window.removeEventListener('offline',sync);};
 },[]);
 const go=(p:Page)=>{setPage(p);rememberPage(p);setProfileId(null);setFilter('All');setWorld('All');setKind('All');setListQuery('');setVisibleCount(60);setSearchOpen(false);setSelected(null);window.scrollTo(0,0);};
 const openProfile=(id:string)=>{go('Characters');setProfileId(id);};
 const savePlanner=(planner:Planner)=>setProgress(p=>({...p,planner}));
 const updateSystems=(fn:(s:SystemsProgress)=>SystemsProgress)=>setProgress(p=>({...p,systems:fn(p.systems||emptySystems())}));
 const openTask=(task:Task)=>{
  if(task.entryId){const entry=entries.find(e=>e.id===task.entryId);if(entry){setSelected(entry);return;}}
  if(task.gameId)setMiniFocus(task.gameId);
  go(task.destination);
 };
 const results=useMemo(()=>{const q=query.trim().toLowerCase();return q?entries.filter(e=>(e.name+' '+e.kind+' '+e.category+' '+(e.facts?.bonus||'')+' '+(e.locations||[]).map(l=>l.label+' World '+l.world).join(' ')).toLowerCase().includes(q)).sort((a,b)=>Number(b.name.toLowerCase()===q)-Number(a.name.toLowerCase()===q)||Number(b.name.toLowerCase().startsWith(q))-Number(a.name.toLowerCase().startsWith(q))||a.name.localeCompare(b.name)).slice(0,12):[];},[query]);
 const statResults=useMemo(()=>{const q=query.trim().toLowerCase();return q?stats.filter(s=>s.name.toLowerCase().includes(q)).slice(0,4):[];},[query]);
 const updateChar=(id:string,patch:Partial<Character>)=>setProgress(p=>({...p,characters:p.characters.map(c=>c.id===id?{...c,...patch}:c)}));
 const level=(id:string,value:number)=>setProgress(p=>({...p,levels:{...p.levels,[id]:value}}));
 const stamps=entries.filter(e=>e.kind==='stamp'), statues=entries.filter(e=>e.kind==='statue');
 const owned=(list:Entry[])=>list.filter(e=>(progress.levels[e.id]||0)>0).length;
 const exportJSON=()=>download('idleon-compass-backup.json',JSON.stringify(progress,null,2),'application/json');
 const importJSON=async(file?:File)=>{if(!file)return;try{const p=progressSchema.parse(JSON.parse(await file.text()));if(window.confirm('Replace your current local progress with this backup?')){setProgress(p);setMessage('Backup imported.');}}catch{setMessage('Invalid backup. Choose an Idleon Compass JSON export.');}if(importRef.current)importRef.current.value='';};
 const newChar=()=>{const id=uid();setProgress(p=>({...p,characters:[...p.characters,{id,name:'New character',className:'Beginner',world:1,map:'',combat:1,skills:{Mining:1,Chopping:1,Fishing:1},preset:'',notes:''}]}));setEditing(id);};
 const list=entries.filter(e=>{
  const target=page==='Stamps'?'stamp':page==='Statues'?'statue':page==='Cards'?'card':null;
  return (!target||e.kind===target)&&(kind==='All'||e.kind===kind)&&(world==='All'||e.world===Number(world)||e.locations?.some(l=>l.world===Number(world)))&&(filter==='All'||(filter==='Missing'?(progress.levels[e.id]||0)===0:(progress.levels[e.id]||0)>0))&&(e.name+' '+e.category+' '+(e.facts?.bonus||'')+' '+(e.locations||[]).map(l=>l.label+' World '+l.world).join(' ')).toLowerCase().includes(listQuery.toLowerCase());
 }).sort((a,b)=>page==='Stamps'||page==='Statues'?a.world-b.world||a.category.localeCompare(b.category)||a.name.localeCompare(b.name):0);
 const current=progress.characters.find(c=>c.id===editing);
 const profileCharacter=progress.characters.find(c=>c.id===profileId);
 return <div className="app">
 <aside className="sidebar">
  <button className="themetoggle" type="button" aria-pressed={theme==='dark'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}><Icon name={theme==='dark'?'sun':'moon'} size={17}/> {theme==='dark'?'Light mode':'Dark mode'}</button>
  <div className="brand"><div className="brandmark"><Icon name="compass" size={31}/></div><div><strong>Idleon Compass</strong><small>FIELD GUIDE</small></div></div>
  <div className="navlabel">WORKSPACE</div>
  <nav>{nav.map(n=><button key={n.name} className={'navitem '+(page===n.name?'active':'')} onClick={()=>go(n.name)}><Icon name={n.icon}/><span>{n.name}</span>{page===n.name&&<i/>}</button>)}</nav>
  <div className="sidebarbottom"><div className="localcard"><div className="localicon"><Icon name="compass" size={19}/></div><div><b>Local workspace</b><small>Progress saved on this device</small></div></div>
  <button className="sideaction" onClick={exportJSON}><Icon name="download" size={17}/> Export backup</button>
  <button className="sideaction" onClick={()=>importRef.current?.click()}><Icon name="upload" size={17}/> Import backup</button>
  <button className="sideaction" onClick={()=>setCookieSettings(true)}>Cookie preferences</button></div>
  <input hidden type="file" accept=".json,application/json" ref={importRef} onChange={e=>void importJSON(e.target.files?.[0])}/>
 </aside>
 <main>
 <header className="topbar"><div className="breadcrumb"><Icon name="compass" size={17}/><span>Workspace</span><Icon name="chevron" size={13}/><b>{page}</b></div>
 <div className="toptools"><div className="searchwrap"><Icon name="search" size={18}/><input ref={searchRef} placeholder="Search the field guide..." value={query} onFocus={()=>setSearchOpen(true)} onChange={e=>{setQuery(e.target.value);setSearchOpen(true);}}/><kbd>⌘ K</kbd>
 {searchOpen&&query.trim()&&<div className="searchresults"><div className="resultlabel">SEARCH RESULTS</div>{results.map(e=><button key={e.id} onClick={()=>{setSelected(e);setSearchOpen(false);setQuery('');searchRef.current?.blur();}}><span className="miniicon"><Icon name={entryIcon(e.kind)} size={17}/></span><span><b>{e.name}</b><small>{e.kind} · {entryWorldLabel(e)}</small></span><Icon name="chevron" size={15}/></button>)}{statResults.map(s=><button key={s.name} onClick={()=>{setStatFocus(s.name);go('Stats');setQuery('');searchRef.current?.blur();}}><span className="miniicon"><Icon name="chart" size={17}/></span><span><b>{s.name}</b><small>{s.group} stat</small></span><Icon name="chevron" size={15}/></button>)}{!results.length&&!statResults.length&&<p>No matching entries.</p>}</div>}
 </div><span className={'connection '+(!online?'offline':'')}><Icon name="wifi" size={16}/>{online?'Online':'Offline'}</span></div></header>
 <div className="content">
 <CookieControls page={page} open={cookieSettings} onClose={()=>setCookieSettings(false)}/>
 {page==='Overview'&&<>
 <section className="hero"><div className="heroart"><Landscape/></div><div className="herotext"><div className="eyebrow light"><span className="tinyline"/> YOUR FIELD GUIDE</div><h1>Welcome, explorer.</h1><p>Your companion for the worlds of Idleon. Track progress, find resources, and plan your next adventure.</p><button className="herobutton" onClick={()=>{searchRef.current?.focus();setSearchOpen(true);}}><Icon name="search" size={17}/> Explore the index <Icon name="arrow" size={16}/></button></div></section>
 <div className="sectionhead"><div><div className="eyebrow">AT A GLANCE</div><h2>Account overview</h2></div><span className="snapshot"><span className="dot"/> {snapshot.fetchedAt?'Data snapshot: '+new Date(snapshot.fetchedAt).toLocaleDateString():'Data snapshot: seed'}</span></div>
 <div className="metrics">
 <Metric icon="users" tone="sage" label="Characters" value={progress.characters.length} detail="Tracked characters" onClick={()=>go('Characters')}/>
 <Metric icon="mountain" tone="blue" label="Account level" value={progress.accountLevel} detail="Account progression" onClick={()=>go('Characters')}/>
 <Metric icon="stamp" tone="gold" label="Stamps" value={owned(stamps)+' / '+stamps.length} detail="Collected stamps" onClick={()=>go('Stamps')}/>
 <Metric icon="statue" tone="purple" label="Statues" value={owned(statues)+' / '+statues.length} detail="Tracked statues" onClick={()=>go('Statues')}/>
 </div>
 <NextSteps progress={progress} entries={entries} onPlanner={savePlanner} onTask={openTask} compact onOpen={()=>go('Next steps')}/>
 <div className="dashboardgrid"><section className="panel"><div className="panelhead"><div><div className="eyebrow">YOUR ROSTER</div><h2>Characters</h2></div><button className="textbutton" onClick={()=>go('Characters')}>View roster <Icon name="arrow" size={16}/></button></div>
 <div className="roster">{progress.characters.slice(0,4).map((c,i)=><button className="rosterrow" key={c.id} onClick={()=>openProfile(c.id)}><span className={'avatar av'+(i%4)}>{c.name.slice(0,1).toUpperCase()}</span><span className="rowname"><b>{c.name}</b><small>{c.className} · World {c.world}</small></span><span className="levelpill">Lv. {c.combat}</span><Icon name="chevron" size={15}/></button>)}{!progress.characters.length&&<p className="muted">Add a character to start your roster.</p>}</div>
 </section>
 <section className="panel"><div className="panelhead"><div><div className="eyebrow">REFERENCE</div><h2>Quick navigation</h2></div></div>
 <div className="quicklist">{nav.filter(n=>['Item index','Stamps','Statues','Cards','Systems'].includes(n.name)).map((n,i)=><button key={n.name} onClick={()=>go(n.name)}><span className={'quickicon q'+i}><Icon name={n.icon} size={19}/></span><span>{n.name}</span><Icon name="chevron" size={15}/></button>)}</div></section></div>
 </>}
 {page==='Next steps'&&<NextSteps progress={progress} entries={entries} onPlanner={savePlanner} onTask={openTask}/>}
 {page==='Mini-games'&&<MiniGames key={miniFocus} planner={progress.planner} onPlanner={savePlanner} initialGame={miniFocus}/>}
 {page==='Cards'&&<CardCollection entries={entries} levels={progress.levels} onPick={setCardEditing}/>}
 {page==='Alchemy'&&<AlchemyWorkspace progress={progress} items={entries} update={updateSystems}/>}
 {page==='Construction'&&<ConstructionWorkspace progress={progress} items={entries} update={updateSystems}/>}
 {page==='3D Printer'&&<PrinterWorkspace progress={progress} items={entries} update={updateSystems}/>}
 {page==='Toolbox import'&&<ToolboxImport progress={progress} entries={entries} apply={setProgress}/>}
 {(page==='Stamps'||page==='Statues')&&<CollectionBook key={page} kind={page==='Stamps'?'stamp':'statue'} entries={entries} levels={progress.levels} tiers={progress.tiers} onPick={setCollectionEditing}/>}
 {page==='Characters'&&profileCharacter&&<CharacterProfile key={profileCharacter.id} character={profileCharacter} characters={progress.characters}
  cards={entries.filter(e=>e.kind==='card')} ranks={progress.levels} update={patch=>updateChar(profileCharacter.id,patch)}
  select={openProfile} back={()=>setProfileId(null)} edit={()=>setEditing(profileCharacter.id)}/>}
 {page==='Characters'&&!profileCharacter&&<>
 <PageHead eyebrow="YOUR ROSTER" title="Characters" description="Manage your character levels, locations, and account milestones."/>
 <div className="toolbar"><select value={world} onChange={e=>setWorld(e.target.value)}><option>All</option>{[...new Set(progress.characters.map(c=>c.world))].sort((a,b)=>a-b).map(w=><option key={w} value={w}>World {w}</option>)}</select><div className="spacer"/><button className="secondary" onClick={()=>download('idleon-characters.csv',characterCSV(progress),'text/csv')}><Icon name="download" size={16}/> CSV</button><button className="primary" onClick={newChar}><Icon name="plus" size={17}/> Add character</button></div>
 <div className="charactergrid">{progress.characters.filter(c=>world==='All'||c.world===Number(world)).map((c,i)=><section className="panel charcard" key={c.id}><div className="charhead"><span className={'avatar av'+i%4}>{c.name[0]?.toUpperCase()||'?'}</span><div><h3><button className="profilelink" onClick={()=>openProfile(c.id)}>{c.name}</button></h3><small>{c.className} · World {c.world}</small></div><button className="iconbutton" onClick={()=>setEditing(c.id)} aria-label={'Edit '+c.name}><Icon name="edit" size={18}/></button></div>
 <label>Combat level <NumberField value={c.combat} onValue={v=>updateChar(c.id,{combat:v})}/></label>
 <div className="skillgrid">{Object.entries(c.skills).map(([s,v])=><label key={s}>{s}<NumberField value={v} onValue={n=>updateChar(c.id,{skills:{...c.skills,[s]:n}})}/></label>)}</div><div className="muted">{c.map||'No map recorded'} · {c.preset||'No preset'}</div>
 <button className="secondary profileopen" onClick={()=>openProfile(c.id)}>View profile <Icon name="arrow" size={16}/></button></section>)}</div>
 <section className="panel accountpanel"><h2>Account milestones</h2><label>Account level<NumberField className="accountlevel" value={progress.accountLevel} onValue={v=>setProgress(p=>({...p,accountLevel:v}))}/></label>{['Unlock World 2','Unlock World 3','Unlock World 4','Unlock World 5','Unlock World 6','Unlock World 7'].map(m=><label className="checkrow" key={m}><input type="checkbox" checked={!!progress.milestones[m]} onChange={e=>setProgress(p=>({...p,milestones:{...p.milestones,[m]:e.target.checked}}))}/>{m}</label>)}<label>Account notes<textarea value={progress.notes} onChange={e=>setProgress(p=>({...p,notes:e.target.value}))}/></label></section>
 </>}
 {isIndexPage(page)&&<>
 <PageHead eyebrow="FIELD REFERENCE" title={page} description={page==='Item index'?'Find items, monsters, NPCs, recipes, and their sources.':page==='Stamps'?'Track stamp levels and discover where to unlock them.':page==='Cards'?'Browse card effects, drop chances and tier requirements.':'Track statue levels and review farming notes.'}/>
 {page!=='Item index'&&<div className="collectionsummary"><Icon name={page==='Stamps'?'stamp':page==='Cards'?'cards':'statue'} size={24}/><b>{owned(page==='Stamps'?stamps:page==='Cards'?entries.filter(e=>e.kind==='card'):statues)} of {(page==='Stamps'?stamps:page==='Cards'?entries.filter(e=>e.kind==='card'):statues).length} collected</b><div className="progressbar"><i style={{width:(owned(page==='Stamps'?stamps:page==='Cards'?entries.filter(e=>e.kind==='card'):statues)/Math.max(1,(page==='Stamps'?stamps:page==='Cards'?entries.filter(e=>e.kind==='card'):statues).length)*100)+'%'}}/></div></div>}
 <div className="toolbar"><input className="listsearch" placeholder={'Filter '+page.toLowerCase()+'...'} value={listQuery} onChange={e=>{setListQuery(e.target.value);setVisibleCount(60);}}/><select value={world} onChange={e=>{setWorld(e.target.value);setVisibleCount(60);}}><option value="All">All worlds</option><option value="0">World unspecified</option>{[1,2,3,4,5,6,7].map(w=><option key={w} value={w}>World {w}</option>)}</select>
 {page==='Item index'?<select value={kind} onChange={e=>{setKind(e.target.value);setVisibleCount(60);}}><option>All</option>{['item','monster','npc','vendor','recipe','stamp','statue','card'].map(k=><option key={k}>{k}</option>)}</select>:<select value={filter} onChange={e=>{setFilter(e.target.value);setVisibleCount(60);}}><option value="All">All entries</option><option value="Missing">Missing / next to farm</option><option value="Collected">Collected</option></select>}</div>
 <div className="entrygrid">{list.slice(0,visibleCount).map((e,i)=><React.Fragment key={e.id}>{(page==='Stamps'||page==='Statues')&&(i===0||list[i-1].world!==e.world||list[i-1].category!==e.category)&&<h2 className="grouphead">{entryWorldLabel(e)} · {e.category}</h2>}<section className="panel entrycard"><button className="entrymain" onClick={()=>setSelected(e)}><span className="quickicon q0"><Icon name={entryIcon(e.kind)}/></span><span><b>{e.name}</b><small>{entryWorldLabel(e)} · {e.category}</small></span><Icon name="chevron" size={16}/></button><p>{e.description}</p>{!!e.locations?.length&&<div className="locationpreview">{sourcePreview(e).slice(0,3).map(l=><div key={l.label+"-"+l.world}>{l.label} (World {l.world})</div>)}{e.locations.length>Math.min(3,sourcePreview(e).length)&&<small>Open for more sources</small>}</div>}
 {e.kind==='card'&&<><div className="muted">Drop chance: {e.facts?.dropChance||'Unknown'}</div><div className="muted">Tier requirements: {e.facts?.requirements||'Unknown'}</div><label className="inlinelevel">Card tier <NumberField max={7} value={progress.levels[e.id]||0} onValue={v=>level(e.id,v)}/></label></>}
 {(e.kind==='stamp'||e.kind==='statue')&&<label className="inlinelevel">Level <NumberField value={progress.levels[e.id]||0} onValue={v=>level(e.id,v)}/><small>{(progress.levels[e.id]||0)>0?'Collected':'Missing'}</small></label>}{e.kind==='statue'&&<label className="inlinelevel">Tier <select value={progress.tiers[e.id]||'Normal'} onChange={v=>setProgress(p=>({...p,tiers:{...p.tiers,[e.id]:v.target.value as 'Normal'|'Gold'|'Onyx'}}))}>{['Normal','Gold','Onyx'].map(t=><option key={t}>{t}</option>)}</select></label>}</section></React.Fragment>)}</div>
 {list.length>visibleCount&&<button className="secondary loadmore" onClick={()=>setVisibleCount(n=>n+60)}>Show more ({list.length-visibleCount} remaining)</button>}
 {!list.length&&<p className="muted">No entries match these filters.</p>}
 </>}
 {page==='Stats'&&<StatsReference key={statFocus} initialStat={statFocus}/>}
 {page==='Systems'&&<>
 <PageHead eyebrow="GAME DIRECTORY" title="Systems" description="Explore account systems and keep recurring activities on track."/>
 <div className="tabs">{['All','Collection','Progression','Account','Routine'].map(t=><button key={t} className={systemTab===t?'chosen':''} onClick={()=>setSystemTab(t)}>{t}</button>)}</div>
 <div className="entrygrid">{systems.filter(s=>systemTab==='All'||s.group===systemTab).map(s=><section className="panel entrycard" key={s.name}><div className="entrymain"><span className="quickicon q0"><Icon name={s.icon}/></span><span><b>{s.name}</b><small>{s.group}</small></span></div><p>{s.description}</p>
 {s.name==='Cards'?<button className="textbutton" onClick={()=>go('Cards')}>Browse cards <Icon name="arrow" size={15}/></button>:s.url?<a className="textbutton" href={'https://idleon.wiki/wiki/'+s.url} target="_blank" rel="noreferrer">Open wiki <Icon name="arrow" size={15}/></a>:<div>{(s.name.startsWith('Daily')?['Collect tasks','Review shops','Check activities']:['Review weekly tasks','Plan next week']).map(t=>{const key=s.name+':'+t;return <label className="checkrow" key={key}><input type="checkbox" checked={!!progress.checks[key]} onChange={e=>setProgress(p=>({...p,checks:{...p.checks,[key]:e.target.checked}}))}/>{t}</label>;})}<button className="textbutton" onClick={()=>setProgress(p=>({...p,checks:Object.fromEntries(Object.entries(p.checks).map(([k,v])=>[k,k.startsWith(s.name+':')?false:v]))}))}>Reset checklist</button></div>}</section>)}</div>
 </>}
 <footer><span><Icon name="book" size={15}/> Data from Idleon Wiki · {snapshot.fetchedAt?'Fetched '+new Date(snapshot.fetchedAt).toLocaleDateString():'Curated seed data'}</span><a href={snapshot.sourceUrl} target="_blank" rel="noreferrer">Visit wiki ↗</a></footer>
 </div></main>
 {selected&&<div className="overlay" onMouseDown={()=>setSelected(null)}><aside className="drawer" onMouseDown={e=>e.stopPropagation()}><div className="drawerhead"><span className="eyebrow">FIELD GUIDE ENTRY</span><button className="iconbutton" onClick={()=>setSelected(null)} aria-label="Close"><Icon name="close"/></button></div><div className="detailicon"><Icon name={entryIcon(selected.kind)} size={29}/></div><h2>{selected.name}</h2><div className="muted">{selected.kind} · {entryWorldLabel(selected)} · {selected.category}</div><p>{selected.description}</p>{selected.kind==='card'&&<div className="sourcebox"><b>Card tiers</b><div className="tiervalues">{selected.facts?.values?.map((v,i)=><span key={i}>Tier {i+1} · {v}</span>)}</div><p>Requirements: {selected.facts?.requirements||'Unknown'}</p><p>Drop chance: {selected.facts?.dropChance||'Unknown'}</p></div>}<h3>Where to get it</h3>{!!selected.locations?.length&&<div className="locationslist">{selected.locations.map(l=><div className="sourcebox" key={l.world+"-"+l.label}><b>{l.label} (World {l.world})</b>{l.ref&&<a className="textbutton" href={l.ref} target="_blank" rel="noreferrer">Source ↗</a>}</div>)}</div>}{selected.sources.length?selected.sources.map((s,i)=><div className="sourcebox" key={i}><b>{s.label}</b><p>{s.note}</p>{s.ref&&<a className="textbutton" href={s.ref} target="_blank" rel="noreferrer">Wiki source ↗</a>}</div>):<p>{selected.locations?.length?"":"Source details are not yet available."}</p>}<h3>Used for</h3>{selected.uses.length?selected.uses.map(u=><div className="useline" key={u}>{u}</div>):<p>No usage notes yet.</p>}<h3>Related entries</h3><div className="related">{entries.filter(e=>e.id!==selected.id&&(selected.uses.some(u=>u===e.name||u.startsWith(e.name+' ·'))||selected.sources.some(s=>s.label===e.name)||e.sources.some(s=>s.label===selected.name))).map(e=><button className="textbutton" key={e.id} onClick={()=>setSelected(e)}>{e.name} <Icon name="arrow" size={14}/></button>)}</div>
 {selected.kind==='card'&&<button className="rankbutton" onClick={()=>setCardEditing(selected)}>Change rank · {rankName(progress.levels[selected.id]||0)}</button>}{(selected.kind==='stamp'||selected.kind==='statue')&&<button className="rankbutton" onClick={()=>{setCollectionEditing(selected);setSelected(null);}}>Edit level and sources · Lv. {progress.levels[selected.id]||0}</button>}
 <a className="primary" href={selected.sourceUrl} target="_blank" rel="noreferrer">Open wiki page ↗</a></aside></div>}
 {current&&<div className="overlay" onMouseDown={()=>setEditing(null)}><aside className="drawer" onMouseDown={e=>e.stopPropagation()}><div className="drawerhead"><span className="eyebrow">CHARACTER DETAILS</span><button className="iconbutton" onClick={()=>setEditing(null)} aria-label="Close"><Icon name="close"/></button></div><h2>Edit character</h2>
 <div className="formstack"><label>Name<input value={current.name} onChange={e=>updateChar(current.id,{name:e.target.value})}/></label><label>Class<input list="class-options" value={current.className} onChange={e=>updateChar(current.id,{className:e.target.value})}/><datalist id="class-options">{classOptions.map(c=><option key={c} value={c}/>)}</datalist></label>
 <label>World<NumberField min={1} max={20} value={current.world} onValue={v=>updateChar(current.id,{world:v})}/></label><label>Map<input value={current.map} onChange={e=>updateChar(current.id,{map:e.target.value})}/></label><label>Combat level<NumberField value={current.combat} onValue={v=>updateChar(current.id,{combat:v})}/></label>
 {Object.entries(current.skills).map(([s,v])=><label key={s}>{s}<NumberField value={v} onValue={n=>updateChar(current.id,{skills:{...current.skills,[s]:n}})}/></label>)}
 <button className="secondary" onClick={()=>{const s=window.prompt('Skill name');if(s?.trim())updateChar(current.id,{skills:{...current.skills,[s.trim()]:current.skills[s.trim()]||0}});}}>Add skill</button>
 <label>Preset<input value={current.preset} onChange={e=>updateChar(current.id,{preset:e.target.value})}/></label><label>Notes<textarea value={current.notes} onChange={e=>updateChar(current.id,{notes:e.target.value})}/></label>
 <CharacterExtras character={current} cards={entries.filter(e=>e.kind==='card')} update={patch=>updateChar(current.id,patch)}/>
 <button className="primary" onClick={()=>setEditing(null)}>Done</button><button className="danger" onClick={()=>{if(window.confirm('Delete this character?')){setProgress(p=>({...p,characters:p.characters.filter(c=>c.id!==current.id)}));setEditing(null);}}}><Icon name="trash" size={16}/> Delete character</button></div></aside></div>}
 {cardEditing&&<CardPicker key={cardEditing.id} entry={cardEditing} rank={progress.levels[cardEditing.id]||0}
  onChange={v=>level(cardEditing.id,v)} onClose={()=>setCardEditing(null)}
  onDetails={()=>{setSelected(cardEditing);setCardEditing(null);}}/>}
 {collectionEditing&&<CollectionEditor key={collectionEditing.id} entry={collectionEditing} level={progress.levels[collectionEditing.id]||0} tier={progress.tiers[collectionEditing.id]||'Normal'}
  onLevel={v=>level(collectionEditing.id,v)} onTier={tier=>setProgress(p=>({...p,tiers:{...p.tiers,[collectionEditing.id]:tier}}))} onClose={()=>setCollectionEditing(null)}/>}
 {message&&<div className="toast" role="status">{message}</div>}
 </div>;
}
function worldLabel(world:number){return world?'World '+world:'Location unverified';}
function entryWorldLabel(entry:Entry){
 if(!entry.locations?.length)return worldLabel(entry.world);
 const worlds=[...new Set(entry.locations.map(l=>l.world))].sort((a,b)=>a-b);
 return worlds.length===1?worldLabel(worlds[0]):'Earliest known · World '+worlds[0]+' · '+worlds.length+' worlds';
}
function sourcePreview(entry:Entry){
 const skill=/^(Mining|Chopping|Catching|Fishing|Trapping|Worship|Smithing|Alchemy|Construction|Refinery|Cooking|Breeding|Laboratory|Sailing|Gaming|Divinity|Farming|Sneaking|Summoning|Spelunking)\b/i;
 const sorted=[...(entry.locations||[])].sort((a,b)=>Number(skill.test(b.label))-Number(skill.test(a.label))||a.world-b.world);
 const seen=new Set<string>();
 return sorted.filter(l=>{
  const group=l.label.match(skill)?.[0];
  const k=group?group+'-'+l.world:l.label+'-'+l.world;
  if(seen.has(k))return false;
  seen.add(k);return true;
 });
}
function entryIcon(kind:string){return ({item:'box',monster:'mountain',npc:'users',vendor:'box',recipe:'flask',stamp:'stamp',statue:'statue',card:'cards'} as Record<string,string>)[kind]||'box';}
function Metric({icon,tone,label,value,detail,onClick}:{icon:string,tone:string,label:string,value:string|number,detail:string,onClick:()=>void}){return <button className="metric" onClick={onClick}><span className={'metricicon '+tone}><Icon name={icon} size={21}/></span><span className="metriclabel">{label}</span><strong>{value}</strong><small>{detail}</small></button>;}
function PageHead({eyebrow,title,description}:{eyebrow:string,title:string,description:string}){return <div className="pagehead"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>;}
class Boundary extends React.Component<{children:React.ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<div className="failure"><h1>Unable to display this view</h1><p>Your local backup remains on this device.</p><button onClick={()=>location.reload()}>Reload</button></div>:this.props.children;}
}
createRoot(document.getElementById('root')!).render(<Boundary><App/></Boundary>);
if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>{navigator.serviceWorker.register(new URL('./sw.js',document.baseURI)).catch(()=>{});});
