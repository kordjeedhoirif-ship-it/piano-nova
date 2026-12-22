export const targets=[60,64,67,69,72]
export function tuning(samples){
 const a=samples.filter(Number.isFinite).sort((a,b)=>a-b),mid=a[2]
 return a.length===5&&Math.abs(mid)<=40&&a.filter(x=>Math.abs(x-mid)<=12).length>=4?Math.round(mid):null
}
export function palm(left){
 const pts=[[22,56],[46,21],[70,13],[94,24],[116,40]]
 return '<svg viewBox="0 0 142 122" aria-hidden="true"><g '+(left?'transform="translate(142 0) scale(-1 1)"':'')+'><path d="M37 64Q37 53 49 53L111 59Q126 60 124 76L120 96Q116 108 108 114H61L44 99Q34 88 37 64" fill="currentColor"/>'+pts.map(([x,y],i)=>'<g data-num="'+(i+1)+'"><path d="M'+(i?x:56)+' '+(i?79:92)+' Q'+(i?x:30)+' '+(i?52:78)+' '+x+' '+y+'" stroke="currentColor" stroke-width="'+(i===4?17:20)+'" stroke-linecap="round" fill="none"/><text x="'+x+'" y="'+(y+5)+'" '+(left?'transform="translate('+2*x+' 0) scale(-1 1)"':'')+' text-anchor="middle" font-size="14" font-weight="700">'+(i+1)+'</text></g>').join('')+'</g></svg>'
}
