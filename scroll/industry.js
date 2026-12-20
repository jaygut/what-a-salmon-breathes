// The periods and observations come from the FHI case file. PDF page numbers count the cover.
const entries = [
  {
    id: "week-33", tab: "Week 33", heading: "The first weekly report",
    basis: "Reported by the site",
    observation: "Stulaigh reported mortality of 1.11% for week 33. Inspectors later combined this week and the next when they recorded the total number of fish lost.",
    pages: [10],
    question: "Which pens had records of oxygen and fish behaviour from the same days?",
    limit: "The weekly figure establishes the timing of reported losses. Understanding what fish experienced would also require observations of the fish and their water."
  },
  {
    id: "week-34", tab: "Week 34", heading: "A second weekly report",
    basis: "Reported by the site",
    observation: "In week 34, the site reported mortality of 4.22%. Its records attributed the 42,073 losses across both weeks to gill infections. The contribution of each agent remains an open question.",
    pages: [10, 19],
    question: "How were the losses distributed among pens, and which water observations coincide with them?",
    limit: "The inspection gives a combined site total for these two weeks. The attribution to gill infections leaves the contribution of each detected agent unresolved."
  },
  {
    id: "inspection", tab: "7 Sep", heading: "Inspectors visit Stulaigh",
    basis: "Observed at the inspection",
    observation: "When inspectors visited on 7 September, they examined every cage, observed lethargic fish and selected five moribund salmon for examination. The later diagnostic summary recorded AGD alongside other gill changes and detections.",
    operation: "The site reported that it had harvested fish from two badly affected cages. It planned further harvests and monitoring of the remaining fish.",
    pages: [10, 19],
    question: "How did the five selected fish compare with other fish in their pens over time?",
    limit: "The diagnostic summary describes the deliberately selected fish. Inferring how the wider stock felt would require observations across fish and time."
  }
];

const style = `
  .wa-record{--wr-ink:var(--ink);--wr-muted:var(--muted);--wr-mint:var(--accent);--wr-rule:var(--line);width:100%;min-width:0;margin-block:1.4rem;padding-block:.8rem;color:var(--wr-ink)}
  .wa-record h3,.wa-record h4,.wa-record p{margin:0}
  .wa-record h3,.wa-record h4{font-family:var(--serif,Georgia,serif);font-weight:400;letter-spacing:-.025em;line-height:1.15}
  .wa-record h3{font-size:clamp(1.6rem,2.2vw,2.35rem)}
  .wa-record h4{font-size:clamp(1.25rem,1.65vw,1.72rem);margin:.42rem 0 .62rem}
  .wa-record .wr-meta,.wa-record .wr-folio{font:500 .72rem/1.55 var(--mono,monospace);color:var(--wr-muted)}
  .wa-record .wr-kind{font:500 .77rem/1.5 var(--sans,system-ui);color:var(--wr-mint)}
  .wa-record .wr-meta{margin:.35rem 0 .5rem}
  .wa-record .wr-tabs{display:flex;align-items:center;gap:clamp(.5rem,4vw,2rem);border-bottom:1px solid var(--wr-rule)}
  .wa-record button{font:inherit;cursor:pointer;color:inherit;background:transparent}
  .wa-record [role=tab]{box-sizing:border-box;min-width:44px;min-height:44px;padding:0 .15rem;text-align:center;border:0;border-bottom:2px solid transparent;font:600 .8rem/1.35 var(--sans,system-ui);color:var(--wr-muted)}
  .wa-record [role=tab][aria-selected=true]{color:var(--wr-mint);border-color:var(--wr-mint)}
  .wa-record [role=tab]:hover{color:var(--wr-ink)}
  .wa-record :is(button,a,[role=tabpanel]):focus-visible{outline:2px solid var(--wr-mint);outline-offset:3px}
  .wa-record [role=tabpanel]{padding:.9rem 0 .1rem}
  .wa-record [role=tabpanel][hidden]{display:none}
  .wa-record .wr-fact,.wa-record .wr-question{font:400 .94rem/1.57 var(--sans,system-ui);color:var(--wr-ink)}
  .wa-record .wr-folio{display:flex;flex-wrap:wrap;align-items:baseline;gap:.3em;margin:.52rem 0 .1rem}
  .wa-record .wr-folio a,.wa-record .wr-source{color:var(--wr-mint);text-decoration:underline;text-underline-offset:.22em}
  .wa-record .wr-operation{margin-top:.7rem}
  .wa-record .wr-question-box{margin-top:.8rem;padding:.1rem 0 .1rem .85rem;border-left:1px solid var(--wr-rule)}
  .wa-record .wr-question{margin:.26rem 0 .1rem}
  .wa-record .wr-source{padding:.2rem 0;min-height:32px;border:0;font:550 .76rem/1.45 var(--sans,system-ui)}
  @media(prefers-reduced-motion:no-preference){.wa-record [role=tabpanel]:not([hidden]){animation:wa-record-enter 180ms ease-out}@keyframes wa-record-enter{from{opacity:.6}to{opacity:1}}}
  @media print{.wa-record .wr-tabs,.wa-record .wr-source{display:none}.wa-record [role=tabpanel][hidden]{display:block}.wa-record{--wr-ink:#071719;--wr-muted:#27483d;--wr-mint:#204f42}}
`;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function appendEvidenceButton(parent, onEvidence, label, title, copy, ids) {
  if (!onEvidence) return;
  const button = element("button", "wr-source", label);
  button.type = "button";
  button.addEventListener("click", () => onEvidence({title, copy, ids}));
  parent.append(button);
}

