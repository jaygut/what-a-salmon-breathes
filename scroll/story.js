import { Viewer, sectionPair } from "./viewer.js?v=2-73033a66";
import { inspectionPanel } from "./inspection.js?v=2-05028d6b";
import { enhanceRoute, renderKinds, enhanceLedger } from "./journey.js?v=2-05028d6b";


const get = (id) => document.getElementById(id);
const make = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const clock = (seconds) => {
  const total = Math.floor(Math.max(0, seconds));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
};
const baseInspection={yaw_deg:[-180,180],pitch_deg:[-75,75],zoom:[.65,2.8],home:{yaw_deg:0,pitch_deg:0,zoom:1}};
const standardCamera={rotation:0,elevation:0,magnification:1,inspect:false,raking:false};
const heroCamera={...standardCamera};
const sceneIndex=new Map();
let modelURL="shared/salmon.glb", heroPanel, studyPanel, setRouteLevel=()=>{};
function registerScenes(contract) {
  const authored=new Map((contract?.version===1 && Array.isArray(contract.scenes) ? contract.scenes : []).map(scene=>[scene.beat_id,scene]));
  if(contract?.model) modelURL=contract.model;
  for(const beat of story.beats) {
    const section=get(beat.id), scene=authored.get(beat.id);
    if(scene && Array.isArray(scene.controls) && Array.isArray(scene.nodes)) {
      sceneIndex.set(beat.id,scene);
    } else {
      const mode=section.dataset.mode;
      const controls=mode==="habitat"?["inspect-habitat"]:mode==="locator"?["map-zoom","inspect-record","inspect-count","hotspots"]:["orbit","zoom","reset","hotspots",...(mode==="comparison"?["compare"]:[])];
      sceneIndex.set(beat.id,{beat_id:beat.id,mode,title:beat.title,scale:section.querySelector(".overline").textContent,caption:section.querySelector(".secondary").textContent,evidence_label:"Chapter evidence",evidence_note:section.querySelector("h2 + p").textContent,controls,nodes:[],inspection:baseInspection});
    }
  }
  document.body.dataset.exploration=authored.size ? "manifest" : "chapter-fallback";
}
const sceneFor=id=>sceneIndex.get(id);
const titles = {
  A01:"Structure of fish gills", D01:"Scottish Government · Amoebic gill disease", D02:"Gill lesions in Atlantic salmon", P01:"Energetics and hypoxia tolerance in smolts",
  E01:"British Columbia farm audit observations", I01:"Fish Health Inspectorate · Case 2022-0418", G01:"Scotland’s Aquaculture · Public map",
  G02:"Copernicus Marine · Northwest shelf reanalysis", W01:"Welfare Footprint Framework", W02:"Welfare Footprint · Salmon research",
  S01:"Longitudinal research on Scottish gill disorders", L01:"NOAA Fisheries · Atlantic salmon"
};
const sections = [...document.querySelectorAll(".chapter")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 760px)");
const state = {time:0, beatId:"river", hotspotId:null, comparison:"reference", ...standardCamera, reducedMotion:reduced.matches};
let story, sources, viewer, heroViewer, splitViewer, frame, previousTick, playing=false, lastRender=-1, navQuiet=0, hasScrollIntent=false;
const beatFor = (time) => story.beats.find(beat => time < beat.end_s) || story.beats.at(-1);
const beatById = (id) => story.beats.find(beat => beat.id === id);
let readerPosition=null;
const spotById = (id) => story.hotspots.find(spot => spot.id === id);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const jump = get("chapter-select") || document.createElement("select");
const safeURL = (url) => { try { return new URL(url).protocol === "https:"; } catch { return false; } };
async function getJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path + " returned " + res.status);
  return res.json();
}
// An illustrative light field supplies depth behind the animal. It redraws only on resize.
function drawOpenWater() {
  const canvas=document.querySelector(".water-light");
  if (!canvas) return;
  const ctx=canvas.getContext("2d");
  if (!ctx) return;
  function paint() {
    const {width,height}=canvas.getBoundingClientRect();
    if (!width || !height) return;
    const density=Math.min(devicePixelRatio || 1,1.4);
    canvas.width=Math.round(width*density);
    canvas.height=Math.round(height*density);
    ctx.setTransform(density,0,0,density,0,0);
    let seed=389162;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,width,height);
    ctx.clip();
    for(let i=0;i<22;i++) {
      const x=width*(.46+random()*.66), beamWidth=width*(.007+random()*.025);
      const distance=height*(.3+random()*.66);
      const slant=-distance*(.24+random()*.17);
      ctx.save();
      ctx.transform(1,0,slant/distance,1,x,-height*.04);
      const shaft=ctx.createLinearGradient(-beamWidth,0,beamWidth,0);
      shaft.addColorStop(0,"rgba(162,215,209,0)");
      shaft.addColorStop(.48,"rgba(171,223,208,"+(.014+random()*.029)+")");
      shaft.addColorStop(1,"rgba(162,215,209,0)");
      ctx.fillStyle=shaft;
      ctx.fillRect(-beamWidth,0,beamWidth*2,distance);
      ctx.restore();
    }
    // Short, broken ribbons of light at the water surface. Seeded once for
    // consistent art direction across repaints and reduced-motion viewing.
    ctx.save();
    ctx.translate(width*.69,0);
    ctx.scale(width/1280,height/620);
    for(let j=0;j<156;j++){
      const x=random()*800-388, y=Math.pow(random(),2)*60;
      const length=12+random()*120;
      const alpha=.14*Math.pow(1-y/61,2)*Math.max(0,1-Math.abs(x)/415);
      const ribbon=ctx.createLinearGradient(x,y,x+length,y);
      ribbon.addColorStop(0,"rgba(160,228,230,0)");
      ribbon.addColorStop(.47,"rgba(160,228,230,"+alpha+")");
      ribbon.addColorStop(1,"rgba(160,228,230,0)");
      ctx.strokeStyle=ribbon;
      ctx.lineWidth=.4+random()*1.3;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+length*.25,y-3,x+length*.52,y+5,x+length,y-1);ctx.stroke();
    }
    ctx.restore();
    // Attenuate the shafts with depth before adding very sparse suspended particles.
    ctx.globalCompositeOperation="destination-out";
    const depth=ctx.createLinearGradient(0,0,0,height*.92);
    depth.addColorStop(0,"rgba(0,0,0,.01)");depth.addColorStop(.43,"rgba(0,0,0,.48)");depth.addColorStop(1,"black");
    ctx.fillStyle=depth;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation="source-over";
    for(let i=0;i<Math.min(220,width*height/5300);i++) {
      const x=width*(.18+random()*.9), y=random()*height;
      const radius=.3+random()*.95, alpha=.06+random()*.23;
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle="rgba(177,214,202,"+alpha+")";ctx.fill();
    }
    for(let i=0;i<19;i++) {
      const x=width*(.42+random()*.6),y=height*(.09+random()*.76),radius=2+random()*5;
      const bloom=ctx.createRadialGradient(x,y,0,x,y,radius);
      bloom.addColorStop(0,"rgba(185,239,233,.08)");
      bloom.addColorStop(1,"rgba(185,239,233,0)");
      ctx.fillStyle=bloom;ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
    ctx.restore();
  }
  new ResizeObserver(paint).observe(canvas);
}
drawOpenWater();

