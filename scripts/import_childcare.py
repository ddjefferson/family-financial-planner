"""Rebuild data/childcare-2022.json from the DOL Women's Bureau NDCP state-level workbook in data/raw/.
Run: python3 -I scripts/import_childcare.py   (needs openpyxl)"""
import json, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
import openpyxl
ROOT = Path(__file__).resolve().parent.parent
names = {v["name"]: k for k, v in json.load(open(ROOT / "data/state-income-tax-2026.json"))["states"].items()}
ws = openpyxl.load_workbook(ROOT / "data/raw/NDCP2022-state-level-estimates-and-rankings.xlsx", data_only=True).active
R = list(ws.iter_rows(values_only=True)); H = {h: i for i, h in enumerate(R[0])}
out, pop = {}, {}
for r in R[1:]:
    if r[H["STUDYYEAR"]] != 2022 or r[0] not in names: continue
    code, kind = names[r[0]], r[H["TYPE"]].lower()
    price = {a: r[H["MEDIAN_%s_PRICE" % a.upper()]] for a in ("infant", "toddler", "preschool", "schoolage")}
    out.setdefault(code, {})[kind] = price
    pop[code] = {"infant": r[H["INFANT_POPULATION"]], "toddler": r[H["TODDLER_POPULATION"]], "preschool": r[H["PRESCHOOL_POPULATION"]], "schoolage": r[H["SCHOOL_AGE_POPULATION"]]}
missing = [(c, k) for c in out for k in ("center", "family") for a, v in out[c].get(k, {}).items() if v in (None, 0)]
center_ok = {c: all(out[c]["center"][a] for a in out[c]["center"]) for c in out if "center" in out[c]}
json.dump({
    "studyYear": 2022, "retrievedOn": "2026-12-16",
    "source": {"name": "U.S. DOL Women's Bureau, National Database of Childcare Prices: State-Level Estimates and Affordability Rankings 2022 (XLSX)", "url": "https://www.dol.gov/agencies/wb/topics/childcare"},
    "unit": "median full-time weekly price per child in 2022 dollars (school-age is before/after-school care); multiply by 52 for a year",
    "ageGroups": {"infant": "0-23 months", "toddler": "24-35 months", "preschool": "36-60 months", "schoolage": "5-12 years"},
    "note": "Prices come from each state's Market Rate Survey, so they are what providers charge, not what subsidized families pay.",
    "states": out, "population": pop}, open(ROOT / "data/childcare-2022.json", "w"), indent=1)
print(len(out), "states; missing center prices:", [c for c, ok in center_ok.items() if not ok], "; zero/None entries:", len(missing))
