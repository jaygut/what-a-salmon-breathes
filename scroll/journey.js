// Reader orientation shared by the chapters: a scale ladder for the breathing route,
// evidence-class badges and links from the closing ledger to the source drawer.
// The drawings are original schematics. They follow the route described in A01 and carry
// no dimensions; the only measured scale is the published 100 µm bar cited in the notes.

const ink = "#eee9d8", line = "#b1c5b9", dim = "#58766f", accent = "#a8e6ca";
const water = "#79d5d1", blood = "#ffab97", oxygen = "#f6ce7f", tissue = "#d69a8f", plate = "#e7b9ad";

export const KINDS = {
  observed: {label: "Observed", glyph: "●", note: "Recorded at a dated inspection or in a published tissue section."},
  documented: {label: "Documented", glyph: "■", note: "Described in published accounts of anatomy, life history or farming practice."},
  measured_elsewhere: {label: "Measured elsewhere", glyph: "◆", note: "Measured in another population, place or year."},
  regional_context: {label: "Regional context", glyph: "◎", note: "Regional records describe conditions across a wider area. Pen-level measurements would require data from the farm."},
  inferred: {label: "Inferred", glyph: "▲", note: "An interpretation or open question that needs further evidence."},
  illustrative: {label: "Illustrative", glyph: "◇", note: "A reconstruction, schematic motion or chosen colour."}
};

export const LEVELS = [
  {
    key: "cover", label: "Gill cover",
    note: "Water enters at the mouth and leaves beneath the trailing edge of the gill cover.",
    ids: ["A01", "A02"]
  },
  {
    key: "arch", label: "Arch & filaments",
    note: "One of four gill arches on this side of the head. Look along the curved edge for two rows of filaments.",
    ids: ["A01"]
  },
  {
    key: "lamellae", label: "Lamellae",
    note: "Secondary lamellae line a filament. Compare the gaps with panel C in the next chapter, which has a 100 µm scale bar.",
    ids: ["A01", "D02"]
  },
  {
    key: "exchange", label: "Exchange",
    note: "Oxygen crosses into blood. The oval cells have a nucleus. Arrows show opposite flow directions at an illustrative speed.",
    ids: ["A01", "A05", "A03"]
  }
];

const attrs = (o) => Object.entries(o).map(([k, v]) => k + '="' + v + '"').join(" ");
const path = (d, o) => "<path " + attrs({d, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...o}) + "/>";
const arrow = (id, color) => '<marker id="' + id + '" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 Z" fill="' + color + '"/></marker>';

// Point on a cubic Bézier, used to seat filaments along the highlighted arch.
function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [0, 1].map(i => u*u*u*p0[i] + 3*u*u*t*p1[i] + 3*u*t*t*p2[i] + t*t*t*p3[i]);
}

function head(id, open) {
  // The body fades out to the right: the drawing is a head study, not a cropped fish.
  let svg = '<g mask="url(#' + id + '-fade)">';
  svg += path("M4 33 C10 24 22 18 40 15 C66 11 92 10 130 10 L130 54 C92 54 64 53 42 49 C24 46 11 41 4 35 Z", {fill: "#2b4744", stroke: line, "stroke-width": 1, "vector-effect": "non-scaling-stroke"});
  svg += "</g>";
  svg += path("M5 34 L17 35", {stroke: "#9fb3aa", "stroke-width": 1, "vector-effect": "non-scaling-stroke"});
  svg += '<circle cx="24" cy="25" r="3.2" fill="#0d1d1e" stroke="#cfd8cc" stroke-width="1"/>';
  svg += path("M36 17 C42 27 42 39 38 48", {stroke: dim, "stroke-width": 1, "vector-effect": "non-scaling-stroke"});
  if (open) {
    // The cover is drawn lifted away so the four arches in the chamber become visible.
    svg += path("M36 16 C50 20 56 34 50 50 C44 50 38 48 34 47 C38 37 38 27 36 16 Z", {fill: "#112425", stroke: "none"});
    svg += path("M44 14 C54 24 56 38 50 50", {stroke: line, "stroke-width": 1, "stroke-dasharray": "2 2", "vector-effect": "non-scaling-stroke"});
  } else {
    svg += path("M44 14 C54 24 56 38 50 50", {stroke: accent, "stroke-width": 2.2});
    svg += path("M2 29 L11 32", {stroke: water, "stroke-width": 1.4, "marker-end": "url(#" + id + "-w)"});
    svg += path("M51 45 C58 49 64 51 73 51", {stroke: water, "stroke-width": 1.4, "marker-end": "url(#" + id + "-w)"});
  }
  return svg;
}