// Each stop is a view on the same story clock. Preserve direct seeking and backwards
// traversal even when the reader chooses still views or loses graphics mid-sequence.
const stops=[
  [0,20,"The mouth","Water enters through the mouth."],
  [3,25.2,"Gill cover","Look behind the eye. The cover lifts as water leaves."],
  [6,31,"Gill arch","One arch carries two rows of filaments."],
  [8.5,36,"Filament","A single filament carries rows of thin plates."],
  [11,43,"Lamellae","Water passes through the gaps between plates."],
  [13.5,49,"Exchange","Oxygen crosses the lining into blood flowing the other way."],
  [16,52,"Focal fusion","Slide across the bridge of tissue. The two views share one scale."],
  [18,54,"Published sections","Compare the gaps in C with the fused areas in D. The scale bars differ."]
];
const guide={active:false, running:false, time:0, frame:0, index:-1};
const stopAt=t=>Math.max(0,stops.findLastIndex(([at])=>at<=t+.0001));
const stopTime=id=>({operculum:25.2,arch:31,filament:36,lamella:43})[id];
const histology=document.querySelector(".histology");
const instrument=document.querySelector(".instrument");
function runGuide(run) {
  cancelAnimationFrame(guide.frame);
  guide.running=run && !reduced.matches;
  get("tour-toggle").hidden=reduced.matches;
  get("tour-toggle").textContent=guide.running?"Pause":guide.time>=18?"Replay":"Play";
  if (!guide.running) return;
  const start=performance.now()-guide.time*1000;
  function advance(now) {
    if(!guide.active || !guide.running)return;
    moveGuide(Math.min((now-start)/1000,18));
    if(guide.time>=18)runGuide(false);
    else guide.frame=requestAnimationFrame(advance);
  }
  guide.frame=requestAnimationFrame(advance);
}
function leaveGuide() {
  if(!guide.active)return;
  runGuide(false);
  guide.active=false;
  get("tour").hidden=true;get("tour-cut").hidden=true;
  delete instrument.dataset.guide;
  get("figure-caption").textContent=sceneFor(state.beatId).caption;
}
function moveGuide(t,first=false) {
  const time=clamp(t,0,18), segment=stopAt(time);
  const [at,start]=stops[segment], [end,finish]=stops[segment+1]||[19,start];
  guide.time=time;
  const progress=(time-at)/(end-at);
  // Interpolate authored time, with a brief easing at the stops. Reduced motion
  // always holds the nearest preceding stop, with no automatic camera travel.
  const seconds=start+(finish-start)*(reduced.matches?0:progress*progress*(3-2*progress));
  // A cut to a new preparation can precede its inspection stop. Match the
  // caption to the visible structure throughout the transition.
  const index=seconds>=54?7:seconds>=52?6:seconds>=46?5:seconds>=39?4:
    seconds>=35?3:seconds>=28?2:seconds>=23?1:0;
  const changed=first || guide.index!==index;
  const [,,title,caption]=stops[index];
  guide.index=index;
  if(changed && index===stops.length-1)histology.open=true;
  else if(changed && guide.openedHere)histology.open=false;
  seek(seconds,true,first);
  get("tour-back").setAttribute("aria-disabled",String(time===0));
  get("tour-scrub").value=time;
  get("tour-time").textContent=clock(time)+" / 0:18";
  get("tour-scrub").setAttribute("aria-valuetext",title+" · "+clock(time)+" of 18 seconds");
  if(!guide.running)get("tour-toggle").textContent=time>=18?"Replay":"Play";
  if(changed){
    get("tour-readout").textContent=(index+1)+" / "+stops.length+"   "+title;
    get("figure-caption").textContent=caption;
    get("tour-next").setAttribute("aria-disabled",String(index===stops.length-1));
    if(index===stops.length-1) {
      navQuiet=performance.now()+350;
      const top=scrollY+histology.getBoundingClientRect().top;
      const gap=mobile.matches?document.querySelector(".figure-column").offsetHeight+12:innerHeight*.18;
      scrollTo({top:Math.max(0,top-gap),behavior:"instant"});
    }
  }
}
function beginGuide() {
  if(!guide.active)guide.openedHere=!histology.open;
  setPlay(false);
  releaseSpot();
  studyPanel.reset();
  setDivider(50);
  guide.active=true;
  instrument.dataset.arrows="on";
  get("flow-toggle").setAttribute("aria-pressed","true");
  get("tour").hidden=false;
  instrument.dataset.guide="active";
  moveGuide(0,true);
  runGuide(true);
  (reduced.matches?get("tour-next"):get("tour-toggle")).focus({preventScroll:true});
}
function installGuide() {
  function label() {get("tour-length").textContent=reduced.matches?"8 stops":"18 s";}
  label();
  reduced.addEventListener("change",()=>{
    label();
    if(guide.active){runGuide(false);moveGuide(guide.time);}
  });
  get("follow-water").addEventListener("click",e=>{e.preventDefault();beginGuide();});
  get("tour-start").addEventListener("click",beginGuide);
  get("tour-repeat").addEventListener("click",beginGuide);
  get("tour-toggle").addEventListener("click",()=>{
    if(guide.time>=18)beginGuide();
    else runGuide(!guide.running);
  });
  for(const [id,dir] of [["tour-back",-1],["tour-next",1]])get(id).addEventListener("click",()=>{
    runGuide(false);
    const index=guide.index+dir;
    moveGuide(stops[clamp(index,0,stops.length-1)][0]);
  });
  get("tour-scrub").addEventListener("input",e=>{runGuide(false);moveGuide(Number(e.target.value));});
  function close() {
    leaveGuide();
    showSection(beatFor(state.time));
    get("play").focus({preventScroll:true});
  }
  get("tour-close").addEventListener("click",close);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && guide.active && !document.querySelector("dialog[open]"))close();
  });
  get("peek").addEventListener("click",()=>{
    const shown=get("specimen").dataset.cutaway==="open";
    leaveGuide();setPlay(false);
    if(state.inspect)studyPanel.reset();
    state.cutaway=shown?0:1;
    updateModel();
    syncCutaway();
  });
  get("flow-toggle").addEventListener("click",e=>{
    const enabled=e.currentTarget.getAttribute("aria-pressed")!=="true";
    instrument.dataset.arrows=enabled?"on":"off";
    e.currentTarget.setAttribute("aria-pressed",String(enabled));
  });
}
function syncCutaway(){
  const surface=get("specimen"), control=get("peek");
  const active=surface.dataset.cutaway==="open";
  control.setAttribute("aria-pressed",String(active));
  control.textContent=active?"Show cover":"Cutaway";
  control.hidden=state.beatId!=="breath" || state.time<23 || state.time>=28 ||
    (surface.dataset.renderer==="webgl"&&!surface.dataset.archReady);
}
function updateModel() {
  const scene=sceneFor(state.beatId);
  if(!scene)return;
  const split=scene.controls.includes("compare") && state.comparison==="split";
  get("compare-layer").hidden=!split; get("split-ui").hidden=!split;
  if (split && !splitViewer) splitViewer=new Viewer(get("compare-layer"),{modelURL});
  if (scene.controls.includes("orbit")) {
    const viewState={...state,inspection:scene.inspection ?? baseInspection};
    viewer?.update(split?{...viewState,comparison:"reference",hotspotId:null}:viewState);
    if (split) splitViewer.update({...viewState,comparison:"affected",hotspotId:null});
  }
}
let splitPosition=50;
function setDivider(value) {
  splitPosition=clamp(value,0,100);
  document.querySelector(".stage").style.setProperty("--split",splitPosition+"%");
  document.querySelector(".split-name.left").hidden=splitPosition<19;
  document.querySelector(".split-name.right").hidden=splitPosition>81;
  const grip=get("split-grip");
  grip.setAttribute("aria-valuenow",String(Math.round(splitPosition)));
  grip.setAttribute("aria-valuetext",Math.round(splitPosition)+" percent of the screen shows the reference illustration");
}
function installDivider() {
  const grip=get("split-grip"), stage=document.querySelector(".stage");
  const move=event=>{
    const rect=stage.getBoundingClientRect();
    setDivider(100*(event.clientX-rect.left)/rect.width);
  };
  grip.addEventListener("pointerdown",event=>{grip.setPointerCapture(event.pointerId);setPlay(false);move(event);});
  grip.addEventListener("pointermove",event=>{if(grip.hasPointerCapture(event.pointerId))move(event);});
  grip.addEventListener("keydown",event=>{
    const step=event.shiftKey?10:2;
    const relative={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step};
    if (event.key in relative || ["Home","End"].includes(event.key)) {
      event.preventDefault();
      setDivider(event.key==="Home"?0:event.key==="End"?100:splitPosition+relative[event.key]);
    }
  });
  setDivider(50);
}
function setPlay(flag) {
  if(guide.active){if(flag)leaveGuide();else runGuide(false);}
  if(flag) studyPanel?.reset();
  playing=flag;
  state.playing=flag; if (viewer) updateModel();
  get("play").setAttribute("aria-pressed",String(flag));
  get("play").setAttribute("aria-label",flag ? "Pause illustrated timeline" : "Play illustrated timeline");
  get("play-text").textContent=flag ? "Pause" : "Play";
  if (frame) cancelAnimationFrame(frame);
  if (flag) { previousTick=performance.now(); lastRender=-1; frame=requestAnimationFrame(tick); }
}
function focusLine() {
  if (mobile.matches && innerHeight > 570) return innerHeight * .69;
  return innerHeight * .45;
}
function showSection(beat) {
  const section=get(beat.id), top=section.getBoundingClientRect().top + scrollY;
  const offset=mobile.matches && innerHeight > 570
    ? document.querySelector(".figure-column").offsetHeight+10
    : innerHeight<=570 ? 0 : Math.min(48,innerHeight*.055);
  navQuiet=performance.now()+180;
  hasScrollIntent=false;
  scrollTo({top:Math.max(0,top-offset),behavior:"instant"});
  readerPosition=scrollY;
}
function hotspotPanel(id) {
  const section=get(state.beatId);
  const panel=section.querySelector(".hotspot-copy");
  section.querySelectorAll(".hotspot-list button").forEach(button => button.setAttribute("aria-pressed",String(button.dataset.hotspot===id)));
  if (!panel) return;
  panel.replaceChildren();
  const spot=spotById(id);
  panel.hidden=!spot;
  if (spot) {
    panel.append(make("strong",spot.label + ". "),document.createTextNode(spot.copy + " "));
    const button=make("button","Sources " + spot.source_ids.join(", "),"inline-source");
    button.type="button";
    button.addEventListener("click",()=>openEvidence(spot.label, spot.copy,spot.source_ids));
    panel.append(button);
  }
}
function releaseSpot() {
  if (!state.hotspotId) return;
  state.hotspotId=null;
  hotspotPanel(null);
}
function jumpToBreath(spot) {
  leaveGuide();
  setPlay(false);
  seek(20,true,true);
  if (spot) selectSpot(spot);
}
function selectSpot(id) {
  const spot=spotById(id);
  if (!spot) return;
  leaveGuide();
  setPlay(false);
  if (spot.beat_id!==state.beatId) seek(beatById(spot.beat_id).start_s,true,true);
  state.hotspotId=id;
  readerPosition=scrollY;
  navQuiet=performance.now()+250;
  if (id==="affected-tissue") { state.comparison="affected"; get("compare").value="affected"; }
  hotspotPanel(id);
  seek(stopTime(id) ?? state.time);
}
function setBeat(beat) {
  // A closed details element defers lazy images until the very last stop.
  if (beat.id==="breath" || beat.id==="lesion") histology.querySelector("img").loading="eager";
  state.beatId=beat.id; state.hotspotId=null; studyPanel?.reset();
  const scene=sceneFor(beat.id);
  state.comparison=scene.controls.includes("compare") ? "split":"reference";
  get("compare").value=state.comparison;
  const {title,scale,caption}=scene;
  document.querySelector(".instrument").dataset.sceneMode=scene.mode;
  get("specimen").dataset.sceneNodes=scene.nodes.join(" ");
  get("plate-title").textContent=title; get("plate-scale").textContent=scale;
  get("figure-caption").textContent=caption;
  jump.value=beat.id;
  const map=scene.mode==="locator", life=scene.mode==="habitat";
  get("coast-map").hidden=!map; get("river-atlas").hidden=!life; get("specimen").hidden=map||life;
  get("rotate-control").hidden=!scene.controls.includes("orbit") || get("specimen").dataset.renderer!=="webgl";
  get("compare-control").hidden=!scene.controls.includes("compare");
  get("scale-route").hidden=beat.id!=="breath";
  get("tour-start").hidden=beat.id!=="breath";
  get("scene-index").querySelectorAll("a").forEach(link=>{
    if(link.hash==="#"+beat.id) link.setAttribute("aria-current","step");
    else link.removeAttribute("aria-current");
  });
  sections.forEach(section => {
    if (section.id===beat.id) section.setAttribute("aria-current","step");
    else section.removeAttribute("aria-current");
    const panel=section.querySelector(".hotspot-copy");
    if (panel) panel.hidden=true;
    section.querySelectorAll(".hotspot-list button").forEach(button=>button.setAttribute("aria-pressed","false"));
  });
}
function seek(seconds,follow=false,force=false) {
  const value=clamp(seconds,0,story.duration_s);
  const beat=beatFor(value);
  const changed=beat.id!==state.beatId;
  if (changed||force) setBeat(beat);
  if(value!==state.time || force)state.cutaway=null;
  state.time=value;
  get("scrub").value=value;
  get("scrub").setAttribute("aria-valuetext",clock(value)+" of "+clock(story.duration_s));
  get("clock").value=clock(value)+" / "+clock(story.duration_s);
  updateModel();
  if (beat.id==="breath") {
    const index=({fish:0,arches:1,healthy:2,exchange:3})[get("specimen").dataset.anatomyView] ?? 0;
    get("scale-route").querySelectorAll("button").forEach((b,i)=>{if(i===index)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
    setRouteLevel(index,true);
  } else setRouteLevel(0,false);
  get("flow-toggle").hidden=!(beat.id==="breath"||beat.id==="capacity") || get("specimen").dataset.anatomyView!=="exchange";
  syncCutaway();
  get("tour-cut").hidden=beat.id!=="lesion" || !guide.active || !get("tissue-study").showModal;
  if(follow&&(changed||force))showSection(beat);
}
function tick(now) {
  if (!playing) return;
  const dt=(now-previousTick)/1000;
  const frequency=reduced.matches ? 230:40;
  if (now-lastRender>=frequency) {
    seek(state.time+dt,true);
    previousTick=now; lastRender=now;
  }
  if (state.time>=story.duration_s) setPlay(false);
  else frame=requestAnimationFrame(tick);
}
function scrollTime() {
  if (!story||playing||guide.active) return;
  // Display and layout work can delay delivery of the scroll event beyond a
  // timeout. Keep the requested instant until the reader actually moves.
  if (!hasScrollIntent && (performance.now()<navQuiet ||
      (readerPosition!==null && Math.abs(scrollY-readerPosition)<2)))return;
  const line=focusLine();
  let section=sections[0];
  for (const entry of sections) if (entry.getBoundingClientRect().top<=line) section=entry;
  // A sticky panel can resize as a new model or note is shown. A browser
  // compensating for that resize must not advance the selected anatomy.
  if (section.id===state.beatId && (state.inspect || (!hasScrollIntent && readerPosition!==null))) {
    hasScrollIntent=false;
    return;
  }
  readerPosition=null;
  const rect=section.getBoundingClientRect(), beat=beatById(section.id);
  const frac=clamp((line-rect.top)/Math.max(1,rect.height),0,.999);
  const seconds=beat.start_s+frac*(beat.end_s-beat.start_s);
  if (Math.abs(state.time-seconds)>.06) {
    releaseSpot();
    seek(seconds);
  }
  hasScrollIntent=false;
}
function openEvidence(title,copy,ids) {
  setPlay(false);
  get("evidence-title").textContent=title;
  get("evidence-copy").textContent=copy;
  const list=get("evidence-sources"); list.replaceChildren();
  for (const id of ids) {
    const source=sources[id], li=make("li");
    li.append(make("span",id,"ref-id"));
    const a=make("a",titles[id]||source.title||id);
    if (safeURL(source.url)) { a.href=source.url; a.target="_blank"; a.rel="noreferrer"; }
    li.append(a,make("small",source.display_claim ?? source.claim));
    list.append(li);
  }
  get("evidence").showModal();
}
// Chapter controls go before the closing bridge so that each chapter still ends on its hand-off.
function place(section,...nodes) {
  const bridge=section.querySelector(":scope > .bridge");
  if(bridge) bridge.before(...nodes); else section.append(...nodes);
}
function buildReading() {
  jump.id="chapter-select"; jump.setAttribute("aria-label","Jump to chapter");
  document.querySelector(".plate-head").append(jump);
  for (const [idx,beat] of story.beats.entries()) {
    const section=get(beat.id);
    jump.add(new Option("Ch. "+(idx+1)+" · "+beat.title,beat.id));
    section.querySelector("h2").textContent=beat.title;
    section.querySelector(".overline").append(make("span","  /  "+clock(beat.start_s)+"–"+clock(beat.end_s),"timecode"));
    const spots=story.hotspots.filter(s=>s.beat_id===beat.id);
    if (spots.length) {
      const group=make("div",undefined,"hotspot-list");
      group.setAttribute("role","group"); group.setAttribute("aria-label","Inspect "+beat.title);
      const panel=make("div",undefined,"hotspot-copy"); panel.hidden=true;
      panel.id=beat.id+"-detail"; panel.setAttribute("aria-live","polite");
      for (const spot of spots) {
        const b=make("button",spot.label); b.type="button"; b.dataset.hotspot=spot.id;
        b.setAttribute("aria-pressed","false"); b.setAttribute("aria-controls",panel.id); group.append(b);
      }
      place(section,group,panel);
    }
    const {evidence_label:kind,evidence_note:copy,evidence_kinds:kinds}=sceneFor(beat.id);
    const b=make("button",kind+" · Sources","evidence-trigger"); b.type="button";
    b.addEventListener("click",()=>openEvidence(kind,copy,beat.source_ids));
    const footer=make("div",undefined,"chapter-evidence");
    if(Array.isArray(kinds) && kinds.length) footer.append(renderKinds(kinds));
    footer.append(b); place(section,footer);
  }
  get("scene-index").addEventListener("click",event=>{
    const link=event.target.closest("a");
    if(!link)return;
    event.preventDefault();leaveGuide();setPlay(false);seek(beatById(link.hash.slice(1)).start_s,true,true);
    const heading=get(link.hash.slice(1)).querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});
  });
  jump.addEventListener("change",()=>{leaveGuide();setPlay(false);seek(beatById(jump.value).start_s,true,true);});
  for (const [id,source] of Object.entries(sources)) {
    const row=make("details",undefined,"source-row"), summary=make("summary");
    row.id="source-"+id;
    summary.append(make("span",id,"ref-id"),document.createTextNode(titles[id]||source.title||source.type));
    const copy=make("p",(source.display_claim ?? source.claim)+" ");
    const link=make("a","Read source ↗");
    if (safeURL(source.url)) {link.href=source.url;link.target="_blank";link.rel="noreferrer";}
    copy.append(link); row.append(summary,copy); get("source-list").append(row);
  }
}
async function start() {
  let contract;
  [story,sources,contract]=await Promise.all([getJSON("../shared/story.json?v=2-05028d6b"),getJSON("../research/sources.json?v=2-05028d6b"),getJSON("../shared/exploration.json?v=2-05028d6b").catch(()=>null)]);
  registerScenes(contract);
  buildReading();
  installDivider();
  const evidence=({title,copy,ids})=>openEvidence(title,copy,ids);
  setRouteLevel=enhanceRoute(get("scale-route"),{onEvidence:evidence});
  enhanceLedger(get("ledger"),{sources,onEvidence:evidence});
  // Keep the reading experience available when a single optional plate fails.
  import("./industry.js?v=2-05028d6b").then(({renderIndustry})=>{
    if(sceneFor("coast").controls.includes("inspect-record")) renderIndustry(get("industry-record"),{sources,onEvidence:({title,copy,ids})=>openEvidence(title,copy,ids)});
  }).catch(()=>{get("industry-record").textContent="The source note below links to the inspection report.";});
  if(sceneFor("coast").controls.includes("inspect-count")) import("./economics.js?v=2-05028d6b").then(({renderCount})=>{
    renderCount(get("count-record"),{onEvidence:evidence,reducedMotion:()=>reduced.matches,onReturn:()=>{
      leaveGuide();setPlay(false);seek(beatById("decision").start_s,true,true);
      const heading=get("decision").querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});
    }});
  }).catch(()=>{get("count-record").textContent="The inspection record counts 42,073 fish lost across weeks 33 and 34 of 2022. It gives no monetary value and no oxygen readings from the pens.";});
  import("./atlas.js?v=2-05028d6b").then(async({renderAtlas})=>{
    renderAtlas(get("coast-map"),"coast");
    const credit=get("coast-map").querySelector(".wa-map-credit");
    if (credit) get("coast").querySelector(".secondary").after(credit);
    renderAtlas(get("river-atlas"),"river");
    try {
      const {renderLenses}=await import("./lenses.js?v=2-05028d6b");
      renderLenses({habitat:get("river-atlas"),habitatControls:get("river-lens"),physiology:get("capacity-lens"),welfare:get("decision-lens"),onEvidence:({title,copy,ids})=>openEvidence(title,copy,ids)});
    } catch { /* Core chapters, map and chapter evidence remain available. */ }
  }).catch(()=>{
    get("coast-map").textContent="Stulaigh is a marine site near South Uist, in Scotland’s Outer Hebrides. See the site entry and geography references in this chapter.";
    get("river-atlas").textContent="Sea-run Atlantic salmon hatch in rivers, grow at sea and return to rivers to spawn.";
  });
  const updateHero=()=>heroViewer?.update({beatId:"hero",time:0,hotspotId:null,comparison:"reference",...heroCamera,inspection:sceneFor("breath").inspection ?? baseInspection,reducedMotion:reduced.matches,playing:false});
  heroPanel=inspectionPanel(get("hero-orbit"),{prefix:"hero",surface:get("hero-specimen"),camera:heroCamera,defaults:()=>sceneFor("breath").inspection ?? baseInspection,onChange:updateHero});
  heroPanel.reset();
  heroViewer=new Viewer(get("hero-specimen"),{modelURL,onSelect:id=>jumpToBreath(id),onInspect:patch=>heroPanel.setManual(patch)});
  get("hero-specimen").addEventListener("viewermode",()=>{get("hero-orbit").hidden=get("hero-specimen").dataset.renderer!=="webgl";});
  updateHero();
  installGuide();
  get("scale-route").addEventListener("click",e=>{
    const button=e.target.closest("button[data-seek]");
    if(!button)return;
    leaveGuide(); setPlay(false); studyPanel.reset(); releaseSpot(); readerPosition=scrollY; seek(Number(button.dataset.seek),false);
  });
  function adjustInspection() {
    setPlay(false);
    if(mobile.matches && innerHeight>570 && readerPosition!==null) {
      const section=get(state.beatId);
      const visibleTop=document.querySelector(".figure-column").offsetHeight;
      const top=section.getBoundingClientRect().top;
      if(top<visibleTop && top>visibleTop-160)showSection(beatFor(state.time));
    }
  }
  studyPanel=inspectionPanel(get("rotate-control"),{prefix:"study",surface:get("specimen"),camera:state,defaults:()=>sceneFor(state.beatId).inspection ?? baseInspection,onChange:adjustInspection});
  viewer=new Viewer(get("specimen"),{modelURL,onSelect:selectSpot,onInspect:patch=>studyPanel.setManual(patch)});
  new MutationObserver(syncCutaway).observe(get("specimen"),{attributes:true,attributeFilter:["data-cutaway","data-arch-ready","data-renderer"]});
  get("specimen").addEventListener("viewermode",()=>{
    get("rotate-control").hidden=!sceneFor(state.beatId).controls.includes("orbit") || get("specimen").dataset.renderer!=="webgl";
  });
  get("scrub").max=story.duration_s;
  document.querySelector(".controls").hidden=false;
  seek(0,false,true);
  get("play").addEventListener("click",()=>{
    if (!playing) { releaseSpot(); if(state.time>=story.duration_s-.1) seek(0,true,true);else showSection(beatFor(state.time)); }
    setPlay(!playing);
  });
  get("scrub").addEventListener("input",()=>{leaveGuide();setPlay(false);readerPosition=scrollY;studyPanel.reset();releaseSpot();seek(Number(get("scrub").value),true);});
  get("compare").addEventListener("change",()=>{
    setPlay(false); state.comparison=get("compare").value;
    state.hotspotId=state.comparison==="affected"?"affected-tissue":null;
    hotspotPanel(state.hotspotId);updateModel();
  });
  document.addEventListener("click",(event)=>{
    const spot=event.target.closest("[data-hotspot]");
    if (spot && !get("specimen").contains(spot) && !get("hero-specimen").contains(spot)) selectSpot(spot.dataset.hotspot);
  });
  reduced.addEventListener("change",()=>{state.reducedMotion=reduced.matches;updateModel();updateHero();});
  let pending=false;
  addEventListener("scroll",()=>{if (!pending) {pending=true;requestAnimationFrame(()=>{pending=false;scrollTime();});}},{passive:true});
  addEventListener("pointerdown",event=>{
    if(event.clientX>=document.documentElement.clientWidth-2)hasScrollIntent=true;
  },{passive:true});
  for (const name of ["wheel","touchmove"]) addEventListener(name,event=>{
    if (event.defaultPrevented||event.ctrlKey||event.metaKey||event.touches?.length>1) return;
    if(event.target.closest?.("dialog") || (name==="touchmove" && event.target.closest?.("button,input,[data-inspect=true]")))return;
    leaveGuide();
    hasScrollIntent=true;
    if(playing)setPlay(false);
  },{passive:true});
  document.addEventListener("keydown",event=>{
    if(!event.defaultPrevented && ["PageDown","PageUp","Home","End","ArrowDown","ArrowUp"," "].includes(event.key) && !event.target.closest("select,input,button,dialog")) {
      leaveGuide();hasScrollIntent=true;
      if(playing)setPlay(false);
    }
  });

  document.addEventListener("visibilitychange",()=>{if(document.hidden){setPlay(false);runGuide(false);}});
  get("open-photo").addEventListener("click",event=>{
    const dialog=get("photo-reference");
    if(typeof dialog.showModal!=="function") return;
    event.preventDefault();
    setPlay(false);
    for(const img of dialog.querySelectorAll("img[data-src]")){
      if(!img.hasAttribute("src")) img.src=img.dataset.src;
    }
    dialog.showModal();
  });
  if(typeof get("tissue-study").showModal==="function") {
    const inspect=get("inspect-sections");
    inspect.hidden=false;
    const compareCuts=()=>{
      setPlay(false);
      for(const img of get("tissue-study").querySelectorAll("img[data-src]")) {
        if(!img.hasAttribute("src"))img.src=img.dataset.src;
      }
      runGuide(false);
      get("tissue-study").showModal();
      get("tissue-study").scrollTop=0;
      if(!get("cut-depth").dataset.ready)installSection();
    };
    inspect.addEventListener("click",compareCuts);
    get("tour-cut").addEventListener("click",compareCuts);
  }
  document.querySelectorAll("dialog .close").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
  get("film").addEventListener("close",()=>get("movie").pause());
  function followHash() {
    const beat=beatById(location.hash.slice(1));
    leaveGuide();setPlay(false);
    if(beat)seek(beat.start_s,true,true);
  }
  addEventListener("hashchange",followHash);
  if(location.hash)followHash();
  else if(scrollY>0)scrollTime();
}
const selectedMedia = {
  path:get("open-film").getAttribute("href"),
  captions:"../film/outputs/master/captions.vtt?v=2-05028d6b",
  transcript:get("film-transcript").getAttribute("href"),
  title:"What a Salmon Breathes"
};
const movie=get("movie"), captionElement=get("film-captions"), mobilePlayer=get("mobile-player");
function syncReadableCaption() {
  if(mobilePlayer.hidden)return;
  const active=Array.from(captionElement.track.activeCues || []);
  get("readable-caption").textContent=active.map(cue=>cue.getCueAsHTML?.().textContent ?? cue.text).join(" ");
}
function syncPlayerSize() {
  mobilePlayer.hidden=!mobile.matches;
  if(mobile.matches && get("film").open && captionElement.track.mode==="disabled") captionElement.track.mode="hidden";
  else if (!mobile.matches && captionElement.track.mode==="hidden") captionElement.track.mode="disabled";
  syncReadableCaption();
}
for(const event of ["timeupdate","seeked","pause","loadeddata"]) movie.addEventListener(event,syncReadableCaption);
captionElement.addEventListener("load",syncReadableCaption);
captionElement.track.addEventListener("cuechange",syncReadableCaption);
mobile.addEventListener("change",syncPlayerSize);
get("film-fullscreen").addEventListener("click",async()=>{
  try {
    if (typeof movie.webkitEnterFullscreen==="function") movie.webkitEnterFullscreen();
    else if (movie.requestFullscreen) await movie.requestFullscreen();
    else get("film-direct").focus();
  } catch { get("film-direct").focus(); }
});
get("open-film").addEventListener("click",event=>{
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !get("film").showModal) return;
  event.preventDefault();
  setPlay(false);
  if(movie.getAttribute("src")!==selectedMedia.path) {
    get("film-captions").src=selectedMedia.captions;
    movie.src=selectedMedia.path;
  }
  get("film-title").textContent=selectedMedia.title;
  get("film-direct").href=selectedMedia.path;
  get("film-transcript").href=selectedMedia.transcript;
  get("film-fullscreen").hidden=!(typeof movie.webkitEnterFullscreen==="function" || movie.requestFullscreen);
  runGuide(false);
  get("film").showModal();
  syncPlayerSize();
  movie.play().catch(()=>{movie.focus();});
});
start().catch(error=>{
  get("startup").textContent="You can read all six chapters below and follow their sources in the evidence register while the interactive illustrations are unavailable.";
  const a=make("a","Open the case evidence register");a.href="../research/sources.json?v=2-05028d6b";get("source-list").append(a);
  console.error("Story startup",error);
});


