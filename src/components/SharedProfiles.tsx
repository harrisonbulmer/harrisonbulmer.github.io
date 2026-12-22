import { sharedNames, type SharedName } from '../shared-profiles';
import './shared-profiles.css';

export function SharedProfiles({active,onSelect,dirty,loading,onSave,status}:{active:SharedName|null;onSelect:(name:SharedName)=>void;dirty:boolean;loading:boolean;onSave:()=>void;status:string}) {
 return <section className="sharedprofiles" aria-label="Player workspaces">
  <span>Player workspace</span>{sharedNames.map(name=><button key={name} aria-pressed={active===name} onClick={()=>onSelect(name)}>{name}</button>)}
  {active&&<button disabled={loading||!dirty} onClick={onSave}>Save to cloud</button>}
  {loading&&<small>Loading…</small>}{dirty&&<small>Local changes pending</small>}{status&&<small role="status">{status}</small>}
 </section>;
}