function linkFolios(section, sources) {
  if (!sources?.I01?.url) return;
  const url = new URL(sources.I01.url);
  if (url.protocol !== "https:") return;
  for (const folio of section.querySelectorAll("[data-folio]")) {
    const link = element("a", "", folio.textContent);
    url.hash = "page=" + folio.dataset.folio;
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.setAttribute("aria-label", "Open Scottish inspection case 2022-0418, PDF page " + folio.dataset.folio);
    folio.replaceChildren(link);
  }
}

let instanceCount = 0;

export function renderIndustry(container, {onEvidence, sources} = {}) {
  const prefix = "stulaigh-record-" + ++instanceCount;
  const section = element("section", "wa-record");
  const sheet = element("style", "", style);
  const title = element("h3", "", "The inspection record");
  title.id = prefix + "-title";
  section.setAttribute("aria-labelledby", title.id);
  const tabs = element("div", "wr-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Historical reporting period");
  section.append(sheet, title, element("p", "wr-meta", "Stulaigh · Case 2022-0418"), tabs);
  const panels = [];

  function activate(index, focus = false) {
    for (const [i, panel] of panels.entries()) {
      const selected = i === index;
      panel.tab.setAttribute("aria-selected", String(selected));
      panel.tab.tabIndex = selected ? 0 : -1;
      panel.body.hidden = !selected;
    }
    section.dataset.period = entries[index].id;
    if (focus) panels[index].tab.focus();
  }

  entries.forEach((entry, index) => {
    const tab = element("button", "", entry.tab);
    tab.type = "button";
    tab.id = prefix + "-" + entry.id + "-tab";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", prefix + "-" + entry.id);
    if (entry.id === "inspection") tab.setAttribute("aria-label", "7 September 2022 inspection");
    tab.addEventListener("click", () => activate(index));
    tab.addEventListener("keydown", event => {
      const last = entries.length - 1;
      const next = {
        ArrowRight: (index + 1) % entries.length,
        ArrowLeft: (index + last) % entries.length,
        Home: 0,
        End: last
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      activate(next, true);
    });
    tabs.append(tab);
    const body = element("div", "wr-entry");
    body.id = prefix + "-" + entry.id;
    body.setAttribute("role", "tabpanel");
    body.setAttribute("aria-labelledby", tab.id);
    body.tabIndex = 0;
    body.append(element("p", "wr-kind", entry.basis), element("h4", "", entry.heading), element("p", "wr-fact", entry.observation));
    if (entry.operation) {
      const operation = element("div", "wr-operation");
      operation.append(element("p", "wr-kind", "Farm operations recorded at the visit"), element("p", "wr-fact", entry.operation));
      body.append(operation);
    }
    const folio = element("p", "wr-folio", "I01 · Fish Health Inspectorate ·");
    entry.pages.forEach((number, i) => {
      const marker = element("span", "", "PDF p. " + number);
      marker.dataset.folio = number;
      if (i) folio.append(" / ");
      folio.append(marker);
    });
    body.append(folio);
    appendEvidenceButton(body, onEvidence, "Read the inspection evidence", entry.heading, [entry.observation, entry.operation].filter(Boolean).join(" "), ["I01"]);
    const question = element("div", "wr-question-box");
    question.append(element("p", "wr-kind", "Question for welfare interpretation"), element("p", "wr-question", entry.question));
    appendEvidenceButton(question, onEvidence, "Evidence and limits", entry.question, entry.limit, ["I01","W01"]);
    body.append(question);
    section.append(body);
    panels.push({tab, body});
  });
  activate(0);
  container.replaceChildren(section);
  if (sources) linkFolios(section, sources);
  else fetch(new URL("../research/sources.json?v=2-05028d6b", import.meta.url))
    .then(response => response.ok ? response.json() : null)
    .then(register => linkFolios(section, register))
    .catch(() => {}); // The page numbers and the evidence-drawer controls remain available offline.
}

