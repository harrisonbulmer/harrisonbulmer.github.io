import { useState } from 'react';
import type { Progress } from '../schema';
import { publishProgress, type SharedName } from '../shared-profiles';

export function PublishWorkspace({name,progress,onPublished}:{name:SharedName;progress:Progress;onPublished:()=>void}) {
 const [key,setKey]=useState(''),[consent,setConsent]=useState(false),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const matches=progress.characters[0]?.name.toLowerCase()===name.toLowerCase();
 async function publish(){
  setBusy(true);setStatus('Uploading to Cloudflare…');
  try{await publishProgress(name,progress,key);setKey('');setConsent(false);setStatus('Published to Cloudflare.');onPublished();}
  catch(e){setStatus(e instanceof Error?e.message:'Upload failed.');}
  finally{setBusy(false);}
 }
 return <section className="panel systemsettings"><h2>Publish current workspace</h2>
  {matches? <><p>Your first character matches {name}. Publish your current tracked progress to Cloudflare. Anyone can view the snapshot. Notes are removed.</p>
   <input type="password" autoComplete="off" aria-label="Publish key" placeholder="Publish key" value={key} onChange={e=>setKey(e.target.value)}/>
   <p><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I want to make this workspace public.</label></p>
   <button className="primary" disabled={!key.trim()||!consent||busy} onClick={()=>void publish()}>Publish to Cloudflare</button></>
   :<p>Import a workspace whose first character is {name}, then return here to publish it.</p>}
  {status&&<p role="status">{status}</p>}
 </section>;
}
