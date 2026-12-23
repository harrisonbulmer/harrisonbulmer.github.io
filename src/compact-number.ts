const units=[['t',1e12],['b',1e9],['m',1e6],['k',1e3]] as const;
export function compactNumber(n:number):string{
 if(!Number.isFinite(n))return '—';
 const sign=n<0?'-':'',v=Math.abs(n);
 if(v>=1e15){
  const [mantissa,exponent]=v.toExponential(2).split('e');
  return sign+Number(mantissa)+'e'+exponent;
 }
 for(let i=0;i<units.length;i++){
  const [suffix,scale]=units[i];
  if(v>=scale){
   const rounded=Number((v/scale).toPrecision(3));
   if(rounded>=1000){
    if(i===0)return sign+'1e+15';
    return sign+'1'+units[i-1][0];
   }
   return sign+rounded+suffix;
  }
 }
 if(v>0&&v<0.01)return sign+Number(v.toPrecision(3)).toString();
 const rounded=Number(v.toFixed(2));
 if(rounded>=1000)return sign+'1k';
 return sign+rounded.toLocaleString('en-US',{maximumFractionDigits:2});
}
export function parseCompactNumber(input:string):number|undefined{
 const text=input.trim().replaceAll(',','').toLowerCase();
 const match=text.match(/^(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+)|([kmbt]))?$/);
 if(!match)return undefined;
 const factor=match[3]?({k:1e3,m:1e6,b:1e9,t:1e12} as Record<string,number>)[match[3]]:1;
 const n=Number(match[1])*(match[2]===undefined?factor:Math.pow(10,Number(match[2])));
 return Number.isFinite(n)&&n>=0?n:undefined;
}
