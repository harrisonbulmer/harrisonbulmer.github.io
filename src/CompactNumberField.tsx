import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { compactNumber, parseCompactNumber } from './compact-number';

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'type'> & {
 value:number|undefined;onValue:(n:number)=>void;onClear?:()=>void;integer?:boolean;
};
export function CompactNumberField({value,onValue,onClear,integer=false,...props}:Props){
 const display=()=>value===undefined?'':compactNumber(value);
 const [draft,setDraft]=useState(display);
 const editing=useRef(false);
 const cancelled=useRef(false);
 useEffect(()=>{if(!editing.current)setDraft(value===undefined?'':compactNumber(value));},[value]);
 function commit(){
  const n=parseCompactNumber(draft);
  editing.current=false;
  if(!cancelled.current&&!draft.trim()&&onClear){onClear();setDraft('');return;}
  if(cancelled.current||n===undefined||(integer&&!Number.isInteger(n))){cancelled.current=false;setDraft(display());return;}
  if(n!==value)onValue(n);
  setDraft(compactNumber(n));
 }
 return <input {...props} type="text" inputMode="text" value={draft} title="Enter a number, or use k, m, b, t or e notation"
  onFocus={e=>{editing.current=true;cancelled.current=false;setDraft(value===undefined?'':String(value));e.currentTarget.select();}}
  onChange={e=>setDraft(e.target.value)} onBlur={commit}
  onKeyDown={e=>{
   if(e.key==='Enter'){e.currentTarget.blur();return;}
   if(e.key==='Escape'){cancelled.current=true;e.currentTarget.blur();return;}
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();
    const n=parseCompactNumber(draft)??value??0,step=Math.max(1,Math.floor(n/100));
    setDraft(String(Math.max(0,n+(e.key==='ArrowUp'?step:-step))));
   }
  }}/>;
}
