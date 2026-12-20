const habitats = [
  {key:"river", label:"River", point:[153,110], kind:"Life-history observation", text:"Atlantic salmon hatch and rear in fresh water. Returning adults spawn in rivers.", ids:["L01"]},
  {key:"estuary", label:"Estuary", point:[381,130], kind:"Life-history observation", text:"Smolts travel through estuarine habitat on their way to sea as their bodies adjust to salt water.", ids:["L01"]},
  {key:"sea", label:"Sea", point:[514,126], kind:"Life-history observation", text:"Sea-run Atlantic salmon feed and grow at sea before adults return to fresh water to spawn.", ids:["L01"]}
];

const measures = [
  {
    key:"resting", label:"Resting oxygen use", kind:"Measured in a separate group",
    text:"Among smolts with clinically light-to-moderate AGD, the fish showing more signs of disease used more oxygen at rest. Bowden and colleagues took this as evidence of a rise in baseline energy needs.",
    question:"The measurement covers oxygen use by the whole fish. Estimating the energy used by a single movement of the gill cover would require a separate measurement.", ids:["P01"]
  },
  {
    key:"tolerance", label:"Low-oxygen tolerance", kind:"Measured in a separate group",
    text:"The smolts with more extensive gill lesions lost equilibrium while more oxygen remained in the water. This is how the researchers identified poorer tolerance of low oxygen in the group.",
    question:"To connect that finding with the Stulaigh inspection, a reader would need water measurements from the pens during the weeks in question.", ids:["P01","I01"]
  },
  {
    key:"unmeasured", label:"What remains open", kind:"Welfare interpretation",
    text:"The study describes how smolts used oxygen and how they responded when less oxygen was available. To ask what an individual salmon at Stulaigh experienced, we need observations of that fish and the water around it.",
    question:"Which observations of the fish and their water were made in the same pen at the same time?", ids:["P01","I01","W01"]
  }
];

const perspectives = [
  {
    key:"fish", label:"Fish", kind:"Observation and open question",
    text:"Inspectors described lethargy among the salmon and selected five moribund fish for examination. How did behaviour and gill condition vary among fish and over time?",
    ids:["I01","W01"]
  },
  {
    key:"water", label:"Water", kind:"Open question about exposure",
    text:"What was the dissolved oxygen concentration near the fish when changes in their behaviour were observed? A regional ocean model describes a much larger area than a pen.",
    ids:["I01","G02"]
  },
  {
    key:"handling", label:"Handling", kind:"Open question about welfare",
    text:"The site recorded a harvest and plans for further harvests. What observations before, during and after handling could help assess the burden on the fish?",
    ids:["I01","W01"]
  }
];

const css = `
  .wa-lens{--wl-ink:var(--ink);--wl-muted:var(--muted);--wl-mint:var(--accent);--wl-rule:var(--line);width:100%;min-width:0;margin:1.1rem 0;color:var(--wl-ink)}
  .wa-lens fieldset{padding:0;margin:0;min-width:0;border:0}
  .wa-lens legend{padding:0;margin:0 0 .3rem;font:400 clamp(1.2rem,1.7vw,1.65rem)/1.3 var(--serif,Georgia,serif)}
  .wa-lens .wl-choices{display:flex;flex-wrap:wrap;gap:2px 12px;border-bottom:1px solid var(--wl-rule)}
  .wa-lens .wl-choice{display:inline-flex;align-items:center;position:relative}
  .wa-lens .wl-choice input{position:absolute;width:1px;height:1px;opacity:0;margin:0}
  .wa-lens .wl-choice span{display:inline-flex;align-items:center;min-height:44px;padding:.12rem .12rem;box-sizing:border-box;border-bottom:2px solid transparent;cursor:pointer;font:550 .8rem/1.35 var(--sans,system-ui);color:var(--wl-muted)}
  .wa-lens .wl-choice input:checked+span{border-color:var(--wl-mint);color:var(--wl-mint)}
  .wa-lens .wl-choice span:hover{color:var(--wl-ink)}
  .wa-lens .wl-choice input:focus-visible+span,.wa-lens .wl-source:focus-visible{outline:2px solid var(--wl-mint);outline-offset:2px}
  .wa-lens .wl-detail{padding:.65rem 0 .16rem}
  .wa-lens .wl-detail p{margin:0}
  .wa-lens .wl-kind{font:500 .76rem/1.5 var(--sans,system-ui);color:var(--wl-mint)}
  .wa-lens .wl-copy,.wa-lens .wl-question{font:400 .94rem/1.57 var(--sans,system-ui)}
  .wa-lens .wl-detail .wl-copy,.wa-lens .wl-detail .wl-question{margin-top:.36rem}
  .wa-lens .wl-question{color:var(--wl-muted)}
  .wa-lens .wl-source{padding:.22rem 0;min-height:32px;margin-top:.15rem;cursor:pointer;background:transparent;border:0;color:var(--wl-mint);font:550 .76rem/1.4 var(--sans,system-ui);text-decoration:underline;text-underline-offset:.22em}
  .wl-habitat-figure{position:relative}
  .wl-habitat-figure .wl-anchor{position:absolute;transform:translate(-50%,-50%);width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#e5eee8;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .wl-anchor::before{content:"";position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:9px;height:9px;border:2px solid #9cdbc8;border-radius:50%;background:#102829;box-shadow:0 0 0 2px #071719}
  .wl-anchor[aria-pressed=true]::before{width:12px;height:12px;background:#c3eadc;box-shadow:0 0 0 3px #214842,0 0 0 4px #9cdbc8,0 0 12px #9cdbc866}
  .wl-anchor span{display:none;position:absolute;inset:calc(50% + 10px) auto auto 50%;transform:translateX(-50%);padding:.08rem .32rem;background:#071719e6;border-radius:1px;color:#e5eee8;font:600 clamp(.66rem,1vw,.77rem)/1.35 var(--sans,system-ui);white-space:nowrap}
  .wl-habitat-figure .wl-anchor:focus-visible{outline:2px solid #c3eadc;outline-offset:-4px}
  .wl-anchor:is(:hover,:focus-visible,[aria-pressed=true]) span{display:block}
  @media(prefers-reduced-motion:no-preference){.wl-anchor::before{transition:background .16s ease,box-shadow .16s ease}}
`;

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

