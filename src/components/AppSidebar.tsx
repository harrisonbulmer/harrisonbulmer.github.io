import { useRef } from 'react';
import { Icon } from '../icons';
import { navigation, type Page } from '../navigation';
import type { Theme } from '../theme';
type Props={page:Page;theme:Theme;onNavigate:(page:Page)=>void;onTheme:()=>void;onExport:()=>void;onImport:(file?:File)=>void;onCookies:()=>void};
export function AppSidebar({page,theme,onNavigate,onTheme,onExport,onImport,onCookies}:Props){
 const file=useRef<HTMLInputElement>(null);
 return <aside className="sidebar">
  <button className="themetoggle" type="button" aria-pressed={theme==='dark'} onClick={onTheme}><Icon name={theme==='dark'?'sun':'moon'} size={17}/> {theme==='dark'?'Light mode':'Dark mode'}</button>
  <div className="brand"><div className="brandmark"><Icon name="compass" size={31}/></div><div><strong>Idleon Compass</strong><small>FIELD GUIDE</small></div></div>
  <div className="navlabel">WORKSPACE</div>
  <nav>{navigation.map(n=><button key={n.name} className={'navitem '+(page===n.name?'active':'')} onClick={()=>onNavigate(n.name)}><Icon name={n.icon}/><span>{n.name}</span>{page===n.name&&<i/>}</button>)}</nav>
  <div className="sidebarbottom"><div className="localcard"><div className="localicon"><Icon name="compass" size={19}/></div><div><b>Local workspace</b><small>Progress saved on this device</small></div></div>
   <button className="sideaction" onClick={onExport}><Icon name="download" size={17}/> Export backup</button>
   <button className="sideaction" onClick={()=>file.current?.click()}><Icon name="upload" size={17}/> Import backup</button>
   <button className="sideaction" onClick={onCookies}>Cookie preferences</button>
  </div>
  <input hidden type="file" accept=".json,application/json" ref={file} onChange={e=>{onImport(e.target.files?.[0]);e.target.value='';}}/>
 </aside>;
}
