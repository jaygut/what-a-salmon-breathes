// How the Stulaigh event was counted, what the public record leaves unpriced and unmeasured,
// and the industry context that comes from other sources, places or years.
// Figures come only from the evidence register; this module never derives a monetary value.

import { KINDS } from "./journey.js?v=2-05028d6b";

const TOTAL = 42073, BLOCK = 1000, GRID_W = 40;

const ledgers = [
  {
    id: "recorded", tab: "In the record",
    intro: "Pages 10, 11 and 19 of case 2022-0418 record the losses, weekly mortality rates, treatments and harvests at Stulaigh.",
    items: [
      {kind: "observed", basis: "Reported by the site", text: "Stulaigh reported a combined loss of 42,073 fish across weeks 33 and 34 of 2022.", ids: ["I01"]},
      {kind: "observed", basis: "Reported by the site", text: "The site reported mortality of 1.11% in week 33 and 4.22% in week 34.", ids: ["I01"]},
      {kind: "observed", basis: "Site attribution and detections", text: "The site attributed the losses to gill infections. The inspection file lists AGD alongside August detections of Branchiomonas, Paranucleospora and a poxvirus in the gills.", ids: ["I01"]},
      {kind: "observed", basis: "Stock at the visit", text: "On 7 September the site held 716,797 salmon in 14 cages, at an average weight of 2.3 kg.", ids: ["I01"]},
      {kind: "observed", basis: "Treatments reported", text: "The site reported freshwater treatments across all cages in June and July 2022 and a peroxide treatment in July. It planned another freshwater treatment in week 37 for cages with lower mortality.", ids: ["I01"]},
      {kind: "observed", basis: "Earlier peak in the period checked", text: "In week 19, the site attributed mortality of 1.92% to cardiomyopathy syndrome (CMS), handling and treatment.", ids: ["I01"]},
      {kind: "observed", basis: "Operations reported at the visit", text: "The day before the visit, the site harvested 12,110 fish from two of the worst affected cages. It planned to harvest the eight worst affected cages over the following eight weeks.", ids: ["I01"]}
    ]
  },
  {
    id: "unrecorded", tab: "Not in the record",
    intro: "The public record leaves several questions open about the costs of the event and what the fish experienced.",
    items: [
      {kind: "inferred", basis: "Not reported", text: "What financial costs did the site incur from the losses, early harvests and treatments? Answering would require financial records beyond this inspection.", ids: ["I01"]},
      {kind: "inferred", basis: "Not reported", text: "What were the dissolved oxygen levels inside the cages in weeks 33 and 34? The inspection form records a water temperature of 13.9 °C on the day of the visit.", ids: ["I01", "G02"]},
      {kind: "inferred", basis: "Not measured", text: "What did individual fish experience before they died, how intense was it and how long did it last?", ids: ["W01", "I01"]},
      {kind: "inferred", basis: "Not measured", text: "What did the fish experience during the treatments and harvests?", ids: ["W01", "I01"]}
    ]
  }
];

// Industry context comes from verified register entries only. Each item names its population,
// place and year so that it cannot be read as a Stulaigh figure.
export const CONTEXT = [
  {kind: "regional_context", basis: "Scottish official statistics · 2022", text: "Scottish farms produced 169,194 tonnes of Atlantic salmon in 2022, weighed live at harvest. That was 18% less than in 2021.", scope: "The survey totals the weight harvested across Scotland. The Stulaigh inspection records losses as a count of fish.", ids: ["C01"]},
  {kind: "regional_context", basis: "Scottish official statistics · 2022 year class", text: "For the 2022 smolt year class, survival to harvest averaged 61.8% across Scotland’s five production areas. The Western Isles fell below this average.", scope: "The 2024 survey followed the 2022 smolt year class from entry to sea through harvest. The survival figure covers all causes of loss.", ids: ["C02"]},
  {kind: "documented", basis: "Scottish Government disease summary", text: "The Scottish Government reports severe economic losses from AGD in Australia, including Tasmania, and describes problems with the disease in Scotland’s salmon industry.", scope: "The government describes the economic impact in qualitative terms.", ids: ["D01"]},
  {kind: "measured_elsewhere", basis: "Agency estimate", standaloneBasis: true, text: "CSIRO estimates annual treatment costs and lost productivity together at $40 million for Tasmania’s salmon industry. It also reports an added production cost of $1.50 per kilogram from treating the fish.", scope: "CSIRO last updated the page in January 2021. The estimate concerns Tasmania, and its reference year and calculation method remain unspecified.", ids: ["C03"]},
  {kind: "documented", basis: "Treatment studies published in 2021 and 2022", text: "In their 2021 study, Taylor and colleagues described two to three hours of freshwater bathing as the main AGD treatment for marine-farmed Atlantic salmon. They reported that most baths took place in wellboats. In their 2022 study, Hudson and colleagues described commercial use of freshwater and hydrogen peroxide baths. They reported that loading large numbers of fish into wellboat tanks for freshwater treatment could take one to two hours.", scope: "The two studies describe commercial practice. The Stulaigh inspection records which treatments the site used in June and July 2022.", ids: ["T01", "T02"]}
];

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function kindBadge(key, basis, standaloneBasis = false) {
  const kind = KINDS[key];
  const badge = make("p", "wc-kind kind--" + key);
  badge.dataset.kind = key;
  const glyph = make("span", "kind-glyph", kind?.glyph || "");
  glyph.setAttribute("aria-hidden", "true");
  const label = standaloneBasis ? basis : [kind?.label || key, basis].filter(Boolean).join(" · ");
  badge.append(glyph, make("span", "", label));
  return badge;
}

