import { useState } from 'react';
import { models, stats, type Stat } from './data/stats';
import { Icon } from './icons';
import { NumberField } from './NumberField';
import './stats.css';

function FormulaCalculator({stat}:{stat:Stat}) {
 const model=stat.model ? models[stat.model] : null;
 const [values,setValues]=useState<number[]>(()=>model?.fields.map(f=>f.initial) || []);
 if(!model)return <p className="muted">An exact formula is not included in this reference. Consult the linked wiki page for sources and interactions.</p>;
 const valid=model.fields.every((f,i)=>Number.isFinite(values[i]) && values[i]>=(f.min??0));
 const result=valid?model.calculate(values):NaN;
 return <div className="formulaarea">
  <div className="formula"><span className="eyebrow">FORMULA</span><p>{model.formula}</p></div>
  <div className="calcfields">{model.fields.map((f,i)=><label key={f.label}>{f.label}
   <NumberField min={f.min??0} step="any" value={values[i]} onValue={n=>setValues(v=>v.map((old,j)=>j===i?n:old))}/>
  </label>)}</div>
  <div className="calcresult"><span>Calculated result</span><strong>{model.unit==='1 in'?'1 in ':''}{Number.isFinite(result)?result.toLocaleString(undefined,{maximumFractionDigits:4}):'—'} {model.unit==='1 in'?'':model.unit}</strong></div>
  {stat.note&&<p className="muted">{stat.note}</p>}
 </div>;
}
export function StatsReference({initialStat='Accuracy'}:{initialStat?:string}){
 const [group,setGroup]=useState('All');
 const [query,setQuery]=useState('');
 const [selected,setSelected]=useState(initialStat);
 const filtered=stats.filter(s=>(group==='All'||s.group===group)&&(s.name+' '+s.description).toLowerCase().includes(query.toLowerCase()));
 const active=filtered.find(s=>s.name===selected)||filtered[0];
 return <>
  <div className="pagehead"><div className="eyebrow">GAME REFERENCE</div><h1>Stats & formulas</h1><p>Explore combat and skilling stats, with calculators where formulas are available.</p></div>
  <div className="toolbar"><input className="listsearch" placeholder="Search stats..." value={query} onChange={e=>setQuery(e.target.value)}/>
   <select value={group} onChange={e=>setGroup(e.target.value)}>{['All','Primary','Combat','Skilling'].map(g=><option key={g}>{g}</option>)}</select></div>
  <div className="statlayout"><div className="statlist panel">{filtered.map(s=><button key={s.name} className={active===s?'selectedstat':''} onClick={()=>setSelected(s.name)}>
   <span><b>{s.name}</b><small>{s.group}{s.model?' · Formula':''}</small></span><Icon name="chevron" size={15}/></button>)}
   {!filtered.length&&<p className="muted">No matching stats.</p>}</div>
   {active&&<section className="panel statdetail"><div className="eyebrow">{active.group} STAT</div><h2>{active.name}</h2><p>{active.description}</p>
    <FormulaCalculator key={active.name} stat={active}/>
    <a className="textbutton" href={active.source} target="_blank" rel="noreferrer">Read wiki reference <Icon name="arrow" size={15}/></a>
   </section>}
  </div>
  <p className="muted">Formulas are reference estimates and may omit talent, equipment and other modifiers. Some wiki mechanics pages reference older game versions. The Strength scaling estimate uses a <a href="https://hackmd.io/dQ1q71q3TsaQoRbLKEKUSw" target="_blank" rel="noreferrer">community formula reference</a>.</p>
 </>;
}
