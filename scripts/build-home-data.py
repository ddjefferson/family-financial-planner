"""Builds data/property-tax-2024.json and data/home-insurance-2026.json from values transcribed
from the sources named below (read 2026-12-16). Run: python3 scripts/build-home-data.py"""
import json, re
PT = """Hawaii|0.27|839100|2239
Alabama|0.38|209900|788
Nevada|0.47|435400|2027
Arizona|0.48|394500|1879
Colorado|0.48|539400|2602
South Carolina|0.48|259000|1251
Idaho|0.49|418600|2038
Delaware|0.5|352000|1768
Tennessee|0.5|286700|1442
Utah|0.52|489400|2525
West Virginia|0.53|162600|865
Arkansas|0.55|188000|1040
Louisiana|0.55|216500|1180
Wyoming|0.57|309700|1767
District of Columbia|0.58|737100|4312
North Carolina|0.66|288900|1896
California|0.7|734700|5124
New Mexico|0.7|248100|1731
Mississippi|0.72|169800|1215
Montana|0.72|375800|2693
Virginia|0.73|383700|2790
Indiana|0.74|218200|1614
Kentucky|0.75|205600|1544
Florida|0.76|359000|2730
Georgia|0.77|303300|2341
Oklahoma|0.8|199800|1599
Oregon|0.81|477600|3876
Washington|0.81|564600|4556
Missouri|0.85|230300|1948
Maryland|0.97|419900|4093
North Dakota|0.99|249900|2468
Maine|1.02|296600|3036
Minnesota|1.02|329300|3357
South Dakota|1.06|257400|2724
Massachusetts|1.07|562100|5992
Alaska|1.11|352900|738
Rhode Island|1.21|404200|4900
Michigan|1.25|231600|2904
Kansas|1.29|217200|2798
Pennsylvania|1.3|254500|3311
Ohio|1.31|214800|2822
Iowa|1.39|208000|2897
Wisconsin|1.42|266500|3792
Nebraska|1.49|238600|3549
Texas|1.49|283800|4232
New York|1.55|423800|6582
Vermont|1.59|316600|5039
New Hampshire|1.66|402500|6667
Connecticut|1.81|366900|6643
Illinois|2.01|263300|5298
New Jersey|2.11|454400|9590"""
INS = dict(FL=8471,NE=5513,CO=5511,OK=5378,KS=5289,LA=5185,TX=4582,KY=4471,NC=3799,MO=3783,SD=3740,AL=3716,NM=3497,MN=3333,MT=3221,TN=3198,AR=3195,IA=3148,MI=3071,SC=2870,IN=2869,ND=2846,IL=2802,MS=2602,ID=2412,AZ=2397,RI=2379,GA=2301,MD=2242,CT=2132,MA=2112,OH=2109,WY=2075,WV=1961,VA=1939,NV=1876,NY=1844,WI=1836,UT=1771,WA=1766,CA=1653,OR=1647,DC=1558,AK=1492,DE=1461,NJ=1449,PA=1434,NH=1324,ME=1299,VT=1017,HI=738)
st = json.load(open("data/state-income-tax-2026.json"))["states"]
name2code = {v["name"]: k for k, v in st.items()}
name2code["District of Columbia"] = name2code.get("District of Columbia", "DC")
out, flags = {}, []
for line in PT.splitlines():
    n, r, v, t = line.split("|"); r = round(float(r) / 100, 6); v = int(v); t = int(t)
    code = name2code[n]
    implied = t / v
    out[code] = {"effectiveRate": r, "medianHomeValue": v, "medianTaxPaid": t}
    if abs(implied - r) > 0.0005: flags.append(f"{n}: printed rate {r:.2%} but median tax / median value = {implied:.2%}")
assert len(out) == 51 and set(out) == set(st) and set(INS) == set(st), (set(st) ^ set(out), set(st) ^ set(INS))
json.dump({"referencePeriod": "ACS 2020-2024 5-year estimates", "retrievedOn": "2026-12-16",
  "source": {"name": "U.S. Census Bureau ACS 5-year, effective rate = median real estate taxes / median home value, as tabulated by PropertyShark", "url": "https://www.propertyshark.com/info/property-taxes-by-state/"},
  "note": "State medians on owner-occupied homes. Real bills vary a lot by county and city. The rate printed by the source is used.",
  "flags": flags, "states": out}, open("data/property-tax-2024.json", "w"), indent=1)
json.dump({"referencePeriod": "2026", "retrievedOn": "2026-12-16",
  "source": {"name": "Insurance.com / Quadrant Information Services average annual homeowners premium (page updated 2026-09-21)", "url": "https://www.insurance.com/home-and-renters-insurance/home-insurance-basics/homeowners-insurance-rates-by-state"},
  "assumptions": {"policy": "HO-3", "dwellingCoverage": 300000, "deductible": 1000},
  "note": "Commercial secondary source; other publishers report different averages (e.g. MoneyGeek national average $3,548 vs $2,872 here). The engine expresses each premium as a share of the $300,000 dwelling coverage and applies it to the home price, which is a rough approximation.",
  "nationalAverage": 2872, "annualPremium": INS}, open("data/home-insurance-2026.json", "w"), indent=1)
print("flags:", flags)
