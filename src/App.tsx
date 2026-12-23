import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './icons';
import { snapshotSchema, progressSchema, type Character, type Entry, type Progress } from './schema';
import rawSnapshot from './data/wiki.snapshot.json';
import seed from './data/seed.json';
import { NextSteps } from './NextSteps';
import { AppSidebar } from './components/AppSidebar';
import { UpdateStatus } from './components/UpdateStatus';
import { EntryDrawer } from './components/EntryDrawer';
import { entryIcon, entryWorldLabel } from './entry-display';
import { CharacterEditor } from './components/CharacterEditor';
import { CharactersPage } from './pages/CharactersPage';
import { StoragePage } from './pages/StoragePage';
import { GearGuidePage } from './pages/GearGuidePage';
import { WorkspacePage } from './pages/WorkspacePage';
import { OreMuncherTracker } from './components/planning/OreMuncherTracker';
import { OverviewPage } from './pages/OverviewPage';
import { navigation as nav, type Page } from './navigation';
import type { Task } from './planner-engine';
import type { Planner } from './schema';
import { CardCollection, CardPicker } from './CardCollection';
import { CollectionBook, CollectionEditor } from './CollectionBook';
import { AlchemyWorkspace, ConstructionWorkspace, PrinterWorkspace } from './SystemsWorkspace';
import { emptySystems } from './systems-engine';
import { emptyCollections, type CollectionProgress, type SystemsProgress } from './schema';
import { CraftPlanning, VaultTracker, ResourceFundTracker, ArmourTracker, PetTracker } from './PlanningTrackers';
import { ToolboxImport } from './ToolboxImport';
import { SharedProfiles } from './components/SharedProfiles';
import { acceptInvitation } from './shared-profiles';
import { useAccountWorkspaces } from './useAccountWorkspaces';
import { CharacterProfile } from './CharacterProfile';
import { CookieControls } from './CookieControls';
import { readTheme, saveTheme, type Theme } from './theme';
import { rememberPage, savedPage } from './preferences';
import { loadProgress, download } from './storage';
import { readClipboardImport } from './clipboard-import';
import { DeathNotePage } from './pages/DeathNotePage';
import { TomePage } from './pages/TomePage';
import { GatheringPage } from './pages/GatheringPage';
import { isGatherSkill } from './gathering-engine';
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
function uid(){return globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random();}
export function App(){
 const [theme,setTheme]=useState<Theme>(readTheme);
 React.useLayoutEffect(()=>{document.documentElement.dataset.theme=theme;saveTheme(theme);},[theme]);
 const [localProgress,setLocalProgress] = useState<Progress>(initial);
 const [loaded,setLoaded] = useState(false);
 const accounts=useAccountWorkspaces(localProgress,loaded);
 const shared=accounts.workspace;
 const progress=shared?.progress||localProgress;
 const setProgress=accounts.update;
 const [page,setPage] = useState<Page>(()=>nav.find(n=>n.name===savedPage())?.name || 'Overview');
 const [cookieSettings,setCookieSettings] = useState(false);
 const [query,setQuery] = useState('');
 const [searchOpen,setSearchOpen] = useState(false);
 const [selected,setSelected] = useState<Entry|null>(null);
 const [cardEditing,setCardEditing] = useState<Entry|null>(null);
 const [collectionEditing,setCollectionEditing] = useState<Entry|null>(null);
 const [editing,setEditing] = useState<string|null>(null);
 const [profileId,setProfileId]=useState<string|null>(null);
 const [guideCharacter,setGuideCharacter]=useState<string|null>(null);
 const [online,setOnline] = useState(navigator.onLine);
 const [message,setMessage] = useState('');
 const [clipboardBusy,setClipboardBusy]=useState(false);
 const selectedAccount=useRef(shared?.name);
 selectedAccount.current=shared?.name;
 const importClipboard=async()=>{
  if(!shared||shared.loading){setMessage('Choose a player workspace before importing.');return;}
  const account=shared.name;
  setClipboardBusy(true);
  try{
   const {result}=await readClipboardImport(progress,entries,account);
   if(selectedAccount.current!==account){setMessage('Player workspace changed. Import again in the intended workspace.');return;}
   setProgress(result.progress);
   const saved=await accounts.saveCloud(result.progress);
   setMessage(saved?'Clipboard import saved to '+account+'.':'Clipboard import saved locally. Check the cloud status above.');
  }catch(e){setMessage(e instanceof Error?e.message:'Clipboard import failed.');}
  finally{setClipboardBusy(false);}
 };
 useEffect(()=>{void acceptInvitation().then(result=>{if(result){if(result.name)void accounts.select(result.name);setMessage(result.message);}});},[]);
 const searchRef = useRef<HTMLInputElement>(null);
 useEffect(()=>{loadProgress().then(p=>{if(p)setLocalProgress(p);setLoaded(true);});},[]);
 useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t);},[message]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{const target=e.target as HTMLElement; if((e.key==='/' && !['INPUT','TEXTAREA','SELECT'].includes(target.tagName)) || ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();searchRef.current?.focus();setSearchOpen(true);} if(e.key==='Escape'){setSearchOpen(false);setSelected(null);setEditing(null);}};
  const sync=()=>setOnline(navigator.onLine);
  window.addEventListener('keydown',key);window.addEventListener('online',sync);window.addEventListener('offline',sync);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('online',sync);window.removeEventListener('offline',sync);};
 },[]);
 const go=(p:Page)=>{setPage(p);rememberPage(p);setProfileId(null);setSearchOpen(false);setSelected(null);window.scrollTo(0,0);};
 const openProfile=(id:string)=>{go('Characters');setProfileId(id);};
 const openGuide=(id:string)=>{setGuideCharacter(id);go('Gear guide');};
 const savePlanner=(planner:Planner)=>setProgress(p=>({...p,planner}));
 const updateCollections=(fn:(c:CollectionProgress)=>CollectionProgress)=>setProgress(p=>({...p,collections:fn(p.collections||emptyCollections())}));
 const updateSystems=(fn:(s:SystemsProgress)=>SystemsProgress)=>setProgress(p=>({...p,systems:fn(p.systems||emptySystems())}));
 const openTask=(task:Task)=>{
  if(task.entryId){const entry=entries.find(e=>e.id===task.entryId);if(entry){setSelected(entry);return;}}
  if(task.destination==='Mini-games'||task.destination==='Systems')return;
  go(task.destination);
 };
 const results=useMemo(()=>{const q=query.trim().toLowerCase();return q?entries.filter(e=>(e.name+' '+e.kind+' '+e.category+' '+(e.facts?.bonus||'')+' '+(e.locations||[]).map(l=>l.label+' World '+l.world).join(' ')).toLowerCase().includes(q)).sort((a,b)=>Number(b.name.toLowerCase()===q)-Number(a.name.toLowerCase()===q)||Number(b.name.toLowerCase().startsWith(q))-Number(a.name.toLowerCase().startsWith(q))||a.name.localeCompare(b.name)).slice(0,12):[];},[query]);
 const updateChar=(id:string,patch:Partial<Character>)=>setProgress(p=>({...p,characters:p.characters.map(c=>c.id===id?{...c,...patch}:c)}));
 const level=(id:string,value:number)=>setProgress(p=>({...p,levels:{...p.levels,[id]:value}}));
 const exportJSON=()=>download('idleon-compass-backup.json',JSON.stringify(progress,null,2),'application/json');
 const importJSON=async(file?:File)=>{if(!file)return;try{const p=progressSchema.parse(JSON.parse(await file.text()));if(window.confirm('Replace your current local progress with this backup?')){setProgress(p);setMessage('Backup imported.');}}catch{setMessage('Invalid backup. Choose an Idleon Compass JSON export.');}};
 const newChar=()=>{const id=uid();setProgress(p=>({...p,characters:[...p.characters,{id,name:'New character',className:'Beginner',world:1,map:'',combat:1,skills:{Mining:1,Chopping:1,Fishing:1},preset:'',notes:''}]}));setEditing(id);};
 const current=progress.characters.find(c=>c.id===editing);
 const profileCharacter=progress.characters.find(c=>c.id===profileId);
 return <div className="app">
 <AppSidebar page={page} theme={theme} onNavigate={go} onTheme={()=>setTheme(t=>t==='dark'?'light':'dark')} onClipboard={()=>void importClipboard()} importing={clipboardBusy}/>
 <main>
 <header className="topbar"><div className="breadcrumb"><Icon name="compass" size={17}/><span>Workspace</span><Icon name="chevron" size={13}/><b>{page}</b></div>
 <div className="toptools"><div className="searchwrap"><Icon name="search" size={18}/><input ref={searchRef} placeholder="Search the field guide..." value={query} onFocus={()=>setSearchOpen(true)} onChange={e=>{setQuery(e.target.value);setSearchOpen(true);}}/><kbd>⌘ K</kbd>
 {searchOpen&&query.trim()&&<div className="searchresults"><div className="resultlabel">SEARCH RESULTS</div>{results.map(e=><button key={e.id} onClick={()=>{setSelected(e);setSearchOpen(false);setQuery('');searchRef.current?.blur();}}><span className="miniicon"><Icon name={entryIcon(e.kind)} size={17}/></span><span><b>{e.name}</b><small>{e.kind} · {entryWorldLabel(e)}</small></span><Icon name="chevron" size={15}/></button>)}{!results.length&&<p>No matching entries.</p>}</div>}
 </div><span className={'connection '+(!online?'offline':'')}><Icon name="wifi" size={16}/>{online?'Online':'Offline'}</span></div></header>
 <div className="content">
 <SharedProfiles active={shared?.name||null} dirty={!!shared?.dirty} loading={!!shared?.loading} status={accounts.status} onSave={()=>void accounts.saveCloud()} onSelect={name=>{if(name===shared?.name)return;setProfileId(null);setEditing(null);setCardEditing(null);setCollectionEditing(null);setSelected(null);void accounts.select(name);}}/>
 {!shared?<section className="panel"><h2>Choose a player workspace</h2><p>Select your player tab above to import and edit its data.</p></section>:shared.loading?<p role="status">Loading player workspace…</p>:<>
 <CookieControls page={page} open={cookieSettings} onClose={()=>setCookieSettings(false)}/>
 {page==='Workspace'&&<WorkspacePage onExport={exportJSON} onImport={f=>void importJSON(f)} onCookies={()=>setCookieSettings(true)} onToolbox={()=>go('Toolbox import')}/>}
 {page==='Ore Munchers'&&<OreMuncherTracker progress={progress} update={updateCollections}/>}
 {page==='Overview'&&<OverviewPage progress={progress} entries={entries} snapshot={snapshot} onGo={go} onProfile={openProfile} onSearch={()=>{searchRef.current?.focus();setSearchOpen(true);}} onPlanner={savePlanner} onTask={openTask}/> }
 {page==='Next steps'&&<NextSteps progress={progress} entries={entries} onPlanner={savePlanner} onTask={openTask}/>}
 {page==='Death Note'&&<DeathNotePage progress={progress} update={setProgress}/>}
 {page==='Tome'&&<TomePage progress={progress} update={setProgress}/>}
 {isGatherSkill(page)&&<GatheringPage key={page} skill={page} progress={progress} update={setProgress}/>}
 {page==='Cards'&&<CardCollection entries={entries} levels={progress.levels} onPick={setCardEditing}/>}
 {page==='Alchemy'&&<AlchemyWorkspace progress={progress} items={entries} update={updateSystems} updateCollections={updateCollections}/>}
 {page==='Construction'&&<ConstructionWorkspace progress={progress} items={entries} update={updateSystems}/>}
 {page==='3D Printer'&&<PrinterWorkspace progress={progress} items={entries} update={updateSystems}/>}
 {page==='Storage'&&<StoragePage storage={progress.storage} entries={entries} onImport={()=>go('Toolbox import')}/>}
 {page==='Toolbox import'&&<ToolboxImport key={shared.name} progress={progress} entries={entries} account={shared.name} apply={async p=>{setProgress(p);return await accounts.saveCloud(p);}}/>}
 {(page==='Stamps'||page==='Statues')&&<CollectionBook key={page} kind={page==='Stamps'?'stamp':'statue'} entries={entries} levels={progress.levels} tiers={progress.tiers} onPick={setCollectionEditing}/>}
 {page==='Characters'&&profileCharacter&&<CharacterProfile key={profileCharacter.id} character={profileCharacter} characters={progress.characters}
  cards={entries.filter(e=>e.kind==='card')} ranks={progress.levels} update={patch=>updateChar(profileCharacter.id,patch)}
  select={openProfile} back={()=>setProfileId(null)} edit={()=>setEditing(profileCharacter.id)} onGuide={()=>openGuide(profileCharacter.id)}/>}
 {page==='Characters'&&!profileCharacter&&<CharactersPage progress={progress} onUpdate={updateChar} onProgress={setProgress} onEdit={setEditing} onProfile={openProfile} onNew={newChar}/>}
 {page==='Gear guide'&&<GearGuidePage initialCharacter={guideCharacter} progress={progress}/>}
 {page==='Craft Planning'&&<CraftPlanning progress={progress} update={updateCollections}/>}
 {page==='Upgrade Vault'&&<VaultTracker progress={progress} update={updateCollections}/>}
 {page==='Resource Fund'&&<ResourceFundTracker progress={progress} update={updateCollections}/>}
 {page==='Armour Smithy'&&<ArmourTracker progress={progress} update={updateCollections}/>}
 {page==='Pet Collection'&&<PetTracker progress={progress} update={updateCollections}/>}
 </>}
 <footer><span><Icon name="book" size={15}/> Data from Idleon Wiki · {snapshot.fetchedAt?'Fetched '+new Date(snapshot.fetchedAt).toLocaleDateString():'Curated seed data'}</span><UpdateStatus/><a href={snapshot.sourceUrl} target="_blank" rel="noreferrer">Visit wiki ↗</a></footer>
 </div></main>
 {selected&&<EntryDrawer entry={selected} entries={entries} levels={progress.levels} onClose={()=>setSelected(null)} onSelect={setSelected} onCard={e=>{setCardEditing(e);setSelected(null);}} onCollection={e=>{setCollectionEditing(e);setSelected(null);}}/>}
 {current&&<CharacterEditor character={current} cards={entries.filter(e=>e.kind==='card')} onUpdate={patch=>updateChar(current.id,patch)} onClose={()=>setEditing(null)} onDelete={()=>{setProgress(p=>({...p,characters:p.characters.filter(c=>c.id!==current.id)}));setEditing(null);}}/>}
 {cardEditing&&<CardPicker key={cardEditing.id} entry={cardEditing} rank={progress.levels[cardEditing.id]||0}
  onChange={v=>level(cardEditing.id,v)} onClose={()=>setCardEditing(null)}
  onDetails={()=>{setSelected(cardEditing);setCardEditing(null);}}/>}
 {collectionEditing&&<CollectionEditor key={collectionEditing.id} entry={collectionEditing} level={progress.levels[collectionEditing.id]||0} tier={progress.tiers[collectionEditing.id]||'Normal'}
  onLevel={v=>level(collectionEditing.id,v)} onTier={tier=>setProgress(p=>({...p,tiers:{...p.tiers,[collectionEditing.id]:tier}}))} onClose={()=>setCollectionEditing(null)}/>}
 {message&&<div className="toast" role="status">{message}</div>}
 </div>;
}
