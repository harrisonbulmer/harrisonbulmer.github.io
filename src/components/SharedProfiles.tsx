import { useState } from 'react';
import { loadShared, sharedEndpoint, sharedNames, type SharedName } from '../shared-profiles';
import type { Progress } from '../schema';
import { PublishWorkspace } from './PublishWorkspace';
import './shared-profiles.css';

export function SharedProfiles({active,onSelect,localProgress}:{active:SharedName|null;localProgress:Progress;onSelect:(name:SharedName|null,progress?:Progress)=>void}) {
 const [status,setStatus]=useState('');
 const [loading,setLoading]=useState(false);
 const [missing,setMissing]=useState<SharedName|null>(null);
 async function select(name:SharedName) {
  setLoading(true);setStatus('');setMissing(null);
  try { const p=await loadShared(name);onSelect(name,p); }
  catch(e){const message=e instanceof Error?e.message:'Could not load profile.';setStatus(message);if(message.includes('No snapshot'))setMissing(name);}
  finally{setLoading(false);}
 }
 return <><section className="sharedprofiles" aria-label="Shared profiles">
  <span>Profiles</span><button aria-pressed={!active} onClick={()=>{onSelect(null);setStatus('');setMissing(null);}}>My workspace</button>
  {sharedNames.map(name=><button key={name} disabled={!sharedEndpoint||loading} aria-pressed={active===name} onClick={()=>void select(name)}>{name}</button>)}
  {!sharedEndpoint&&<small>Cloud sharing not configured</small>}
  {active&&<small>Read-only shared profile</small>}
  {loading&&<small>Loading…</small>}{status&&<small role="status">{status}</small>}
 </section>
 {missing&&<PublishWorkspace key={missing} name={missing} progress={localProgress} onPublished={()=>void select(missing)}/>}
 </>;
}
