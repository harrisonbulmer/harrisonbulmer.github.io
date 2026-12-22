import { accountAccess, sharedNames, type SharedName } from '../shared-profiles';
export function AccountSelector({value,onChange}:{value:SharedName|'';onChange:(v:SharedName|'')=>void}) {
 return <label>Shared account <select value={value} onChange={e=>onChange(e.target.value as SharedName|'')}>
  <option value="">Choose account</option>{sharedNames.map(n=><option key={n} value={n}>{n}{accountAccess(n)?'':' · invitation required'}</option>)}
 </select></label>;
}
