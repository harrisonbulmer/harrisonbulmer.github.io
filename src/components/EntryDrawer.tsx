import type { Entry } from '../schema';
import { Icon } from '../icons';
import { rankName } from '../CardCollection';
import { entryIcon, entryWorldLabel } from '../entry-display';
type Props={entry:Entry;entries:Entry[];levels:Record<string,number>;onClose:()=>void;onSelect:(e:Entry)=>void;onCard:(e:Entry)=>void;onCollection:(e:Entry)=>void};
export function EntryDrawer({entry:e,entries,levels,onClose,onSelect,onCard,onCollection}:Props){
 const related=entries.filter(other=>other.id!==e.id&&(e.uses.some(u=>u===other.name||u.startsWith(other.name+' ·'))||e.sources.some(s=>s.label===other.name)||other.sources.some(s=>s.label===e.name)));
 return <div className="overlay" onMouseDown={onClose}><aside className="drawer" onMouseDown={event=>event.stopPropagation()}>
  <div className="drawerhead"><span className="eyebrow">FIELD GUIDE ENTRY</span><button className="iconbutton" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
  <div className="detailicon"><Icon name={entryIcon(e.kind)} size={29}/></div><h2>{e.name}</h2><div className="muted">{e.kind} · {entryWorldLabel(e)} · {e.category}</div><p>{e.description}</p>
  {e.kind==='card'&&<div className="sourcebox"><b>Card tiers</b><div className="tiervalues">{e.facts?.values?.map((v,i)=><span key={i}>Tier {i+1} · {v}</span>)}</div><p>Requirements: {e.facts?.requirements||'Unknown'}</p><p>Drop chance: {e.facts?.dropChance||'Unknown'}</p></div>}
  <h3>Where to get it</h3>{!!e.locations?.length&&<div className="locationslist">{e.locations.map(l=><div className="sourcebox" key={l.world+'-'+l.label}><b>{l.label} (World {l.world})</b>{l.ref&&<a className="textbutton" href={l.ref} target="_blank" rel="noreferrer">Source ↗</a>}</div>)}</div>}
  {e.sources.length?e.sources.map((s,i)=><div className="sourcebox" key={i}><b>{s.label}</b><p>{s.note}</p>{s.ref&&<a className="textbutton" href={s.ref} target="_blank" rel="noreferrer">Wiki source ↗</a>}</div>):<p>{e.locations?.length?'':'Source details are not yet available.'}</p>}
  <h3>Used for</h3>{e.uses.length?e.uses.map(u=><div className="useline" key={u}>{u}</div>):<p>No usage notes yet.</p>}
  <h3>Related entries</h3><div className="related">{related.map(other=><button className="textbutton" key={other.id} onClick={()=>onSelect(other)}>{other.name} <Icon name="arrow" size={14}/></button>)}</div>
  {e.kind==='card'&&<button className="rankbutton" onClick={()=>onCard(e)}>Change rank · {rankName(levels[e.id]||0)}</button>}
  {(e.kind==='stamp'||e.kind==='statue')&&<button className="rankbutton" onClick={()=>onCollection(e)}>Edit level and sources · Lv. {levels[e.id]||0}</button>}
  <a className="primary" href={e.sourceUrl} target="_blank" rel="noreferrer">Open wiki page ↗</a>
 </aside></div>;
}
