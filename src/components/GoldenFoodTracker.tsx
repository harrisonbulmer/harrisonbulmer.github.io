import type { Progress } from '../schema';
import foods from '../data/golden-food.json';
import { StorageItemArt } from './StorageItemArt';
import './golden-food.css';

export function GoldenFoodTracker({progress}:{progress:Progress}){
 const data=progress.goldenFood;
 return <section className="panel goldenfood">
  <h2>Golden food</h2>
  {!data?<p className="muted">Import your Toolbox JSON to see golden food quantities.</p>:<>
   <p className="muted">Totals include the storage chest and character inventories. Equipped food and Beanstalk ranks are excluded.</p>
   <div className="goldenfoodscroll"><table><thead><tr><th>Food</th><th>Storage</th><th>Carried</th><th>Total</th></tr></thead>
    <tbody>{foods.map(f=>{
     const stored=data.storage[f.raw]||0;
     const carried=Object.values(data.inventories).reduce((sum,inv)=>sum+(inv[f.raw]||0),0);
     return <tr key={f.raw}><th scope="row"><span><StorageItemArt raw={f.raw}/>{f.name}</span></th>
      <td>{stored.toLocaleString()}</td><td>{carried.toLocaleString()}</td><td><b>{(stored+carried).toLocaleString()}</b></td></tr>;
    })}</tbody></table></div>
   <details><summary>Carried by character</summary>
    {progress.characters.map(c=><div className="goldenfoodcharacter" key={c.id}><h3>{c.name}</h3>
     {!data.inventories[c.id]?<p className="muted">Inventory not imported.</p>:
      foods.filter(f=>(data.inventories[c.id][f.raw]||0)>0).map(f=><div key={f.raw}><span>{f.name}</span><b>{data.inventories[c.id][f.raw].toLocaleString()}</b></div>)}
     {data.inventories[c.id]&&!Object.values(data.inventories[c.id]).some(Boolean)&&<p className="muted">No golden food carried.</p>}
    </div>)}
   </details>
  </>}
 </section>;
}
