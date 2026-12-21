import { useMemo, useState } from 'react';
import { catalog, craftTotals, formatAmount, type Recipe } from '../../planning-engine';
import { NumberField } from '../../NumberField';
import { emptyCollections } from '../../schema';
import { TrackerArt } from '../TrackerArt';
import { CraftItemArt } from './CraftItemArt';
import { PlanningHeading, type TrackerProps } from './shared';

function RecipeTree({recipe,amount,path=[]}:{recipe:Recipe;amount:number;path?:string[]}){
 if(path.includes(recipe.id))return <p className="muted">Circular recipe reference · {recipe.name}</p>;
 const batches=Math.ceil(amount/recipe.output);
 return <details className="recipetree" open={path.length===0||undefined}><summary><span className="craftitem"><CraftItemArt id={recipe.id}/>{recipe.name} × {formatAmount(amount)} · {recipe.station}</span></summary>
  <ul>{recipe.materials.map(m=>{const child=catalog.recipes.find(r=>r.id===m.id);const n=m.amount*batches;
   return <li key={m.id}>{child?<RecipeTree recipe={child} amount={n} path={[...path,recipe.id]}/>:<span className="craftitem"><CraftItemArt id={m.id}/>{m.name} × {formatAmount(n)}</span>}</li>;
  })}</ul></details>;
}
export function CraftPlanning({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 const [tab,setTab]=useState(1),[query,setQuery]=useState('');
 const selected=catalog.recipes.filter(r=>(c.crafts[r.id]||0)>0);
 const available=catalog.recipes.filter(r=>r.station!=='Forge'&&(query.trim()||r.tab===tab)&&r.name.toLowerCase().includes(query.trim().toLowerCase()));
 const totals=useMemo(()=>craftTotals(c.crafts),[c.crafts]);
 const set=(id:string,n:number)=>update(p=>({...p,crafts:{...p.crafts,[id]:n}}));
 return <><PlanningHeading title="Craft Planning" description="Choose items and quantities to see their recipe trees and combined raw materials."/>
  <section className="panel planningpanel"><h2>Anvil recipes</h2>
   <div className="tabs">{[1,2,3,4,5,6,7,0].map(t=><button key={t} className={tab===t&&!query?'chosen':''} onClick={()=>{setTab(t);setQuery('');}}>{t?'Anvil '+t:'Other recipes'}</button>)}</div>
   <input className="listsearch planningsearch" placeholder="Search all anvil recipes…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="recipechoices">{available.map(r=><button key={r.id} className={'recipechoice '+(c.crafts[r.id]?'chosen':'')} onClick={()=>set(r.id,c.crafts[r.id]||1)}>
    <TrackerArt name={'recipe-'+r.id}/><span>{r.name}{!!c.crafts[r.id]&&<small>Selected</small>}</span></button>)}</div>
   {!available.length&&<p className="muted">No matching recipes.</p>}
  </section>
  <section className="panel planningpanel"><h2>Chosen recipes</h2>
   {!selected.length&&<p className="muted">Select an anvil item above to add it to the plan.</p>}
   {selected.map(r=><div className="chosenrecipe" key={r.id}><div className="planningrow"><b className="craftitem"><CraftItemArt id={r.id}/>{r.name}</b><label>Quantity <NumberField value={c.crafts[r.id]} min={1} onValue={n=>set(r.id,n)}/></label>
    <button className="secondary" onClick={()=>set(r.id,0)}>Remove</button></div><RecipeTree recipe={r} amount={c.crafts[r.id]}/></div>)}
  </section>
  <section className="panel planningpanel"><h2>Total raw resources</h2><p className="muted">Includes anvil intermediates and base forge ore costs. Discounts and existing inventory are not deducted.</p>
   <div className="planningtablewrap"><table className="planningtable"><thead><tr><th>Resource</th><th>Amount</th></tr></thead><tbody>{totals.raw.map(r=><tr key={r.id}><td><span className="craftitem"><CraftItemArt id={r.id}/>{r.name}</span></td><td>{formatAmount(r.amount)}</td></tr>)}</tbody></table></div>
   {!!totals.cycles.length&&<p>Some circular recipes are counted as raw resources.</p>}
  </section></>;
}