export function thumbnail(level, id = "route-" + level) {
  let body = "";
  // Fade the body within the visible frame; the magnified view has a shorter run of flank.
  const [fadeFrom, fadeTo] = level === 1 ? [57, 80] : [70, 116];
  const fade = '<linearGradient id="' + id + '-ramp" gradientUnits="userSpaceOnUse" x1="' + fadeFrom + '" x2="' + fadeTo + '" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="' + id + '-fade" maskUnits="userSpaceOnUse" x="-40" y="-20" width="240" height="100"><rect x="-40" y="-20" width="240" height="100" fill="url(#' + id + '-ramp)"/></mask>';
  const defs = "<defs>" + arrow(id + "-w", water) + arrow(id + "-b", blood) + arrow(id + "-o", oxygen) + fade + "</defs>";
  if (level === 0) {
    body = head(id, false) + '<rect x="33" y="15" width="24" height="35" fill="none" stroke="' + ink + '" stroke-width=".8" stroke-dasharray="2.5 2"/>';
  } else if (level === 1) {
    // A motivated magnification of the dashed window in the first view: same head, same side.
    body = '<g transform="translate(-16.5 -26.1) scale(1.7)">' + head(id, true);
    for (let i = 0; i < 4; i++) {
      const x = 37 + i * 4.2, active = i === 1;
      const p = [[x, 18], [x + 9, 26], [x + 9, 40], [x, 47]];
      if (active) {
        for (let t = .08; t < .95; t += .085) {
          const [px, py] = bezier(...p, t);
          body += path("M" + px.toFixed(1) + " " + py.toFixed(1) + " l4.2 " + ((py - 32) * .07).toFixed(2), {stroke: plate, "stroke-width": 1, "vector-effect": "non-scaling-stroke"});
        }
      }
      body += path("M" + p[0] + " C" + p[1] + " " + p[2] + " " + p[3], {stroke: active ? tissue : dim, "stroke-width": active ? 2.6 : 1.4, "vector-effect": "non-scaling-stroke"});
    }
    body += '<rect x="44" y="27" width="11" height="9" fill="none" stroke="' + ink + '" stroke-width=".8" stroke-dasharray="2.5 2" vector-effect="non-scaling-stroke"/></g>';
  } else if (level === 2) {
    for (let k = 0; k < 13; k++) {
      const x = 10 + k * 8;
      body += '<rect x="' + x + '" y="13" width="4.6" height="15.5" rx="2.2" fill="' + plate + '" stroke="#9c6b62" stroke-width=".6"/>';
      body += '<rect x="' + x + '" y="31.5" width="4.6" height="15.5" rx="2.2" fill="' + plate + '" stroke="#9c6b62" stroke-width=".6"/>';
    }
    body += '<rect x="5" y="28" width="110" height="4" rx="2" fill="' + tissue + '"/>';
    body += '<rect x="63" y="10" width="11" height="21" fill="none" stroke="' + ink + '" stroke-width=".8" stroke-dasharray="2.5 2"/>';
  } else {
    body += '<rect x="6" y="9" width="108" height="15" fill="' + water + '" fill-opacity=".2"/>';
    body += '<rect x="6" y="31" width="108" height="15" fill="' + blood + '" fill-opacity=".22"/>';
    body += path("M6 27.5 H114", {stroke: plate, "stroke-width": 2.4});
    body += path("M14 16.5 H104", {stroke: water, "stroke-width": 1.3, "marker-end": "url(#" + id + "-w)"});
    body += path("M106 38.5 H16", {stroke: blood, "stroke-width": 1.3, "marker-end": "url(#" + id + "-b)"});
    body += path("M60 15 V40", {stroke: oxygen, "stroke-width": 1.6, "marker-end": "url(#" + id + "-o)"});
    body += '<text x="64" y="31" fill="' + ink + '" font-family="system-ui,sans-serif" font-size="7">O₂</text>';
  }
  return '<svg viewBox="0 0 120 60" focusable="false" aria-hidden="true">' + defs + body + "</svg>";
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Upgrade the plain breathing-route buttons into a scale ladder. The buttons keep their
// text, order and data-seek values, so keyboard use and the QA selectors are unchanged.
export function enhanceRoute(route, {onEvidence} = {}) {
  if (!route || route.dataset.enhanced) return () => {};
  route.dataset.enhanced = "ladder";
  const buttons = [...route.querySelectorAll("button[data-seek]")];
  buttons.forEach((button, index) => {
    const label = button.textContent.trim();
    const thumb = make("span", "route-thumb");
    thumb.innerHTML = thumbnail(index, "route-" + index);
    button.replaceChildren(thumb, make("span", "route-label", label));
  });
  const note = make("p", "route-note");
  note.id = "route-note";
  const noteText = make("span", "route-note-text");
  const cite = make("button", "cite-button", "Sources");
  cite.type = "button";
  note.append(noteText, " ", cite);
  route.after(note);
  const inset = make("div", "locator-inset");
  inset.setAttribute("aria-hidden", "true");
  route.closest(".instrument")?.querySelector(".stage")?.append(inset);
  let current = -1;
  return function setLevel(index, visible = true) {
    note.hidden = !visible;
    inset.hidden = !visible;
    if (!visible || index === current) return;
    if(!route.dataset.prepared){
      route.dataset.prepared="yes";
      ["operculum","arches","healthy"].forEach((name,i)=>{
        const img=new Image();
        img.alt="";
        img.onload=()=>buttons[i].querySelector(".route-thumb").replaceChildren(img);
        img.src=new URL("./lite-"+name+".webp?v=2-05028d6b",import.meta.url).href;
      });
    }
    current = index;
    const level = LEVELS[index];
    noteText.textContent = level.note;
    cite.textContent = "Sources " + level.ids.join(", ");
    cite.onclick = () => onEvidence?.({title: level.label, copy: level.note, ids: level.ids});
    inset.innerHTML = thumbnail(index, "inset-" + index);
    inset.dataset.level = level.key;
  };
}

export function renderKinds(kinds = []) {
  const list = make("ul", "kinds");
  list.setAttribute("aria-label", "Kinds of evidence in this chapter");
  for (const key of kinds) {
    const kind = KINDS[key];
    if (!kind) continue;
    const item = make("li", "kind kind--" + key);
    item.dataset.kind = key;
    item.append(make("span", "kind-glyph", kind.glyph), make("span", "kind-label", kind.label));
    item.firstChild.setAttribute("aria-hidden", "true");
    list.append(item);
  }
  return list;
}

// The closing ledger is static HTML so that it reads without JavaScript. Enhancement turns
// each citation into a control that opens the same evidence drawer as the chapters.
export function enhanceLedger(root, {onEvidence, sources} = {}) {
  if (!root) return;
  for (const cite of root.querySelectorAll("a[data-cite]")) {
    const ids = cite.dataset.cite.split(/\s+/).filter(id => sources?.[id]);
    if (!ids.length) continue;
    const item = cite.closest("li");
    const claim = item?.querySelector(".ledger-claim")?.textContent || "";
    const column = cite.closest("[data-kind]")?.dataset.kind;
    cite.addEventListener("click", (event) => {
      event.preventDefault();
      onEvidence?.({title: KINDS[column]?.label || "Evidence", copy: claim, ids});
    });
  }
}
