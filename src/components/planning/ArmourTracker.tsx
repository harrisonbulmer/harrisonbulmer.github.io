import { catalog } from '../../planning-engine';
import { emptyCollections } from '../../schema';
import { PlanningHeading, type TrackerProps } from './shared';
export function ArmourTracker({progress,update}:TrackerProps){
 const c=progress.collections||emptyCollections();
 return <><PlanningHeading title="Armour Smithy" description="Record handed-in armour sets and review their bonuses."/>
  <section className="panel planningpanel planningtablewrap"><h2>{catalog.sets.filter(s=>c.armorSets[s.id]).length} / {catalog.sets.length} sets handed in</h2>
   <table className="planningtable"><thead><tr><th>Set</th><th>Pieces</th><th>Bonus</th><th>Handed in</th></tr></thead><tbody>
    {catalog.sets.map(s=><tr key={s.id}><td><b>{s.name}</b></td><td>{s.armor.join(', ')}{s.requiredTools>0&&<small>+ {s.requiredTools} matching tool(s)</small>}{s.requiredWeapon>0&&<small>+ weapon</small>}</td><td>{s.bonus}</td>
     <td><input type="checkbox" aria-label={s.name+' handed in'} checked={!!c.armorSets[s.id]} onChange={e=>{const checked=e.target.checked;update(p=>({...p,armorSets:{...p.armorSets,[s.id]:checked}}));}}/></td></tr>)}
   </tbody></table>
  </section></>;
}