async function installSection(){
  const slider=get("cut-depth"), host=document.querySelector(".cut-pair");
  slider.dataset.ready="loading";
  try{
    const pair=await sectionPair(modelURL);
    host.innerHTML=["Open spaces","Focal fusion"].map((name,i)=>`
      <figure>
        <figcaption>${name}</figcaption>
        <svg viewBox="0 0 600 374" role="img" aria-label="Computed section through ${i?"modelled tissue with a bridge":"the reference model"}.">
          <defs>
            <linearGradient id="cut-pigment-${i}" x2="0" y2="1">
              <stop stop-color="#ffb79b"/><stop offset=".48" stop-color="#ca6a60"/><stop offset="1" stop-color="#652f3b"/>
            </linearGradient>
            <linearGradient id="cut-wash-${i}" x2="0" y2="1">
              <stop stop-color="#071f2b"/><stop offset="1" stop-color="#236673"/>
            </linearGradient>
          </defs>
          <rect width="600" height="374" fill="url(#cut-wash-${i})"/>
          <path class="cut-outline" fill-rule="evenodd" stroke="#ffd8c5" stroke-width="2" stroke-linejoin="round" fill="url(#cut-pigment-${i})"/>
          <path stroke="#fff6cf" stroke-dasharray="4 6" stroke-width="2" d="M320 16V320"/>
          <path fill="#fff6cf" d="M313 7h14l-7 10z"/>
          <circle cx="320" cy="234" r="10" fill="none" stroke="#0e2026" stroke-width="5"/>
          <circle cx="320" cy="234" r="10" fill="none" stroke="#fff6cf" stroke-width="3"/>
        </svg>
      </figure>`).join("");
    const paths=[...host.querySelectorAll(".cut-outline")];
    function draw(){
      const position=Number(slider.value), data=pair(position);
      paths.forEach((p,i)=>p.setAttribute("d",data[i]));
      const text="Plane "+(position+1)+" / 41";
      get("cut-value").value=text;
      slider.setAttribute("aria-valuetext",text+(position===20?", centre":""));
    }
    draw();
    slider.addEventListener("input",draw);
    get("cut-home").addEventListener("click",()=>{slider.value=20;draw();});
    document.querySelector(".cutaway").hidden=false;
    slider.dataset.ready="yes";
  }catch{
    delete slider.dataset.ready;
    document.querySelector(".cutaway").hidden=true;
  }
}
