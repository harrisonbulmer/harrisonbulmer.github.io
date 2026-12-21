import { useRef } from 'react';
import { Icon } from '../icons';
export function WorkspacePage({onExport,onImport,onCookies,onToolbox}:{onExport:()=>void;onImport:(file?:File)=>void;onCookies:()=>void;onToolbox:()=>void}){
 const file=useRef<HTMLInputElement>(null);
 return <><div className="pagehead"><div className="eyebrow">DATA & SETTINGS</div><h1>Workspace</h1><p>Manage your local progress, backups and preferences.</p></div>
  <section className="panel planningpanel"><h2>Toolbox data</h2><p className="muted">Import account progress from an Idleon Toolbox JSON export.</p>
   <button className="primary" onClick={onToolbox}><Icon name="upload" size={16}/> Open Toolbox import</button></section>
  <section className="panel planningpanel"><h2>Local backups</h2><p className="muted">Move your Compass progress between devices or keep a recovery copy.</p>
   <div className="toolbar"><button className="secondary" onClick={onExport}><Icon name="download" size={16}/> Export backup</button>
    <button className="secondary" onClick={()=>file.current?.click()}><Icon name="upload" size={16}/> Import backup</button></div>
   <input hidden ref={file} type="file" accept=".json,application/json" onChange={e=>{onImport(e.target.files?.[0]);e.target.value='';}}/>
  </section>
  <section className="panel planningpanel"><h2>Preferences</h2><button className="secondary" onClick={onCookies}>Cookie preferences</button></section>
 </>;
}