function citeButton(item, onEvidence) {
  const button = make("button", "wc-cite", "Sources " + item.ids.join(", "));
  button.type = "button";
  button.addEventListener("click", () => onEvidence?.({title: item.basis || KINDS[item.kind]?.label, copy: item.text, ids: item.ids}));
  return button;
}

function drawField(canvas, {progress = 1, marked = false} = {}) {
  const width = canvas.clientWidth;
  if (!width) return null;
  const narrow = width < 420;
  const columns = narrow ? 6 : 7, gap = narrow ? 6 : 7;
  const blocks = Math.ceil(TOTAL / BLOCK);
  const pitch = (width - gap * (columns - 1)) / columns / GRID_W;
  const blockH = Math.ceil(BLOCK / GRID_W) * pitch;
  const rows = Math.ceil(blocks / columns);
  // The last row may hold only the partial block of 73; end the canvas where its points end.
  const lastRow = [...Array(blocks).keys()].filter(b => Math.floor(b / columns) === rows - 1);
  const lastDepth = Math.max(...lastRow.map(b => Math.ceil(Math.min(BLOCK, TOTAL - b * BLOCK) / GRID_W))) * pitch;
  const height = Math.ceil((rows - 1) * (blockH + gap) + lastDepth) + 9;
  const density = Math.min(3,Math.max(2,devicePixelRatio || 1));
  if (canvas.height !== Math.round(height * density) || canvas.width !== Math.round(width * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.style.height = height + "px";
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const dot = Math.max(.55, pitch * .7);
  const shown = Math.round(TOTAL * progress);
  ctx.fillStyle = "rgba(153,225,217,.84)";
  let drawn = 0, mark = null;
  for (let b = 0; b < blocks && drawn < shown; b++) {
    const x0 = (b % columns) * (GRID_W * pitch + gap), y0 = Math.floor(b / columns) * (blockH + gap);
    const count = Math.min(BLOCK, TOTAL - b * BLOCK, shown - drawn);
    for (let i = 0; i < count; i++) {
      const x = x0 + (i % GRID_W) * pitch, y = y0 + Math.floor(i / GRID_W) * pitch;
      ctx.fillRect(x, y, dot, dot);
      if (b*BLOCK+i===TOTAL-1) mark = [x + dot / 2, y + dot / 2];
    }
    drawn += count;
  }
  if (marked && mark) {
    ctx.strokeStyle = "#f1d59c";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(mark[0], mark[1], 6.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f1d59c";
    ctx.beginPath(); ctx.arc(mark[0], mark[1], Math.max(1.2, dot), 0, Math.PI * 2); ctx.fill();
  }
  canvas.dataset.points = String(drawn);
  canvas.dataset.blocks = String(blocks);
  return {width, height, drawn, mark};
}

let instanceCount = 0;

export function renderCount(container, {onEvidence, onReturn, reducedMotion = () => false, context = CONTEXT} = {}) {
  if (!container) return;
  const prefix = "stulaigh-count-" + ++instanceCount;
  const root = make("section", "wa-count");
  const title = make("h3", "", "How the event was counted");
  title.id = prefix + "-title";
  root.setAttribute("aria-labelledby", title.id);
  root.append(title, make("p", "wc-meta", "Stulaigh · Weeks 33–34, 2022 · I01"));

  const figure = make("figure", "wc-field");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "The field represents 42,073 fish reported lost. It contains 42 blocks of 1,000 points and a final block of 73.");
  const caption = make("figcaption", "", "Each point represents one of the 42,073 fish reported lost across weeks 33 and 34. The blocks group that combined total by thousands, with 73 fish in the final block.");
  const kinds = make("div", "wc-kinds");
  kinds.append(kindBadge("observed", "the count"), kindBadge("illustrative", "the arrangement"));
  figure.append(canvas, caption, kinds);
  root.append(figure);

  const actions = make("div", "wc-actions");
  const markButton = make("button", "wc-action", "Mark one fish");
  markButton.type = "button";
  markButton.setAttribute("aria-pressed", "false");
  const returnButton = make("button", "wc-action", "Return to one fish ↓");
  returnButton.type = "button";
  const one = make("div", "wc-one");
  const inset=make("div","wc-inset");
  inset.setAttribute("aria-hidden","true");
  const cluster=make("span","wc-cluster");
  const remainder=TOTAL%BLOCK;
  for(let i=0;i<remainder;i++)cluster.append(make("i"));
  const model=new Image();
  model.alt="";
  inset.append(cluster,make("span","","→"),model);
  one.append(make("strong","","One of the final 73 points"),inset,make("p","","This illustration stands for one fish. The record gives a combined count. We cannot identify which fish died first, or what any one fish experienced."));
  one.id = prefix + "-one";
  one.hidden = true;
  markButton.setAttribute("aria-controls", one.id);
  actions.append(markButton, returnButton);
  root.append(actions, one);

  const tabs = make("div", "wc-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Accounts of the event");
  root.append(tabs);
  const sets = ledgers.slice();
  if (context.length) sets.push({id: "context", tab: "Industry context", intro: "Scottish surveys, an Australian estimate and published studies describe production, costs and treatment practices across the wider industry.", items: context});
  const panels = [];
  function activate(index, focus = false) {
    panels.forEach((panel, i) => {
      const selected = i === index;
      panel.tab.setAttribute("aria-selected", String(selected));
      panel.tab.tabIndex = selected ? 0 : -1;
      panel.body.hidden = !selected;
    });
    root.dataset.ledger = sets[index].id;
    if (focus) panels[index].tab.focus();
  }
  sets.forEach((set, index) => {
    const tab = make("button", "", set.tab);
    tab.type = "button";
    tab.id = prefix + "-" + set.id + "-tab";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", prefix + "-" + set.id);
    tab.addEventListener("click", () => activate(index));
    tab.addEventListener("keydown", (event) => {
      const last = sets.length - 1;
      const next = {ArrowRight: (index + 1) % sets.length, ArrowLeft: (index + last) % sets.length, Home: 0, End: last}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      activate(next, true);
    });
    tabs.append(tab);
    const body = make("div", "wc-panel");
    body.id = prefix + "-" + set.id;
    body.setAttribute("role", "tabpanel");
    body.setAttribute("aria-labelledby", tab.id);
    body.tabIndex = 0;
    body.append(make("p", "wc-intro", set.intro));
    const list = make("ul", "wc-list");
    for (const item of set.items) {
      const li = make("li");
      li.dataset.kind = item.kind;
      li.append(kindBadge(item.kind, item.basis, item.standaloneBasis), make("p", "wc-text", item.text));
      if (item.scope) li.append(make("p", "wc-scope", item.scope));
      li.append(citeButton(item, onEvidence));
      list.append(li);
    }
    body.append(list);
    root.append(body);
    panels.push({tab, body});
  });
  activate(0);
  container.replaceChildren(root);

  let marked = false, frame = 0, started = false;
  const paint = (progress = 1) => drawField(canvas, {progress, marked});
  function reveal() {
    if (started) return;
    started = true;
    if (reducedMotion()) { paint(1); return; }
    const begin = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - begin) / 1300);
      paint(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  markButton.addEventListener("click", () => {
    marked = !marked;
    if(marked && !model.src)model.src=new URL("./lite-fish.webp?v=2-05028d6b",import.meta.url).href;
    markButton.setAttribute("aria-pressed", String(marked));
    one.hidden = !marked;
    cancelAnimationFrame(frame);
    started = true;
    paint(1);
  });
  returnButton.addEventListener("click", () => onReturn?.());
  const visible = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) { reveal(); visible.disconnect(); }
  }, {threshold: .2});
  visible.observe(canvas);
  let resizeFrame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { if (started) paint(1); else drawField(canvas, {progress: 0}); });
  }).observe(canvas);
}
