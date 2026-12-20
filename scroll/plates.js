// Original explanatory plates. Flat water, tissue and blood use distinct hues throughout.
const ink="#eee9d8",line="#b1c5b9",water="#79d5d1",blood="#ffab97",oxygen="#f6ce7f";
function label(x,y,text,anchor="start",size=17) {
  return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+ink+'" font-family="system-ui,sans-serif" font-size="'+size+'">'+text+'</text>';
}
function stroke(d,color=line,width=1.4,more="") {
  return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+more+'/>';
}
function shape(d,fill,edge="none",weight=1) {
  return '<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+weight+'" stroke-linejoin="round"/>';
}
function ellipse(x,y,rx,ry,fill,more="") {
  return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+more+'/>';
}
function fishPlate() {
  const outline="M65 224 Q76 211 112 199 Q185 154 282 154 C415 150 490 202 572 206 Q589 206 599 198 L667 159 Q662 193 646 216 Q655 237 665 264 L598 228 C547 214 477 243 392 267 Q261 306 148 265 Q121 255 104 243 Q81 242 68 232 Z";
  const fins=[
    ["M269 161 Q286 146 311 114 L322 128 Q320 147 351 161",[[282,158,310,125],[291,158,316,130],[300,157,319,137],[310,157,323,146]]],
    ["M488 190 Q508 159 525 168 Q526 184 535 198",[]],
    ["M305 267 Q317 288 340 307 Q345 285 348 260",[[313,264,337,297],[320,265,338,290],[327,268,340,285]]],
    ["M433 252 Q451 267 483 281 L480 234",[[445,253,477,274],[453,250,477,269],[462,246,478,264]]]
  ];
  let finParts="";
  for(const [path,rays] of fins) {
    finParts+=shape(path,"url(#fin)","#90a49e",.85);
    for(const [x,y,a,b] of rays) finParts+=stroke("M"+x+" "+y+"L"+a+" "+b,"#ccd6cb",.8,'opacity=".56"');
  }
  let flecks="";
  for(let i=0;i<94;i++){
    const x=160+(i*97%414), u=(x-281)/323;
    const y=158+Math.pow(u,2)*46+(i*29%45);
    const w=1.4+(i%6)*.37,h=.9+(i%4)*.39;
    flecks+=shape('M'+(x-w)+' '+y+'q'+w+' '+(-h*1.7)+' '+(w*1.6)+' '+(-h*.4)+'l'+(w*.65)+' '+h+'q'+(-w*1.1)+' '+(h*.48)+' '+(-w*2.25)+' '+(-h*.6),'#263d3c');
  }
  let rays="";
  for(let i=0;i<10;i++){
    rays+=stroke('M585 216 Q619 '+(216-i*2)+' '+(643+i*1.5)+' '+(215-i*5.3),"#bdc9c1",.8,'opacity=".72"');
    rays+=stroke('M585 218 Q620 '+(218+i*2)+' '+(644+i*1.4)+' '+(220+i*4.6),"#566e6c",.9);
  }
  const defs='<defs><linearGradient id="flank" x1=".2" x2=".25" y1="0" y2="1"><stop stop-color="#344e4d"/><stop offset=".22" stop-color="#5f7973"/><stop offset=".42" stop-color="#bbc4ae"/><stop offset=".52" stop-color="#e4dfc8"/><stop offset=".7" stop-color="#a7aba3"/><stop offset=".84" stop-color="#dad7c7"/><stop offset="1" stop-color="#929791"/></linearGradient><linearGradient id="fin" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#d0d1b9"/><stop offset=".4" stop-color="#839a93"/><stop offset="1" stop-color="#344f52"/></linearGradient><radialGradient id="cover" cx=".35" cy=".33" r=".8"><stop stop-color="#ece4c6"/><stop offset=".56" stop-color="#bac3ac"/><stop offset="1" stop-color="#6c827b"/></radialGradient><pattern id="scales" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-5)"><path d="M-1-1Q5 2 0 5M3 3Q9 6 4 9" fill="none" stroke="#4e6662" stroke-width=".65"/><path d="M.2-.5Q4.9 2 1 4" fill="none" stroke="#fff4d5" stroke-width=".55"/></pattern><clipPath id="fish-edge"><path d="'+outline+'"/></clipPath></defs>';
  return defs+finParts+shape(outline,"url(#flank)","#9eafa2",1)
    +'<g clip-path="url(#fish-edge)"><path d="M165 160H601V277H165Z" fill="url(#scales)" opacity=".57"/>'+flecks+rays
    +stroke("M158 230 Q264 214 383 221 T579 216","#d2d4b8",1.8,'opacity=".8"')+'</g>'
    +shape("M146 191 Q167 198 171 216 Q172 234 150 254 Q138 253 129 248 Q149 224 139 200Z","url(#cover)","#596e67",1.1)
    +stroke("M148 195 Q171 219 149 248","#f5ead0",1.4)
    +stroke("M70 227 Q95 230 118 219 Q124 215 130 217","#364c4a",2.3)
    +stroke("M74 232 Q98 234 120 224","#e2ddc7",1)
    +ellipse(107,210,7,6,"#3e514c")+ellipse(107,209.5,5.6,5,"#b39560")+ellipse(107,209.2,3.5,3.7,"#10272a")
    +ellipse(105.6,207.6,1.2,1.1,"#fff7db")+ellipse(88,215,1.8,1.1,"#3c4d47")
    +shape("M167 243 Q186 247 212 269 Q184 270 159 253Z","url(#fin)","#6c8077",.85)
    +stroke("M166 248L202 264m-34 -13 28 12","#d9dbc4",.85);
}
function archPlate(){
  let fans="";
  for(let row=0;row<2;row++) for(let i=0;i<28;i++){
    const t=i/27, x=243-72*Math.sin(t*Math.PI)+27*t+row*6, y=77+238*t+row*7;
    const reach=82+169*Math.sin(t*Math.PI*.96), tx=x+reach, ty=y+16+(1-t)*28-row*15;
    const mid=x+reach*.55, v=3.2+3*Math.sin(Math.PI*t);
    const ribbon='M'+x+' '+y+' Q'+mid+' '+(y-v)+' '+tx+' '+ty+' Q'+(mid+2)+' '+(y+v*1.6)+' '+x+' '+(y+v*1.3)+'Z';
    fans+=shape(ribbon,row?"url(#filament-front)":"url(#filament-back)",row?"#9e544d":"#784645",.55);
    if(row) fans+=stroke('M'+(x+5)+' '+(y+1.6)+' Q'+mid+' '+(y+.7)+' '+(tx-12)+' '+(ty-3),"#f6b59d",.65,'opacity=".72"');
  }
  const path="M244 75 Q109 181 271 326";
  return '<defs><linearGradient id="filament-front" x2="0" y2="1"><stop stop-color="#edb097"/><stop offset=".42" stop-color="#c5776a"/><stop offset="1" stop-color="#894e51"/></linearGradient><linearGradient id="filament-back"><stop stop-color="#6e3f46"/><stop offset=".78" stop-color="#965f60"/><stop offset="1" stop-color="#b67b72"/></linearGradient></defs>'
    +fans+stroke(path,"#633f41",15)+stroke(path,"#c38374",10)+stroke("M239 78 Q112 183 267 323","#e6b09a",3.8)
    +stroke("M198 182 L139 151 H72","#a7bbb0",1)+label(72,140,"Gill arch")
    +stroke("M402 204 L496 148 H610","#a7bbb0",1)+label(497,138,"Filaments");
}
function lamellarPlate(affected){
  let rear="",front="";
  for(let i=0;i<10;i++){
    const x=147+i*45,tip=101+(i%3)*4,drift=11+3*Math.sin(i);
    const leaf='M'+(x-10)+' 266 Q'+(x-1)+' 230 '+(x+drift-5)+' '+(tip+17)+' Q'+(x+drift-3)+' '+(tip-1)+' '+(x+drift+2)+' '+tip+' Q'+(x+drift+14)+' '+(tip+6)+' '+(x+drift+10)+' '+(tip+28)+' Q'+(x+15)+' 221 '+(x+14)+' 267Z';
    rear+=shape('M'+(x-7)+' 276 Q'+(x-3)+' 305 '+(x+8)+' 325 Q'+(x+16)+' 338 '+(x+19)+' 328 Q'+(x+14)+' 295 '+(x+14)+' 274Z','url(#back-lamella)','#985e5e',.85);
    front+=shape(leaf,"url(#plate-face)","#a86e67",.8);
    front+=stroke('M'+(x+drift+1)+' '+(tip+6)+'Q'+(x+drift-3)+' '+(tip+44)+' '+(x-4)+' 253',"#f6c2a4",1.1,'opacity=".78"');
  }
  const defs='<defs><linearGradient id="plate-face" x1="0" y1=".1" x2="1" y2=".3"><stop stop-color="#f0b89d"/><stop offset=".32" stop-color="#d99380"/><stop offset=".7" stop-color="#b16b60"/><stop offset="1" stop-color="#91575a"/></linearGradient><linearGradient id="back-lamella" x2=".65" y2=".9"><stop stop-color="#804c55"/><stop offset=".65" stop-color="#ad7169"/><stop offset="1" stop-color="#d49b83"/></linearGradient><linearGradient id="shaft" x2="0" y2="1"><stop stop-color="#d39679"/><stop offset=".36" stop-color="#b97a66"/><stop offset=".65" stop-color="#8b5557"/><stop offset="1" stop-color="#613b43"/></linearGradient><linearGradient id="fusion" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#edb49a"/><stop offset=".34" stop-color="#d99279"/><stop offset="1" stop-color="#a56259"/></linearGradient></defs>';
  let bridges="";
  if(affected){
    bridges=shape("M228 263 Q238 236 242 212 Q247 198 259 209 Q272 217 280 194 Q291 168 306 181 Q316 198 327 174 Q343 147 356 166 Q371 192 382 177 Q400 162 410 182 Q418 201 426 217 L431 265Z","url(#fusion)","#ae7465",1);
    bridges+=stroke("M237 236Q244 200 253 207M284 188Q295 171 306 183M329 169Q343 153 354 168","#f0c1a6",1.5,'opacity=".7"');
  }
  let callout="";
  if(affected){
    callout=stroke("M351 192 L450 70 H609")+label(446,58,"Fused lamellae");
  }else{
    callout=stroke("M385 136 L452 71 H627")+label(450,59,"Secondary lamellae");
  }
  return defs+rear+front+bridges+shape("M100 259 Q318 246 614 262 Q639 268 605 276 Q329 263 109 280 Q88 275 100 259Z","url(#shaft)","#b67e70",1.2)+callout;
}
export function plateFor(view,instance=0,comparison=false) {
  const description={
    fish:"Lateral profile of a silver Atlantic salmon with an opercular cover and adipose fin.",
    arches:"Gill arch bearing two rows of filaments, drawn as an isolated structure.",
    healthy:"Repeated plates rise from a gill filament, leaving spaces between adjacent lamellae.",
    affected:"Focal epithelial thickening bridges adjacent lamellae near the filament.",
    exchange:"In this schematic section, water passes between lamellae and blood flows within the tissue."
  }[view];
  // Keep the same direction of flow and the same shapes when graphics are
  // unavailable. The static section retains one representative tracer phase.
  const scene=view==="fish"?fishPlate():view==="arches"?archPlate():view==="exchange"?
    '<g transform="translate(-41 65) scale(.66)">'+lamellarPlate(false)+'</g>'
      +exchangeSection(false).replace('width="100%" height="100%"','x="396" y="68" width="306" height="250"')
      :lamellarPlate(view==="affected");
  const scoped=scene.replace(/id="([\w-]+)"/g,'id="$1-'+instance+'"').replace(/url\(#([\w-]+)\)/g,'url(#$1-'+instance+')');
  const shift=comparison?67:0;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" role="img" aria-label="'+description+'" width="100%" height="100%"><g transform="translate('+shift+' 0)">'+scoped+'</g></svg>';
  return {svg,description,shift};
}
export const plateAnchors={
  fish:{operculum:[151,223]},arches:{arch:[208,261],filament:[384,149]},
  healthy:{lamella:[386,197]},affected:{"affected-tissue":[349,208]},exchange:{oxygen:[232,172]}
};
// This cutaway has its own projection. Distances and travelling marks are
// illustrative. The opposing directions and oval nucleated cells follow A05/A03.
export function exchangeSection(compact) {
  const w=compact?360:278, h=compact?86:226;
  const a=compact?75:18, b=w-14, y=compact?19:61, z=compact?66:153;
  const gap=compact?16:31, mid=(y+z)/2, x=a+(b-a)*.57;
  const cellW=compact?7.5:10, cellH=compact?4.6:6.2;
  const title=compact
    ?label(a-13,y+5,"Water","end",15)+label(a-13,z+5,"Blood","end",15)
    :label(a,16,"Water between plates","start",16)+label(a,209,"Blood inside a plate","start",16);
  const tracer=(start,end,phase,c,rx,ry,border=c)=>{
    const point=start.map((v,i)=>v+((phase+.35)%1)*(end[i]-v));
    return `<ellipse cx="${point[0]}" cy="${point[1]}" data-start="${start}" data-end="${end}" data-phase="${phase}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${border}" stroke-width=".65"/>`;
  };
  const redCell=(phase,offset)=>{
    const s=[b-cellW,z+offset], e=[a+cellW,z+offset];
    return tracer(s,e,phase,"url(#cell-halo)",cellW,cellH,"#fdb9a7")
      +tracer(s,e,phase,"#762d45",cellW*.42,cellH*.46,"#ca656b");
  };
  const passage=(centre,paint,edge)=>
    shape(`M${a-4} ${centre-gap}q${(b-a)*.29} -3 ${(b-a)*.56} 0T${b+4} ${centre-gap}v${2*gap}q${-(b-a)*.35} 3 ${-(b-a)*.58} 0T${a-4} ${centre+gap}Z`,paint,edge,.7);
  const arrow=(start,end,level,c)=>{
    const dir=Math.sign(end-start);
    return stroke(`M${start} ${level}H${end}m${-7*dir} -4l${7*dir} 4 ${-7*dir} 4`,c,1.5);
  };
  const ripples=Array.from({length:5},(_,i)=>stroke(
    `M${a+3} ${y+gap*(i-2)*.34}q35 -4 63 0t60 0t54 0T${b-3} ${y+gap*(i-2)*.34}`,
    water,.75,'opacity=".20"')).join("");
  const lining=Array.from({length:9},(_,i)=>{
    const centre=a+(b-a)*(i+.5)/9;
    return ellipse(centre,mid+Math.cos(i*1.3)*1.5,5,compact?1.7:2.9,"#7b4752",'opacity=".68"');
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${w} ${h}" role="img"
    aria-label="Schematic of oxygen crossing the thin lining between water and blood. Water flows to the right. Blood carrying oval red cells flows to the left.">
    <defs>
      <linearGradient id="water-section" x2="0" y2="1">
        <stop stop-color="#123e50"/><stop offset=".5" stop-color="#1e646f"/><stop offset="1" stop-color="#123744"/>
      </linearGradient>
      <linearGradient id="blood-section" x2="0" y2="1">
        <stop stop-color="#512636"/><stop offset=".5" stop-color="#873c4b"/><stop offset="1" stop-color="#452534"/>
      </linearGradient>
      <linearGradient id="lining-section" x2="0" y2="1">
        <stop stop-color="#f4b09f"/><stop offset=".5" stop-color="#cf887f"/><stop offset="1" stop-color="#87424e"/>
      </linearGradient>
      <radialGradient id="cell-halo" cx=".36" cy=".24" r=".8">
        <stop stop-color="#ffd1b8"/><stop offset=".47" stop-color="#ff917d"/><stop offset="1" stop-color="#ac4552"/>
      </radialGradient>
    </defs>
    ${title}
    ${passage(y,"url(#water-section)","#579495")}${ripples}
    ${passage(z,"url(#blood-section)","#aa6868")}
    <g transform="translate(0 ${mid}) scale(1 .39) translate(0 ${-mid})">${passage(mid,"url(#lining-section)","#fac7b8")}</g>
    ${lining}
    ${tracer([a,y-2],[b,y-2],.04,water,3.4,2)}
    ${tracer([a,y+4],[b,y+4],.58,"#baf4e7",2.8,1.6)}
    ${redCell(.16,2)}${redCell(.43,-4)}${redCell(.76,1)}
    <g class="flow-arrows">
      ${arrow(a+6,b-4,y-gap*.57,water)}
      ${arrow(b-4,a+6,z+gap*.6,blood)}
      ${stroke('M'+x+' '+(y+1)+'V'+(z-2)+'m-4 -6l4 6 4 -6',oxygen,1.7)}
    </g>
    <rect x="${x+6}" y="${mid-10}" width="28" height="19" rx="2" fill="#112833"/>
    ${label(x+10,mid+4,"O₂","start",15)}
    ${tracer([x,y],[x,z],.32,oxygen,3.8,3.8,"#724923")}
  </svg>`;
}
