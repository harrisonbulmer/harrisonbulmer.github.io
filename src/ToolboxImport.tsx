import { useRef, useState } from 'react';
import type { Entry, Progress } from './schema';
import { importToolbox, type ImportPreview } from './toolbox-import';
import { Icon } from './icons';
import { matchesAccount, sharedSnapshot, type SharedName } from './shared-profiles';

export function ToolboxImport({progress,entries,apply,account}:{progress:Progress;entries:Entry[];apply:(p:Progress)=>Promise<boolean>;account:SharedName}){
 const [json,setJson]=useState(''),[preview,setPreview]=useState<ImportPreview|null>(null);
 const [message,setMessage]=useState('');
 const [source,setSource]=useState<unknown>(null);
 const [readingClipboard,setReadingClipboard]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 const inspect=(value:unknown)=>{
  try{setPreview(importToolbox(value,progress,entries));setSource(value);setMessage('Review the changes before applying them.');}
  catch(e){setPreview(null);setMessage(e instanceof Error?e.message:'Could not read this export.');}
 };
 const applyImport=async(result:ImportPreview,value:unknown)=>{
  try{
   if(!matchesAccount(account,sharedSnapshot(value,entries))){
    setMessage('This JSON does not match '+account+'. Choose the matching player tab before importing.');
    return;
   }
   setPreview(null);setMessage('Saving import…');
   const saved=await apply(result.progress);
   setJson('');setSource(null);
   setMessage(saved?'Import saved to '+account+' on Cloudflare.':'Import saved locally. Check the cloud status above.');
  }catch(e){setMessage(e instanceof Error?e.message:'Import failed.');}
 };
 const importClipboard=async()=>{
  setPreview(null);setSource(null);setReadingClipboard(true);
  try{
   if(!navigator.clipboard?.readText)throw new Error('unavailable');
   const text=await navigator.clipboard.readText();
   if(!text.trim()){setMessage('Your clipboard is empty. Copy your Toolbox JSON first.');return;}
   setJson(text);
   let value:unknown;
   try{value=JSON.parse(text);}
   catch{setMessage('Clipboard does not contain valid JSON. Copy the full Toolbox export and try again.');return;}
   let result:ImportPreview;
   try{result=importToolbox(value,progress,entries);}
   catch(e){setMessage(e instanceof Error?e.message:'Could not read this export.');return;}
   await applyImport(result,value);
  }catch{
   setMessage('Clipboard access is unavailable. Allow clipboard access in your browser or paste the JSON below.');
  }finally{setReadingClipboard(false);}
 };
 return <><div className="pagehead"><div className="eyebrow">ACCOUNT DATA</div><h1>Toolbox import</h1><p>Import into <b>{account}</b>. Select another player tab above to change the destination.</p></div>
  <section className="panel systemsettings"><h2>Import JSON locally</h2>
   <p className="muted">Use Toolbox’s Copy for Support export to include character names and companion pets. Import from clipboard reads and saves immediately. You can also paste JSON or select a file to review it first.</p>
   <textarea className="toolboxjson" value={json} onChange={e=>{const value=e.target.value;setJson(value);setPreview(null);if(value.trim()){try{inspect(JSON.parse(value));}catch{}}}} placeholder="Paste Toolbox JSON here"/>
   <div className="toolbar"><button className="primary" disabled={!json.trim()} onClick={()=>{try{inspect(JSON.parse(json));}catch{setPreview(null);setMessage('Invalid JSON. Check that the full export was copied.');}}}>Preview import</button>
    <button className="secondary" disabled={readingClipboard} onClick={()=>void importClipboard()}>{readingClipboard?'Importing…':'Import from clipboard'}</button>
    <button className="secondary" onClick={()=>file.current?.click()}><Icon name="upload" size={16}/> Select JSON</button>
    <input type="file" hidden ref={file} accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(f){try{const text=await f.text();setJson(text);inspect(JSON.parse(text));}catch{setPreview(null);setMessage('Could not read that JSON file.');}}e.target.value='';}}/></div>
  </section>
  {message&&<p role="status" className="muted">{message}</p>}
  {preview&&<section className="panel systemsettings"><h2>Import preview</h2>
   <p role="status"><b>Companion pets</b> · {preview.petStatus.found?preview.petStatus.copies+' copies found':'No usable companion data found'}</p>
   <div className="columnchoices">{preview.summary.map(s=><span className="levelpill" key={s}>{s}</span>)}</div>
   {preview.warnings.map(w=><p className="muted" key={w}>{w}</p>)}
   <p className="muted">This import will update {account} only. The first character must match the selected player.</p>
   <p>Matching tracked levels and printer rows will be updated. Other characters and notes are kept. Export a backup first if you want to keep the current values.</p>
   <div className="toolbar"><button className="primary" onClick={async()=>{try{if(!matchesAccount(account,sharedSnapshot(source,entries))){setMessage('This JSON does not match '+account+'. Choose the matching player tab before importing.');return;}setPreview(null);setJson('');setMessage('Saving import…');const saved=await apply(preview.progress);setMessage(saved?'Import saved to '+account+' on Cloudflare.':'Import saved locally. Check the cloud status above.');}catch(e){setMessage(e instanceof Error?e.message:'Import failed.');}}}>Apply import</button>
    <button className="secondary" onClick={()=>setPreview(null)}>Cancel</button></div>
  </section>}
 </>;
}
