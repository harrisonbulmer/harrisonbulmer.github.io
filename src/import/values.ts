// Firebase sometimes serializes arrays as objects with numeric keys and length.
export function decode(value:unknown):unknown {
 let result=value;
 for(let i=0;i<3&&typeof result==='string';i++){
  try{result=JSON.parse(result);}catch{break;}
 }
 return result;
}
export function record(value:unknown):Record<string,any>{
 const result=decode(value);
 return result&&typeof result==='object'&&!Array.isArray(result)?result as Record<string,any>:{};
}
export function list(value:unknown):any[]{
 const result=decode(value);
 if(Array.isArray(result))return result.map(decode);
 if(!result||typeof result!=='object')return [];
 const obj=result as Record<string,unknown>;
 const keys=Object.keys(obj).filter(k=>/^(0|[1-9]\d*)$/.test(k)&&Number(k)<200000);
 if(!keys.length)return [];
 const length=Math.max(...keys.map(Number))+1;
 const values=Array<unknown>(length);
 for(const key of keys)values[Number(key)]=decode(obj[key]);
 return values;
}
export const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export const level=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0;};

export function readEnvelope(input:unknown){
 let envelope=record(input);
 if(envelope.profile)envelope=record(envelope.profile);
 const raw=record(envelope.data??envelope);
 const names=[envelope.charNames,envelope.characterNames,envelope.playerNames,envelope.playernames,envelope.PlayerNames,raw.charNames,raw.PlayerNames,raw.playerNames,raw.playernames]
  .map(list).find(a=>a.some(v=>typeof v==='string'&&v.trim()||!!record(v).name))||[];
 return {envelope,raw,names};
}
