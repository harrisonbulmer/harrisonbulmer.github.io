import { useRef, useState } from 'react';
import type { Entry, Progress } from './schema';
import { importToolbox, type ImportPreview } from './toolbox-import';
import { Icon } from './icons';

export function ToolboxImport({progress,entries,apply}:{progress:Progress;entries:Entry[];apply:(p:Progress)=>void}){
 const [name,setName]=useState(''),[json,setJson]=useState(''),[preview,setPreview]=useState<ImportPreview|null>(null);
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 const inspect=(value:unknown)=>{
  try{setPreview(importToolbox(value,progress,entries));setMessage('Review the changes before applying them.');}
  catch(e){setPreview(null);setMessage(e instanceof Error?e.message:'Could not read this export.');}
 };
 const fetchProfile=async()=>{
  if(!name.trim())return;
  setBusy(true);setPreview(null);setMessage('');
  try{
   const r=await fetch(new URL('./api/toolbox-profile?name='+encodeURIComponent(name.trim()),document.baseURI),{signal:AbortSignal.timeout(30000)});
   if(!r.ok)throw Error('The public profile could not be loaded. Check its name and public sharing setting, or import a JSON export.');
   inspect(await r.json());
  }catch(e){setMessage(e instanceof Error?e.message:'Could not reach Toolbox.');}
  finally{setBusy(false);}
 };
 return <><div className="pagehead"><div className="eyebrow">ACCOUNT DATA</div><h1>Toolbox import</h1><p>Bring your Idleon progress into this local workspace.</p></div>
  {import.meta.env.VITE_GITHUB_PAGES === 'true' ? <section className="panel systemsettings"><h2>Public Toolbox profiles</h2><p className="muted">This shared website runs entirely in your browser. Use the JSON import below to bring in your Toolbox data.</p></section> : <section className="panel systemsettings"><h2>Public Toolbox profile</h2>
   <p className="muted">Use the first character name from your public Idleon Toolbox profile. The app requests that profile when you click Load.</p>
   <div className="toolbar"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Public profile name" maxLength={40}/>
    <button className="primary" disabled={busy||!name.trim()} onClick={()=>void fetchProfile()}>{busy?'Loading…':'Load profile'}</button></div>
   <p className="muted">The profile must be shared publicly in Toolbox. This requires an internet connection and the local app launcher or development server.</p>
  </section>}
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
