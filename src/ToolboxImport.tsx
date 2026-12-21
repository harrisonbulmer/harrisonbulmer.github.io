import { useRef, useState } from 'react';
import type { Entry, Progress } from './schema';
import { importToolbox, type ImportPreview } from './toolbox-import';
import { Icon } from './icons';
import { SharedPublish, type PublishOptions } from './components/SharedPublish';
import { publishShared, sharedName } from './shared-profiles';

export function ToolboxImport({progress,entries,apply}:{progress:Progress;entries:Entry[];apply:(p:Progress)=>void}){
 const [json,setJson]=useState(''),[preview,setPreview]=useState<ImportPreview|null>(null);
 const [message,setMessage]=useState('');
 const [source,setSource]=useState<unknown>(null);
 const [sharing,setSharing]=useState<PublishOptions>({enabled:false,token:''});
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
   <SharedPublish source={source} options={sharing} onChange={setSharing}/>
   {!sharedName(source)&&<p className="muted">No shared profile name detected. To publish, use a Toolbox export with the first character named Hansen2002, Dlorrah or Windmillery.</p>}
   <p>Matching tracked levels and printer rows will be updated. Other characters and notes are kept. Export a backup first if you want to keep the current values.</p>
   <div className="toolbar"><button className="primary" disabled={sharing.enabled&&!!sharedName(source)&&!sharing.token.trim()} onClick={async()=>{apply(preview.progress);setPreview(null);setJson('');setMessage('Import applied and saved locally.');if(sharing.enabled&&sharedName(source)){try{await publishShared(source,entries,sharing.token);setMessage('Import applied and shared publicly.');}catch(e){setMessage('Import saved locally. '+(e instanceof Error?e.message:'Publishing failed.'));}}}}>Apply import</button>
    <button className="secondary" onClick={()=>setPreview(null)}>Cancel</button></div>
  </section>}
 </>;
}
