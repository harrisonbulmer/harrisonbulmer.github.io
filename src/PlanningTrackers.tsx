import { useMemo, useState } from 'react';
import { catalog, craftTotals, vaultCost, vaultRemaining, formatAmount, alchemyUpgrades, type Recipe } from './planning-engine';
import { NumberField } from './NumberField';
import { emptyCollections, type CollectionProgress, type Progress } from './schema';
import './planning-trackers.css';

type Update=(fn:(c:CollectionProgress)=>CollectionProgress)=>void;
type Props={progress:Progress;update:Update};
const heading=(title:string,description:string)=><div className="pagehead"><div className="eyebrow">ACCOUNT TOOLS</div><h1>{title}</h1><p>{description}</p></div>;

function RecipeTree({recipe,amount,path=[]}:{recipe:Recipe;amount:number;path?:string[]}){
 if(path.includes(recipe.id))return <p className="muted">Circular recipe reference · {recipe.name}</p>;
 const batches=Math.ceil(amount/recipe.output);
 return <details className="recipetree" open={path.length===0||undefined}><summary>{recipe.name} × {formatAmount(amount)} · {recipe.station}</summary>
  <ul>{recipe.materials.map(m=>{const child=catalog.recipes.find(r=>r.id===m.id);const n=m.amount*batches;
   return <li key={m.id}>{child?<RecipeTree recipe={child} amount={n} path={[...path,recipe.id]}/>:<span>{m.name} × {formatAmount(n)}</span>}</li>;
  })}</ul></details>;
}
export function CraftPlanning({progress,update}:Props){
 const c=progress.collections||emptyCollections();
 const [tab,setTab]=useState(1),[query,setQuery]=useState('');
 const selected=catalog.recipes.filter(r=>(c.crafts[r.id]||0)>0);
 const available=catalog.recipes.filter(r=>r.station==='Anvil'&&(query.trim()||r.tab===tab)&&r.name.toLowerCase().includes(query.trim().toLowerCase()));
 const totals=useMemo(()=>craftTotals(c.crafts),[c.crafts]);
 const set=(id:string,n:number)=>update(p=>({...p,crafts:{...p.crafts,[id]:n}}));
 return <>{heading('Craft Planning','Choose items and quantities to see their recipe trees and combined raw materials.')}
  <section className="panel planningpanel"><h2>Anvil recipes</h2>
   <div className="tabs">{[1,2,3,4,5,6,7,8].map(t=><button key={t} className={tab===t&&!query?'chosen':''} onClick={()=>{setTab(t);setQuery('');}}>Anvil {t}</button>)}</div>
   <input className="listsearch planningsearch" placeholder="Search all anvil recipes…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="recipechoices">{available.map(r=><button key={r.id} className={'recipechoice '+(c.crafts[r.id]?'chosen':'')} onClick={()=>set(r.id,c.crafts[r.id]||1)}>{r.name}{!!c.crafts[r.id]&&<small>Selected</small>}</button>)}</div>
   {!available.length&&<p className="muted">No matching recipes.</p>}
  </section>
  <section className="panel planningpanel"><h2>Chosen recipes</h2>
   {!selected.length&&<p className="muted">Select an anvil item above to add it to the plan.</p>}
   {selected.map(r=><div className="chosenrecipe" key={r.id}><div className="planningrow"><b>{r.name}</b><label>Quantity <NumberField value={c.crafts[r.id]} min={1} onValue={n=>set(r.id,n)}/></label>
    <button className="secondary" onClick={()=>set(r.id,0)}>Remove</button></div><RecipeTree recipe={r} amount={c.crafts[r.id]}/></div>)}
  </section>
  <section className="panel planningpanel"><h2>Total raw resources</h2><p className="muted">Includes anvil intermediates and base forge ore costs. Discounts and existing inventory are not deducted.</p>
   <div className="planningtablewrap"><table className="planningtable"><thead><tr><th>Resource</th><th>Amount</th></tr></thead><tbody>{totals.raw.map(r=><tr key={r.id}><td>{r.name}</td><td>{formatAmount(r.amount)}</td></tr>)}</tbody></table></div>
   {!!totals.cycles.length&&<p>Some circular recipes are counted as raw resources.</p>}
  </section>
 </>;
}

export function VaultTracker({progress,update}:Props){
 const c=progress.collections||emptyCollections();
 const total=catalog.vault.reduce((n,u)=>n+vaultRemaining(u.index,c.vault,c.vaultDiscount),0);
 const levels=Object.values(c.vault).reduce((a,b)=>a+b,0);
 const set=(i:number,n:number)=>update(p=>({...p,vault:{...p.vault,[i]:n}}));
 return <>{heading('Upgrade Vault','Track purchases and estimate the coins needed to finish each upgrade.')}
  <section className="panel planningpanel"><h2>Total to max · {formatAmount(total)} copper coins</h2>
   <p className="muted">Estimates use current discounts and vault level 13. Future discount changes can alter the total. Costs are expressed in copper coin value.</p>
   <label className="planningrow">Other cost reduction (%) <NumberField value={c.vaultDiscount} max={100} onValue={n=>update(p=>({...p,vaultDiscount:n}))}/></label>
   <p className="muted">{levels} total vault levels recorded.</p>
  </section>
  <section className="panel planningpanel planningtablewrap"><table className="planningtable"><thead><tr><th>Upgrade</th><th>Level</th><th>Next cost</th><th>To max</th></tr></thead><tbody>
   {catalog.vault.map(u=>{const n=c.vault[u.index]||0;return <tr key={u.index}><td><b>{u.name}</b><small>{u.description.replace(/[{}$^~&]/g,'').replace(/_+/g,' ')}</small>{levels<u.unlock&&<small>Unlocks at {u.unlock} total levels</small>}</td>
    <td><NumberField aria-label={u.name+' level'} value={n} max={u.max} onValue={v=>set(u.index,v)}/> / {u.max}</td>
    <td>{n>=u.max?'Maxed':formatAmount(vaultCost(u.index,n,c.vault,c.vaultDiscount))}</td><td>{formatAmount(vaultRemaining(u.index,c.vault,c.vaultDiscount))}</td></tr>;})}
  </tbody></table></section></>;
}

