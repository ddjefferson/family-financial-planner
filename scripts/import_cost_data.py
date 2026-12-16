"""Rebuild data/rpp-2025.json and data/spending-baseline-2025.json from the raw government files in data/raw/.
Run: python3 -I scripts/import_cost_data.py   (needs openpyxl)
Sources: BEA SARPP (regional price parities by state) and BLS CE Table 1502 (composition of consumer unit)."""
import csv, io, json, warnings, zipfile
from pathlib import Path
warnings.filterwarnings("ignore")
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
names = {v["name"]: k for k, v in json.load(open(ROOT / "data/state-income-tax-2026.json"))["states"].items()}

# ---- BEA RPP ----
z = zipfile.ZipFile(ROOT / "data/raw/SARPP.zip")
rows = list(csv.reader(io.TextIOWrapper(z.open("SARPP_STATE_2008_2025.csv"), encoding="latin-1")))
hdr = rows[0]; yi = hdr.index("2025")
LINES = {"1": "allItems", "2": "goods", "3": "housing", "4": "utilities", "5": "otherServices"}
us, states = {}, {}
for r in rows[1:]:
    if len(r) < len(hdr) or r[4].strip() not in LINES: continue
    key, nm, val = LINES[r[4].strip()], r[1].strip(), float(r[yi])
    if nm == "United States": us[key] = val
    else: states.setdefault(names[nm], {})[key] = val
assert len(states) == 51 and all(len(v) == 5 for v in states.values()) and len(us) == 5
json.dump({
    "referencePeriod": "2025", "releaseDate": "2026-12-10", "retrievedOn": "2026-12-16",
    "source": {"name": "BEA Regional Price Parities by state, table SARPP (downloaded ZIP)", "url": "https://apps.bea.gov/regional/downloadzip.htm"},
    "note": "Index, U.S. = 100. The U.S. row is not exactly 100 for sub-lines (housing, utilities), so the engine divides each state by the U.S. value for the same line.",
    "us": us, "states": states}, open(ROOT / "data/rpp-2025.json", "w"), indent=1)

# ---- BLS CE ----
ws = openpyxl.load_workbook(ROOT / "data/raw/cu-composition-2025.xlsx", data_only=True).active
R = list(ws.iter_rows(values_only=True))
COLS = {"coupleOnly": 3, "withChildrenTotal": 4, "oldestUnder6": 5, "oldest6to17": 6}
def mean(label):
    for i, r in enumerate(R):
        if (r[0] or "").strip() == label and (R[i + 1][0] or "").strip() == "Mean":
            return {k: float(R[i + 1][c]) for k, c in COLS.items()}
    raise KeyError(label)
def add(*ds): return {k: round(sum(d[k] for d in ds), 2) for k in COLS}
cat = {
    "food": mean("Food"), "shelter": mean("Shelter"), "utilities": mean("Utilities, fuels, and public services"),
    "householdOperations": mean("Household operations"),
    "householdOther": add(mean("Housekeeping supplies"), mean("Household furnishings and equipment")),
    "apparel": mean("Apparel and services"), "transportation": mean("Transportation"),
    "healthInsurance": mean("Health insurance"), "healthcareOther": {k: round(mean("Healthcare")[k] - mean("Health insurance")[k], 2) for k in COLS},
    "entertainment": mean("Entertainment"), "personalCare": mean("Personal care products and services"),
    "education": mean("Education"), "cashContributions": mean("Cash contributions"),
    "other": add(mean("Alcoholic beverages"), mean("Tobacco products and smoking supplies"), mean("Reading"), mean("Miscellaneous")),
}
total = mean("Average annual expenditures"); insurance = mean("Personal insurance and pensions")
for k in COLS:  # categories must reconcile with BLS total minus personal insurance & pensions
    assert abs(sum(c[k] for c in cat.values()) - (total[k] - insurance[k])) < 2, k
kids = next(r for r in R if (r[0] or "").strip() == "Children under 18")
json.dump({
    "referencePeriod": "2025", "retrievedOn": "2026-12-16",
    "source": {"name": "BLS Consumer Expenditure Surveys, Table 1502 Composition of consumer unit, 2025 (xlsx)", "url": "https://www.bls.gov/cex/tables/calendar-year/mean-item-share-average-standard-error/cu-composition-2025.xlsx"},
    "caveats": ["Averages of different household types, not a controlled comparison: married couples without children skew older (more owned-outright homes, higher health spending).",
                "2025 CE data were affected by the 2025 federal government shutdown; see https://www.bls.gov/cex/2025-federal-government-shutdown-impact-ce.htm",
                "Excludes 'Personal insurance and pensions' (Social Security and retirement contributions); the tax engine and savings rate cover those.",
                "Household operations includes paid child care and babysitting."],
    "averageChildrenUnder18": {"oldestUnder6": float(kids[5]), "oldest6to17": float(kids[6])},
    "annualSpendingByCategory": cat,
    "totalExcludingInsuranceAndPensions": {k: round(total[k] - insurance[k], 2) for k in COLS}},
    open(ROOT / "data/spending-baseline-2025.json", "w"), indent=1)
print("ok", len(states), "states;", len(cat), "categories")
