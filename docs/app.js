import { buildDashboard, homeAffordability, mortgageRates, sourcesAndAssumptions, stateCodes, stateTaxData, VA_RATINGS } from "./app/src/index.js?v=2";

const $ = (id) => document.getElementById(id);
const usd = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
const LABELS = { food: "Food", shelter: "Housing (rent or mortgage, property tax)", utilities: "Utilities", householdOperations: "Child care and home services",
  householdOther: "Household supplies and furnishings", apparel: "Clothing", transportation: "Transportation", healthInsurance: "Health insurance premiums", healthcareOther: "Doctor visits, medicine and other health costs",
  entertainment: "Entertainment", personalCare: "Personal care", education: "Education", cashContributions: "Giving", other: "Everything else" };

$("rate").value = String(+(mortgageRates.pmms.fixed30 * 100).toFixed(2));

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
  renderHome(inp, d);
}

function renderHome(inp, d) {
  const rate = +$("rate").value / 100;
  $("rate-out").textContent = (rate * 100).toFixed(2) + "% (national average " + (mortgageRates.pmms.fixed30 * 100).toFixed(2) + "% on " + mortgageRates.pmms.asOf + ")";
  document.querySelector(".home-state").textContent = d.stateName;
  const loanType = $("loantype").value;
  const h = homeAffordability({
    state: inp.state, qualifyingIncome: d.haveWages + d.va, monthlyDebts: Math.max(+$("debts").value || 0, 0),
    downPayment: Math.max(+$("down").value || 0, 0), annualRate: rate, loanType, vaRating: inp.vaRating,
    monthlyHoa: Math.max(+$("hoa").value || 0, 0),
  });
  $("home-price").textContent = h.maxPrice > 0 ? "About " + usd(h.maxPrice) : "Not within reach with these inputs";
  $("home-rule").textContent = `Monthly housing budget: ${usd(h.monthlyBudget)}. The ${h.bindingRule === "front-end" ? "28% housing-cost" : "36% total-debt"} guideline sets the limit. Lenders vary, and some approve higher ratios.`;
  const b = h.piti;
  list($("home-breakdown"), [
    `Principal and interest: ${usd(b.pi)} a month`, `Property tax (${(h.propertyTaxRate * 100).toFixed(2)}% of price a year): ${usd(b.tax)}`,
    `Homeowners insurance: ${usd(b.insurance)}`, ...(b.pmi > 0 ? [`Mortgage insurance (assumed 0.6% a year of the loan): ${usd(b.pmi)}`] : []),
    ...(b.hoa > 0 ? [`HOA: ${usd(b.hoa)}`] : []), `Total: ${usd(b.total)} a month`,
  ], li);
  $("home-va").textContent = loanType === "va"
    ? (h.fundingFeeExempt ? "VA funding fee: waived, because a disability rating above 0% exempts the veteran. No mortgage insurance on VA loans."
      : `VA funding fee: ${(h.fundingFeeRate * 100).toFixed(2)}% of the loan, financed into it. A VA disability rating above 0% would waive it.`)
    : (h.downPaymentPct < 0.2 && h.maxPrice > 0 ? `Your down payment is ${(h.downPaymentPct * 100).toFixed(1)}% of the price, so mortgage insurance applies. A VA loan has none.` : "");
  $("home-rate").textContent = h.maxPrice > 0 ? `If the rate were 1 point higher, this home's payment would rise about ${usd(h.onePointHigherRate.monthlyDelta)} a month and lifetime interest about ${usd(h.onePointHigherRate.lifetimeInterestDelta)}.` : "";
  $("home-median").textContent = h.maxPrice > 0 ? `For comparison, the median home value in ${d.stateName} is ${usd(h.stateMedianHomeValue)} (Census survey).` : "";
}

for (const el of document.querySelectorAll("#inputs input, #inputs select, #home input, #home select")) {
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