export function ResourceFundTracker({progress,update}:Props){
 const c=progress.collections||emptyCollections();const [tab,setTab]=useState(0);
 const fund=catalog.resourceFund[tab];
 return <>{heading('Resource Fund','Track material purchases and their bonuses.')}
  <div className="tabs">{catalog.resourceFund.map(f=><button key={f.tab} className={tab===f.tab?'chosen':''} onClick={()=>setTab(f.tab)}>{f.name}</button>)}</div>
  <section className="panel planningpanel planningtablewrap"><h2>{fund.name} · {fund.upgrades.filter(u=>c.resourceFund[u.id]).length} / {fund.upgrades.length} purchased</h2>
   <table className="planningtable"><thead><tr><th>Upgrade</th><th>Material</th><th>Price</th><th>Bonus</th><th>Unlocked</th></tr></thead><tbody>
    {fund.upgrades.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.material}</td><td>{formatAmount(u.cost)}</td><td>{u.bonus} · {u.effect}</td><td><input type="checkbox" aria-label={u.name+' purchased'} checked={!!c.resourceFund[u.id]} onChange={e=>{const checked=e.target.checked;update(p=>({...p,resourceFund:{...p.resourceFund,[u.id]:checked}}));}}/></td></tr>)}
   </tbody></table>
  </section></>;
}

export function ArmourTracker({progress,update}:Props){
 const c=progress.collections||emptyCollections();
 return <>{heading('Armour Smithy','Record handed-in armour sets and review their bonuses.')}
  <section className="panel planningpanel planningtablewrap"><h2>{catalog.sets.filter(s=>c.armorSets[s.id]).length} / {catalog.sets.length} sets handed in</h2>
   <table className="planningtable"><thead><tr><th>Set</th><th>Pieces</th><th>Bonus</th><th>Handed in</th></tr></thead><tbody>
    {catalog.sets.map(s=><tr key={s.id}><td><b>{s.name}</b></td><td>{s.armor.join(', ')}{s.requiredTools>0&&<small>+ {s.requiredTools} matching tool(s)</small>}{s.requiredWeapon>0&&<small>+ weapon</small>}</td><td>{s.bonus}</td>
     <td><input type="checkbox" aria-label={s.name+' handed in'} checked={!!c.armorSets[s.id]} onChange={e=>{const checked=e.target.checked;update(p=>({...p,armorSets:{...p.armorSets,[s.id]:checked}}));}}/></td></tr>)}
   </tbody></table>
  </section></>;
}

export function PetTracker({progress,update}:Props){
 const c=progress.collections||emptyCollections();
 const groupOf=(p:typeof catalog.pets[number])=>p.bundle?'Bundle · '+p.bundle:p.group;
 const groups=[...new Set(catalog.pets.map(groupOf))];
 const [filter,setFilter]=useState('All');
 return <>{heading('Pet Collection','Track companion copies and their perks by bundle and collection group.')}
  <label className="planningrow">Collection <select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
  <p className="muted">Bundle names are shown where available. Other pets use their listed collection group.</p>
  {groups.filter(g=>filter==='All'||filter===g).map(g=><section className="panel planningpanel" key={g}><h2>{g}</h2><div className="petgrid">{catalog.pets.filter(p=>groupOf(p)===g).map(p=><div className="petentry" key={p.index}>
   <b>{p.name}</b><small>{p.effect}</small><label>Copies <NumberField value={c.pets[p.index]||0} onValue={n=>update(x=>({...x,pets:{...x.pets,[p.index]:n}}))}/></label>
  </div>)}</div></section>)}
 </>;
}

export function AlchemyUpgradeTracker({progress,update}:Props){
 const c=progress.collections||emptyCollections();
 return <section className="panel planningpanel planningtablewrap"><h2>Alchemy upgrades</h2><p className="muted">Levels are imported from CauldronP2W and can be edited here.</p>
  <table className="planningtable"><thead><tr><th>Group</th><th>Upgrade</th><th>Level</th></tr></thead><tbody>
   {alchemyUpgrades.map(u=><tr key={u.id}><td>{u.group}</td><td>{u.label}</td><td><NumberField aria-label={u.group+' '+u.label} value={c.alchemyUpgrades[u.id]||0} max={u.max} onValue={n=>update(p=>({...p,alchemyUpgrades:{...p.alchemyUpgrades,[u.id]:n}}))}/> {u.max!==undefined&&'/ '+u.max}</td></tr>)}
  </tbody></table></section>;
}
