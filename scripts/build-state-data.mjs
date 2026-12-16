// One-off generator: encodes the Tax Foundation 2026 MFJ table (retrieved 2026-12-16) into data/state-income-tax-2026.json
const T = [
["AL","Alabama","2 0;4 1000;5 6000",8500,3000,0],["AK","Alaska","",0,0,0],["AZ","Arizona","2.5 0",16700,0,0],
["AR","Arkansas","2 0;3.9 4600",4940,0,58],
["CA","California","1 0;2 22158;4 52528;6 82904;8 115084;9.3 145448;10.3 742958;11.3 891542;12.3 1000000;13.3 1485906",11080,0,306],
["CO","Colorado","4.4 0",32200,0,0],
["CT","Connecticut","2 0;4.5 20000;5.5 100000;6 200000;6.5 400000;6.9 500000;6.99 1000000",0,24000,0],
["DE","Delaware","0 0;2.2 2000;3.9 5000;4.8 10000;5.2 20000;5.55 25000;6.6 60000",6500,0,220],
["FL","Florida","",0,0,0],["GA","Georgia","5.19 0",24000,0,0],
["HI","Hawaii","1.4 0;3.2 19200;5.5 28800;6.4 38400;6.8 48000;7.2 72000;7.6 96000;7.9 250000;8.25 350000;9 450000;10 550000;11 650000",8800,2288,0],
["ID","Idaho","0 0;5.3 9622",32200,0,0],["IL","Illinois","4.95 0",0,5850,0],["IN","Indiana","2.95 0",0,2000,0],
["IA","Iowa","3.8 0",32200,0,80],["KS","Kansas","5.2 0;5.58 46000",8240,18320,0],["KY","Kentucky","3.5 0",3360,0,0],
["LA","Louisiana","3 0",25750,0,0],["ME","Maine","5.8 0;6.75 54849;7.15 129749",16700,10600,0],
["MD","Maryland","2 0;3 1000;4 2000;4.75 3000;5 150000;5.25 175000;5.5 225000;5.75 300000;6.25 600000;6.5 1200000",6700,6400,0],
["MA","Massachusetts","5 0;9 1083150",0,8800,0],["MI","Michigan","4.25 0",0,11800,0],
["MN","Minnesota","5.35 0;6.8 48700;7.85 193480;9.85 337930",30600,0,0],["MS","Mississippi","0 0;4 10000",4600,12000,0],
["MO","Missouri","0 0;2 1348;2.5 2696;3 4044;3.5 5392;4 6740;4.5 8088;4.7 9436",32200,0,0],
["MT","Montana","4.7 0;5.65 95000",32200,0,0],["NE","Nebraska","2.46 0;3.51 8250;4.55 49530",17700,0,352],
["NV","Nevada","",0,0,0],["NH","New Hampshire","",0,0,0],
["NJ","New Jersey","1.4 0;1.75 20000;2.45 50000;3.5 70000;5.53 80000;6.37 150000;8.97 500000;10.75 1000000",0,2000,0],
["NM","New Mexico","1.5 0;3.2 8000;4.3 25000;4.7 50000;4.9 100000;5.9 315000",32200,0,0],
["NY","New York","3.9 0;4.4 17150;5.15 23600;5.4 27900;5.9 161550;6.85 323200;9.65 2155350;10.3 5000000;10.9 25000000",16050,0,0],
["NC","North Carolina","3.99 0",25500,0,0],["ND","North Dakota","0 0;1.95 80975;2.5 298075",32200,0,0],
["OH","Ohio","0 0;2.75 26050",0,4800,0],["OK","Oklahoma","0 0;2.5 7500;3.5 9800;4.5 14400",12700,2000,0],
["OR","Oregon","4.75 0;6.75 9100;8.75 22800;9.9 250000",5820,0,512],["PA","Pennsylvania","3.07 0",0,0,0],
["RI","Rhode Island","3.75 0;4.75 82050;5.99 186450",22400,10500,0],["SC","South Carolina","0 0;3 3640;6 18230",16700,0,0],
["SD","South Dakota","",0,0,0],["TN","Tennessee","",0,0,0],["TX","Texas","",0,0,0],
["UT","Utah","4.5 0",0,0,1932],["VT","Vermont","3.35 0;6.6 82500;7.6 199450;8.75 304000",15300,10600,0],
["VA","Virginia","2 0;3 3000;5 5000;5.75 17000",17500,1860,0],["WA","Washington","",0,0,0],
["WV","West Virginia","2.22 0;2.96 10000;3.33 25000;4.44 40000;4.82 60000",0,4000,0],
["WI","Wisconsin","3.5 0;4.4 20150;5.3 69260;7.65 443630",25840,1400,0],["WY","Wyoming","",0,0,0],
["DC","District of Columbia","4 0;6 10000;6.5 40000;8.5 60000;9.25 250000;9.75 500000;10.75 1000000",32200,0,0],
];
const states = {};
for (const [code,name,br,std,ex,credit] of T) {
  let brackets = br ? br.split(";").map(s=>{const [r,f]=s.split(" ");return {rate:+(+r/100).toFixed(6),from:+f}}) : [];
  if (brackets.length && brackets[0].from>0) brackets.unshift({rate:0,from:0});
  states[code] = { name, brackets, standardDeduction:std, personalExemption:ex, credit };
  if (code==="WA") states[code].note = "Wages not taxed; WA taxes capital gains only.";
  if (code==="UT") states[code].note = "Utah uses a taxpayer credit instead of a standard deduction; its income phase-out is not modeled.";
}
const out = {
  taxYear: 2026, filingStatus: "marriedFilingJointly", retrievedOn: "2026-12-16",
  sources: [{ name: "Tax Foundation: 2026 State Individual Income Tax Rates and Brackets (as of Jan 1, 2026)", url: "https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/" }],
  sourceStatus: "secondary source; verify each state against its revenue agency before launch",
  simplifications: ["no dependent exemptions or credits", "no deduction of federal tax where a state allows it", "no local income taxes (cities, counties)", "no income-based phase-outs of exemptions or credits", "state treatment of retirement, military or VA income not modeled (VA disability compensation is not taxed)"],
  states,
};
import { writeFileSync } from "node:fs";
writeFileSync("data/state-income-tax-2026.json", JSON.stringify(out, null, 1));
console.log(Object.keys(states).length);
