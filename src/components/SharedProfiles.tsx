import { useState } from 'react';
import { loadShared, sharedEndpoint, sharedNames, type SharedName } from '../shared-profiles';
import type { Progress } from '../schema';
import './shared-profiles.css';

export function SharedProfiles({active,onSelect,account,setAccount}:{active:SharedName|null;account:SharedName|'';setAccount:(n:SharedName|'')=>void;onSelect:(name:SharedName|null,progress?:Progress)=>void}) {
 const [status,setStatus]=useState('');
 const [loading,setLoading]=useState(false);
 async function select(name:SharedName) {
  setAccount(name);setLoading(true);setStatus('');
  try { const p=await loadShared(name);onSelect(name,p); }
  catch(e){setStatus(e instanceof Error?e.message:'Could not load profile.');}
  finally{setLoading(false);}
 }
 return <section className="sharedprofiles" aria-label="Shared profiles">
  <span>Profiles</span><button aria-pressed={!active} onClick={()=>{onSelect(null);setStatus('');}}>My workspace</button>
  {sharedNames.map(name=><button key={name} disabled={!sharedEndpoint||loading} aria-pressed={active===name} onClick={()=>void select(name)}>{name}</button>)}
  {!sharedEndpoint&&<small>Cloud sharing not configured</small>}
  {account&&<small>Imports publish to {account}</small>}{active&&<small>Read-only shared profile</small>}
  {loading&&<small>Loading…</small>}{status&&<small role="status">{status}</small>}
 </section>;
}
