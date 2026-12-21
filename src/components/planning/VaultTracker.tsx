import { catalog, vaultCost, vaultRemaining } from '../../planning-engine';
import { NumberField } from '../../NumberField';
import { emptyCollections } from '../../schema';
import { TrackerArt } from '../TrackerArt';
import { CoinAmount } from './CoinAmount';
import { PlanningHeading, type TrackerProps } from './shared';
export function VaultTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 const total=catalog.vault.reduce((n,u)=>n+vaultRemaining(u.index,c.vault,c),0);
 const levels=Object.values(c.vault).reduce((a,b)=>a+b,0);
 const set=(i:number,n:number)=>update(p=>({...p,vault:{...p.vault,[i]:n}}));
 return <><PlanningHeading title="Upgrade Vault" description="Track purchases and estimate the coins needed to finish each upgrade."/>
  <section className="panel planningpanel"><h2>Total to max</h2><CoinAmount amount={total}/>
   <p className="muted">Costs include the vault discount, darts, Cryosnake and sushi. Available discounts import with account data. Adjust each maximum for bundle or other bonuses shown in Toolbox.</p>
   <div className="planningrow">
    <label>Darts bonus (%) <NumberField value={c.vaultDarts} onValue={n=>update(p=>({...p,vaultDarts:n}))}/></label>
    <label>Cryosnake reduction (%) <NumberField value={c.vaultCompanion} max={100} onValue={n=>update(p=>({...p,vaultCompanion:n}))}/></label>
    <label>Sushi reduction (%) <NumberField value={c.vaultDiscount} max={100} onValue={n=>update(p=>({...p,vaultDiscount:n}))}/></label>
   </div>
   <p className="muted">{levels} total vault levels recorded.</p>
  </section>
  <section className="panel planningpanel planningtablewrap"><table className="planningtable"><thead><tr><th>Upgrade</th><th>Level</th><th>Next cost</th><th>To max</th></tr></thead><tbody>
   {catalog.vault.map(u=>{const n=c.vault[u.index]||0,max=Math.max(n,c.vaultMax[u.index]||u.max);return <tr key={u.index}><td><div className="artrow"><TrackerArt name={'vault-'+u.index}/><div><b>{u.name}</b><small>{u.description.replace(/[{}$^~&]/g,'').replace(/_+/g,' ')}</small>{levels<u.unlock&&<small>Unlocks at {u.unlock} total levels</small>}</div></div></td>
    <td><NumberField aria-label={u.name+' level'} value={n} max={max} onValue={v=>set(u.index,v)}/>
     <label className="vaultmax">Max <NumberField aria-label={u.name+' maximum'} value={max} min={Math.max(1,n)} max={2000} onValue={v=>update(p=>({...p,vaultMax:{...p.vaultMax,[u.index]:v}}))}/></label></td>
    <td>{n>=max?'Maxed':<CoinAmount amount={vaultCost(u.index,n,c.vault,c)}/>}</td><td><CoinAmount amount={vaultRemaining(u.index,c.vault,c)}/></td></tr>;})}
  </tbody></table></section></>;
}
