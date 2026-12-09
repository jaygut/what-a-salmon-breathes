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
function lamellarPlate(affected,exchange){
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
  if(exchange){
    callout=stroke("M295 231 Q301 204 302 157",blood,3)
      +stroke("M324 190H302m5 -4 -5 4 5 4",oxygen,2)+label(326,184,"O₂")
      +stroke("M300 152 L240 63 H106",blood,1)+label(106,53,"Blood in tissue")
      +stroke("M324 145 L400 64 H563",water,1)+label(404,53,"Water in gap");
  }else if(affected){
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
  const scene=view==="fish"?fishPlate():view==="arches"?archPlate():lamellarPlate(view==="affected",view==="exchange");
  const scoped=scene.replace(/id="([\w-]+)"/g,'id="$1-'+instance+'"').replace(/url\(#([\w-]+)\)/g,'url(#$1-'+instance+')');
  const shift=comparison?67:0;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" role="img" aria-label="'+description+'" width="100%" height="100%"><g transform="translate('+shift+' 0)">'+scoped+'</g></svg>';
  return {svg,description,shift};
}
export const plateAnchors={
  fish:{operculum:[151,223]},arches:{arch:[208,261],filament:[384,149]},
  healthy:{lamella:[386,197]},affected:{"affected-tissue":[349,208]},exchange:{oxygen:[323,190]}
};
export function exchangeSection(compact) {
  const width=compact?440:270,height=compact?88:175;
  const left=compact?103:32,right=width-(compact?27:24),top=compact?21:57,bottom=compact?64:122;
  const mid=(top+bottom)/2, x=left+(right-left)*.57, thickness=compact?12:17;
  const field=(y,c,edge)=>shape('M'+(left-7)+' '+(y-thickness)+' Q'+x+' '+(y-thickness-4)+' '+(right+5)+' '+(y-thickness+1)+'V'+(y+thickness)+' Q'+x+' '+(y+thickness-3)+' '+(left-7)+' '+(y+thickness)+'Z',c,edge,.8);
  const arrow=(a,b,y,c)=>stroke('M'+a+' '+y+'H'+b+'m'+(a<b?-6:6)+' -3.8l'+(a<b?6:-6)+' 3.8 '+(a<b?-6:6)+' 3.8',c,1.6);
  const tracer=(a,b,phase,color,rx,ry)=>'<ellipse data-start="'+a+'" data-end="'+b+'" data-phase="'+phase+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" stroke="#15292b" stroke-width=".8"/>';
  const redCell=phase=>{
    const a=[right,bottom],b=[left,bottom];
    return tracer(a,b,phase,blood,6.3,3.4)+tracer(a,b,phase,"#743c4b",2.6,1.45);
  };
  const text=compact?label(left-17,top+5,"Water","end",17)+label(left-17,bottom+5,"Blood","end",17)
    :label(left-2,26,"Water between plates","start",16)+label(left-2,159,"Blood inside plate","start",16);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="100%" height="100%" role="img" aria-label="Schematic lamellar section. Water and blood flow on opposite sides of the lining. Dissolved oxygen crosses it into blood. Illustrated red cells are flattened ovals with a central nucleus.">'
    +field(top,"#103b40","#3c7275")+field(bottom,"#543138","#975f60")
    +stroke('M'+(left-6)+' '+mid+'Q'+x+' '+(mid-4)+' '+(right+5)+' '+mid,"#c8977d",3.4)
    +arrow(left,right,top,water)+arrow(right,left,bottom,blood)
    +stroke('M'+x+' '+(top+3)+'V'+(bottom-3)+'m-4 -6l4 6 4 -6',oxygen,2)
    +'<rect x="'+(x+8)+'" y="'+(mid-11)+'" width="27" height="19" rx="3" fill="#13292b"/>'
    +label(x+9,mid+4,"O₂","start",15)+text
    +tracer([left,top],[right,top],.04,water,3.2,3.2)+tracer([left,top],[right,top],.55,water,3.2,3.2)
    +redCell(.18)+redCell(.69)
    +tracer([x,top+3],[x,bottom-3],.34,oxygen,3.3,3.3)+'</svg>';
}
