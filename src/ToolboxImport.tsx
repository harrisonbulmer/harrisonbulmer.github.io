import { useRef, useState } from 'react';
import type { Entry, Progress } from './schema';
import { importToolbox, type ImportPreview } from './toolbox-import';
import { Icon } from './icons';
import { AccountSelector } from './components/AccountSelector';
import { accountAccess, publishShared, type SharedName } from './shared-profiles';

export function ToolboxImport({progress,entries,apply,account,setAccount}:{progress:Progress;entries:Entry[];apply:(p:Progress)=>void;account:SharedName|'';setAccount:(n:SharedName|'')=>void}){
 const [json,setJson]=useState(''),[preview,setPreview]=useState<ImportPreview|null>(null);
 const [message,setMessage]=useState('');
 const [source,setSource]=useState<unknown>(null);
 const file=useRef<HTMLInputElement>(null);
 const inspect=(value:unknown)=>{
  try{setPreview(importToolbox(value,progress,entries));setSource(value);setMessage('Review the changes before applying them.');}
  catch(e){setPreview(null);setMessage(e instanceof Error?e.message:'Could not read this export.');}
 };
 return <><div className="pagehead"><div className="eyebrow">ACCOUNT DATA</div><h1>Toolbox import</h1><p>Bring your Idleon progress into this local workspace.</p></div>
  <section className="panel systemsettings"><h2>Import JSON locally</h2>
   <p className="muted">Use Toolbox’s Copy for Support export to include character names and companion pets. Raw Game JSON may omit them. Paste it below or select a JSON file. Cloud sharing is optional.</p>
   <textarea className="toolboxjson" value={json} onChange={e=>{const value=e.target.value;setJson(value);setPreview(null);if(value.trim()){try{inspect(JSON.parse(value));}catch{}}}} placeholder="Paste Toolbox JSON here"/>
   <div className="toolbar"><button className="primary" disabled={!json.trim()} onClick={()=>{try{inspect(JSON.parse(json));}catch{setPreview(null);setMessage('Invalid JSON. Check that the full export was copied.');}}}>Preview import</button>
    <button className="secondary" onClick={()=>file.current?.click()}><Icon name="upload" size={16}/> Select JSON</button>
    <input type="file" hidden ref={file} accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(f){try{const text=await f.text();setJson(text);inspect(JSON.parse(text));}catch{setPreview(null);setMessage('Could not read that JSON file.');}}e.target.value='';}}/></div>
  </section>
  {message&&<p role="status" className="muted">{message}</p>}
  {preview&&<section className="panel systemsettings"><h2>Import preview</h2>
   <p role="status"><b>Companion pets</b> · {preview.petStatus.found?preview.petStatus.copies+' copies found':'No usable companion data found'}</p>
   <div className="columnchoices">{preview.summary.map(s=><span className="levelpill" key={s}>{s}</span>)}</div>
   {preview.warnings.map(w=><p className="muted" key={w}>{w}</p>)}
   <AccountSelector value={account} onChange={setAccount}/>
   <p className="muted">{account?(accountAccess(account)?`Applying publishes this import to ${account}. Notes are excluded.`:'Open the private invitation for this account before publishing.'):'Choose an account to publish this import, or leave blank to keep it local.'}</p>
   <p>Matching tracked levels and printer rows will be updated. Other characters and notes are kept. Export a backup first if you want to keep the current values.</p>
   <div className="toolbar"><button className="primary" onClick={async()=>{apply(preview.progress);setPreview(null);setJson('');setMessage('Import applied and saved locally.');if(account){try{await publishShared(source,entries,account);setMessage('Import published to '+account+' on Cloudflare.');}catch(e){setMessage('Import saved locally. '+(e instanceof Error?e.message:'Publishing failed.'));}}}}>Apply import</button>
    <button className="secondary" onClick={()=>setPreview(null)}>Cancel</button></div>
  </section>}
 </>;
}
