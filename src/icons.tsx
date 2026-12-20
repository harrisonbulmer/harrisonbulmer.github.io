import type { CSSProperties } from 'react';
const paths:Record<string,string> = {
 moon:'M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z',
 compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM16.5 7.5l-3 6-6 3 3-6 6-3Z',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 users:'M16 21v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-6a4 4 0 0 1 0 8m4 8v-2a5 5 0 0 0-3-4.6',
 box:'m12 3 9 5v9l-9 5-9-5V8l9-5Zm0 10 9-5m-9 5L3 8m9 5v9',
 stamp:'M8 13c0-3 2-4 2-7a2 2 0 0 1 4 0c0 3 2 4 2 7l3 2v3H5v-3l3-2Zm-3 8h14',
 statue:'M9 3h6l1 5-2 4 3 3v3H7v-3l3-3-2-4 1-5ZM5 21h14',
 layers:'m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
 search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm5.5 13 5 5',
 wifi:'M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a4 4 0 0 1 6 0m-3 4h.01',
 chevron:'m9 18 6-6-6-6', arrow:'M4 12h16m-6-6 6 6-6 6',
 plus:'M12 5v14M5 12h14', download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
 upload:'M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4',
 sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 flag:'M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0',
 flask:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
 cards:'M7 5h13v16H7zM4 17H2V2h13v2',
 chart:'M4 20h17M7 17v-5m5 5V7m5 10V3',
 calendar:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18',
 close:'M6 6l12 12M18 6 6 18', check:'m4 12 5 5L20 6',
 mountain:'m2 20 8-15 5 9 3-5 5 11H2Zm5-9 3 2 3-2',
 edit:'m4 16 12-12 4 4L8 20H4v-4Z',
 book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15',
 trash:'M4 7h16m-12 0V4h8v3m-10 0 1 14h10l1-14'
};
export function Icon({name,size=20,style}:{name:string,size?:number,style?:CSSProperties}) {
 return <svg style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.compass}/></svg>;
}
export function Landscape() {
 return <svg className="landscape" viewBox="0 0 580 245" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#567d66"/><stop offset="1" stopColor="#a9b88a"/></linearGradient><linearGradient id="hill" x2="0" y2="1"><stop stopColor="#466d50"/><stop offset="1" stopColor="#254f3e"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0h580v245H0z"/>
 <circle cx="420" cy="61" r="32" fill="#e9d79a" opacity=".9"/>
 <g fill="#d2d8ad" opacity=".55"><path d="M105 40q12-14 27-4 16-12 30 4Z"/><path d="M290 29q10-9 21-3 12-8 24 3Z"/><path d="M480 42q12-10 23-4 14-8 28 4Z"/></g>
 <path fill="#79947c" d="m0 143 57-51 36 24 78-74 65 72 43-41 57 56 52-47 64 56 56-46 72 52v101H0Z"/>
 <path fill="#b7c1a0" d="m121 89 50-47 40 44-31-14-10 10-15-11Zm125 14 33-30 29 30-24-12-10 9-10-9Z"/>
 <path fill="#58785f" d="m0 165 79-39 47 19 65-36 61 40 67-30 74 29 64-40 67 31 56-20v126H0Z"/>
 <path fill="url(#hill)" d="M0 178q79-42 143-21t128 8q66-32 125-8t102-6q45-23 82-10v104H0Z"/>
 <path fill="#8d9f69" d="M230 245q46-37 113-51 38-9 49-23-2 18-42 32-49 17-58 42Z"/>
 ${[12,30,49,70,89,111,137,160,182,202,472,492,513,535,556,576].map((x,i)=>{const y=i<10?174+(i%3)*5:164+(i%3)*7;const h=17+(i%4)*4;return <g key={x} fill="#294d3b"><path d={`M${x} ${y-h}l-9 14h5l-9 12h26l-9-12h5Z`}/><rect x={x-2} y={y+7} width="4" height="7"/></g>})}
 <path fill="#244b39" d="M0 216q72-27 136-5t121 34H0Zm389 29q84-59 191-55v55Z"/>
 <g fill="#b4b77c" opacity=".8"><circle cx="83" cy="204" r="2"/><circle cx="112" cy="214" r="2"/><circle cx="510" cy="202" r="2"/><circle cx="533" cy="193" r="2"/></g>
 </svg>;
}
