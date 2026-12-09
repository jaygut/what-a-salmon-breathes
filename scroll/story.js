import { Viewer } from "./viewer.js";
import { inspectionPanel } from "./inspection.js";
import { enhanceRoute, renderKinds, enhanceLedger } from "./journey.js";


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
const standardCamera={rotation:0,elevation:0,magnification:1,inspect:false};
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
    // Attenuate the shafts with depth before adding very sparse suspended particles.
    ctx.globalCompositeOperation="destination-out";
    const depth=ctx.createLinearGradient(0,0,0,height*.92);
    depth.addColorStop(0,"rgba(0,0,0,.01)");depth.addColorStop(.43,"rgba(0,0,0,.48)");depth.addColorStop(1,"black");
    ctx.fillStyle=depth;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation="source-over";
    for(let i=0;i<Math.min(150,width*height/8200);i++) {
      const x=width*(.18+random()*.9), y=random()*height;
      const radius=.3+random()*.95, alpha=.06+random()*.23;
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle="rgba(177,214,202,"+alpha+")";ctx.fill();
    }
    ctx.restore();
  }
  new ResizeObserver(paint).observe(canvas);
}
drawOpenWater();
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
  if (mobile.matches && innerHeight > 520) return Math.min(innerHeight * .82, document.querySelector(".figure-column").offsetHeight + innerHeight * .16);
  return innerHeight * .45;
}
function showSection(beat) {
  const section=get(beat.id), top=section.getBoundingClientRect().top + scrollY;
  const offset=mobile.matches && innerHeight > 520 ? document.querySelector(".figure-column").offsetHeight + 10 : innerHeight * .18;
  navQuiet=performance.now()+250;
  scrollTo({top:Math.max(0,top-offset),behavior:"instant"});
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
  setPlay(false);
  seek(20,true,true);
  if (spot) selectSpot(spot);
}
function selectSpot(id) {
  const spot=spotById(id);
  if (!spot) return;
  setPlay(false);
  if (spot.beat_id!==state.beatId) seek(beatById(spot.beat_id).start_s,true,true);
  state.hotspotId=id;
  navQuiet=performance.now()+250;
  if (id==="affected-tissue") { state.comparison="affected"; get("compare").value="affected"; }
  hotspotPanel(id);
  updateModel();
}
function setBeat(beat) {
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
  state.time=value;
  get("scrub").value=value;
  get("scrub").setAttribute("aria-valuetext",clock(value)+" of "+clock(story.duration_s));
  get("clock").value=clock(value)+" / "+clock(story.duration_s);
  if (follow&&(changed||force)) showSection(beat);
  updateModel();
  if (beat.id==="breath") {
    const selected=state.hotspotId;
    const index=selected ? ({operculum:0,arch:1,filament:1,lamella:2}[selected] ?? 0) : (value<28?0:value<39?1:value<46?2:3);
    get("scale-route").querySelectorAll("button").forEach((b,i)=>{if(i===index)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
    setRouteLevel(index,true);
  } else setRouteLevel(0,false);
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
  if (!story||playing||performance.now()<navQuiet) return;
  const line=focusLine();
  let section=sections[0];
  for (const entry of sections) if (entry.getBoundingClientRect().top<=line) section=entry;
  if(state.inspect && section.id===state.beatId) return;
  const rect=section.getBoundingClientRect(), beat=beatById(section.id);
  const frac=clamp((line-rect.top)/Math.max(1,rect.height),0,.999);
  const seconds=beat.start_s+frac*(beat.end_s-beat.start_s);
  if (Math.abs(state.time-seconds)>.06) {
    if (hasScrollIntent) releaseSpot();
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
    event.preventDefault();setPlay(false);seek(beatById(link.hash.slice(1)).start_s,true,true);
    const heading=get(link.hash.slice(1)).querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});
  });
  jump.addEventListener("change",()=>{setPlay(false);seek(beatById(jump.value).start_s,true,true);});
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
  [story,sources,contract]=await Promise.all([getJSON("../shared/story.json"),getJSON("../research/sources.json"),getJSON("../shared/exploration.json").catch(()=>null)]);
  registerScenes(contract);
  buildReading();
  installDivider();
  const evidence=({title,copy,ids})=>openEvidence(title,copy,ids);
  setRouteLevel=enhanceRoute(get("scale-route"),{onEvidence:evidence});
  enhanceLedger(get("ledger"),{sources,onEvidence:evidence});
  // Keep the reading experience available when a single optional plate fails.
  import("./industry.js").then(({renderIndustry})=>{
    if(sceneFor("coast").controls.includes("inspect-record")) renderIndustry(get("industry-record"),{sources,onEvidence:({title,copy,ids})=>openEvidence(title,copy,ids)});
  }).catch(()=>{get("industry-record").textContent="The source note below links to the inspection report.";});
  if(sceneFor("coast").controls.includes("inspect-count")) import("./economics.js").then(({renderCount})=>{
    renderCount(get("count-record"),{onEvidence:evidence,reducedMotion:()=>reduced.matches,onReturn:()=>{
      setPlay(false);seek(beatById("decision").start_s,true,true);
      const heading=get("decision").querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});
    }});
  }).catch(()=>{get("count-record").textContent="The inspection record counts 42,073 fish lost across weeks 33 and 34 of 2022. It gives no monetary value and no oxygen readings from the pens.";});
  import("./atlas.js").then(async({renderAtlas})=>{
    renderAtlas(get("coast-map"),"coast");
    const credit=get("coast-map").querySelector(".wa-map-credit");
    if (credit) get("coast").querySelector(".secondary").after(credit);
    renderAtlas(get("river-atlas"),"river");
    try {
      const {renderLenses}=await import("./lenses.js");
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
  document.querySelector(".hero-actions .enter").addEventListener("click",e=>{e.preventDefault();jumpToBreath();});
  get("scale-route").addEventListener("click",e=>{
    const button=e.target.closest("button[data-seek]");
    if(!button)return;
    setPlay(false); studyPanel.reset(); releaseSpot(); seek(Number(button.dataset.seek),false);
  });
  studyPanel=inspectionPanel(get("rotate-control"),{prefix:"study",surface:get("specimen"),camera:state,defaults:()=>sceneFor(state.beatId).inspection ?? baseInspection,onChange:()=>setPlay(false)});
  viewer=new Viewer(get("specimen"),{modelURL,onSelect:selectSpot,onInspect:patch=>studyPanel.setManual(patch)});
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
  get("scrub").addEventListener("input",()=>{setPlay(false);studyPanel.reset();releaseSpot();seek(Number(get("scrub").value),true);});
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
  for (const name of ["wheel","touchmove"]) addEventListener(name,event=>{
    if (event.defaultPrevented||event.ctrlKey||event.metaKey||event.touches?.length>1) return;
    hasScrollIntent=true;
    if(playing)setPlay(false);
  },{passive:true});
  document.addEventListener("keydown",event=>{
    if(["PageDown","PageUp","Home","End","ArrowDown","ArrowUp"].includes(event.key) && !event.target.closest("select,input,button")) hasScrollIntent=true;
  });
  document.addEventListener("keydown",event=>{if(playing&&["PageDown","PageUp","Home","End"].includes(event.key))setPlay(false);});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)setPlay(false);});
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
  document.querySelectorAll("dialog .close").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
  get("film").addEventListener("close",()=>get("movie").pause());
  if (location.hash && beatById(location.hash.slice(1))) seek(beatById(location.hash.slice(1)).start_s,true,true);
}
const privateMaster = {
  path:"../film/outputs/master/what-a-salmon-breathes.mp4", captions:"../film/outputs/master/captions.vtt", transcript:"../film/outputs/master/transcript.md",
  action:"Watch film", title:"Private film"
};
const reviewAnimatic = {
  path:"../film/outputs/animatic.mp4", captions:"../film/outputs/animatic.vtt", transcript:"../film/outputs/animatic-transcript.md",
  action:"Watch animatic", title:"Review animatic"
};
let selectedMedia, filmTimer, probing=false;
async function available(path, type) {
  const response=await fetch(path,{method:"HEAD",cache:"no-store"});
  return response.ok && response.headers.get("Content-Type")?.startsWith(type);
}
async function findMedia() {
  clearTimeout(filmTimer);
  if(document.hidden || probing || selectedMedia===privateMaster) return;
  probing=true;
  try {
    const masterReady=await available(privateMaster.path,"video/") && await available(privateMaster.captions,"text/vtt");
    if(masterReady) selectedMedia=privateMaster;
    else if(!selectedMedia && await available(reviewAnimatic.path,"video/")) selectedMedia=reviewAnimatic;
    if(selectedMedia) {
      get("open-film").hidden=false;
      get("film-action").textContent=selectedMedia.action;
    }
  } catch { /* Reading and the last checked media remain available. */ }
  finally {
    probing=false;
    if(!document.hidden && selectedMedia!==privateMaster) filmTimer=setTimeout(findMedia,30000);
  }
}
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
get("open-film").addEventListener("click",()=>{
  if(!selectedMedia)return;
  setPlay(false);
  // A newly arrived cut takes effect when the reader next opens the player.
  if(movie.getAttribute("src")!==selectedMedia.path) {
    get("film-captions").src=selectedMedia.captions;
    movie.src=selectedMedia.path;
  }
  get("film-title").textContent=selectedMedia.title;
  get("animatic-link").hidden=selectedMedia!==privateMaster;
  get("film-direct").href=selectedMedia.path;
  get("film-transcript").href=selectedMedia.transcript;
  get("film-fullscreen").hidden=!(typeof movie.webkitEnterFullscreen==="function" || movie.requestFullscreen);
  get("film").showModal();
  syncPlayerSize();
});
start().catch(error=>{
  get("startup").textContent="You can read all six chapters below and follow their sources in the evidence register while the interactive illustrations are unavailable.";
  const a=make("a","Open the case evidence register");a.href="../research/sources.json";get("source-list").append(a);
  console.error("Story startup",error);
});
findMedia();
document.addEventListener("visibilitychange",findMedia);
