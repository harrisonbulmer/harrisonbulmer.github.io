import { Icon, Landscape } from '../icons';
import { NextSteps } from '../NextSteps';
import { navigation, type Page } from '../navigation';
import type { Entry, Planner, Progress, Snapshot } from '../schema';
import type { Task } from '../planner-engine';

type Props={progress:Progress;entries:Entry[];snapshot:Snapshot;onGo:(page:Page)=>void;onProfile:(id:string)=>void;onSearch:()=>void;onPlanner:(p:Planner)=>void;onTask:(t:Task)=>void};
function Metric({icon,tone,label,value,detail,onClick}:{icon:string;tone:string;label:string;value:string|number;detail:string;onClick:()=>void}){
 return <button className="metric" onClick={onClick}><span className={'metricicon '+tone}><Icon name={icon} size={21}/></span><span className="metriclabel">{label}</span><strong>{value}</strong><small>{detail}</small></button>;
}
export function OverviewPage({progress,entries,snapshot,onGo,onProfile,onSearch,onPlanner,onTask}:Props){
 const stamps=entries.filter(e=>e.kind==='stamp'),statues=entries.filter(e=>e.kind==='statue');
 const owned=(list:Entry[])=>list.filter(e=>(progress.levels[e.id]||0)>0).length;
 return <>
  <section className="hero"><div className="heroart"><Landscape/></div><div className="herotext"><div className="eyebrow light"><span className="tinyline"/> YOUR FIELD GUIDE</div><h1>Welcome, explorer.</h1><p>Your companion for the worlds of Idleon. Track progress, find resources, and plan your next adventure.</p><button className="herobutton" onClick={onSearch}><Icon name="search" size={17}/> Explore the index <Icon name="arrow" size={16}/></button></div></section>
  <div className="sectionhead"><div><div className="eyebrow">AT A GLANCE</div><h2>Account overview</h2></div><span className="snapshot"><span className="dot"/> {snapshot.fetchedAt?'Data snapshot: '+new Date(snapshot.fetchedAt).toLocaleDateString():'Data snapshot: seed'}</span></div>
  <div className="metrics">
   <Metric icon="users" tone="sage" label="Characters" value={progress.characters.length} detail="Tracked characters" onClick={()=>onGo('Characters')}/>
   <Metric icon="mountain" tone="blue" label="Account level" value={progress.accountLevel} detail="Account progression" onClick={()=>onGo('Characters')}/>
   <Metric icon="stamp" tone="gold" label="Stamps" value={owned(stamps)+' / '+stamps.length} detail="Collected stamps" onClick={()=>onGo('Stamps')}/>
   <Metric icon="statue" tone="purple" label="Statues" value={owned(statues)+' / '+statues.length} detail="Tracked statues" onClick={()=>onGo('Statues')}/>
  </div>
  <NextSteps progress={progress} entries={entries} onPlanner={onPlanner} onTask={onTask} compact onOpen={()=>onGo('Next steps')}/>
  <div className="dashboardgrid"><section className="panel"><div className="panelhead"><div><div className="eyebrow">YOUR ROSTER</div><h2>Characters</h2></div><button className="textbutton" onClick={()=>onGo('Characters')}>View roster <Icon name="arrow" size={16}/></button></div>
   <div className="roster">{progress.characters.slice(0,4).map((c,i)=><button className="rosterrow" key={c.id} onClick={()=>onProfile(c.id)}><span className={'avatar av'+(i%4)}>{c.name.slice(0,1).toUpperCase()}</span><span className="rowname"><b>{c.name}</b><small>{c.className} · World {c.world}</small></span><span className="levelpill">Lv. {c.combat}</span><Icon name="chevron" size={15}/></button>)}{!progress.characters.length&&<p className="muted">Add a character to start your roster.</p>}</div>
  </section><section className="panel"><div className="panelhead"><div><div className="eyebrow">REFERENCE</div><h2>Quick navigation</h2></div></div>
   <div className="quicklist">{navigation.filter(n=>['Stamps','Statues','Cards','Craft Planning','Upgrade Vault'].includes(n.name)).map((n,i)=><button key={n.name} onClick={()=>onGo(n.name)}><span className={'quickicon q'+i}><Icon name={n.icon} size={19}/></span><span>{n.name}</span><Icon name="chevron" size={15}/></button>)}</div>
  </section></div>
 </>;
}