let instanceCount = 0;
const pinCleanup = new WeakMap();

function addChoice(container, legend, options, onEvidence, onChange) {
  const name = "welfare-lens-" + ++instanceCount;
  const root = make("div","wa-lens");
  const group = make("fieldset");
  const choices = make("div","wl-choices");
  group.append(make("legend", "", legend), choices);
  const detail = make("div","wl-detail");
  detail.id = name + "-detail";
  detail.setAttribute("aria-live", "polite");
  detail.setAttribute("aria-atomic", "true");
  const kind = make("p","wl-kind");
  const copy = make("p","wl-copy");
  const question = make("p","wl-question");
  const source = make("button","wl-source","Evidence and sources");
  source.type = "button";
  detail.append(kind, copy, question);
  root.append(group, detail);
  if (onEvidence) root.append(source);
  container.replaceChildren(root);

  let selected = options[0];
  const radios = [];
  function choose(key) {
    const index = options.findIndex(item => item.key === key);
    if (index < 0) return;
    selected = options[index];
    radios[index].checked = true;
    root.dataset.lensSelection = key;
    kind.textContent = selected.kind;
    copy.textContent = selected.text;
    question.hidden = !selected.question;
    question.textContent = selected.question || "";
    if (onChange) onChange(selected);
  }
  for (const item of options) {
    const label = make("label","wl-choice");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = item.key;
    input.setAttribute("aria-controls", detail.id);
    input.addEventListener("change", () => choose(item.key));
    label.append(input, make("span","",item.label));
    choices.append(label);
    radios.push(input);
  }
  source.addEventListener("click", () => onEvidence?.({
    title: selected.label,
    copy: [selected.text, selected.question].filter(Boolean).join(" "),
    ids: selected.ids
  }));
  choose(selected.key);
  return choose;
}

function addHabitatPins(container, select) {
  if (container) pinCleanup.get(container)?.();
  const svg = container?.querySelector("svg[viewBox='0 0 600 280']");
  if (!svg) return () => {};
  const figure = svg.closest("figure");
  if (!figure) return () => {};
  figure.classList.add("wl-habitat-figure");
  // Anchors live in HTML for native focus and tap semantics. Reproject the diagram's own
  // viewBox coordinates so that letterboxing, sticky layout and rotation preserve alignment.
  const pins = habitats.map(item => {
    const pin = make("button","wl-anchor");
    pin.type = "button";
    pin.dataset.habitat = item.key;
    pin.setAttribute("aria-label", item.label + " habitat");
    pin.append(make("span","",item.label));
    pin.addEventListener("click", () => select(item.key));
    figure.append(pin);
    return pin;
  });
  function locate() {
    const matrix = svg.getScreenCTM();
    if (!matrix || !svg.clientWidth) return;
    const box = figure.getBoundingClientRect();
    habitats.forEach((item, index) => {
      const point = new DOMPoint(...item.point).matrixTransform(matrix);
      pins[index].style.left = point.x - box.left + "px";
      pins[index].style.top = point.y - box.top + "px";
    });
  }
  locate();
  const observer = new ResizeObserver(locate);
  observer.observe(svg);
  observer.observe(figure);
  pinCleanup.set(container, () => {
    observer.disconnect();
    for (const pin of pins) pin.remove();
    figure.classList.remove("wl-habitat-figure");
    pinCleanup.delete(container);
  });
  const update = item => pins.forEach(pin => pin.setAttribute("aria-pressed", String(pin.dataset.habitat === item.key)));
  update(habitats[0]);
  return update;
}

export function renderLenses({habitat, habitatControls, physiology, welfare, onEvidence}) {
  if (!document.getElementById("salmon-reading-lenses-style")) {
    const sheet = make("style", "", css);
    sheet.id = "salmon-reading-lenses-style";
    document.head.append(sheet);
  }
  if (habitatControls) {
    let syncPins = () => {};
    const choose = addChoice(habitatControls, "Follow the wild life cycle", habitats, onEvidence, item => syncPins(item));
    syncPins = addHabitatPins(habitat, choose);
  }
  if (physiology) addChoice(physiology, "What did the researchers measure?", measures, onEvidence);
  if (welfare) addChoice(welfare, "Which evidence would you examine?", perspectives, onEvidence);
}

