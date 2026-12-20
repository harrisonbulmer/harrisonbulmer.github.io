import { catalog, vaultCost, vaultRemaining } from '../../planning-engine';
import { NumberField } from '../../NumberField';
import { emptyCollections } from '../../schema';
import { TrackerArt } from '../TrackerArt';
import { CoinAmount } from './CoinAmount';
import { PlanningHeading, type TrackerProps } from './shared';
export function VaultTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 const total=catalog.vault.reduce((n,u)=>n+vaultRemaining(u.index,c.vault,c.vaultDiscount),0);
 const levels=Object.values(c.vault).reduce((a,b)=>a+b,0);
 const set=(i:number,n:number)=>update(p=>({...p,vault:{...p.vault,[i]:n}}));
 return <><PlanningHeading title="Upgrade Vault" description="Track purchases and estimate the coins needed to finish each upgrade."/>
  <section className="panel planningpanel"><h2>Total to max</h2><CoinAmount amount={total}/>
   <p className="muted">Estimates use current discounts and vault level 13. Future discount changes can alter the total.</p>
   <label className="planningrow">Other cost reduction (%) <NumberField value={c.vaultDiscount} max={100} onValue={n=>update(p=>({...p,vaultDiscount:n}))}/></label>
   <p className="muted">{levels} total vault levels recorded.</p>
  </section>
  <section className="panel planningpanel planningtablewrap"><table className="planningtable"><thead><tr><th>Upgrade</th><th>Level</th><th>Next cost</th><th>To max</th></tr></thead><tbody>
   {catalog.vault.map(u=>{const n=c.vault[u.index]||0;return <tr key={u.index}><td><div className="artrow"><TrackerArt name={'vault-'+u.index}/><div><b>{u.name}</b><small>{u.description.replace(/[{}$^~&]/g,'').replace(/_+/g,' ')}</small>{levels<u.unlock&&<small>Unlocks at {u.unlock} total levels</small>}</div></div></td>
    <td><NumberField aria-label={u.name+' level'} value={n} max={u.max} onValue={v=>set(u.index,v)}/> / {u.max}</td>
    <td>{n>=u.max?'Maxed':<CoinAmount amount={vaultCost(u.index,n,c.vault,c.vaultDiscount)}/>}</td><td><CoinAmount amount={vaultRemaining(u.index,c.vault,c.vaultDiscount)}/></td></tr>;})}
  </tbody></table></section></>;
}
