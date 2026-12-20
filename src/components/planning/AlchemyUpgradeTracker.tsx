import { alchemyUpgrades } from '../../planning-engine';
import { NumberField } from '../../NumberField';
import { emptyCollections } from '../../schema';
import type { TrackerProps } from './shared';
export function AlchemyUpgradeTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 return <section className="panel planningpanel planningtablewrap"><h2>Alchemy upgrades</h2><p className="muted">Levels are imported from CauldronP2W and can be edited here.</p>
  <table className="planningtable"><thead><tr><th>Group</th><th>Upgrade</th><th>Level</th></tr></thead><tbody>
   {alchemyUpgrades.map(u=><tr key={u.id}><td>{u.group}</td><td>{u.label}</td><td><NumberField aria-label={u.group+' '+u.label} value={c.alchemyUpgrades[u.id]||0} max={u.max} onValue={n=>update(p=>({...p,alchemyUpgrades:{...p.alchemyUpgrades,[u.id]:n}}))}/> {u.max!==undefined&&'/ '+u.max}</td></tr>)}
  </tbody></table></section>;
}
