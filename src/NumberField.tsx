import { useEffect, useState, type InputHTMLAttributes } from 'react';

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'type'|'value'|'onChange'|'min'|'max'|'step'> & {
 value:number|undefined;onValue:(value:number)=>void;onClear?:()=>void;min?:number;max?:number;step?:number|'any';
};

export function NumberField({value,onValue,onClear,min=0,max,step=1,...props}:Props){
 const [draft,setDraft]=useState(String(value??''));
 useEffect(()=>{setDraft(String(value??''));},[value]);
 const valid=(s:string)=>{
  if(!s.trim())return null;
  const n=Number(s);
  if(!Number.isFinite(n)||n<min||(max!==undefined&&n>max)||(step===1&&!Number.isInteger(n)))return null;
  return n;
 };
 return <input {...props} type="number" min={min} max={max} step={step} value={draft}
  onChange={e=>{const s=e.target.value;setDraft(s);const n=valid(s);if(n!==null)onValue(n);}}
  onFocus={e=>e.currentTarget.select()}
  onBlur={()=>{if(!draft&&onClear){onClear();setDraft('');return;}const n=valid(draft);setDraft(String((n===null?value:n)??''));}}/>;
}
