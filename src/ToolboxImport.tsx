import { useRef, useState } from 'react';
import type { Entry, Progress } from './schema';
import { importToolbox, type ImportPreview } from './toolbox-import';
import { Icon } from './icons';

const sharedSite = import.meta.env.VITE_GITHUB_PAGES === 'true';
function profileName(value:string) {
 const trimmed=value.trim();
 try {
  const url=new URL(trimmed);
  if(url.hostname==='idleontoolbox.com'||url.hostname==='www.idleontoolbox.com') return (url.searchParams.get('profile')||'').trim();
 } catch { /* A plain character name is also accepted. */ }
 return trimmed;
}

export function ToolboxImport({progress,entries,apply}:{progress:Progress;entries:Entry[];apply:(p:Progress)=>void}){
 const [name,setName]=useState(''),[json,setJson]=useState(''),[preview,setPreview]=useState<ImportPreview|null>(null);
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 const inspect=(value:unknown)=>{
  try{setPreview(importToolbox(value,progress,entries));setMessage('Review the changes before applying them.');}
  catch(e){setPreview(null);setMessage(e instanceof Error?e.message:'Could not read this export.');}
 };
 const fetchProfile=async()=>{
  const player=profileName(name);
  if(!/^[a-zA-Z0-9 _.-]{1,40}$/.test(player)){setMessage('Enter a valid public character name or Toolbox profile link.');return;}
  setBusy(true);setPreview(null);setMessage('');
  try{
   const url=sharedSite ? new URL('https://profiles.idleontoolbox.workers.dev/api/profiles/') : new URL('./api/toolbox-profile',document.baseURI);
   url.searchParams.set(sharedSite?'profile':'name',player);
   const r=await fetch(url,{signal:AbortSignal.timeout(30000),credentials:'omit'});
   if(!r.ok)throw Error('Toolbox could not return this profile. Check that it is public, or paste its JSON below.');
   const data:unknown=await r.json();
   if(!data)throw Error('Profile not found or not public. Check the name or import JSON below.');
   inspect(data);
  }catch(e){setMessage(e instanceof TypeError?'Toolbox did not allow this website to load the profile, or the connection failed. Open your Toolbox profile and paste its JSON below.':e instanceof Error?e.message:'Could not reach Toolbox. Import JSON below.');}
  finally{setBusy(false);}
 };
 return <><div className="pagehead"><div className="eyebrow">ACCOUNT DATA</div><h1>Toolbox import</h1><p>Bring your Idleon progress into this local workspace.</p></div>
  <section className="panel systemsettings"><h2>Public Toolbox profile</h2>
   <p className="muted">Enter your first character name or paste a public Toolbox profile link.</p>
   <form className="toolbar" onSubmit={e=>{e.preventDefault();void fetchProfile();}}>
    <input aria-label="Public Toolbox profile name or link" value={name} onChange={e=>setName(e.target.value)} placeholder="Public profile name or link" maxLength={200}/>
    <button className="primary" type="submit" disabled={busy||!name.trim()}>{busy?'Loading…':'Load profile'}</button>
    <a className="secondary" href={'https://idleontoolbox.com/?profile='+encodeURIComponent(profileName(name))} target="_blank" rel="noreferrer">Open in Toolbox ↗</a>
   </form>
   <p className="muted">Your profile must be public. {sharedSite?'Toolbox may prevent direct loading from this shared website. If loading fails, copy the data from Toolbox and paste it below.':'Loading requires an internet connection.'}</p>
  </section>
  <section className="panel systemsettings"><h2>Import JSON locally</h2>
   <p className="muted">In Toolbox, open Data and copy the Raw Game JSON or Copy for Support export. Paste it below or select a JSON file. The data stays on this device.</p>
   <textarea className="toolboxjson" value={json} onChange={e=>setJson(e.target.value)} placeholder="Paste Toolbox JSON here"/>
   <div className="toolbar"><button className="primary" disabled={!json.trim()} onClick={()=>{try{inspect(JSON.parse(json));}catch{setPreview(null);setMessage('Invalid JSON. Check that the full export was copied.');}}}>Preview import</button>
    <button className="secondary" onClick={()=>file.current?.click()}><Icon name="upload" size={16}/> Select JSON</button>
    <input type="file" hidden ref={file} accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(f){try{const text=await f.text();setJson(text);inspect(JSON.parse(text));}catch{setPreview(null);setMessage('Could not read that JSON file.');}}e.target.value='';}}/></div>
  </section>
  {message&&<p role="status" className="muted">{message}</p>}
  {preview&&<section className="panel systemsettings"><h2>Import preview</h2>
   <div className="columnchoices">{preview.summary.map(s=><span className="levelpill" key={s}>{s}</span>)}</div>
   {preview.warnings.map(w=><p className="muted" key={w}>{w}</p>)}
   <p>Matching tracked levels and printer rows will be updated. Other characters and notes are kept. Export a backup first if you want to keep the current values.</p>
   <div className="toolbar"><button className="primary" onClick={()=>{apply(preview.progress);setPreview(null);setJson('');setMessage('Import applied and saved locally.');}}>Apply import</button>
    <button className="secondary" onClick={()=>setPreview(null)}>Cancel</button></div>
  </section>}
 </>;
}
