import { buildDashboard, sourcesAndAssumptions, stateCodes, stateTaxData, VA_RATINGS } from "./app/src/index.js";

const $ = (id) => document.getElementById(id);
const usd = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
const LABELS = { food: "Food", shelter: "Housing (rent or mortgage, property tax)", utilities: "Utilities", householdOperations: "Child care and home services",
  householdOther: "Household supplies and furnishings", apparel: "Clothing", transportation: "Transportation", healthInsurance: "Health insurance premiums", healthcareOther: "Doctor visits, medicine and other health costs",
  entertainment: "Entertainment", personalCare: "Personal care", education: "Education", cashContributions: "Giving", other: "Everything else" };

// Controls
const stateEl = $("state");
for (const code of [...stateCodes].sort((a, b) => stateTaxData.states[a].name.localeCompare(stateTaxData.states[b].name))) {
  stateEl.add(new Option(stateTaxData.states[code].name, code, code === "TX", code === "TX"));
}
const vaEl = $("va");
vaEl.add(new Option("None", "0"));
for (const r of VA_RATINGS) vaEl.add(new Option(r + "%", String(r)));

function read() {
  return {
    state: stateEl.value,
    kids: { under6: +$("under6").value, school: +$("school").value },
    comfort: document.querySelector("input[name=comfort]:checked").value,
    savingsRate: +$("savings").value / 100,
    vaRating: +vaEl.value,
    wages1: Math.max(+$("wages1").value || 0, 0),
    spouse2IsCNM: $("cnm").checked,
    wages2: Math.max(+$("wages2").value || 0, 0),
  };
}

function list(el, items, render) { el.replaceChildren(...items.map(render)); }
const li = (text) => { const e = document.createElement("li"); e.textContent = text; return e; };

function render() {
  const inp = read();
  $("under6-out").textContent = inp.kids.under6; $("school-out").textContent = inp.kids.school;
  $("savings-out").textContent = Math.round(inp.savingsRate * 100) + "%";
  $("wages2").disabled = inp.spouse2IsCNM;
  const d = buildDashboard(inp);

  $("comfort-word").textContent = { frugal: "frugally", comfortable: "comfortably", generous: "generously" }[inp.comfort];
  $("state-name").textContent = d.stateName;
  $("need").textContent = usd(d.needWages);
  $("net").textContent = usd(d.needNet);

  const s = $("status");
  const note = inp.spouse2IsCNM ? ` (spouse 2 at the national median nurse-midwife pay of ${usd(d.wages2)})` : "";
  s.className = "status " + (d.hasEnough ? "ok" : "short");
  s.textContent = d.hasEnough
    ? `Your pay of ${usd(d.haveWages)}${note} covers this, with about ${usd(d.gapWages)} to spare.`
    : `Your pay of ${usd(d.haveWages)}${note} is about ${usd(-d.gapWages)} short.`;

  const max = Math.max(...Object.values(d.byCategory));
  list($("bars"), Object.entries(d.byCategory).sort((a, b) => b[1] - a[1]), ([k, v]) => {
    const item = document.createElement("li");
    const row = document.createElement("div"); row.className = "row";
    const a = document.createElement("span"); a.textContent = LABELS[k] ?? k;
    const b = document.createElement("span"); b.textContent = usd(v) + " / yr";
    row.append(a, b);
    const track = document.createElement("div"); track.className = "track";
    const fill = document.createElement("div"); fill.className = "fill"; fill.style.width = Math.max((v / max) * 100, 1) + "%";
    track.append(fill); item.append(row, track); return item;
  });

  $("addchild").textContent = `Adding another child under 6 raises the pay you need by about ${usd(d.addChildDelta)} a year in ${d.stateName}.`;
  $("rank").textContent = `${d.stateName} is number ${d.rank} of ${d.of} for lowest cost, counting DC.`;
  list($("cheap"), d.cheapest, (r) => li(`${r.name}: ${usd(r.wages)}`));
  list($("costly"), d.costliest, (r) => li(`${r.name}: ${usd(r.wages)}`));
}

for (const el of document.querySelectorAll("#inputs input, #inputs select")) {
  el.addEventListener("input", render); el.addEventListener("change", render);
}
$("inputs").addEventListener("submit", (e) => e.preventDefault());

// Static panels
const info = sourcesAndAssumptions();
list($("sources"), info.sources, (x) => {
  const item = document.createElement("li");
  const a = document.createElement("a"); a.href = x.url; a.textContent = x.name; a.rel = "noopener";
  item.append(a, " (data as of " + x.asOf + ")"); return item;
});
list($("assumptions"), info.assumptions, li);
$("disclaimer").textContent = info.disclaimer;
render();
