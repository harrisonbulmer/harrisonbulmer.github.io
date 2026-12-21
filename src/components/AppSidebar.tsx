import { useState } from 'react';
import { Icon } from '../icons';
import { navigation, navigationGroups, type Page } from '../navigation';
import type { Theme } from '../theme';
import './sidebar-navigation.css';

type Props={page:Page;theme:Theme;onNavigate:(page:Page)=>void;onTheme:()=>void};
const icons=new Map(navigation.map(n=>[n.name,n.icon]));
export function AppSidebar({page,theme,onNavigate,onTheme}:Props){
 const [menuOpen,setMenuOpen]=useState(false);
 return <aside className="sidebar compasssidebar">
  <button className="themetoggle" type="button" aria-pressed={theme==='dark'} onClick={onTheme}><Icon name={theme==='dark'?'sun':'moon'} size={17}/> {theme==='dark'?'Light mode':'Dark mode'}</button>
  <div className="brand"><div className="brandmark"><Icon name="compass" size={31}/></div><div><strong>Idleon Compass</strong><small>FIELD GUIDE</small></div></div>
  <button className="mobilemenutoggle" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'Close menu':'Menu'} · {page} <Icon name="chevron" size={16}/></button>
  <nav className={'sidebarnav '+(menuOpen?'expanded':'')} aria-label="Workspace navigation">
   {navigationGroups.map(group=><section className="navgroup" key={group.label}>
    <div className="navlabel">{group.label}</div>
    {group.pages.map(name=><button key={name} aria-current={page===name?'page':undefined} className={'navitem '+(page===name?'active':'')}
     onClick={()=>{onNavigate(name);setMenuOpen(false);}}><Icon name={icons.get(name)||'compass'}/><span>{name}</span>{page===name&&<i/>}</button>)}
   </section>)}
  </nav>
 </aside>;
}
