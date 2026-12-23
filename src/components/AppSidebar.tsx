import { useState } from 'react';
import { Icon } from '../icons';
import { navigation, navigationGroups, type Page } from '../navigation';
import type { Theme } from '../theme';
import './sidebar-navigation.css';

type Props={page:Page;theme:Theme;onNavigate:(page:Page)=>void;onTheme:()=>void;onClipboard:()=>void;importing:boolean};
const icons=new Map(navigation.map(n=>[n.name,n.icon]));
const preferenceKey='idleon-compass-navigation-v1';
type Preferences={closed:string[];favorites:Page[]};
function readPreferences():Preferences{
 try{
  const saved=JSON.parse(localStorage.getItem(preferenceKey)||'{}');
  return {closed:Array.isArray(saved.closed)?saved.closed.filter((s:unknown)=>typeof s==='string'):[],
   favorites:Array.isArray(saved.favorites)?saved.favorites.filter((p:Page)=>icons.has(p)):[]};
 }catch{return {closed:[],favorites:[]};}
}
function savePreferences(value:Preferences){try{localStorage.setItem(preferenceKey,JSON.stringify(value));}catch{/* Storage may be blocked. */}}
function Star({filled}:{filled:boolean}){
 return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="m12 2 3 6.3 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.2l7-.9Z"/></svg>;
}
export function AppSidebar({page,theme,onNavigate,onTheme,onClipboard,importing}:Props){
 const [menuOpen,setMenuOpen]=useState(false);
 const [prefs,setPrefs]=useState<Preferences>(readPreferences);
 function change(fn:(p:Preferences)=>Preferences){setPrefs(old=>{const next=fn(old);savePreferences(next);return next;});}
 function toggleGroup(label:string){change(p=>({...p,closed:p.closed.includes(label)?p.closed.filter(x=>x!==label):[...p.closed,label]}));}
 function toggleFavorite(name:Page){change(p=>({...p,favorites:p.favorites.includes(name)?p.favorites.filter(x=>x!==name):[...p.favorites,name]}));}
 const row=(name:Page)=><div className="navrow" key={name}>
  <button aria-current={page===name?'page':undefined} className={'navitem '+(page===name?'active':'')}
   onClick={()=>{onNavigate(name);setMenuOpen(false);}}><Icon name={icons.get(name)||'compass'}/><span>{name}</span></button>
  <button className={'favoritebutton '+(prefs.favorites.includes(name)?'pinned':'')} aria-label={(prefs.favorites.includes(name)?'Remove favorite ':'Favorite ')+name}
   aria-pressed={prefs.favorites.includes(name)} title={prefs.favorites.includes(name)?'Remove favorite':'Favorite page'} onClick={()=>toggleFavorite(name)}><Star filled={prefs.favorites.includes(name)}/></button>
 </div>;
 const group=(label:string,pages:Page[])=><section className="navgroup" key={label}>
  <button className="navgroupbutton" aria-expanded={!prefs.closed.includes(label)} onClick={()=>toggleGroup(label)}>
   <span>{label}</span><Icon name={prefs.closed.includes(label)?'chevron':'chevron'} size={14}/>
  </button>
  {!prefs.closed.includes(label)&&pages.map(row)}
 </section>;
 return <aside className="sidebar compasssidebar">
  <div className="sideactions">
   <button className="themetoggle" type="button" aria-pressed={theme==='dark'} onClick={onTheme}><Icon name={theme==='dark'?'sun':'moon'} size={17}/> {theme==='dark'?'Light mode':'Dark mode'}</button>
   <button className="themetoggle" type="button" onClick={onClipboard} disabled={importing} title="Import Toolbox JSON from clipboard"><Icon name="download" size={17}/><span>{importing?'Importing…':'Clipboard'}</span></button>
  </div>
  <div className="brand"><div className="brandmark"><Icon name="compass" size={31}/></div><div><strong>Idleon Compass</strong><small>FIELD GUIDE</small></div></div>
  <button className="mobilemenutoggle" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'Close menu':'Menu'} · {page} <Icon name="chevron" size={16}/></button>
  <nav className={'sidebarnav '+(menuOpen?'expanded':'')} aria-label="Workspace navigation">
   {navigationGroups.map((g,i)=><div className="navsection" key={g.label}>{group(g.label,g.pages)}
    {i===0&&prefs.favorites.length>0&&group('Favorites',prefs.favorites)}</div>)}
  </nav>
 </aside>;
}
