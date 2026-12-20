// Controls mirror the camera offsets. A reset always returns to the guided framing.
export function inspectionPanel(container, {prefix, surface, camera, defaults, onChange}) {
  const id = suffix => prefix + "-" + suffix;
  container.classList.add("camera-inspector");
  container.innerHTML = `
    <button class="camera-toggle" type="button" aria-expanded="false" aria-controls="${id("tools")}">Inspect in 3D</button>
    <div class="camera-tools" id="${id("tools")}" hidden>
      <div class="camera-axes">
        <label>Turn <input data-axis="rotation" type="range" step="5"><output></output></label>
        <label>Tilt <input data-axis="elevation" type="range" step="5"><output></output></label>
        <label>Zoom <input data-axis="magnification" type="range" step=".01"><output></output></label>
      </div>
      ${prefix==="hero"?'<label class="phase-tool">Breath phase <input type="range" min="0" max="100" value="0" step="1" aria-label="Illustrative breath phase"><output>0%</output></label>':""}
      <div class="camera-actions">
        <button type="button" data-step="out" aria-label="Zoom model out">−</button>
        <button type="button" data-step="in" aria-label="Zoom model in">+</button>
        <button type="button" data-reset>Reframe</button>
        <button type="button" data-light aria-pressed="false" title="Use side lighting to reveal surface relief">Grazing light</button>
        <span>Drag to orbit · Pinch or Ctrl/Cmd + wheel to zoom</span>
      </div>
    </div>`;
  const toggle = container.querySelector(".camera-toggle");
  const tools = container.querySelector(".camera-tools");
  const phase=container.querySelector(".phase-tool input");
  if(phase)phase.addEventListener("input",()=>set({breathPhase:Number(phase.value)/100}));
  const axes = {rotation:"yaw_deg", elevation:"pitch_deg", magnification:"zoom"};
  const inputs = [...container.querySelectorAll("[data-axis]")];
  const bounded = (n, bounds) => Math.min(bounds[1], Math.max(bounds[0], n));
  function set(patch) {
    const limits = defaults();
    for (const [key, axis] of Object.entries(axes)) {
      if (patch[key] !== undefined) patch[key] = bounded(Number(patch[key]), limits[axis]);
    }
    if(phase && patch.inspect && (!camera.inspect || patch.breathPhase===null) && patch.breathPhase==null)
      patch.breathPhase=Number(surface.dataset.phase||0)/100;
    Object.assign(camera,patch);
    sync();
    onChange();
  }
  function home() {
    const origin=defaults().home;
    return {rotation:origin.yaw_deg, elevation:origin.pitch_deg, magnification:origin.zoom,raking:false,breathPhase:null};
  }
  const light=container.querySelector("[data-light]");
  light.addEventListener("click",()=>set({raking:!camera.raking}));
  function sync() {
    if(phase){
      phase.value=Math.round(100*(camera.breathPhase??Number(surface.dataset.phase||0)/100));
      phase.nextElementSibling.textContent=phase.value+"%";
      phase.setAttribute("aria-valuetext",phase.value+"% of the illustrative cycle");
    }
    light.setAttribute("aria-pressed",String(Boolean(camera.raking)));
    const limits=defaults();
    tools.hidden=!camera.inspect;
    toggle.setAttribute("aria-expanded",String(camera.inspect));
    toggle.textContent=camera.inspect ? "Return to guided view" : "Inspect in 3D";
    for (const input of inputs) {
      const key=input.dataset.axis;
      [input.min,input.max]=limits[axes[key]];
      input.value=camera[key];
      const text=key==="magnification" ? Number(camera[key]).toFixed(2).replace(/0$/, "")+"×" : Math.round(camera[key])+"°";
      input.setAttribute("aria-valuetext",text);
      input.nextElementSibling.textContent=text;
    }
  }
  toggle.addEventListener("click",()=>{
    const inspect=!camera.inspect;
    set(inspect?{inspect}:{...home(),inspect});
    if (inspect) surface.querySelector("canvas")?.focus({preventScroll:true});
  });
  for (const input of inputs) input.addEventListener("input",()=>set({inspect:true,[input.dataset.axis]:Number(input.value)}));
  for (const button of container.querySelectorAll("[data-step]")) button.addEventListener("click",()=>{
    set({inspect:true,magnification:camera.magnification*(button.dataset.step==="in"?1.2:1/1.2)});
  });
  container.querySelector("[data-reset]").addEventListener("click",()=>set({...home(),inspect:true}));
  sync();
  return {
    sync,
    setManual(patch) {set({...patch,inspect:true});},
    reset() {Object.assign(camera,home(),{inspect:false});sync();}
  };
}

