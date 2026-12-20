import { useState } from 'react';
import type { MiniGame, Planner } from './schema';
import { games, defaultGame, defaultPlanner, upgradeState, unlocked, upgradeCost, gameAdvice, gameActivities, gameGuidance, roleFor, compact, duration, type Upgrade } from './planner-engine';
import { Icon } from './icons';
import { NumberField } from './NumberField';
import './planner.css';
const labels:Record<string,string>={orion:'Feathers',poppy:'Bluefin fish',bubba:'Meat slices'};
const numeric=(s:string)=>Math.max(0,Number(s)||0);
export function MiniGames({planner,onPlanner,initialGame='orion'}:{planner?:Planner;onPlanner:(p:Planner)=>void;initialGame?:string}){
 const plan=planner||defaultPlanner();
 const [active,setActive]=useState(initialGame);
 const [group,setGroup]=useState('main');
 const def=games.find(g=>g.id===active)||games[0];
 const saved=plan.games[def.id];
 const game=saved||defaultGame();
 const update=(patch:Partial<MiniGame>)=>onPlanner({...plan,games:{...plan.games,[def.id]:{...game,...patch}}});
 const editUpgrade=(u:Upgrade,patch:Partial<MiniGame['upgrades'][string]>)=>{
  const old=upgradeState(game,def,u);
  update({upgrades:{...game.upgrades,[u.id]:{...old,...patch}}});
 };
 const advice=gameAdvice(def,game,plan);
 const activities=gameActivities(def,game);
 const nextUnlock=def.upgrades.filter(u=>u.group==='main'&&u.unlock!==null&&u.unlock>game.runTotal&&!unlocked(game,def,u)).sort((a,b)=>(a.unlock??0)-(b.unlock??0))[0];
 const jump=(id:string)=>{const el=document.getElementById('upgrade-'+id) as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'center'});}};
 const secondary=def.upgrades.some(u=>u.group==='secondary');
 return <>
  <div className="pagehead"><div className="eyebrow">ACCOUNT PLANNER</div><h1>Mini-games</h1><p>Track Orion, Poppy and Bubba to get upgrade suggestions from your current progress.</p></div>
  <div className="tabs">{games.map(g=><button key={g.id} className={g.id===def.id?'chosen':''} onClick={()=>{setActive(g.id);setGroup('main');}}>{g.name}</button>)}</div>
  <div className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">MINI-GAME TRACKER</div><h2>{def.name}</h2></div>
   <a className="textbutton" href={def.source} target="_blank" rel="noreferrer">Wiki guide <Icon name="arrow" size={15}/></a></div>
   {def.unlockSource&&<a className="textbutton" href={def.unlockSource} target="_blank" rel="noreferrer">Poppy unlock thresholds <Icon name="arrow" size={15}/></a>}
   {!saved?.tracked?<><p>Enter your current in-game values to personalize upgrade suggestions.</p><button className="primary" onClick={()=>update({tracked:true})}>{saved?'Resume tracking':'Start tracking '+def.name}</button></>:<>
    <div className="calcfields minifields">
     {([
      ['currency',labels[def.id]+' on hand'],['rate',labels[def.id]+' per second'],
      ['runTotal','Total collected this run'],['discount','Extra cost discount (%)'],
      ['resets','Reset count'],['mega','Mega upgrades']
     ] as const).map(([key,label])=><label key={key}>{label}<NumberField max={key==='discount'?99.99:undefined} step={key==='resets'||key==='mega'?1:'any'} value={game[key]}
      onValue={v=>update({[key]:v})}/></label>)}
     {secondary&&([['secondaryCurrency','Tar fish on hand'],['secondaryRate','Tar fish per second']] as const).map(([key,label])=><label key={key}>{label}<NumberField step="any" value={game[key]} onValue={v=>update({[key]:v})}/></label>)}
    </div>
    <p className="muted">Enter discounts not already included in the wiki cost formula. Prices can be overridden per upgrade below.</p>
    {def.id==='bubba'&&<label className="planfield">Last visible upgrade <select value={game.visibleThrough??0} onChange={e=>update({visibleThrough:numeric(e.target.value)})}>
     {def.upgrades.map((u,i)=><option key={u.id} value={i}>{u.name}</option>)}</select></label>}
    <button className="secondary" onClick={()=>update({tracked:false})}>Pause tracking</button>
   </>}
  </div>
  {saved?.tracked&&<>
   <section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">CURRENT STRATEGY</div><h2>What to focus on</h2></div></div>
    <ul className="guidancelist">{gameGuidance(def,game).map(text=><li key={text}>{text}</li>)}</ul>
   </section>
   <section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">RECOMMENDATIONS</div><h2>Suggested upgrades</h2></div></div>
    <p className="muted">Ranked by affordability and your planner focus. Reset suggestions are {plan.includeResets?'enabled':'disabled'}.</p>
    {nextUnlock&&<div className="sourcebox"><b>Next unlock · {nextUnlock.name}</b><p>{compact(nextUnlock.unlock!)} total collected
     {game.rate>0?' · About '+duration((nextUnlock.unlock!-game.runTotal)/game.rate):''}</p></div>}
    <div className="tasklist">{advice.slice(0,3).map((a,i)=><div className="taskrow" key={a.upgrade.id}>
     <span className="tasknumber">{i+1}</span><div className="taskbody"><b>{a.upgrade.name}</b><p>{a.role} · {a.reason}</p><small>{a.affordable?'Affordable now':Number.isFinite(a.eta)?'Wait '+duration(a.eta):'Rate needed'} · Cost {compact(a.cost)}{a.payback!==null?' · Estimated payback '+duration(a.payback):''}</small></div>
     <button className="textbutton" onClick={()=>{setGroup(a.upgrade.group);setTimeout(()=>jump(a.upgrade.id),0);}}>Review <Icon name="arrow" size={15}/></button>
    </div>)}</div>{!advice.length&&<p>No eligible suggestions. Check upgrade unlocks and levels below.</p>}
    <label className="checkrow"><input type="checkbox" checked={plan.includeResets} onChange={e=>onPlanner({...plan,includeResets:e.target.checked})}/> Include reset suggestions</label>
   </section>
   {activities.length>0&&<section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">IN-GAME ACTIONS</div><h2>Activity checks</h2></div></div>
    {activities.map(a=><div className="taskrow" key={a.id}><div className="taskbody"><b>{a.title}</b><p>{a.note}</p>
     {game.activityLog?.[a.id]&&<small>Last logged {new Date(game.activityLog[a.id]).toLocaleString()}</small>}</div>
     <button className="secondary" onClick={()=>update({activityLog:{...game.activityLog,[a.id]:new Date().toISOString()}})}>Log done</button></div>)}
   </section>}
   <section className="panel minipanel"><div className="panelhead"><div><div className="eyebrow">UPGRADE LOG</div><h2>Upgrade levels</h2></div></div>
    {secondary&&<div className="tabs">{['main','secondary'].map(g=><button key={g} className={group===g?'chosen':''} onClick={()=>setGroup(g)}>{g==='main'?'Fish Pond':'Tar Pit'}</button>)}</div>}
    <p className="muted">Expand an upgrade to edit its level, unlock status or next price. Costs are estimates before your extra discount.</p>
    <div className="upgradelist">{def.upgrades.filter(u=>u.group===group).map(u=>{
     const s=upgradeState(game,def,u),available=unlocked(game,def,u),cost=upgradeCost(game,def,u);
     const currency=u.group==='secondary'?game.secondaryCurrency:game.currency;
     const max=u.max!==null&&u.max!==999&&s.level>=u.max;
     return <details key={u.id} id={'upgrade-'+u.id} className="upgrade">
      <summary><span><b>{u.name}</b><small>Level {s.level} · {max?'Maxed':available?'Available':'Locked'}</small></span><span>{cost===null?'—':compact(cost)}</span></summary>
      <p>{u.effect}</p>{u.unlock!==null&&<p className="muted">Unlock at {compact(u.unlock)} total {def.id==='poppy'?'Bluefin fish':'feathers'}.</p>}{u.unlockMega!==undefined&&<p className="muted">Unlock at {u.unlockMega} megafish.</p>}
      <div className="calcfields">
       <label>Level<NumberField value={s.level} onValue={v=>editUpgrade(u,{level:v,nextCost:undefined})}/></label>
       <label>Actual next price (optional)<NumberField step="any" placeholder="Use wiki estimate" value={s.nextCost} onValue={v=>editUpgrade(u,{nextCost:v})} onClear={()=>editUpgrade(u,{nextCost:undefined})}/></label>
      </div>
      <label className="checkrow"><input type="checkbox" checked={available} disabled={s.level>0} onChange={e=>editUpgrade(u,{unlocked:e.target.checked})}/> Available in game</label>
      {s.unlocked!==undefined&&s.level===0&&(u.unlock!==null||u.unlockMega!==undefined)&&<button className="textbutton" onClick={()=>editUpgrade(u,{unlocked:undefined})}>Use automatic unlock check</button>}
      <p className="muted">{u.formula?'Wiki cost formula with L = current level.':'No cost formula is available. Enter the in-game price above.'}{u.formula&&<code>{u.formula}</code>}</p>
      {roleFor(u.name)==='Reset'?<p className="resetnote">This upgrade resets activity progress. After using it in game, update the retained levels, counters and balance manually.</p>:
       <button className="secondary" disabled={!available||max||cost===null||currency<cost} onClick={()=>{
        if(cost===null||currency<cost)return;
        const next={...game.upgrades,[u.id]:{level:s.level+1,unlocked:true}};
        update({upgrades:next,...(u.group==='secondary'?{secondaryCurrency:Math.max(0,currency-cost)}:{currency:Math.max(0,currency-cost)})});
       }}>Log purchase</button>}
     </details>;
    })}</div>
   </section>
  </>}
 </>;
}
