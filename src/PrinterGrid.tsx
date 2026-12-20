import { useEffect, useMemo, useRef, useState } from 'react';
import type { Character, PrinterCell, PrinterGrid as Grid, SystemsProgress } from './schema';
import { NumberField } from './NumberField';
import { Icon } from './icons';
import index from './data/toolbox-index.json';
import art from './data/printer-art.json';
import './printer-grid.css';

const blank=():PrinterCell=>({item:'',rate:0});
export function getPrinterGrid(s:SystemsProgress,characters:Character[]):Grid{
 if(s.printerGrid)return s.printerGrid;
 const rows:Grid['rows']={};
 let extraColumns=0;
 for(const c of characters){
  const slots=s.printerSlots.filter(p=>p.characterId===c.id);
  const active=slots.filter(p=>p.active);
  const held=[...slots.filter(p=>!p.active),...active.slice(2)].slice(0,10).map(p=>({item:p.item,rate:p.rate}));
  const printing=active.slice(0,2).map(p=>({item:p.item,rate:p.rate}));
  extraColumns=Math.max(extraColumns,Math.max(0,held.length-5));
  rows[c.id]={held,printing};
 }
 return {extraColumns:Math.min(5,extraColumns),rows};
}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const artSet=new Set(art);
const rawByName=new Map(Object.entries(index.itemNames).map(([raw,name])=>[norm(name),raw]));
function ItemArt({name}:{name:string}){
 const raw=rawByName.get(norm(name));
 return raw&&artSet.has(raw)?<img className="printeritemart" src={import.meta.env.BASE_URL+'printer-items/'+raw+'.png'} alt="" loading="lazy"/>:<span className="printeritemfallback"><Icon name="box" size={24}/></span>;
}
type Selection={characterId:string;type:'held'|'printing';slot:number;preset?:string};
type Props={grid:Grid;characters:Character[];onChange:(grid:Grid)=>void;request:Selection|null;onRequestHandled:()=>void};
export function PrinterGridView({grid,characters,onChange,request,onRequestHandled}:Props){
 const [selection,setSelection]=useState<Selection|null>(null);
 const [columns,setColumns]=useState(false);
 const [draft,setDraft]=useState<PrinterCell>(blank);
 const dialog=useRef<HTMLDialogElement>(null);
 const names=useMemo(()=>[...new Set(Object.values(index.itemNames))].sort(),[]);
 const cell=(id:string,type:'held'|'printing',slot:number)=>grid.rows[id]?.[type]?.[slot]||blank();
 const open=(s:Selection)=>{setDraft({...cell(s.characterId,s.type,s.slot),...(s.preset?{item:s.preset}:{})});setSelection(s);setColumns(false);};
 useEffect(()=>{if(request){open(request);onRequestHandled();}},[request]);
 useEffect(()=>{const d=dialog.current;if((selection||columns)&&d&&!d.open)d.showModal();},[selection,columns]);
 const close=()=>{dialog.current?.close();setSelection(null);setColumns(false);};
 const save=(value:PrinterCell,target:Selection)=>{
  const row=grid.rows[target.characterId]||{held:[],printing:[]};
  const list=[...row[target.type]];
  while(list.length<=target.slot)list.push(blank());
  list[target.slot]={item:value.item.trim(),rate:value.item.trim()?value.rate:0};
  onChange({...grid,rows:{...grid.rows,[target.characterId]:{...row,[target.type]:list}}});
  close();
 };
 const printIn=(slot:number)=>{if(selection)save(draft,{characterId:selection.characterId,type:'printing',slot});};
 const renderCell=(c:Character,type:'held'|'printing',slot:number)=>{
  const value=cell(c.id,type,slot);
  return <button key={type+slot} className={'printcell '+(type==='printing'?'liveprint':'')} onClick={()=>open({characterId:c.id,type,slot})}
   aria-label={c.name+', '+(type==='printing'?'print':'sample')+' '+(slot+1)+(value.item?', '+value.item:', empty')}>
   {type==='printing'&&<small>{value.item?value.rate.toLocaleString()+'/hr':'Print '+(slot+1)}</small>}
   {value.item?<ItemArt name={value.item}/>:<span className="printempty">+</span>}
   <span className="printcellname">{value.item||'Empty'}</span>
  </button>;
 };
 const total=characters.reduce((n,c)=>n+(grid.rows[c.id]?.printing||[]).reduce((a,p)=>a+(p.item?p.rate:0),0),0);
 return <section className="panel printerpanel">
  <div className="panelhead"><div><div className="eyebrow">PRINTER BOARD</div><h2>Character samples</h2></div>
   <button className="secondary" onClick={()=>{setSelection(null);setColumns(true);}}>Unlock columns</button></div>
  <p className="muted">Select a held sample to edit it or assign it to either middle print slot. Dark columns can be unlocked.</p>
  <div className="printertotal"><b>{total.toLocaleString()}/hour</b><span>Combined recorded output · {(total*24).toLocaleString()}/day</span></div>
  <div className="printergridscroll"><div className="printerboard">
   <div className="printrow printlabels"><span>Character</span>{Array.from({length:5},(_,i)=><span key={i}>S{i+1}</span>)}
    <span>Print 1</span><span>Print 2</span>{Array.from({length:5},(_,i)=><span key={i}>S{i+6}</span>)}</div>
   {characters.map(c=><div className="printrow" key={c.id}>
    <div className="printchar"><b>{c.name}</b><small>{c.className}</small></div>
    {Array.from({length:5},(_,i)=>renderCell(c,'held',i))}
    {Array.from({length:2},(_,i)=>renderCell(c,'printing',i))}
    {Array.from({length:5},(_,i)=>i<grid.extraColumns?renderCell(c,'held',i+5):
     <button key={'locked'+i} className="printcell lockedprint" onClick={()=>{setSelection(null);setColumns(true);}} aria-label={'Unlock sample column '+(i+6)}>＋</button>)}
   </div>)}
  </div></div>
  {!characters.length&&<p className="muted">Add characters on the Characters page to start your board.</p>}
  {(selection||columns)&&<dialog ref={dialog} className="collectioneditor" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}} aria-label={columns?'Unlock sample columns':'Edit printer sample'}>
   <div className="collectioneditorbody">
    {columns?<><h2>Sample columns</h2><p className="muted">Set the number of extra held-sample columns unlocked in your game. This applies to every character.</p>
     <div className="columnchoices">{Array.from({length:6},(_,i)=><button key={i} className={'secondary '+(grid.extraColumns===i?'chosen':'')} onClick={()=>{onChange({...grid,extraColumns:i});close();}}>{i} extra</button>)}</div>
     <p className="muted">Reducing the count keeps saved samples in the hidden columns.</p></>:
     selection&&<><h2>{characters.find(c=>c.id===selection.characterId)?.name} · {selection.type==='held'?'Sample':'Print'} {selection.slot+1}</h2>
      <div className="formstack"><label>Item<input list="printer-item-options" value={draft.item} onChange={e=>setDraft({...draft,item:e.target.value})}/></label>
       <datalist id="printer-item-options">{names.map(n=><option key={n} value={n}/>)}</datalist>
       <label>Rate per hour<NumberField value={draft.rate} step="any" onValue={rate=>setDraft({...draft,rate})}/></label></div>
      {selection.type==='held'&&<div className="columnchoices"><button className="secondary" disabled={!draft.item.trim()} onClick={()=>printIn(0)}>Assign to print 1</button>
       <button className="secondary" disabled={!draft.item.trim()} onClick={()=>printIn(1)}>Assign to print 2</button></div>}
      <div className="collectioneditorfoot"><button className="textbutton" onClick={()=>save(blank(),selection)}>Clear slot</button>
       <button className="primary" onClick={()=>save(draft,selection)}>Save</button></div></>}
    <button className="textbutton" onClick={close}>Cancel</button>
   </div>
  </dialog>}
 </section>;
}
export type PrinterRequest=Selection;
