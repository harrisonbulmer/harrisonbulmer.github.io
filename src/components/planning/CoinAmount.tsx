import { compactNumber } from '../../compact-number';
import { TrackerArt } from '../TrackerArt';
const names=['Copper','Silver','Gold','Platinum','Dementia','Void','Lustre','Starfire','Dreadlo','Godshard','Sunder','Tydal','Marbiglass','Orberal','Eclipse','Neuro','Isometric','Cyber','Synthesis','Polarity'];
export function coinParts(amount:number){
 if(!Number.isFinite(amount)||amount<0)return [];
 let value=BigInt(Math.floor(amount));const parts:{tier:number;count:bigint}[]=[];
 for(let tier=0;tier<names.length&&value>0n;tier++){
  const count=tier===names.length-1?value:value%100n;
  if(count)parts.push({tier,count});value/=100n;
 }
 return parts.reverse();
}
export function CoinAmount({amount}:{amount:number}){
 const parts=coinParts(amount);
 if(!Number.isFinite(amount))return <span>Unavailable</span>;
 if(!parts.length)return <span>0</span>;
 return <span className="coinamount">{parts.map(({tier,count})=><span key={tier} title={names[tier]+' coins'} aria-label={count.toLocaleString()+' '+names[tier]+' coins'}>
  {compactNumber(Number(count))} <TrackerArt name={'coin-'+(tier+1)} size={20}/></span>)}</span>;
}
