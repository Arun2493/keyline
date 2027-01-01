// newsroom/src/pen.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// src/lib/cluster.ts
var STOP = new Set(
  "a an the and or but if then than that this these those is are was were be been being am do does did done has have had having will would can could should may might must shall not no nor so as at by for from in into of off on onto out over per to too under until up upon via with without within about above after again against all almost also although always among amid another any around because before behind below between both during each either else ever every few first following four five six seven eight nine ten get gets getting give given goes going gone got here how however i it its itself just last least less let like made make makes many me more most much my near need needs never new next now old once one only other others our ours own said same say says saying second see seen since some something still such take takes taken tell than their them they think three through thus time times today tomorrow tonight two us use used using very want wants was way we week well went what whats when where which while who whom whose why win yes yet you your year years day days month months monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december news report reports reported reporting according live update updates updated latest video watch photos read analysis opinion explainer exclusive breaking people man men woman women amid could told he she his her hers him set back down part show shows look looks big top best good great world global country countries state states official officials".split(" ")
);
var fold = (s) => {
  try {
    return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return s;
  }
};
var root = (w) => {
  if (/[\u0b80-\u0d7f]/.test(w)) return (new RegExp("^(?:\\p{L}\\p{M}*){1,4}", "u").exec(w.replace(/[\u200c\u200d]/g, ""))?.[0] ?? w).replace(new RegExp("\\p{M}+$", "u"), "");
  const t = w.replace(/^(?:وال|بال|ال|لل|و)(?=.{3})/, "").replace(new RegExp("\\p{M}+$", "u"), "");
  return t.length > 5 ? t.slice(0, Math.max(4, Math.ceil(t.length * 0.72))) : t || w;
};
var stem = (w) => {
  if (/[^\u0000-\u024f]/.test(w)) return root(w);
  if (w.length > 6 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 5 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 5 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es") && !/(ss|x|sh|ch)es$/.test(w)) return w.slice(0, -1).replace(/e$/, "");
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w.length > 5 && w.endsWith("e") ? w.slice(0, -1) : w;
};
function tokens(s) {
  return (fold(s).toLowerCase().replace(/['’]s\b/g, "").replace(/\bu\.\s?s\.?(?=\W|$)/g, "usa").replace(/\bu\.\s?k\.?(?=\W|$)/g, "britain").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);
}
var PARTY = /\bnew year['’]?s?['’]? (eve|day|fireworks|celebrations?|part(y|ies)|countdown|concert)\b|\b(ring(s|ing)?|usher(s|ed|ing)?|sees?|saw|seeing|brings?|brought) in (the )?(new year|20\d\d)\b|\b(welcom(es?|ed|ing)|celebrat(es?|ed|ing|ions?)|greet(s|ed|ing)?|count(s|ed|ing)? down|countdown|fireworks|farewell|goodbye)\b.*\b(new year|20\d\d)\b|\bnew year\b.*\b(welcom(es?|ed|ing)|celebrat(es?|ed|ing|ions?)|fireworks|countdown|revell?ers)\b/i;
var SAD = /\b(killed|dead|dies|died|deaths?|injured|crash\w*|attack\w*|shooting|shot|stabbed|fire|explosion|blast|police|arrest\w*|ban(s|ned)?|storm)\b/i;
var BYE = /\b(farewell|goodbye|adieu|good riddance) to (a|the|an? \w+) year\b|\byear (that was|in review)\b/i;
var isParty = (headline) => PARTY.test(headline) && !SAD.test(headline) || BYE.test(headline);
var landsOf = (docs) => new Set(new Map(docs.filter((d) => d.country).map((d) => [d.outlet, d.country])).values()).size || 1;

// src/data/geo.json
var geo_default = { countries: { AW: { name: "Aruba", region: "north-america", lat: 12.5, lng: -70, id: "533" }, AF: { name: "Afghanistan", region: "asia", lat: 33, lng: 65, id: "004" }, AO: { name: "Angola", region: "africa", lat: -12.5, lng: 18.5, id: "024" }, AI: { name: "Anguilla", region: "north-america", lat: 18.3, lng: -63.2, id: "660" }, AX: { name: "\xC5land Islands", region: "europe", lat: 60.1, lng: 19.9, id: "248" }, AL: { name: "Albania", region: "europe", lat: 41, lng: 20, id: "008" }, AD: { name: "Andorra", region: "europe", lat: 42.5, lng: 1.5, id: "020" }, AE: { name: "UAE", region: "middle-east", lat: 24, lng: 54, id: "784" }, AR: { name: "Argentina", region: "south-america", lat: -34, lng: -64, id: "032" }, AM: { name: "Armenia", region: "asia", lat: 40, lng: 45, id: "051" }, AS: { name: "American Samoa", region: "oceania", lat: -14.3, lng: -170, id: "016" }, AG: { name: "Antigua and Barbuda", region: "north-america", lat: 17.1, lng: -61.8, id: "028" }, AU: { name: "Australia", region: "oceania", lat: -27, lng: 133, id: "036" }, AT: { name: "Austria", region: "europe", lat: 47.3, lng: 13.3, id: "040" }, AZ: { name: "Azerbaijan", region: "asia", lat: 40.5, lng: 47.5, id: "031" }, BI: { name: "Burundi", region: "africa", lat: -3.5, lng: 30, id: "108" }, BE: { name: "Belgium", region: "europe", lat: 50.8, lng: 4, id: "056" }, BJ: { name: "Benin", region: "africa", lat: 9.5, lng: 2.3, id: "204" }, BF: { name: "Burkina Faso", region: "africa", lat: 13, lng: -2, id: "854" }, BD: { name: "Bangladesh", region: "asia", lat: 24, lng: 90, id: "050" }, BG: { name: "Bulgaria", region: "europe", lat: 43, lng: 25, id: "100" }, BH: { name: "Bahrain", region: "middle-east", lat: 26, lng: 50.6, id: "048" }, BS: { name: "Bahamas", region: "north-america", lat: 24.3, lng: -76, id: "044" }, BA: { name: "Bosnia", region: "europe", lat: 44, lng: 18, id: "070" }, BL: { name: "Saint Barth\xE9lemy", region: "north-america", lat: 18.5, lng: -63.4, id: "652" }, SH: { name: "Saint Helena, Ascension and Tristan da Cunha", region: "africa", lat: -15.9, lng: -5.7, id: "654" }, BY: { name: "Belarus", region: "europe", lat: 53, lng: 28, id: "112" }, BZ: { name: "Belize", region: "north-america", lat: 17.3, lng: -88.7, id: "084" }, BM: { name: "Bermuda", region: "north-america", lat: 32.3, lng: -64.7, id: "060" }, BO: { name: "Bolivia", region: "south-america", lat: -17, lng: -65, id: "068" }, BQ: { name: "Caribbean Netherlands", region: "north-america", lat: 12.2, lng: -68.2, id: "535" }, BR: { name: "Brazil", region: "south-america", lat: -10, lng: -55, id: "076" }, BB: { name: "Barbados", region: "north-america", lat: 13.2, lng: -59.5, id: "052" }, BN: { name: "Brunei", region: "asia", lat: 4.5, lng: 114.7, id: "096" }, BT: { name: "Bhutan", region: "asia", lat: 27.5, lng: 90.5, id: "064" }, BW: { name: "Botswana", region: "africa", lat: -22, lng: 24, id: "072" }, CF: { name: "Central African Republic", region: "africa", lat: 7, lng: 21, id: "140" }, CA: { name: "Canada", region: "north-america", lat: 60, lng: -95, id: "124" }, CC: { name: "Cocos (Keeling) Islands", region: "oceania", lat: -12.5, lng: 96.8, id: "166" }, CH: { name: "Switzerland", region: "europe", lat: 47, lng: 8, id: "756" }, CL: { name: "Chile", region: "south-america", lat: -30, lng: -71, id: "152" }, CN: { name: "China", region: "asia", lat: 35, lng: 105, id: "156" }, CI: { name: "Ivory Coast", region: "africa", lat: 8, lng: -5, id: "384" }, CM: { name: "Cameroon", region: "africa", lat: 6, lng: 12, id: "120" }, CD: { name: "DR Congo", region: "africa", lat: 0, lng: 25, id: "180" }, CG: { name: "Congo", region: "africa", lat: -1, lng: 15, id: "178" }, CK: { name: "Cook Islands", region: "oceania", lat: -21.2, lng: -159.8, id: "184" }, CO: { name: "Colombia", region: "south-america", lat: 4, lng: -72, id: "170" }, KM: { name: "Comoros", region: "africa", lat: -12.2, lng: 44.3, id: "174" }, CV: { name: "Cape Verde", region: "africa", lat: 16, lng: -24, id: "132" }, CR: { name: "Costa Rica", region: "north-america", lat: 10, lng: -84, id: "188" }, CU: { name: "Cuba", region: "north-america", lat: 21.5, lng: -80, id: "192" }, CW: { name: "Cura\xE7ao", region: "north-america", lat: 12.1, lng: -68.9, id: "531" }, CX: { name: "Christmas Island", region: "oceania", lat: -10.5, lng: 105.7, id: "162" }, KY: { name: "Cayman Islands", region: "north-america", lat: 19.5, lng: -80.5, id: "136" }, CY: { name: "Cyprus", region: "middle-east", lat: 35, lng: 33, id: "196" }, CZ: { name: "Czechia", region: "europe", lat: 49.8, lng: 15.5, id: "203" }, DE: { name: "Germany", region: "europe", lat: 51, lng: 9, id: "276" }, DJ: { name: "Djibouti", region: "africa", lat: 11.5, lng: 43, id: "262" }, DM: { name: "Dominica", region: "north-america", lat: 15.4, lng: -61.3, id: "212" }, DK: { name: "Denmark", region: "europe", lat: 56, lng: 10, id: "208" }, DO: { name: "Dominican Republic", region: "north-america", lat: 19, lng: -70.7, id: "214" }, DZ: { name: "Algeria", region: "africa", lat: 28, lng: 3, id: "012" }, EC: { name: "Ecuador", region: "south-america", lat: -2, lng: -77.5, id: "218" }, EG: { name: "Egypt", region: "africa", lat: 27, lng: 30, id: "818" }, ER: { name: "Eritrea", region: "africa", lat: 15, lng: 39, id: "232" }, EH: { name: "Western Sahara", region: "africa", lat: 24.5, lng: -13, id: "732" }, ES: { name: "Spain", region: "europe", lat: 40, lng: -4, id: "724" }, EE: { name: "Estonia", region: "europe", lat: 59, lng: 26, id: "233" }, ET: { name: "Ethiopia", region: "africa", lat: 8, lng: 38, id: "231" }, FI: { name: "Finland", region: "europe", lat: 64, lng: 26, id: "246" }, FJ: { name: "Fiji", region: "oceania", lat: -18, lng: 175, id: "242" }, FK: { name: "Falkland Islands", region: "south-america", lat: -51.7, lng: -59, id: "238" }, FR: { name: "France", region: "europe", lat: 46, lng: 2, id: "250" }, FO: { name: "Faroe Islands", region: "europe", lat: 62, lng: -7, id: "234" }, FM: { name: "Micronesia", region: "oceania", lat: 6.9, lng: 158.3, id: "583" }, GA: { name: "Gabon", region: "africa", lat: -1, lng: 11.8, id: "266" }, GB: { name: "United Kingdom", region: "europe", lat: 54, lng: -2, id: "826" }, GE: { name: "Georgia", region: "asia", lat: 42, lng: 43.5, id: "268" }, GG: { name: "Guernsey", region: "europe", lat: 49.5, lng: -2.6, id: "831" }, GH: { name: "Ghana", region: "africa", lat: 8, lng: -2, id: "288" }, GI: { name: "Gibraltar", region: "europe", lat: 36.1, lng: -5.3, id: "292" }, GN: { name: "Guinea", region: "africa", lat: 11, lng: -10, id: "324" }, GP: { name: "Guadeloupe", region: "north-america", lat: 16.3, lng: -61.6, id: "312" }, GM: { name: "Gambia", region: "africa", lat: 13.5, lng: -16.6, id: "270" }, GW: { name: "Guinea-Bissau", region: "africa", lat: 12, lng: -15, id: "624" }, GQ: { name: "Equatorial Guinea", region: "africa", lat: 2, lng: 10, id: "226" }, GR: { name: "Greece", region: "europe", lat: 39, lng: 22, id: "300" }, GD: { name: "Grenada", region: "north-america", lat: 12.1, lng: -61.7, id: "308" }, GL: { name: "Greenland", region: "north-america", lat: 72, lng: -40, id: "304" }, GT: { name: "Guatemala", region: "north-america", lat: 15.5, lng: -90.2, id: "320" }, GF: { name: "French Guiana", region: "south-america", lat: 4, lng: -53, id: "254" }, GU: { name: "Guam", region: "oceania", lat: 13.5, lng: 144.8, id: "316" }, GY: { name: "Guyana", region: "south-america", lat: 5, lng: -59, id: "328" }, HK: { name: "Hong Kong", region: "asia", lat: 22.3, lng: 114.2, id: "344" }, HN: { name: "Honduras", region: "north-america", lat: 15, lng: -86.5, id: "340" }, HR: { name: "Croatia", region: "europe", lat: 45.2, lng: 15.5, id: "191" }, HT: { name: "Haiti", region: "north-america", lat: 19, lng: -72.4, id: "332" }, HU: { name: "Hungary", region: "europe", lat: 47, lng: 20, id: "348" }, ID: { name: "Indonesia", region: "asia", lat: -5, lng: 120, id: "360" }, IM: { name: "Isle of Man", region: "europe", lat: 54.3, lng: -4.5, id: "833" }, IN: { name: "India", region: "asia", lat: 20, lng: 77, id: "356" }, IO: { name: "British Indian Ocean Territory", region: "africa", lat: -6, lng: 71.5, id: "086" }, IE: { name: "Ireland", region: "europe", lat: 53, lng: -8, id: "372" }, IR: { name: "Iran", region: "middle-east", lat: 32, lng: 53, id: "364" }, IQ: { name: "Iraq", region: "middle-east", lat: 33, lng: 44, id: "368" }, IS: { name: "Iceland", region: "europe", lat: 65, lng: -18, id: "352" }, IL: { name: "Israel", region: "middle-east", lat: 31.5, lng: 35.1, id: "376" }, IT: { name: "Italy", region: "europe", lat: 42.8, lng: 12.8, id: "380" }, JM: { name: "Jamaica", region: "north-america", lat: 18.3, lng: -77.5, id: "388" }, JE: { name: "Jersey", region: "europe", lat: 49.3, lng: -2.2, id: "832" }, JO: { name: "Jordan", region: "middle-east", lat: 31, lng: 36, id: "400" }, JP: { name: "Japan", region: "asia", lat: 36, lng: 138, id: "392" }, KZ: { name: "Kazakhstan", region: "asia", lat: 48, lng: 68, id: "398" }, KE: { name: "Kenya", region: "africa", lat: 1, lng: 38, id: "404" }, KG: { name: "Kyrgyzstan", region: "asia", lat: 41, lng: 75, id: "417" }, KH: { name: "Cambodia", region: "asia", lat: 13, lng: 105, id: "116" }, KI: { name: "Kiribati", region: "oceania", lat: 1.4, lng: 173, id: "296" }, KN: { name: "Saint Kitts and Nevis", region: "north-america", lat: 17.3, lng: -62.7, id: "659" }, KR: { name: "South Korea", region: "asia", lat: 37, lng: 127.5, id: "410" }, XK: { name: "Kosovo", region: "europe", lat: 42.7, lng: 21.2, id: "" }, KW: { name: "Kuwait", region: "middle-east", lat: 29.5, lng: 45.8, id: "414" }, LA: { name: "Laos", region: "asia", lat: 18, lng: 105, id: "418" }, LB: { name: "Lebanon", region: "middle-east", lat: 33.8, lng: 35.8, id: "422" }, LR: { name: "Liberia", region: "africa", lat: 6.5, lng: -9.5, id: "430" }, LY: { name: "Libya", region: "africa", lat: 25, lng: 17, id: "434" }, LC: { name: "Saint Lucia", region: "north-america", lat: 13.9, lng: -61, id: "662" }, LI: { name: "Liechtenstein", region: "europe", lat: 47.3, lng: 9.5, id: "438" }, LK: { name: "Sri Lanka", region: "asia", lat: 7, lng: 81, id: "144" }, LS: { name: "Lesotho", region: "africa", lat: -29.5, lng: 28.5, id: "426" }, LT: { name: "Lithuania", region: "europe", lat: 56, lng: 24, id: "440" }, LU: { name: "Luxembourg", region: "europe", lat: 49.8, lng: 6.2, id: "442" }, LV: { name: "Latvia", region: "europe", lat: 57, lng: 25, id: "428" }, MO: { name: "Macau", region: "asia", lat: 22.2, lng: 113.6, id: "446" }, MF: { name: "Saint Martin", region: "north-america", lat: 18.1, lng: -63.9, id: "663" }, MA: { name: "Morocco", region: "africa", lat: 32, lng: -5, id: "504" }, MC: { name: "Monaco", region: "europe", lat: 43.7, lng: 7.4, id: "492" }, MD: { name: "Moldova", region: "europe", lat: 47, lng: 29, id: "498" }, MG: { name: "Madagascar", region: "africa", lat: -20, lng: 47, id: "450" }, MV: { name: "Maldives", region: "asia", lat: 3.3, lng: 73, id: "462" }, MX: { name: "Mexico", region: "north-america", lat: 23, lng: -102, id: "484" }, MH: { name: "Marshall Islands", region: "oceania", lat: 9, lng: 168, id: "584" }, MK: { name: "North Macedonia", region: "europe", lat: 41.8, lng: 22, id: "807" }, ML: { name: "Mali", region: "africa", lat: 17, lng: -4, id: "466" }, MT: { name: "Malta", region: "europe", lat: 35.8, lng: 14.6, id: "470" }, MM: { name: "Myanmar", region: "asia", lat: 22, lng: 98, id: "104" }, ME: { name: "Montenegro", region: "europe", lat: 42.5, lng: 19.3, id: "499" }, MN: { name: "Mongolia", region: "asia", lat: 46, lng: 105, id: "496" }, MP: { name: "Northern Mariana Islands", region: "oceania", lat: 15.2, lng: 145.8, id: "580" }, MZ: { name: "Mozambique", region: "africa", lat: -18.2, lng: 35, id: "508" }, MR: { name: "Mauritania", region: "africa", lat: 20, lng: -12, id: "478" }, MS: { name: "Montserrat", region: "north-america", lat: 16.8, lng: -62.2, id: "500" }, MQ: { name: "Martinique", region: "north-america", lat: 14.7, lng: -61, id: "474" }, MU: { name: "Mauritius", region: "africa", lat: -20.3, lng: 57.6, id: "480" }, MW: { name: "Malawi", region: "africa", lat: -13.5, lng: 34, id: "454" }, MY: { name: "Malaysia", region: "asia", lat: 2.5, lng: 112.5, id: "458" }, YT: { name: "Mayotte", region: "africa", lat: -12.8, lng: 45.2, id: "175" }, NA: { name: "Namibia", region: "africa", lat: -22, lng: 17, id: "516" }, NC: { name: "New Caledonia", region: "oceania", lat: -21.5, lng: 165.5, id: "540" }, NE: { name: "Niger", region: "africa", lat: 16, lng: 8, id: "562" }, NF: { name: "Norfolk Island", region: "oceania", lat: -29, lng: 168, id: "574" }, NG: { name: "Nigeria", region: "africa", lat: 10, lng: 8, id: "566" }, NI: { name: "Nicaragua", region: "north-america", lat: 13, lng: -85, id: "558" }, NU: { name: "Niue", region: "oceania", lat: -19, lng: -169.9, id: "570" }, NL: { name: "Netherlands", region: "europe", lat: 52.5, lng: 5.8, id: "528" }, NO: { name: "Norway", region: "europe", lat: 62, lng: 10, id: "578" }, NP: { name: "Nepal", region: "asia", lat: 28, lng: 84, id: "524" }, NR: { name: "Nauru", region: "oceania", lat: -0.5, lng: 166.9, id: "520" }, NZ: { name: "New Zealand", region: "oceania", lat: -41, lng: 174, id: "554" }, OM: { name: "Oman", region: "middle-east", lat: 21, lng: 57, id: "512" }, PK: { name: "Pakistan", region: "asia", lat: 30, lng: 70, id: "586" }, PA: { name: "Panama", region: "north-america", lat: 9, lng: -80, id: "591" }, PN: { name: "Pitcairn Islands", region: "oceania", lat: -25.1, lng: -130.1, id: "612" }, PE: { name: "Peru", region: "south-america", lat: -10, lng: -76, id: "604" }, PH: { name: "Philippines", region: "asia", lat: 13, lng: 122, id: "608" }, PW: { name: "Palau", region: "oceania", lat: 7.5, lng: 134.5, id: "585" }, PG: { name: "Papua New Guinea", region: "oceania", lat: -6, lng: 147, id: "598" }, PL: { name: "Poland", region: "europe", lat: 52, lng: 20, id: "616" }, PR: { name: "Puerto Rico", region: "north-america", lat: 18.3, lng: -66.5, id: "630" }, KP: { name: "North Korea", region: "asia", lat: 40, lng: 127, id: "408" }, PT: { name: "Portugal", region: "europe", lat: 39.5, lng: -8, id: "620" }, PY: { name: "Paraguay", region: "south-america", lat: -23, lng: -58, id: "600" }, PS: { name: "Palestine", region: "middle-east", lat: 31.9, lng: 35.2, id: "275" }, PF: { name: "French Polynesia", region: "oceania", lat: -15, lng: -140, id: "258" }, QA: { name: "Qatar", region: "middle-east", lat: 25.5, lng: 51.3, id: "634" }, RE: { name: "R\xE9union", region: "africa", lat: -21.1, lng: 55.5, id: "638" }, RO: { name: "Romania", region: "europe", lat: 46, lng: 25, id: "642" }, RU: { name: "Russia", region: "europe", lat: 60, lng: 100, id: "643" }, RW: { name: "Rwanda", region: "africa", lat: -2, lng: 30, id: "646" }, SA: { name: "Saudi Arabia", region: "middle-east", lat: 25, lng: 45, id: "682" }, SD: { name: "Sudan", region: "africa", lat: 15, lng: 30, id: "729" }, SN: { name: "Senegal", region: "africa", lat: 14, lng: -14, id: "686" }, SG: { name: "Singapore", region: "asia", lat: 1.4, lng: 103.8, id: "702" }, SJ: { name: "Svalbard and Jan Mayen", region: "europe", lat: 78, lng: 20, id: "744" }, SB: { name: "Solomon Islands", region: "oceania", lat: -8, lng: 159, id: "090" }, SL: { name: "Sierra Leone", region: "africa", lat: 8.5, lng: -11.5, id: "694" }, SV: { name: "El Salvador", region: "north-america", lat: 13.8, lng: -88.9, id: "222" }, SM: { name: "San Marino", region: "europe", lat: 43.8, lng: 12.4, id: "674" }, SO: { name: "Somalia", region: "africa", lat: 10, lng: 49, id: "706" }, PM: { name: "Saint Pierre and Miquelon", region: "north-america", lat: 46.8, lng: -56.3, id: "666" }, RS: { name: "Serbia", region: "europe", lat: 44, lng: 21, id: "688" }, SS: { name: "South Sudan", region: "africa", lat: 7, lng: 30, id: "728" }, ST: { name: "S\xE3o Tom\xE9 and Pr\xEDncipe", region: "africa", lat: 1, lng: 7, id: "678" }, SR: { name: "Suriname", region: "south-america", lat: 4, lng: -56, id: "740" }, SK: { name: "Slovakia", region: "europe", lat: 48.7, lng: 19.5, id: "703" }, SI: { name: "Slovenia", region: "europe", lat: 46.1, lng: 14.8, id: "705" }, SE: { name: "Sweden", region: "europe", lat: 62, lng: 15, id: "752" }, SZ: { name: "Eswatini", region: "africa", lat: -26.5, lng: 31.5, id: "748" }, SX: { name: "Sint Maarten", region: "north-america", lat: 18, lng: -63, id: "534" }, SC: { name: "Seychelles", region: "africa", lat: -4.6, lng: 55.7, id: "690" }, SY: { name: "Syria", region: "middle-east", lat: 35, lng: 38, id: "760" }, TC: { name: "Turks and Caicos Islands", region: "north-america", lat: 21.8, lng: -71.6, id: "796" }, TD: { name: "Chad", region: "africa", lat: 15, lng: 19, id: "148" }, TG: { name: "Togo", region: "africa", lat: 8, lng: 1.2, id: "768" }, TH: { name: "Thailand", region: "asia", lat: 15, lng: 100, id: "764" }, TJ: { name: "Tajikistan", region: "asia", lat: 39, lng: 71, id: "762" }, TK: { name: "Tokelau", region: "oceania", lat: -9, lng: -172, id: "772" }, TM: { name: "Turkmenistan", region: "asia", lat: 40, lng: 60, id: "795" }, TL: { name: "Timor-Leste", region: "asia", lat: -8.8, lng: 125.9, id: "626" }, TO: { name: "Tonga", region: "oceania", lat: -20, lng: -175, id: "776" }, TT: { name: "Trinidad and Tobago", region: "north-america", lat: 11, lng: -61, id: "780" }, TN: { name: "Tunisia", region: "africa", lat: 34, lng: 9, id: "788" }, TR: { name: "T\xFCrkiye", region: "middle-east", lat: 39, lng: 35, id: "792" }, TV: { name: "Tuvalu", region: "oceania", lat: -8, lng: 178, id: "798" }, TW: { name: "Taiwan", region: "asia", lat: 23.5, lng: 121, id: "158" }, TZ: { name: "Tanzania", region: "africa", lat: -6, lng: 35, id: "834" }, UG: { name: "Uganda", region: "africa", lat: 1, lng: 32, id: "800" }, UA: { name: "Ukraine", region: "europe", lat: 49, lng: 32, id: "804" }, UM: { name: "United States Minor Outlying Islands", region: "oceania", lat: 19.3, lng: 166.6, id: "581" }, UY: { name: "Uruguay", region: "south-america", lat: -33, lng: -56, id: "858" }, US: { name: "United States", region: "north-america", lat: 38, lng: -97, id: "840" }, UZ: { name: "Uzbekistan", region: "asia", lat: 41, lng: 64, id: "860" }, VA: { name: "Vatican", region: "europe", lat: 41.9, lng: 12.5, id: "336" }, VC: { name: "Saint Vincent and the Grenadines", region: "north-america", lat: 13.3, lng: -61.2, id: "670" }, VE: { name: "Venezuela", region: "south-america", lat: 8, lng: -66, id: "862" }, VG: { name: "British Virgin Islands", region: "north-america", lat: 18.4, lng: -64.6, id: "092" }, VI: { name: "United States Virgin Islands", region: "north-america", lat: 18.4, lng: -64.9, id: "850" }, VN: { name: "Vietnam", region: "asia", lat: 16.2, lng: 107.8, id: "704" }, VU: { name: "Vanuatu", region: "oceania", lat: -16, lng: 167, id: "548" }, WF: { name: "Wallis and Futuna", region: "oceania", lat: -13.3, lng: -176.2, id: "876" }, WS: { name: "Samoa", region: "oceania", lat: -13.6, lng: -172.3, id: "882" }, YE: { name: "Yemen", region: "middle-east", lat: 15, lng: 48, id: "887" }, ZA: { name: "South Africa", region: "africa", lat: -29, lng: 24, id: "710" }, ZM: { name: "Zambia", region: "africa", lat: -15, lng: 30, id: "894" }, ZW: { name: "Zimbabwe", region: "africa", lat: -20, lng: 30, id: "716" } } };

// src/data/gazetteer.json
var gazetteer_default = { american: "US", americans: "US", washington: "US", "white house": "US", pentagon: "US", trump: "US", "u.s.": "US", "u.s": "US", usa: "US", "united states of america": "US", nasa: "US", fbi: "US", senate: "US", "wall street": "US", "federal reserve": "US", "capitol hill": "US", "silicon valley": "US", "native american": "US", "african american": "US", "african-american": "US", "jim jordan": "US", alabama: "US", alaska: "US", arizona: "US", arkansas: "US", california: "US", colorado: "US", connecticut: "US", delaware: "US", florida: "US", hawaii: "US", idaho: "US", illinois: "US", indiana: "US", iowa: "US", kansas: "US", kentucky: "US", louisiana: "US", maine: "US", maryland: "US", massachusetts: "US", michigan: "US", minnesota: "US", mississippi: "US", missouri: "US", montana: "US", nebraska: "US", nevada: "US", "new hampshire": "US", "new jersey": "US", "new mexico": "US", "new york": "US", "north carolina": "US", "north dakota": "US", ohio: "US", oklahoma: "US", oregon: "US", pennsylvania: "US", "rhode island": "US", "south carolina": "US", "south dakota": "US", tennessee: "US", texas: "US", utah: "US", vermont: "US", virginia: "US", "west virginia": "US", wisconsin: "US", wyoming: "US", chicago: "US", "los angeles": "US", "san francisco": "US", "san diego": "US", boston: "US", philadelphia: "US", houston: "US", dallas: "US", atlanta: "US", miami: "US", seattle: "US", denver: "US", detroit: "US", "las vegas": "US", "new orleans": "US", "gulf of mexico": "US", british: "GB", britain: "GB", "great britain": "GB", uk: "GB", "u.k.": "GB", "u.k": "GB", london: "GB", england: "GB", scotland: "GB", wales: "GB", "northern ireland": "GB", scottish: "GB", welsh: "GB", "downing street": "GB", westminster: "GB", belfast: "GB", cardiff: "GB", edinburgh: "GB", glasgow: "GB", manchester: "GB", liverpool: "GB", epl: "GB", "premier league": "GB", russian: "RU", russians: "RU", moscow: "RU", kremlin: "RU", putin: "RU", "saint petersburg": "RU", "st petersburg": "RU", "st. petersburg": "RU", siberia: "RU", chechnya: "RU", dagestan: "RU", belgorod: "RU", kursk: "RU", vladivostok: "RU", ukrainian: "UA", ukrainians: "UA", kyiv: "UA", kiev: "UA", kharkiv: "UA", odesa: "UA", odessa: "UA", zelenskyy: "UA", zelensky: "UA", donetsk: "UA", donbas: "UA", luhansk: "UA", lviv: "UA", mariupol: "UA", zaporizhzhia: "UA", kherson: "UA", crimea: "UA", crimean: "UA", dnipro: "UA", chinese: "CN", beijing: "CN", shanghai: "CN", "xi jinping": "CN", shenzhen: "CN", guangzhou: "CN", guangdong: "CN", wuhan: "CN", chengdu: "CN", chongqing: "CN", hainan: "CN", tibet: "CN", tibetan: "CN", xinjiang: "CN", uyghur: "CN", uyghurs: "CN", "hong kong": "HK", macau: "MO", macao: "MO", taiwanese: "TW", taipei: "TW", japanese: "JP", tokyo: "JP", osaka: "JP", kyoto: "JP", hiroshima: "JP", nagasaki: "JP", fukushima: "JP", hokkaido: "JP", okinawa: "JP", yokohama: "JP", nagoya: "JP", "south korean": "KR", "south koreans": "KR", seoul: "KR", busan: "KR", incheon: "KR", "north korean": "KP", "north koreans": "KP", pyongyang: "KP", "kim jong un": "KP", indian: "IN", indians: "IN", "new delhi": "IN", delhi: "IN", mumbai: "IN", modi: "IN", kerala: "IN", bengaluru: "IN", bangalore: "IN", chennai: "IN", kolkata: "IN", hyderabad: "IN", pune: "IN", ahmedabad: "IN", jaipur: "IN", lucknow: "IN", kochi: "IN", thiruvananthapuram: "IN", gurugram: "IN", noida: "IN", maharashtra: "IN", "uttar pradesh": "IN", "madhya pradesh": "IN", "andhra pradesh": "IN", "himachal pradesh": "IN", bihar: "IN", gujarat: "IN", rajasthan: "IN", "tamil nadu": "IN", karnataka: "IN", telangana: "IN", "west bengal": "IN", assam: "IN", odisha: "IN", jharkhand: "IN", manipur: "IN", goa: "IN", ladakh: "IN", "lok sabha": "IN", bjp: "IN", "indian premier league": "IN", pakistani: "PK", pakistanis: "PK", islamabad: "PK", karachi: "PK", lahore: "PK", peshawar: "PK", rawalpindi: "PK", quetta: "PK", balochistan: "PK", sindh: "PK", "khyber pakhtunkhwa": "PK", bangladeshi: "BD", bangladeshis: "BD", dhaka: "BD", chattogram: "BD", chittagong: "BD", "cox's bazar": "BD", "sri lankan": "LK", colombo: "LK", nepali: "NP", nepalese: "NP", kathmandu: "NP", thimphu: "BT", maldives: "MV", afghan: "AF", afghans: "AF", kabul: "AF", taliban: "AF", kandahar: "AF", herat: "AF", israeli: "IL", israelis: "IL", jerusalem: "IL", "tel aviv": "IL", netanyahu: "IL", haifa: "IL", knesset: "IL", idf: "IL", palestine: "PS", palestinian: "PS", palestinians: "PS", gaza: "PS", "west bank": "PS", ramallah: "PS", hamas: "PS", rafah: "PS", "khan younis": "PS", jenin: "PS", nablus: "PS", hebron: "PS", "northern jordan valley": "PS", "occupied jordan valley": "PS", lebanese: "LB", beirut: "LB", hezbollah: "LB", baalbek: "LB", unifil: "LB", syrian: "SY", syrians: "SY", damascus: "SY", aleppo: "SY", homs: "SY", idlib: "SY", daraa: "SY", quneitra: "SY", latakia: "SY", golan: "SY", iraqi: "IQ", iraqis: "IQ", baghdad: "IQ", basra: "IQ", mosul: "IQ", erbil: "IQ", kirkuk: "IQ", iranian: "IR", iranians: "IR", tehran: "IR", hormuz: "IR", isfahan: "IR", tabriz: "IR", shiraz: "IR", mashhad: "IR", natanz: "IR", khamenei: "IR", irgc: "IR", saudi: "SA", saudis: "SA", riyadh: "SA", jeddah: "SA", mecca: "SA", jazan: "SA", aramco: "SA", uae: "AE", emirati: "AE", emiratis: "AE", dubai: "AE", "abu dhabi": "AE", sharjah: "AE", "united arab emirates": "AE", qatari: "QA", doha: "QA", yemeni: "YE", yemenis: "YE", sanaa: "YE", houthi: "YE", houthis: "YE", aden: "YE", hodeidah: "YE", taiz: "YE", marib: "YE", hadramout: "YE", turkiye: "TR", turkish: "TR", ankara: "TR", istanbul: "TR", erdogan: "TR", izmir: "TR", antalya: "TR", diyarbakir: "TR", jordanian: "JO", jordanians: "JO", amman: "JO", kuwaiti: "KW", kuwaitis: "KW", omani: "OM", muscat: "OM", manama: "BH", egyptian: "EG", egyptians: "EG", cairo: "EG", sinai: "EG", suez: "EG", "suez canal": "EG", luxor: "EG", giza: "EG", libyan: "LY", tripoli: "LY", benghazi: "LY", misrata: "LY", tunisian: "TN", tunis: "TN", algerian: "DZ", algiers: "DZ", moroccan: "MA", rabat: "MA", casablanca: "MA", marrakech: "MA", marrakesh: "MA", tangier: "MA", "western sahara": "EH", sahrawi: "EH", polisario: "EH", sudanese: "SD", khartoum: "SD", darfur: "SD", "el fasher": "SD", "port sudan": "SD", omdurman: "SD", kordofan: "SD", "south sudan": "SS", "south sudanese": "SS", juba: "SS", ethiopian: "ET", ethiopians: "ET", "addis ababa": "ET", tigray: "ET", amhara: "ET", oromia: "ET", asmara: "ER", somali: "SO", somalis: "SO", mogadishu: "SO", "al-shabaab": "SO", "al shabaab": "SO", somaliland: "SO", hargeisa: "SO", puntland: "SO", kenyan: "KE", kenyans: "KE", nairobi: "KE", mombasa: "KE", kisumu: "KE", ugandan: "UG", ugandans: "UG", kampala: "UG", entebbe: "UG", tanzanian: "TZ", "dar es salaam": "TZ", zanzibar: "TZ", dodoma: "TZ", arusha: "TZ", rwandan: "RW", kigali: "RW", bujumbura: "BI", gitega: "BI", "dr congo": "CD", drc: "CD", "d.r. congo": "CD", "d.r.c.": "CD", congo: "CD", congolese: "CD", "democratic republic of congo": "CD", "democratic republic of the congo": "CD", "congo-kinshasa": "CD", kinshasa: "CD", goma: "CD", kivu: "CD", "north kivu": "CD", "south kivu": "CD", ituri: "CD", lubumbashi: "CD", m23: "CD", "republic of congo": "CG", "republic of the congo": "CG", "congo republic": "CG", "congo-brazzaville": "CG", brazzaville: "CG", nigerian: "NG", nigerians: "NG", abuja: "NG", lagos: "NG", "boko haram": "NG", kano: "NG", kaduna: "NG", borno: "NG", "port harcourt": "NG", "niger delta": "NG", "niger state": "NG", ghanaian: "GH", ghanaians: "GH", accra: "GH", kumasi: "GH", "ivory coast": "CI", ivorian: "CI", abidjan: "CI", "cote d'ivoire": "CI", senegalese: "SN", dakar: "SN", malian: "ML", bamako: "ML", timbuktu: "ML", burkina: "BF", burkinabe: "BF", ouagadougou: "BF", nigerien: "NE", niamey: "NE", cameroonian: "CM", yaounde: "CM", douala: "CM", benin: "BJ", cotonou: "BJ", chadian: "TD", "n'djamena": "TD", ndjamena: "TD", "lake chad": "TD", libreville: "GA", malabo: "GQ", bangui: "CF", conakry: "GN", bissau: "GW", "bissau-guinean": "GW", freetown: "SL", monrovia: "LR", lome: "TG", gambia: "GM", banjul: "GM", nouakchott: "MR", "cape verde": "CV", "cabo verde": "CV", "sao tome": "ST", "sao tome and principe": "ST", "south africa": "ZA", "south african": "ZA", "south africans": "ZA", johannesburg: "ZA", pretoria: "ZA", "cape town": "ZA", durban: "ZA", soweto: "ZA", gauteng: "ZA", "kwazulu-natal": "ZA", "eastern cape": "ZA", "western cape": "ZA", zimbabwean: "ZW", harare: "ZW", bulawayo: "ZW", zambian: "ZM", lusaka: "ZM", mozambican: "MZ", maputo: "MZ", "cabo delgado": "MZ", lilongwe: "MW", blantyre: "MW", luanda: "AO", windhoek: "NA", gaborone: "BW", botswanan: "BW", batswana: "BW", maseru: "LS", basotho: "LS", swaziland: "SZ", mbabane: "SZ", malagasy: "MG", antananarivo: "MG", "port louis": "MU", seychelles: "SC", comorian: "KM", djibouti: "DJ", "reunion island": "RE", "la reunion": "RE", french: "FR", paris: "FR", macron: "FR", marseille: "FR", lyon: "FR", toulouse: "FR", bordeaux: "FR", calais: "FR", corsica: "FR", german: "DE", germans: "DE", merz: "DE", berlin: "DE", munich: "DE", frankfurt: "DE", hamburg: "DE", bavaria: "DE", dresden: "DE", leipzig: "DE", stuttgart: "DE", bundestag: "DE", italian: "IT", italians: "IT", rome: "IT", milan: "IT", meloni: "IT", sicily: "IT", naples: "IT", venice: "IT", turin: "IT", lampedusa: "IT", sardinia: "IT", vatican: "VA", "vatican city": "VA", "holy see": "VA", "pope leo": "VA", spanish: "ES", madrid: "ES", barcelona: "ES", catalan: "ES", catalonia: "ES", valencia: "ES", seville: "ES", "canary islands": "ES", mallorca: "ES", ibiza: "ES", portuguese: "PT", lisbon: "PT", porto: "PT", madeira: "PT", azores: "PT", "praia da": "PT", "praia do": "PT", "praia de": "PT", algarve: "PT", cascais: "PT", coimbra: "PT", braga: "PT", netherlands: "NL", holland: "NL", dutch: "NL", amsterdam: "NL", "the hague": "NL", rotterdam: "NL", belgian: "BE", belgians: "BE", antwerp: "BE", flanders: "BE", ghent: "BE", austrian: "AT", vienna: "AT", swiss: "CH", geneva: "CH", zurich: "CH", luxembourg: "LU", swedish: "SE", stockholm: "SE", gothenburg: "SE", malmo: "SE", norwegian: "NO", oslo: "NO", danish: "DK", copenhagen: "DK", greenland: "GL", greenlandic: "GL", greenlanders: "GL", nuuk: "GL", "faroe islands": "FO", faroes: "FO", faroe: "FO", finnish: "FI", helsinki: "FI", icelandic: "IS", reykjavik: "IS", polish: "PL", warsaw: "PL", krakow: "PL", gdansk: "PL", czech: "CZ", "czech republic": "CZ", prague: "CZ", slovak: "SK", bratislava: "SK", hungarian: "HU", budapest: "HU", orban: "HU", romanian: "RO", bucharest: "RO", bulgarian: "BG", sofia: "BG", greek: "GR", athens: "GR", crete: "GR", thessaloniki: "GR", serbian: "RS", belgrade: "RS", croatian: "HR", zagreb: "HR", slovenian: "SI", ljubljana: "SI", bosnia: "BA", "bosnia and herzegovina": "BA", "bosnia-herzegovina": "BA", bosnian: "BA", sarajevo: "BA", "republika srpska": "BA", macedonia: "MK", macedonian: "MK", skopje: "MK", albanian: "AL", tirana: "AL", kosovar: "XK", pristina: "XK", podgorica: "ME", irish: "IE", dublin: "IE", belarusian: "BY", minsk: "BY", lithuanian: "LT", vilnius: "LT", latvian: "LV", riga: "LV", estonian: "EE", tallinn: "EE", moldovan: "MD", chisinau: "MD", valletta: "MT", cypriot: "CY", nicosia: "CY", "saint helier": "JE", "st helier": "JE", "st. helier": "JE", "states of jersey": "JE", aland: "AX", georgian: "GE", georgians: "GE", tbilisi: "GE", abkhazia: "GE", "south ossetia": "GE", armenian: "AM", armenians: "AM", yerevan: "AM", azerbaijani: "AZ", baku: "AZ", "nagorno-karabakh": "AZ", karabakh: "AZ", "mark carney": "CA", rcmp: "CA", newfoundland: "CA", "new brunswick": "CA", "prince edward island": "CA", yukon: "CA", nunavut: "CA", saskatoon: "CA", canadian: "CA", canadians: "CA", ottawa: "CA", toronto: "CA", montreal: "CA", vancouver: "CA", ontario: "CA", quebec: "CA", alberta: "CA", "british columbia": "CA", "nova scotia": "CA", manitoba: "CA", saskatchewan: "CA", calgary: "CA", edmonton: "CA", winnipeg: "CA", mexican: "MX", mexicans: "MX", "mexico city": "MX", guadalajara: "MX", tijuana: "MX", sinaloa: "MX", jalisco: "MX", chiapas: "MX", oaxaca: "MX", guatemalan: "GT", "guatemala city": "GT", honduran: "HN", tegucigalpa: "HN", salvadoran: "SV", bukele: "SV", managua: "NI", "costa rica": "CR", panamanian: "PA", "panama canal": "PA", belmopan: "BZ", cuban: "CU", cubans: "CU", havana: "CU", haitian: "HT", haitians: "HT", "port-au-prince": "HT", dominican: "DO", "dominican republic": "DO", "santo domingo": "DO", jamaican: "JM", jamaicans: "JM", "puerto rico": "PR", trinidad: "TT", tobago: "TT", "port of spain": "TT", bridgetown: "BB", bajan: "BB", bahamas: "BS", antigua: "AG", barbuda: "AG", "saint kitts": "KN", "st kitts": "KN", "st. kitts": "KN", nevis: "KN", grenadines: "VC", castries: "LC", dominica: "DM", roseau: "DM", "turks and caicos": "TC", "us virgin islands": "VI", "u.s. virgin islands": "VI", "sint maarten": "SX", "st maarten": "SX", "st. maarten": "SX", "st barts": "BL", "saint barthelemy": "BL", bonaire: "BQ", "sint eustatius": "BQ", brazilian: "BR", brazilians: "BR", brasilia: "BR", "rio de janeiro": "BR", "sao paulo": "BR", lula: "BR", "amazon rainforest": "BR", bahia: "BR", amazonas: "BR", argentine: "AR", argentines: "AR", argentinian: "AR", "buenos aires": "AR", milei: "AR", chilean: "CL", santiago: "CL", valparaiso: "CL", peruvian: "PE", cusco: "PE", "machu picchu": "PE", colombian: "CO", colombians: "CO", bogota: "CO", medellin: "CO", venezuelan: "VE", venezuelans: "VE", caracas: "VE", maduro: "VE", maracaibo: "VE", ecuadorian: "EC", quito: "EC", guayaquil: "EC", galapagos: "EC", bolivian: "BO", "la paz": "BO", asuncion: "PY", montevideo: "UY", guyana: "GY", essequibo: "GY", paramaribo: "SR", "french guiana": "GF", falklands: "FK", "falkland islands": "FK", malvinas: "FK", australian: "AU", australians: "AU", sydney: "AU", melbourne: "AU", canberra: "AU", brisbane: "AU", queensland: "AU", "new south wales": "AU", nsw: "AU", perth: "AU", adelaide: "AU", tasmania: "AU", hobart: "AU", bondi: "AU", "gold coast": "AU", "new zealander": "NZ", "new zealanders": "NZ", wellington: "NZ", auckland: "NZ", christchurch: "NZ", dunedin: "NZ", maori: "NZ", papua: "ID", "papua new guinea": "PG", "new guinea": "PG", "port moresby": "PG", fijian: "FJ", suva: "FJ", "solomon islands": "SB", honiara: "SB", "port vila": "VU", apia: "WS", "american samoa": "AS", "american samoan": "AS", tonga: "TO", "nuku'alofa": "TO", "french polynesia": "PF", tahiti: "PF", papeete: "PF", "new caledonia": "NC", noumea: "NC", "east timor": "TL", "timor-leste": "TL", "timor leste": "TL", dili: "TL", micronesia: "FM", "wake island": "UM", "midway atoll": "UM", indonesian: "ID", indonesians: "ID", jakarta: "ID", bali: "ID", "java island": "ID", "west java": "ID", "east java": "ID", "central java": "ID", sumatra: "ID", sulawesi: "ID", aceh: "ID", surabaya: "ID", lombok: "ID", "west papua": "ID", nusantara: "ID", malaysian: "MY", malaysians: "MY", "kuala lumpur": "MY", sabah: "MY", sarawak: "MY", penang: "MY", johor: "MY", singaporean: "SG", singaporeans: "SG", brunei: "BN", thai: "TH", thais: "TH", bangkok: "TH", phuket: "TH", "chiang mai": "TH", pattaya: "TH", "viet nam": "VN", vietnamese: "VN", hanoi: "VN", "ho chi minh city": "VN", "da nang": "VN", saigon: "VN", filipino: "PH", filipinos: "PH", philippine: "PH", philippines: "PH", manila: "PH", "marcos jr": "PH", "ferdinand marcos": "PH", "president marcos": "PH", "bongbong marcos": "PH", mindanao: "PH", cebu: "PH", davao: "PH", luzon: "PH", "quezon city": "PH", burma: "MM", burmese: "MM", myanmar: "MM", yangon: "MM", mandalay: "MM", naypyitaw: "MM", rohingya: "MM", rakhine: "MM", cambodian: "KH", cambodians: "KH", "phnom penh": "KH", laos: "LA", lao: "LA", laotian: "LA", vientiane: "LA", mongolian: "MN", ulaanbaatar: "MN", kazakh: "KZ", astana: "KZ", almaty: "KZ", uzbek: "UZ", tashkent: "UZ", samarkand: "UZ", kyrgyz: "KG", kyrgyzstan: "KG", bishkek: "KG", tajik: "TJ", tajikistan: "TJ", dushanbe: "TJ", turkmen: "TM", turkmenistan: "TM", ashgabat: "TM", chagos: "IO", "chagos islands": "IO", "diego garcia": "IO", "saint helena": "SH", "st helena": "SH", "st. helena": "SH", "ascension island": "SH", "tristan da cunha": "SH", svalbard: "SJ", "jan mayen": "SJ", "saint pierre and miquelon": "PM", "st pierre and miquelon": "PM", "cocos islands": "CC", "cocos keeling islands": "CC", pitcairn: "PN", "indian ocean": "-", "gulf of guinea": "-", "guinea pig": "-", "guinea pigs": "-", "guinea fowl": "-", "south georgia": "-", "south american": "-", "south americans": "-", "latin american": "-", "latin americans": "-", "latin america": "-", "north american": "-", "north americans": "-", "north america": "-", "central american": "-", "central americans": "-", "central america": "-", "south america": "-", "american continent": "-", "michael jordan": "-", "jordan bardella": "-", "jordan peterson": "-", "jordan henderson": "-", "jordan pickford": "-", "jordan spieth": "-", "jordan peele": "-", "jordan belfort": "-", "jordan chiles": "-", "jordan poole": "-", "paris hilton": "-", "paris jackson": "-", "rome odunze": "-", "london breed": "-", "brooklyn beckham": "-", "panama papers": "-", "panama hat": "-", "brazil nuts": "-", "new york times": "-", "washington post": "-", "washington examiner": "-", "washington times": "-", "wall street journal": "-", "los angeles times": "-", "chicago tribune": "-", "boston globe": "-", "times of india": "-", "hindustan times": "-", "indian express": "-", "economic times of india": "-", "south china morning post": "-", "china daily": "-", "japan times": "-", "korea herald": "-", "korea times": "-", "bangkok post": "-", "jakarta post": "-", "manila times": "-", "manila bulletin": "-", "sydney morning herald": "-", "australian financial review": "-", "new zealand herald": "-", "jerusalem post": "-", "times of israel": "-", "moscow times": "-", "kyiv independent": "-", "irish times": "-", "irish independent": "-", "gulf news": "-", "saudi gazette": "-", "middle east eye": "-", "cairo scene": "-", "south african broadcasting corporation": "-", "toronto star": "-", "montreal gazette": "-", russia: "RU", canada: "CA", china: "CN", "united states": "US", "washington d.c.": "US", brazil: "BR", australia: "AU", india: "IN", argentina: "AR", kazakhstan: "KZ", kazakhstani: "KZ", algeria: "DZ", "saudi arabia": "SA", "saudi arabian": "SA", mexico: "MX", indonesia: "ID", sudan: "SD", libya: "LY", iran: "IR", mongolia: "MN", "ulan bator": "MN", peru: "PE", niger: "NE", angola: "AO", angolan: "AO", mali: "ML", bloemfontein: "ZA", colombia: "CO", ethiopia: "ET", bolivia: "BO", mauritania: "MR", mauritanian: "MR", egypt: "EG", tanzania: "TZ", nigeria: "NG", venezuela: "VE", pakistan: "PK", namibia: "NA", namibian: "NA", mozambique: "MZ", chile: "CL", zambia: "ZM", naypyidaw: "MM", afghanistan: "AF", somalia: "SO", "central african republic": "CF", ukraine: "UA", madagascar: "MG", botswana: "BW", motswana: "BW", kenya: "KE", france: "FR", yemen: "YE", "sana'a": "YE", thailand: "TH", spain: "ES", cameroon: "CM", "papua new guinean": "PG", sweden: "SE", uzbekistan: "UZ", uzbekistani: "UZ", morocco: "MA", iraq: "IQ", paraguay: "PY", paraguayan: "PY", zimbabwe: "ZW", japan: "JP", germany: "DE", finland: "FI", vietnam: "VN", malaysia: "MY", norway: "NO", yamoussoukro: "CI", poland: "PL", oman: "OM", italy: "IT", ecuador: "EC", ecuadorean: "EC", "burkina faso": "BF", "new zealand": "NZ", gabon: "GA", gabonese: "GA", "el aaiun": "EH", guinean: "GN", "united kingdom": "GB", uganda: "UG", ghana: "GH", romania: "RO", guyanese: "GY", belarus: "BY", kirghiz: "KG", senegal: "SN", syria: "SY", cambodia: "KH", uruguay: "UY", uruguayan: "UY", suriname: "SR", surinamer: "SR", tunisia: "TN", bangladesh: "BD", nepal: "NP", tadzhik: "TJ", greece: "GR", nicaragua: "NI", nicaraguan: "NI", "north korea": "KP", malawi: "MW", malawian: "MW", eritrea: "ER", eritrean: "ER", beninese: "BJ", "porto-novo": "BJ", honduras: "HN", liberia: "LR", liberian: "LR", bulgaria: "BG", cuba: "CU", guatemala: "GT", iceland: "IS", icelander: "IS", "south korea": "KR", hungary: "HU", portugal: "PT", serbia: "RS", azerbaijan: "AZ", austria: "AT", guianan: "GF", czechia: "CZ", panama: "PA", "panama city": "PA", "sierra leone": "SL", "sierra leonean": "SL", ireland: "IE", "sri lanka": "LK", lithuania: "LT", latvia: "LV", togo: "TG", togolese: "TG", croatia: "HR", herzegovinian: "BA", "costa rican": "CR", slovakia: "SK", estonia: "EE", denmark: "DK", switzerland: "CH", bern: "CH", bhutan: "BT", bhutanese: "BT", taiwan: "TW", "guinea-bissau": "GW", "guinea-bissauan": "GW", moldova: "MD", belgium: "BE", lesotho: "LS", mosotho: "LS", armenia: "AM", "solomon islander": "SB", albania: "AL", "equatorial guinea": "GQ", "equatorial guinean": "GQ", burundi: "BI", burundian: "BI", haiti: "HT", rwanda: "RW", "north macedonia": "MK", belize: "BZ", belizean: "BZ", "el salvador": "SV", "san salvador": "SV", israel: "IL", slovenia: "SI", slovene: "SI", "new caledonian": "NC", fiji: "FJ", kuwait: "KW", "kuwait city": "KW", eswatini: "SZ", swazi: "SZ", lobamba: "SZ", "east timorese": "TL", bahamian: "BS", montenegro: "ME", montenegrin: "ME", vanuatu: "VU", "ni-vanuatu": "VU", "falkland islander": "FK", qatar: "QA", jamaica: "JM", kosovo: "XK", gambian: "GM", lebanon: "LB", cyprus: "CY", "puerto rican": "PR", "san juan": "PR", bruneian: "BN", "bandar seri begawan": "BN", "trinidad and tobago": "TT", trinidadian: "TT", "french polynesian": "PF", "cape verdian": "CV", praia: "CV", samoa: "WS", samoan: "WS", luxembourger: "LU", reunionese: "RE", "st-denis": "RE", "st.-denis": "RE", mauritius: "MU", mauritian: "MU", comoros: "KM", comoran: "KM", moroni: "KM", guadeloupe: "GP", guadeloupian: "GP", "basse-terre": "GP", "aland islands": "AX", alandish: "AX", mariehamn: "AX", faroese: "FO", torshavn: "FO", martinique: "MQ", martinican: "MQ", "fort-de-france": "MQ", "hong konger": "HK", "sao tomean": "ST", "turks and caicos islands": "TC", "turks and caicos islander": "TC", "cockburn town": "TC", kiribati: "KI", "i-kiribati": "KI", "south tarawa": "KI", bahrain: "BH", bahraini: "BH", tongan: "TO", singapore: "SG", micronesian: "FM", palikir: "FM", "saint lucia": "LC", "st lucia": "LC", "st. lucia": "LC", "saint lucian": "LC", "st lucian": "LC", "st. lucian": "LC", "isle of man": "IM", manx: "IM", guam: "GU", guamanian: "GU", hagatna: "GU", andorra: "AD", andorran: "AD", "andorra la vella": "AD", "northern mariana islands": "MP", saipan: "MP", palau: "PW", palauan: "PW", ngerulmud: "PW", seychellois: "SC", curacao: "CW", curacaoan: "CW", willemstad: "CW", "antigua and barbuda": "AG", antiguan: "AG", barbudan: "AG", "st john's": "AG", "st. john's": "AG", barbados: "BB", barbadian: "BB", "saint helena ascension and tristan da cunha": "SH", "st helena ascension and tristan da cunha": "SH", "st. helena ascension and tristan da cunha": "SH", "saint helenian": "SH", "st helenian": "SH", "st. helenian": "SH", "saint vincent and the grenadines": "VC", "st vincent and the grenadines": "VC", "st. vincent and the grenadines": "VC", "saint vincentian": "VC", "st vincentian": "VC", "st. vincentian": "VC", kingstown: "VC", mayotte: "YT", mahoran: "YT", mamoudzou: "YT", "united states virgin islands": "VI", "virgin islander": "VI", "charlotte amalie": "VI", grenada: "GD", grenadian: "GD", "caribbean netherlands": "BQ", kralendijk: "BQ", oranjestad: "BQ", malta: "MT", maltese: "MT", maldivan: "MV", "cayman islands": "KY", caymanian: "KY", "saint kitts and nevis": "KN", "st kitts and nevis": "KN", "st. kitts and nevis": "KN", kittitian: "KN", nevisian: "KN", basseterre: "KN", niue: "NU", niuean: "NU", alofi: "NU", "st. pierre and miquelon": "PM", "saint-pierrais": "PM", "st-pierrais": "PM", "st.-pierrais": "PM", miquelonnais: "PM", "st-pierre": "PM", "st.-pierre": "PM", "cook islands": "CK", "cook islander": "CK", avarua: "CK", "pago pago": "AS", "marshall islands": "MH", marshallese: "MH", majuro: "MH", aruba: "AW", aruban: "AW", liechtenstein: "LI", liechtensteiner: "LI", vaduz: "LI", "british virgin islands": "VG", "road town": "VG", "wallis and futuna": "WF", "wallis and futuna islander": "WF", "mata-utu": "WF", "christmas island": "CX", "christmas islander": "CX", "flying fish cove": "CX", montserrat: "MS", montserratian: "MS", anguilla: "AI", anguillian: "AI", guernsey: "GG", "st. peter port": "GG", "san marino": "SM", sammarinese: "SM", "city of san marino": "SM", "british indian ocean territory": "IO", bermuda: "BM", bermudian: "BM", "saint martin": "MF", "st martin": "MF", "st. martin": "MF", "saint martin islander": "MF", "st martin islander": "MF", "st. martin islander": "MF", marigot: "MF", "pitcairn islands": "PN", "pitcairn islander": "PN", adamstown: "PN", "norfolk island": "NF", "norfolk islander": "NF", "united states minor outlying islands": "UM", "st. maartener": "SX", philipsburg: "SX", macanese: "MO", tuvalu: "TV", tuvaluan: "TV", funafuti: "TV", "st barthelemy": "BL", "st. barthelemy": "BL", "saint barthelemy islander": "BL", "st barthelemy islander": "BL", "st. barthelemy islander": "BL", gustavia: "BL", nauru: "NR", nauruan: "NR", yaren: "NR", "cocos islander": "CC", tokelau: "TK", tokelauan: "TK", fakaofo: "TK", gibraltar: "GI", monaco: "MC", monegasque: "MC", "svalbard and jan mayen": "SJ", longyearbyen: "SJ", nottinghamshire: "GB", derbyshire: "GB", lincolnshire: "GB", leicestershire: "GB", staffordshire: "GB", shropshire: "GB", cheshire: "GB", lancashire: "GB", cumbria: "GB", northumberland: "GB", yorkshire: "GB", dorset: "GB", cornwall: "GB", somerset: "GB", wiltshire: "GB", gloucestershire: "GB", oxfordshire: "GB", buckinghamshire: "GB", bedfordshire: "GB", hertfordshire: "GB", cambridgeshire: "GB", northamptonshire: "GB", warwickshire: "GB", worcestershire: "GB", herefordshire: "GB", merseyside: "GB", tyneside: "GB", teesside: "GB", pembrokeshire: "GB", carmarthenshire: "GB", gwynedd: "GB", powys: "GB", aberdeenshire: "GB", ayrshire: "GB", lanarkshire: "GB", perthshire: "GB", "south yorkshire": "GB", "west yorkshire": "GB", "east sussex": "GB", "west sussex": "GB", "isle of wight": "GB", "greater manchester": "GB", "west midlands": "GB", "county durham": "GB", "county antrim": "GB", "county down": "GB", "county tyrone": "GB", "county armagh": "GB", "county fermanagh": "GB", "county londonderry": "GB", "county cork": "IE", "county galway": "IE", "county kerry": "IE", "county mayo": "IE", "county donegal": "IE", "county clare": "IE", "county limerick": "IE", "county kildare": "IE", "county wicklow": "IE", "county wexford": "IE", "county waterford": "IE", "county meath": "IE", "county sligo": "IE", "county tipperary": "IE", connemara: "IE", "nakhon si thammarat": "TH", "nakhon ratchasima": "TH", "chiang rai": "TH", krabi: "TH", "surat thani": "TH", songkhla: "TH", pattani: "TH", narathiwat: "TH", "khon kaen": "TH", "udon thani": "TH", "ubon ratchathani": "TH", "chon buri": "TH", chonburi: "TH", rayong: "TH", ayutthaya: "TH", kanchanaburi: "TH", "hua hin": "TH", rattanakosin: "TH", "buri ram": "TH", buriram: "TH", "sakon nakhon": "TH", "samut prakan": "TH", nonthaburi: "TH", "pathum thani": "TH", "koh samui": "TH", "koh phangan": "TH", jammu: "IN", srinagar: "IN", gurez: "IN", gulmarg: "IN", pahalgam: "IN", haryana: "IN", ganderbal: "IN", bandipora: "IN", kupwara: "IN", baramulla: "IN", anantnag: "IN", pulwama: "IN", hunza: "PK", gilgit: "PK", skardu: "PK", "swat valley": "PK", sylhet: "BD", khulna: "BD", rajshahi: "BD", barishal: "BD", rangpur: "BD", mymensingh: "BD", fatikchhari: "BD", "crans-montana": "CH", valais: "CH", ticino: "CH", graubunden: "CH", zermatt: "CH", "st moritz": "CH", "garmisch-partenkirchen": "DE", garmisch: "DE", saxony: "DE", niedersachsen: "DE", "lower saxony": "DE", thuringia: "DE", brandenburg: "DE", "baden-wurttemberg": "DE", "rhineland-palatinate": "DE", "schleswig-holstein": "DE", "north rhine-westphalia": "DE", "saxony-anhalt": "DE", tyrol: "AT", styria: "AT", carinthia: "AT", vorarlberg: "AT", burgenland: "AT", normandy: "FR", provence: "FR", occitanie: "FR", "nouvelle-aquitaine": "FR", "haute-savoie": "FR", chamonix: "FR", ardennes: "FR", tuscany: "IT", lombardy: "IT", veneto: "IT", calabria: "IT", puglia: "IT", apulia: "IT", umbria: "IT", liguria: "IT", "piedmont region": "IT", "emilia-romagna": "IT", abruzzo: "IT", friuli: "IT", amalfi: "IT", andalusia: "ES", extremadura: "ES", asturias: "ES", cantabria: "ES", navarre: "ES", "castilla y leon": "ES", "balearic islands": "ES", peloponnese: "GR", thessaly: "GR", "macedonia-thrace": "GR", santorini: "GR", mykonos: "GR", corfu: "GR", palawan: "PH", leyte: "PH", "negros occidental": "PH", "negros oriental": "PH", batangas: "PH", cavite: "PH", "laguna province": "PH", zamboanga: "PH", cotabato: "PH", maguindanao: "PH", iloilo: "PH", bohol: "PH", surigao: "PH", kalimantan: "ID", "flores island": "ID", yogyakarta: "ID", semarang: "ID", banten: "ID", lampung: "ID", maluku: "ID", selangor: "MY", kelantan: "MY", terengganu: "MY", pahang: "MY", perak: "MY", kedah: "MY", "negeri sembilan": "MY", putrajaya: "MY", melaka: "MY", malacca: "MY", kyushu: "JP", shikoku: "JP", honshu: "JP", ishikawa: "JP", miyagi: "JP", nagano: "JP", niigata: "JP", shizuoka: "JP", kumamoto: "JP", kagoshima: "JP", "miyazaki prefecture": "JP", aomori: "JP", iwate: "JP", "noto peninsula": "JP", jeju: "KR", gyeonggi: "KR", gangwon: "KR", jeolla: "KR", gyeongsang: "KR", daejeon: "KR", gwangju: "KR", sichuan: "CN", yunnan: "CN", hunan: "CN", hubei: "CN", zhejiang: "CN", jiangsu: "CN", shandong: "CN", guizhou: "CN", guangxi: "CN", heilongjiang: "CN", jilin: "CN", liaoning: "CN", shaanxi: "CN", shanxi: "CN", gansu: "CN", qinghai: "CN", anhui: "CN", jiangxi: "CN", fujian: "CN", "inner mongolia": "CN", "plateau state": "NG", "rivers state": "NG", "oyo state": "NG", benue: "NG", zamfara: "NG", sokoto: "NG", katsina: "NG", kebbi: "NG", adamawa: "NG", taraba: "NG", nasarawa: "NG", kogi: "NG", kwara: "NG", ekiti: "NG", "ondo state": "NG", osun: "NG", "ogun state": "NG", "edo state": "NG", "delta state": "NG", bayelsa: "NG", "akwa ibom": "NG", "cross river state": "NG", enugu: "NG", anambra: "NG", ebonyi: "NG", abia: "NG", "imo state": "NG", yobe: "NG", jigawa: "NG", bauchi: "NG", gombe: "NG", limpopo: "ZA", mpumalanga: "ZA", "free state province": "ZA", "north west province": "ZA", "northern cape": "ZA", gqeberha: "ZA", ethekwini: "ZA", tshwane: "ZA", ashanti: "GH", "volta region": "GH", "sekondi-takoradi": "GH", "cape coast": "GH", turkana: "KE", nakuru: "KE", eldoret: "KE", garissa: "KE", mandera: "KE", wajir: "KE", kilifi: "KE", lamu: "KE", machakos: "KE", kiambu: "KE", kakamega: "KE", kisii: "KE", nyeri: "KE", naivasha: "KE", katanga: "CD", kasai: "CD", "haut-katanga": "CD", tshopo: "CD", kisangani: "CD", antioquia: "CO", cauca: "CO", "valle del cauca": "CO", "norte de santander": "CO", arauca: "CO", "choco department": "CO", "minas gerais": "BR", "rio grande do sul": "BR", "santa catarina": "BR", pernambuco: "BR", ceara: "BR", "mato grosso": "BR", goias: "BR", maranhao: "BR", "cordoba province": "AR", "santa fe province": "AR", neuquen: "AR", chubut: "AR", "tierra del fuego": "AR", biobio: "CL", araucania: "CL", antofagasta: "CL", atacama: "CL", michoacan: "MX", veracruz: "MX", tamaulipas: "MX", "nuevo leon": "MX", "quintana roo": "MX", yucatan: "MX", puebla: "MX", guanajuato: "MX", sonora: "MX", tatarstan: "RU", bashkortostan: "RU", krasnodar: "RU", "rostov region": "RU", "rostov-on-don": "RU", bryansk: "RU", voronezh: "RU", sakhalin: "RU", kamchatka: "RU", yakutia: "RU", primorye: "RU", "samara region": "RU", volgograd: "RU", transylvania: "RO", cluj: "RO", timisoara: "RO", iasi: "RO", "constanta county": "RO", silesia: "PL", pomerania: "PL", mazovia: "PL", masovia: "PL", podlasie: "PL", moravia: "CZ", ostrava: "CZ", lapland: "FI", skane: "SE", norrbotten: "SE", vasterbotten: "SE", jutland: "DK", funen: "DK", "zealand region": "DK", wallonia: "BE", charleroi: "BE", zeeland: "NL", friesland: "NL", groningen: "NL", "north brabant": "NL", gelderland: "NL", anatolia: "TR", hatay: "TR", gaziantep: "TR", kahramanmaras: "TR", erzurum: "TR", trabzon: "TR", "van province": "TR", mugla: "TR", bodrum: "TR", khuzestan: "IR", "bandar abbas": "IR", kerman: "IR", "sistan and baluchestan": "IR", hormozgan: "IR", galilee: "IL", eilat: "IL", negev: "IL", ashdod: "IL", ashkelon: "IL", beersheba: "IL", asir: "SA", najran: "SA", tabuk: "SA", dammam: "SA", "al-ahsa": "SA", fujairah: "AE", "ras al khaimah": "AE", ajman: "AE", "umm al quwain": "AE", "al ain": "AE", aswan: "EG", "suez city": "EG", ismailia: "EG", assiut: "EG", minya: "EG", sohag: "EG", fayoum: "EG", fezzan: "LY", derna: "LY", kufra: "LY", kabylia: "DZ", annaba: "DZ", setif: "DZ", "tizi ouzou": "DZ", agadir: "MA", "fez-meknes": "MA", laayoune: "MA", wollongong: "AU", geelong: "AU", ballarat: "AU", bendigo: "AU", toowoomba: "AU", cairns: "AU", townsville: "AU", kalgoorlie: "AU", gippsland: "AU", waikato: "NZ", otago: "NZ", "canterbury region": "NZ", "hawke's bay": "NZ", taranaki: "NZ", "northland region": "NZ", rotorua: "NZ", tauranga: "NZ", invercargill: "NZ", "regina, saskatchewan": "CA", "vancouver island": "CA", "phu quoc": "VN", "hue city": "VN", "quang ninh": "VN", "ha long": "VN", "nha trang": "VN", "can tho": "VN", "dak lak": "VN", chitwan: "NP", pokhara: "NP", lumbini: "NP", bhaktapur: "NP", lalitpur: "NP", maitighar: "NP", jaffna: "LK", kandy: "LK", galle: "LK", trincomalee: "LK", batticaloa: "LK", sagaing: "MM", karenni: "MM", kachin: "MM", kayin: "MM", "afar region": "ET", "somali region": "ET", hawassa: "ET", "bahir dar": "ET", mekelle: "ET", "dire dawa": "ET", gedaref: "SD", gadarif: "SD", "al-fashir": "SD", "el obeid": "SD", kassala: "SD", baidoa: "SO", kismayo: "SO", jubaland: "SO", galmudug: "SO", kenema: "SL", makeni: "SL", manicaland: "ZW", mutare: "ZW", masvingo: "ZW", matabeleland: "ZW", mashonaland: "ZW", nampula: "MZ", beira: "MZ", cabinda: "AO", huambo: "AO", benguela: "AO", lubango: "AO", bamenda: "CM", "far north region": "CM", "lake chad region": "CM", artibonite: "HT", "cap-haitien": "HT", "petion-ville": "HT", esmeraldas: "EC", manabi: "EC", arequipa: "PE", cuzco: "PE", puno: "PE", ayacucho: "PE", "trujillo, peru": "PE", zulia: "VE", "la guaira": "VE", "merida state": "VE", "santa cruz de la sierra": "BO", cochabamba: "BO", potosi: "BO", "ciudad del este": "PY", "punta del este": "UY", "mecklenburg-vorpommern": "DE", "eastern samar": "PH", "northern samar": "PH", "north yorkshire": "GB", "western australia": "AU", fremantle: "AU", "wa police": "AU", "sunshine coast": "AU", "northern territory": "AU", "alice springs": "AU", rockhampton: "AU", "anthony albanese": "AU", waini: "GY", "waini river": "GY", demerara: "GY", berbice: "GY", "irfaan ali": "GY", "essequibo river": "GY", wexford: "IE", galway: "IE", kilkenny: "IE", donegal: "IE", tipperary: "IE", "cork city": "IE", sligo: "IE", dundalk: "IE", drogheda: "IE", taoiseach: "IE", "telugu cinema": "IN", bollywood: "IN", kollywood: "IN", tollywood: "IN", "rajya sabha": "IN", "revanth reddy": "IN", nollywood: "NG", tinubu: "NG", inec: "NG", "atiku abubakar": "NG", efcc: "NG", sassa: "ZA", ramaphosa: "ZA", eskom: "ZA", transnet: "ZA", "ilhan omar": "US", "bergen county": "US", "us senate": "US", "gavin newsom": "US", "mar-a-lago": "US", gisborne: "NZ", "palmerston north": "NZ", luxon: "NZ", medan: "ID", makassar: "ID", palu: "ID", bandung: "ID", prabowo: "ID", "susilo bambang": "ID", "siem reap": "KH", "hun manet": "KH", sihanoukville: "KH", battambang: "KH", oran: "DZ", tebboune: "DZ", kitwe: "ZM", ndola: "ZM", kabwe: "ZM", hichilema: "ZM", monterrey: "MX", cancun: "MX", sheinbaum: "MX", acapulco: "MX", recife: "BR", fortaleza: "BR", "salvador bahia": "BR", belem: "BR", manaus: "BR", curitiba: "BR", "porto alegre": "BR", bolsonaro: "BR", kazan: "RU", rostov: "RU", yekaterinburg: "RU", novosibirsk: "RU", lavrov: "RU", peskov: "RU", medvedev: "RU", bergen: "NO", trondheim: "NO", stavanger: "NO", tromso: "NO", aarhus: "DK", odense: "DK", aalborg: "DK", esbjerg: "DK", tampere: "FI", turku: "FI", oulu: "FI", espoo: "FI", vantaa: "FI", tartu: "EE", narva: "EE", parnu: "EE", kaunas: "LT", klaipeda: "LT", siauliai: "LT", daugavpils: "LV", liepaja: "LV", jurmala: "LV", brno: "CZ", plzen: "CZ", babis: "CZ", graz: "AT", linz: "AT", innsbruck: "AT", salzburg: "AT", lausanne: "CH", lucerne: "CH", lugano: "CH", plovdiv: "BG", burgas: "BG", "novi sad": "RS", "nis serbia": "RS", vucic: "RS", kragujevac: "RS", mostar: "BA", "banja luka": "BA", tuzla: "BA", zenica: "BA", dodik: "BA", durres: "AL", vlora: "AL", shkoder: "AL", "edi rama": "AL", bitola: "MK", tetovo: "MK", ohrid: "MK", mickoski: "MK", rijeka: "HR", osijek: "HR", dubrovnik: "HR", zadar: "HR", plenkovic: "HR", maribor: "SI", golob: "SI", debrecen: "HU", szeged: "HU", "peter magyar": "HU", "viktor orban": "HU", fidesz: "HU", "tisza party": "HU", kosice: "SK", nawrocki: "PL", "donald tusk": "PL", lodz: "PL", poznan: "PL", wroclaw: "PL", szczecin: "PL", lublin: "PL", bialystok: "PL", constanta: "RO", brasov: "RO", bolojan: "RO", mitsotakis: "GR", heraklion: "GR", patras: "GR", lesbos: "GR", feijoo: "ES", "pedro sanchez": "ES", bilbao: "ES", zaragoza: "ES", malaga: "ES", tenerife: "ES", bologna: "IT", verona: "IT", genoa: "IT", catania: "IT", palermo: "IT", nantes: "FR", lille: "FR", strasbourg: "FR", grenoble: "FR", "le pen": "FR", bardella: "FR", dusseldorf: "DE", nuremberg: "DE", hanover: "DE", bremen: "DE", "friedrich merz": "DE", bundesrat: "DE", eindhoven: "NL", utrecht: "NL", maastricht: "NL", jetten: "NL", bruges: "BE", "de wever": "BE", starmer: "GB", "andy burnham": "GB", "met office": "GB", "nhs england": "GB", leeds: "GB", sheffield: "GB", nottingham: "GB", leicester: "GB", norwich: "GB", swansea: "GB", aberdeen: "GB", dundee: "GB", inverness: "GB", stonehenge: "GB", "scotland yard": "GB", butterworth: "MY", "seberang perai": "MY", ipoh: "MY", klang: "MY", "kota belud": "MY", tuaran: "MY", "kota kinabalu": "MY", kuching: "MY", kuantan: "MY", perlis: "MY", sandakan: "MY", tawau: "MY", "miri sarawak": "MY", "anwar ibrahim": "MY", "george town penang": "MY", "petaling jaya": "MY", "shah alam": "MY", "johor bahru": "MY", "johor baru": "MY", langkawi: "MY", cyberjaya: "MY", ruto: "KE", "william ruto": "KE", makueni: "KE", gachagua: "KE", "raila odinga": "KE", "harambee stars": "KE", museveni: "UG", "bobi wine": "UG", gulu: "UG", mbarara: "UG", kagame: "RW", mahama: "GH", "ndc ghana": "GH", takoradi: "GH", bawumia: "GH", galamsey: "GH", mnangagwa: "ZW", gweru: "ZW", mutharika: "MW", mzuzu: "MW", zomba: "MW", "el-sisi": "EG", "al-sisi": "EG", tshisekedi: "CD", bukavu: "CD", ouattara: "CI", bouake: "CI", "paul biya": "CM", "salva kiir": "SS", "riek machar": "SS", bentiu: "SS", malakal: "SS", burhan: "SD", gadaref: "SD", "abiy ahmed": "ET", "hargeisa somaliland": "SO", mwanza: "TZ", "samia suluhu": "TZ", "diomaye faye": "SN", sonko: "SN", ziguinchor: "SN", touba: "SN", "kais saied": "TN", sfax: "TN", sousse: "TN", haftar: "LY", dbeibah: "LY", sirte: "LY", "javier milei": "AR", "mendoza argentina": "AR", "rosario santa fe": "AR", "patagonia argentina": "AR", "gustavo petro": "CO", "cartagena colombia": "CO", barranquilla: "CO", bucaramanga: "CO", "pamplona colombia": "CO", "concepcion chile": "CL", "jose antonio kast": "CL", "trujillo peru": "PE", piura: "PE", boluarte: "PE", noboa: "EC", "cuenca ecuador": "EC", "delcy rodriguez": "VE", "maria corina machado": "VE", "diaz-canel": "CU", "raul castro": "CU", "fidel castro": "CU", guantanamo: "CU", "santiago de cuba": "CU", "nayib bukele": "SV", "arevalo guatemala": "GT", quetzaltenango: "GT", "san pedro sula": "HN", asfura: "HN", "daniel ortega": "NI", "laura fernandez": "CR", guanacaste: "CR", "limon costa rica": "CR", mulino: "PA", "colon panama": "PA", "st vincent parliament": "VC", "st vincent government": "VC", "st vincent police": "VC", vincentian: "VC", vincentians: "VC", "unity labour party": "VC", "ralph gonsalves": "VC", bequia: "VC", "terrance drew": "KN", "persad-bissessar": "TT", "andrew holness": "JM", holness: "JM", "montego bay": "JM", "mandeville jamaica": "JM", "nassau bahamas": "BS", "grand bahama": "BS", "hue festival": "VN", "nguyen dynasty": "VN", "hai phong": "VN", "da lat": "VN", "hat yai": "TH", anutin: "TH", "luang prabang": "LA", pakse: "LA", "min aung hlaing": "MM", visayas: "PH", baguio: "PH", "sara duterte": "PH", malacanang: "PH", "lee jae-myung": "KR", "lee jae myung": "KR", daegu: "KR", takaichi: "JP", fukuoka: "JP", sapporo: "JP", ishiba: "JP", urumqi: "CN", hangzhou: "CN", nanjing: "CN", tianjin: "CN", "lai ching-te": "TW", kaohsiung: "TW", taichung: "TW", tainan: "TW", "john lee hong kong": "HK", kowloon: "HK", "tarique rahman": "BD", "sheikh hasina": "BD", "muhammad yunus": "BD", "chhatra shibir": "BD", biratnagar: "NP", "kp oli": "NP", dissanayake: "LK", "shehbaz sharif": "PK", "asim munir": "PK", multan: "PK", faisalabad: "PK", "mazar-e-sharif": "AF", pezeshkian: "IR", araghchi: "IR", araqchi: "IR", baghaei: "IR", eisenkot: "IL", tulkarm: "PS", "gaza strip": "PS", "nawaf salam": "LB", "joseph aoun": "LB", sidon: "LB", "tripoli lebanon": "LB", "al-sharaa": "SY", "ahmed al-sharaa": "SY", "al-zaidi": "IQ", najaf: "IQ", karbala: "IQ", "medina saudi": "SA", neom: "SA", "mohammed bin salman": "SA", tokayev: "KZ", shymkent: "KZ", mirziyoyev: "UZ", bukhara: "UZ", japarov: "KG", "osh kyrgyzstan": "KG", rahmon: "TJ", khujand: "TJ", batumi: "GE", kutaisi: "GE", "georgian dream": "GE", pashinyan: "AM", gyumri: "AM", aliyev: "AZ", "ganja azerbaijan": "AZ", zelenskiy: "UA", sybiha: "UA", lukashenko: "BY", grodno: "BY", gomel: "BY", "brest belarus": "BY", "maia sandu": "MD", transnistria: "MD", "doug ford": "CA", "danielle smith": "CA", "pierre poilievre": "CA", marape: "PG", "mount hagen": "PG", "mt hagen": "PG", bougainville: "PG", "lae papua": "PG", rabuka: "FJ", nadi: "FJ", lautoka: "FJ", gusmao: "TL", "ramos-horta": "TL", "joao lourenco": "AO", toamasina: "MG", "bobo-dioulasso": "BF", "gao mali": "ML", tiani: "NE", agadez: "NE", zinder: "NE", "mahamat deby": "TD", doumbouya: "GN", "julius maada bio": "SL", "joseph boakai": "LR", boakai: "LR", "adama barrow": "GM", embalo: "GW", "faure gnassingbe": "TG", "oligui nguema": "GA", "sassou nguesso": "CG", touadera: "CF", ndayishimiye: "BI", afwerki: "ER", guelleh: "DJ", "nandi-ndaitwah": "NA", "walvis bay": "NA", swakopmund: "NA", "duma boko": "BW", francistown: "BW", "sam matekane": "LS", mswati: "SZ", manzini: "SZ", ramgoolam: "MU", herminie: "SC", anjouan: "KM", mindelo: "CV", ghazouani: "MR", frostadottir: "IS", akureyri: "IS", "robert abela": "MT", gozo: "MT", sliema: "MT", christodoulides: "CY", limassol: "CY", larnaca: "CY", paphos: "CY", "luc frieden": "LU", "esch-sur-alzette": "LU", ettelbruck: "LU", "patrice talon": "BJ", "daniel chapo": "MZ", "ibrahim traore": "BF", "assimi goita": "ML", "azali assoumani": "KM", "robert fico": "SK", "president to lam": "VN", "secretary to lam": "VN", "leader to lam": "VN", "praia da luz": "PT", "basel city": "CH", "art basel": "-", "varna bulgaria": "BG", "san antonio": "US", "fort worth": "US", indianapolis: "US", nashville: "US", memphis: "US", louisville: "US", baltimore: "US", milwaukee: "US", albuquerque: "US", tucson: "US", fresno: "US", sacramento: "US", minneapolis: "US", tulsa: "US", tampa: "US", honolulu: "US", pittsburgh: "US", cincinnati: "US", "st. louis": "US", "st louis": "US", "salt lake city": "US", spokane: "US", boise: "US", "des moines": "US", "long beach": "US", omaha: "US", "el paso": "US", manhattan: "US", bronx: "US", "staten island": "US", "long island": "US", pasadena: "US", malibu: "US", "santa monica": "US", "orange county": "US", maui: "US", uvalde: "US", chattanooga: "US", knoxville: "US", jacksonville: "US", anchorage: "US", oakland: "US", "santa barbara": "US", bakersfield: "US", anaheim: "US", "san bernardino": "US", "colorado springs": "US", "little rock": "US", "baton rouge": "US", shreveport: "US", huntsville: "US", tallahassee: "US", "fort lauderdale": "US", "palm beach": "US", "west palm beach": "US", charleston: "US", "chapel hill": "US", newark: "US", "jersey city": "US", "atlantic city": "US", hartford: "US", "new haven": "US", akron: "US", "grand rapids": "US", "ann arbor": "US", duluth: "US", "sioux falls": "US", cheyenne: "US", reno: "US", wichita: "US", topeka: "US", lubbock: "US", "corpus christi": "US", galveston: "US", laredo: "US", brownsville: "US", waco: "US", "fort bragg": "US", "fort hood": "US", yellowstone: "US", yosemite: "US", "grand canyon": "US", "cape canaveral": "US", "kennedy space center": "US", "lake tahoe": "US", "myrtle beach": "US", "daytona beach": "US", "key west": "US", quantico: "US", "guantanamo bay": "US", "santa ana": "US", modesto: "US", oxnard: "US", "ventura county": "US", "los angeles county": "US", "san luis obispo": "US", "big sur": "US", sonoma: "US", harlem: "US", hamptons: "US", dortmund: "DE", duisburg: "DE", bochum: "DE", wuppertal: "DE", bielefeld: "DE", bonn: "DE", mannheim: "DE", karlsruhe: "DE", augsburg: "DE", wiesbaden: "DE", kiel: "DE", magdeburg: "DE", freiburg: "DE", mainz: "DE", rostock: "DE", potsdam: "DE", heidelberg: "DE", hesse: "DE", solingen: "DE", erfurt: "DE", chemnitz: "DE", wolfsburg: "DE", regensburg: "DE", ulm: "DE", aachen: "DE", ramstein: "DE", saarland: "DE", saarbrucken: "DE", braunschweig: "DE", gottingen: "DE", kassel: "DE", lubeck: "DE", wurzburg: "DE", oldenburg: "DE", leverkusen: "DE", gelsenkirchen: "DE", monchengladbach: "DE", mecklenburg: "DE", cottbus: "DE", zwickau: "DE", hoffenheim: "DE", montpellier: "FR", rennes: "FR", reims: "FR", toulon: "FR", dijon: "FR", nimes: "FR", "clermont-ferrand": "FR", "le havre": "FR", limoges: "FR", amiens: "FR", metz: "FR", perpignan: "FR", caen: "FR", rouen: "FR", dunkirk: "FR", avignon: "FR", biarritz: "FR", "saint-etienne": "FR", "st etienne": "FR", mulhouse: "FR", besancon: "FR", poitiers: "FR", annecy: "FR", courchevel: "FR", isere: "FR", gironde: "FR", "loire-atlantique": "FR", "seine-saint-denis": "FR", finistere: "FR", "ile-de-france": "FR", dordogne: "FR", ardeche: "FR", "aix-en-provence": "FR", "saint-tropez": "FR", bari: "IT", messina: "IT", padua: "IT", trieste: "IT", brescia: "IT", parma: "IT", modena: "IT", pisa: "IT", rimini: "IT", bergamo: "IT", perugia: "IT", ancona: "IT", pescara: "IT", "reggio calabria": "IT", salerno: "IT", taranto: "IT", cagliari: "IT", campania: "IT", capri: "IT", pompeii: "IT", siena: "IT", ravenna: "IT", ferrara: "IT", vicenza: "IT", treviso: "IT", udine: "IT", bolzano: "IT", "south tyrol": "IT", trento: "IT", "cortina d'ampezzo": "IT", piacenza: "IT", livorno: "IT", basilicata: "IT", molise: "IT", stromboli: "IT", "mount etna": "IT", etna: "IT", murcia: "ES", "palma de mallorca": "ES", alicante: "ES", valladolid: "ES", vigo: "ES", gijon: "ES", granada: "ES", marbella: "ES", "san sebastian": "ES", "costa blanca": "ES", "costa del sol": "ES", "costa brava": "ES", cadiz: "ES", almeria: "ES", huelva: "ES", badajoz: "ES", salamanca: "ES", oviedo: "ES", castellon: "ES", tarragona: "ES", girona: "ES", lleida: "ES", benidorm: "ES", torrevieja: "ES", fuerteventura: "ES", lanzarote: "ES", "gran canaria": "ES", menorca: "ES", formentera: "ES", ceuta: "ES", melilla: "ES", jerez: "ES", andalucia: "ES", logrono: "ES", "la rioja": "ES", "basque country": "ES", lorca: "ES", estepona: "ES", benalmadena: "ES", fuengirola: "ES", torremolinos: "ES", axarquia: "ES", launceston: "AU", bunbury: "AU", bundaberg: "AU", "wagga wagga": "AU", dubbo: "AU", "port hedland": "AU", karratha: "AU", "byron bay": "AU", parramatta: "AU", mildura: "AU", shepparton: "AU", wodonga: "AU", noosa: "AU", pilbara: "AU", "kimberley region": "AU", "great barrier reef": "AU", uluru: "AU", "bondi beach": "AU", kitchener: "CA", mississauga: "CA", brampton: "CA", laval: "CA", banff: "CA", moncton: "CA", fredericton: "CA", charlottetown: "CA", "thunder bay": "CA", sudbury: "CA", kelowna: "CA", gatineau: "CA", sherbrooke: "CA", "red deer": "CA", "fort mcmurray": "CA", lethbridge: "CA", "medicine hat": "CA", iqaluit: "CA", yellowknife: "CA", whitehorse: "CA", nanaimo: "CA", kamloops: "CA", "trois-rivieres": "CA", "scarborough ontario": "CA", surat: "IN", kanpur: "IN", nagpur: "IN", indore: "IN", thane: "IN", bhopal: "IN", visakhapatnam: "IN", patna: "IN", vadodara: "IN", ghaziabad: "IN", ludhiana: "IN", agra: "IN", nashik: "IN", kozhikode: "IN", coimbatore: "IN", madurai: "IN", guwahati: "IN", chandigarh: "IN", varanasi: "IN", ayodhya: "IN", amritsar: "IN", mysuru: "IN", mysore: "IN", mangaluru: "IN", mangalore: "IN", faridabad: "IN", meerut: "IN", rajkot: "IN", ranchi: "IN", raipur: "IN", jodhpur: "IN", udaipur: "IN", gwalior: "IN", jabalpur: "IN", vijayawada: "IN", tirupati: "IN", warangal: "IN", guntur: "IN", nellore: "IN", tiruchirappalli: "IN", hubballi: "IN", belagavi: "IN", dehradun: "IN", haridwar: "IN", rishikesh: "IN", shimla: "IN", manali: "IN", bhubaneswar: "IN", cuttack: "IN", siliguri: "IN", darjeeling: "IN", howrah: "IN", asansol: "IN", imphal: "IN", shillong: "IN", agartala: "IN", aizawl: "IN", itanagar: "IN", gangtok: "IN", sikkim: "IN", meghalaya: "IN", mizoram: "IN", nagaland: "IN", tripura: "IN", "arunachal pradesh": "IN", chhattisgarh: "IN", uttarakhand: "IN", puducherry: "IN", thrissur: "IN", kollam: "IN", alappuzha: "IN", kannur: "IN", kottayam: "IN", palakkad: "IN", malappuram: "IN", wayanad: "IN", idukki: "IN", munnar: "IN", keralam: "IN", "navi mumbai": "IN", "greater noida": "IN", aligarh: "IN", prayagraj: "IN", allahabad: "IN", gorakhpur: "IN", bareilly: "IN", moradabad: "IN", jhansi: "IN", ajmer: "IN", bikaner: "IN", jalandhar: "IN", patiala: "IN", ambala: "IN", hisar: "IN", rohtak: "IN", jamnagar: "IN", bhavnagar: "IN", gandhinagar: "IN", kolhapur: "IN", solapur: "IN", aurangabad: "IN", amravati: "IN", kalaburagi: "IN", ballari: "IN", davanagere: "IN", shivamogga: "IN", udupi: "IN", tumakuru: "IN", hosur: "IN", tirunelveli: "IN", thoothukudi: "IN", vellore: "IN", tiruppur: "IN", thanjavur: "IN", kanyakumari: "IN", karimnagar: "IN", khammam: "IN", nizamabad: "IN", kurnool: "IN", anantapur: "IN", kakinada: "IN", rajahmundry: "IN", srikakulam: "IN", bokaro: "IN", dhanbad: "IN", jamshedpur: "IN", bilaspur: "IN", durg: "IN", muzaffarpur: "IN", bhagalpur: "IN", darbhanga: "IN", stockport: "GB", oldham: "GB", rochdale: "GB", wigan: "GB", salford: "GB", blackpool: "GB", warrington: "GB", huddersfield: "GB", wakefield: "GB", barnsley: "GB", doncaster: "GB", rotherham: "GB", grimsby: "GB", scunthorpe: "GB", middlesbrough: "GB", hartlepool: "GB", darlington: "GB", gateshead: "GB", sunderland: "GB", "stoke-on-trent": "GB", wolverhampton: "GB", walsall: "GB", telford: "GB", shrewsbury: "GB", northampton: "GB", peterborough: "GB", colchester: "GB", chelmsford: "GB", southend: "GB", "southend-on-sea": "GB", luton: "GB", watford: "GB", swindon: "GB", gloucester: "GB", cheltenham: "GB", exeter: "GB", plymouth: "GB", bournemouth: "GB", portsmouth: "GB", southampton: "GB", brighton: "GB", eastbourne: "GB", maidstone: "GB", wrexham: "GB", coventry: "GB", "milton keynes": "GB", basingstoke: "GB", guildford: "GB", croydon: "GB", essex: "GB", sussex: "GB", burnley: "GB", crewe: "GB", bristol: "GB", "east midlands": "GB", anglesey: "GB", ceredigion: "GB", derry: "GB", londonderry: "GB", lisburn: "GB", newry: "GB", armagh: "GB", fermanagh: "GB", stansted: "GB", heathrow: "GB", gatwick: "GB", wembley: "GB", twickenham: "GB", "buckingham palace": "GB", "outer hebrides": "GB", hebrides: "GB", shetland: "GB", orkney: "GB", "scottish highlands": "GB", cotswolds: "GB", "peak district": "GB", "lake district": "GB", "bolton wanderers": "GB", "preston north end": "GB", "derby county": "GB", "hull city": "GB", "blackburn rovers": "GB", "ipswich town": "GB", "norwich city": "GB", "nigel farage": "GB", farage: "GB", "reform uk": "GB", "kemi badenoch": "GB", badenoch: "GB", clacton: "GB", "devon and cornwall": "GB", "kent police": "GB", "essex police": "GB", "sussex police": "GB", "norfolk police": "GB", "suffolk police": "GB", humberside: "GB", waterford: "IE", letterkenny: "IE", "co kerry": "IE", "co mayo": "IE", "co cork": "IE", "co donegal": "IE", "co clare": "IE", "co galway": "IE", "co limerick": "IE", "co kildare": "IE", "co meath": "IE", "co wicklow": "IE", "co louth": "IE", tralee: "IE", athlone: "IE", navan: "IE", naas: "IE", kildare: "IE", wicklow: "IE", roscommon: "IE", leitrim: "IE", monaghan: "IE", cavan: "IE", offaly: "IE", laois: "IE", carlow: "IE", "county louth": "IE", tanaiste: "IE", gardai: "IE", "an garda siochana": "IE", tilburg: "NL", arnhem: "NL", nijmegen: "NL", haarlem: "NL", leiden: "NL", delft: "NL", breda: "NL", enschede: "NL", zwolle: "NL", drenthe: "NL", schiphol: "NL", "noord-brabant": "NL", liege: "BE", namur: "BE", leuven: "BE", mechelen: "BE", ostend: "BE", zaventem: "BE", hasselt: "BE", genk: "BE", kortrijk: "BE", basel: "CH", davos: "CH", "st. gallen": "CH", "st gallen": "CH", winterthur: "CH", "st. moritz": "CH", verbier: "CH", montreux: "CH", neuchatel: "CH", fribourg: "CH", vaud: "CH", aargau: "CH", thurgau: "CH", kitzbuhel: "AT", klagenfurt: "AT", "lower austria": "AT", "upper austria": "AT", uppsala: "SE", linkoping: "SE", orebro: "SE", vasteras: "SE", helsingborg: "SE", norrkoping: "SE", umea: "SE", lulea: "SE", kiruna: "SE", gotland: "SE", jonkoping: "SE", sodertalje: "SE", troms\u00F8: "NO", kristiansand: "NO", drammen: "NO", lillehammer: "NO", finnmark: "NO", kirkenes: "NO", narvik: "NO", bod\u00F8: "NO", bornholm: "DK", roskilde: "DK", billund: "DK", jyvaskyla: "FI", rovaniemi: "FI", kuopio: "FI", lahti: "FI", vaasa: "FI", \u0142odz: "PL", wroc\u0142aw: "PL", katowice: "PL", rzeszow: "PL", bia\u0142ystok: "PL", gdynia: "PL", sopot: "PL", torun: "PL", bydgoszcz: "PL", zakopane: "PL", przemysl: "PL", podlaskie: "PL", olomouc: "CZ", liberec: "CZ", "ceske budejovice": "CZ", "karlovy vary": "CZ", pilsen: "CZ", "hradec kralove": "CZ", zlin: "CZ", presov: "SK", zilina: "SK", trnava: "SK", nitra: "SK", "banska bystrica": "SK", setubal: "PT", aveiro: "PT", leiria: "PT", evora: "PT", funchal: "PT", sintra: "PT", alentejo: "PT", guimaraes: "PT", viseu: "PT", albufeira: "PT", "lagos algarve": "PT", volos: "GR", chania: "GR", chios: "GR", samos: "GR", lefkada: "GR", zakynthos: "GR", piraeus: "GR", evros: "GR", kavala: "GR", ioannina: "GR", naxos: "GR", paros: "GR", kefalonia: "GR", halkidiki: "GR", miskolc: "HU", gyor: "HU", "lake balaton": "HU", balaton: "HU", kecskemet: "HU", nyiregyhaza: "HU", oradea: "RO", sibiu: "RO", craiova: "RO", ploiesti: "RO", bacau: "RO", galati: "RO", dobrogea: "RO", varna: "BG", "ruse bulgaria": "BG", "stara zagora": "BG", blagoevgrad: "BG", subotica: "RS", vojvodina: "RS", "split croatia": "HR", sibenik: "HR", istria: "HR", dalmatia: "HR", srebrenica: "BA", sumy: "UA", mykolaiv: "UA", poltava: "UA", chernihiv: "UA", "kryvyi rih": "UA", vinnytsia: "UA", zhytomyr: "UA", cherkasy: "UA", khmelnytskyi: "UA", ternopil: "UA", "ivano-frankivsk": "UA", lutsk: "UA", rivne: "UA", uzhhorod: "UA", chernivtsi: "UA", kramatorsk: "UA", sloviansk: "UA", pokrovsk: "UA", bakhmut: "UA", avdiivka: "UA", kupiansk: "UA", izmail: "UA", donbass: "UA", sochi: "RU", saratov: "RU", chelyabinsk: "RU", omsk: "RU", tomsk: "RU", irkutsk: "RU", krasnoyarsk: "RU", murmansk: "RU", arkhangelsk: "RU", kaliningrad: "RU", tver: "RU", ryazan: "RU", smolensk: "RU", taganrog: "RU", novorossiysk: "RU", makhachkala: "RU", grozny: "RU", ingushetia: "RU", "north ossetia": "RU", yakutsk: "RU", khabarovsk: "RU", magadan: "RU", norilsk: "RU", pskov: "RU", "nizhny novgorod": "RU", lipetsk: "RU", orenburg: "RU", astrakhan: "RU", stavropol: "RU", adygea: "RU", tuapse: "RU", "lake baikal": "RU", adana: "TR", konya: "TR", kayseri: "TR", mersin: "TR", samsun: "TR", eskisehir: "TR", mardin: "TR", sanl\u0131urfa: "TR", sanliurfa: "TR", malatya: "TR", denizli: "TR", marmaris: "TR", fethiye: "TR", cappadocia: "TR", edirne: "TR", canakkale: "TR", elaz\u0131g: "TR", sivas: "TR", bal\u0131kesir: "TR", tekirdag: "TR", kocaeli: "TR", sakarya: "TR", dardanelles: "TR", bosphorus: "TR", "belo horizonte": "BR", goiania: "BR", campinas: "BR", florianopolis: "BR", maceio: "BR", "joao pessoa": "BR", teresina: "BR", cuiaba: "BR", "campo grande": "BR", rondonia: "BR", roraima: "BR", "foz do iguacu": "BR", copacabana: "BR", ipanema: "BR", "espirito santo": "BR", niteroi: "BR", maracana: "BR", "ciudad juarez": "MX", culiacan: "MX", queretaro: "MX", zacatecas: "MX", tulum: "MX", "playa del carmen": "MX", "baja california": "MX", coahuila: "MX", reynosa: "MX", matamoros: "MX", "nuevo laredo": "MX", mexicali: "MX", hermosillo: "MX", mazatlan: "MX", "puerto vallarta": "MX", "los cabos": "MX", "cabo san lucas": "MX", toluca: "MX", tlaxcala: "MX", nayarit: "MX", campeche: "MX", tapachula: "MX", uruapan: "MX", teotihuacan: "MX", sendai: "JP", kanazawa: "JP", chiba: "JP", saitama: "JP", kanagawa: "JP", gunma: "JP", tochigi: "JP", ibaraki: "JP", okayama: "JP", oita: "JP", toyama: "JP", gifu: "JP", hakodate: "JP", narita: "JP", haneda: "JP", ginza: "JP", shibuya: "JP", shinjuku: "JP", "mount fuji": "JP", "mt. fuji": "JP", "xi'an": "CN", shenyang: "CN", harbin: "CN", qingdao: "CN", henan: "CN", hebei: "CN", ningxia: "CN", zhengzhou: "CN", changsha: "CN", hefei: "CN", kunming: "CN", guiyang: "CN", lanzhou: "CN", lhasa: "CN", xiamen: "CN", fuzhou: "CN", ningbo: "CN", wenzhou: "CN", suzhou: "CN", wuxi: "CN", dongguan: "CN", foshan: "CN", zhuhai: "CN", sanya: "CN", dalian: "CN", jinan: "CN", taiyuan: "CN", nanchang: "CN", nanning: "CN", shijiazhuang: "CN", kashgar: "CN", zhongnanhai: "CN", ulsan: "KR", suwon: "KR", pohang: "KR", gyeongju: "KR", changwon: "KR", cheongju: "KR", jeonju: "KR", gimhae: "KR", muan: "KR", "south jeolla": "KR", "north gyeongsang": "KR", "south chungcheong": "KR", gangnam: "KR", palembang: "ID", denpasar: "ID", balikpapan: "ID", pontianak: "ID", banjarmasin: "ID", manado: "ID", padang: "ID", pekanbaru: "ID", jambi: "ID", "central papua": "ID", "highland papua": "ID", "south papua": "ID", "east nusa tenggara": "ID", "west nusa tenggara": "ID", bekasi: "ID", bogor: "ID", depok: "ID", tangerang: "ID", surakarta: "ID", malang: "ID", ambon: "ID", "cagayan de oro": "PH", samar: "PH", bicol: "PH", albay: "PH", pampanga: "PH", bulacan: "PH", tarlac: "PH", ilocos: "PH", sulu: "PH", basilan: "PH", tacloban: "PH", boracay: "PH", makati: "PH", taguig: "PH", pasay: "PH", "nueva ecija": "PH", zambales: "PH", pangasinan: "PH", mayon: "PH", surin: "TH", sisaket: "TH", suvarnabhumi: "TH", danang: "VN", haiphong: "VN", "ha long bay": "VN", "thua thien": "VN", "hoi an": "VN", "mekong delta": "VN", "nghe an": "VN", "thanh hoa": "VN", "khanh hoa": "VN", "lao cai": "VN", "quang ngai": "VN", gwadar: "PK", sialkot: "PK", gujranwala: "PK", sukkur: "PK", larkana: "PK", "dera ismail khan": "PK", bannu: "PK", waziristan: "PK", "north waziristan": "PK", "south waziristan": "PK", "gilgit-baltistan": "PK", "azad kashmir": "PK", muzaffarabad: "PK", abbottabad: "PK", bahawalpur: "PK", sargodha: "PK", turbat: "PK", khuzdar: "PK", mardan: "PK", kohat: "PK", chitral: "PK", tharparkar: "PK", jacobabad: "PK", bajaur: "PK", khyber: "PK", "lakki marwat": "PK", "rahim yar khan": "PK", murree: "PK", cumilla: "BD", comilla: "BD", gazipur: "BD", narayanganj: "BD", bogura: "BD", noakhali: "BD", jashore: "BD", benapole: "BD", kushtia: "BD", tangail: "BD", gopalganj: "BD", negombo: "LK", hambantota: "LK", anuradhapura: "LK", "nuwara eliya": "LK", katunayake: "LK", birgunj: "NP", janakpur: "NP", dhangadhi: "NP", butwal: "NP", ibadan: "NG", maiduguri: "NG", ogun: "NG", "benin city": "NG", abeokuta: "NG", akure: "NG", osogbo: "NG", ilorin: "NG", yola: "NG", makurdi: "NG", lokoja: "NG", calabar: "NG", uyo: "NG", warri: "NG", asaba: "NG", onitsha: "NG", owerri: "NG", umuahia: "NG", abakaliki: "NG", yenagoa: "NG", "cross river": "NG", lekki: "NG", ikeja: "NG", kirikiri: "NG", "aso rock": "NG", "port elizabeth": "ZA", polokwane: "ZA", mbombela: "ZA", nelspruit: "ZA", pietermaritzburg: "ZA", stellenbosch: "ZA", sandton: "ZA", ekurhuleni: "ZA", "free state": "ZA", rustenburg: "ZA", marikana: "ZA", umlazi: "ZA", khayelitsha: "ZA", dobsonville: "ZA", mthatha: "ZA", "nelson mandela bay": "ZA", tembisa: "ZA", vereeniging: "ZA", "kruger national park": "ZA", "robben island": "ZA", "table mountain": "ZA", bungoma: "KE", narok: "KE", kajiado: "KE", malindi: "KE", marsabit: "KE", isiolo: "KE", baringo: "KE", "uasin gishu": "KE", "trans nzoia": "KE", "homa bay": "KE", siaya: "KE", migori: "KE", kericho: "KE", bomet: "KE", "murang'a": "KE", thika: "KE", kitui: "KE", laikipia: "KE", samburu: "KE", "tana river": "KE", kwale: "KE", diani: "KE", "maasai mara": "KE", "masai mara": "KE", lodwar: "KE", kibera: "KE", sekondi: "GH", sunyani: "GH", koforidua: "GH", bolgatanga: "GH", tema: "GH", bawku: "GH", obuasi: "GH", "bono east": "GH", tarkwa: "GH", jinja: "UG", mbale: "UG", masaka: "UG", arua: "UG", "fort portal": "UG", kasese: "UG", wakiso: "UG", mukono: "UG", karamoja: "UG", buganda: "UG", busoga: "UG", mpologoma: "UG", mbeya: "TZ", morogoro: "TZ", kilimanjaro: "TZ", serengeti: "TZ", kigoma: "TZ", tabora: "TZ", ngorongoro: "TZ", gondar: "ET", metema: "ET", lalibela: "ET", "benishangul-gumuz": "ET", gambella: "ET", "sharm el-sheikh": "EG", "sharm el sheikh": "EG", hurghada: "EG", mansoura: "EG", asyut: "EG", "north sinai": "EG", "el alamein": "EG", "new alamein": "EG", "marsa alam": "EG", damietta: "EG", saqqara: "EG", queenstown: "NZ", napier: "NZ", whangarei: "NZ", "new plymouth": "NZ", taupo: "NZ", northland: "NZ", "bay of plenty": "NZ", timaru: "NZ", wanaka: "NZ", "milford sound": "NZ", "mount maunganui": "NZ", waitangi: "NZ", cucuta: "CO", catatumbo: "CO", narino: "CO", ocana: "CO", barquisimeto: "VE", "ciudad guayana": "VE", tachira: "VE", carabobo: "VE", maturin: "VE", maiquetia: "VE", "miraflores palace": "VE", "la plata": "AR", "mar del plata": "AR", tucuman: "AR", bariloche: "AR", ushuaia: "AR", jujuy: "AR", misiones: "AR", "casa rosada": "AR", "vaca muerta": "AR", "vina del mar": "CL", temuco: "CL", iquique: "CL", "punta arenas": "CL", "puerto montt": "CL", coquimbo: "CL", "easter island": "CL", iquitos: "PE", chiclayo: "PE", tacna: "PE", callao: "PE", huancayo: "PE", "madre de dios": "PE", machala: "EC", "el alto": "BO", oruro: "BO", tarija: "BO", makkah: "SA", medina: "SA", madinah: "SA", jizan: "SA", taif: "SA", alula: "SA", khobar: "SA", qatif: "SA", dhahran: "SA", "jebel ali": "AE", bushehr: "IR", ahvaz: "IR", qom: "IR", karaj: "IR", kermanshah: "IR", fordow: "IR", chabahar: "IR", "kharg island": "IR", qeshm: "IR", "revolutionary guards": "IR", irbil: "IQ", sulaymaniyah: "IQ", anbar: "IQ", fallujah: "IQ", tikrit: "IQ", duhok: "IQ", nasiriyah: "IQ", hama: "SY", "deir ez-zor": "SY", sweida: "SY", suwayda: "SY", raqqa: "SY", tartus: "SY", palmyra: "SY", bekaa: "LB", nabatieh: "LB", dahiyeh: "LB", netanya: "IL", tiberias: "IL", herzliya: "IL", "petah tikva": "IL", "rishon lezion": "IL", "khan yunis": "PS", "deir al-balah": "PS", jabalia: "PS", "beit lahia": "PS", "gaza city": "PS", qalqilya: "PS", saada: "YE", hadramaut: "YE", hadhramaut: "YE", mukalla: "YE", lahj: "YE", abyan: "YE", shabwa: "YE", socotra: "YE", "ansar allah": "YE", ansarallah: "YE", "al-qadarif": "SD", nyala: "SD", "wad madani": "SD", "el geneina": "SD", sennar: "SD", "rapid support forces": "SD", zawiya: "LY", "sabha libya": "LY", "oran algeria": "DZ", "constantine algeria": "DZ", tamanrasset: "DZ", kabylie: "DZ", fez: "MA", meknes: "MA", oujda: "MA", essaouira: "MA", "western sahara dispute": "MA", djerba: "TN", kairouan: "TN", monastir: "TN", bizerte: "TN", jalalabad: "AF", "mazar-i-sharif": "AF", helmand: "AF", bagram: "AF", kunduz: "AF", nangarhar: "AF", khost: "AF", bamiyan: "AF", badakhshan: "AF", "shan state": "MM", myawaddy: "MM", "karen state": "MM", "angkor wat": "KH", poipet: "KH", savannakhet: "LA", karaganda: "KZ", aktau: "KZ", atyrau: "KZ", baikonur: "KZ", andijan: "UZ", namangan: "UZ", karakalpakstan: "UZ", khiva: "UZ", nakhchivan: "AZ", sumgait: "AZ", syunik: "AM", etchmiadzin: "AM", bunia: "CD", "beni congo": "CD", uvira: "CD", buea: "CM", maroua: "CM", garoua: "CM", "saint-louis senegal": "SN", casamance: "SN", thies: "SN", kidal: "ML", mopti: "ML", sikasso: "ML", kayes: "ML", "palma mozambique": "MZ", quelimane: "MZ", "victoria falls": "ZW", "livingstone zambia": "ZM", copperbelt: "ZM", mahajanga: "MG", antsirabe: "MG", "bor south sudan": "SS", jonglei: "SS", "upper nile state": "SS", "unity state": "SS", equatoria: "SS", "wau south sudan": "SS", tonj: "SS", "punta cana": "DO", "santiago de los caballeros": "DO", "puerto plata": "DO", "ocho rios": "JM", negril: "JM", "spanish town": "JM", "st. catherine": "JM", "st catherine": "JM", clarendon: "JM", "westmoreland jamaica": "JM", "st. elizabeth": "JM", varadero: "CU", matanzas: "CU", holguin: "CU", camaguey: "CU", "antigua guatemala": "GT", escuintla: "GT", roatan: "HN", alajuela: "CR", puntarenas: "CR", cartago: "CR", darien: "PA", "darien gap": "PA", chiriqui: "PA", "ashanti region": "GH", "cox bazar": "BD", "hawke bay": "NZ", "bursa malaysia": "MY", "bristol myers": "-", "bristol-myers": "-", "bristol myers squibb": "-", "mount sinai": "-", "cedars-sinai": "-", "basel iii": "-", "basel 3": "-", "oxford economics": "-", "napa valley": "US", sheikhupura: "PK", kasur: "PK", okara: "PK", sahiwal: "PK", "gujrat pakistan": "PK", jhelum: "PK", attock: "PK", chakwal: "PK", mianwali: "PK", "dera ghazi khan": "PK", "nankana sahib": "PK", vehari: "PK", redcar: "GB", strabane: "GB", "stockton-on-tees": "GB", "medina bank": "BZ" };

// src/lib/geo.ts
var table = (x) => Object.assign(/* @__PURE__ */ Object.create(null), x);
var COUNTRIES = table(geo_default.countries);
var countryName = (iso) => iso === "UN" ? "United Nations" : COUNTRIES[iso]?.name ?? iso;
var PLACES = new Set("AW AI AX AS BL SH BM BQ CC CK CW CX KY EH FK FO GG GI GP GL GF GU HK IM IO JE XK MO MF MP MS MQ YT NC NF NU PN PR PF RE SJ PM SX TC TK TW UM VG VI WF".split(" "));
var EVERYWHERE = Object.keys(COUNTRIES);
var WORDS = table({ ...gazetteer_default, korea: "KR" });
for (const [k, iso] of Object.entries(gazetteer_default)) if (new RegExp("\\p{L}{4,}-\\p{L}{4,}", "u").test(k)) WORDS[k.replace(/-/g, " ")] ??= iso;
var LONGEST = /* @__PURE__ */ new Map();
for (const w of Object.keys(WORDS)) {
  const parts = w.split(" ");
  LONGEST.set(parts[0], Math.max(LONGEST.get(parts[0]) ?? 0, parts.length));
}
var MAYBE = {
  birmingham: ({ all }) => /\b(?:Alabama|Ala\.|UAB)/.test(all) ? "US" : "GB",
  newcastle: ({ all }) => /\b(?:NSW|New South Wales|Australian?|Newcastle Jets|Newcastle Knights|Queensland)\b/.test(all) ? "AU" : /\b(?:KwaZulu|South African?)\b/.test(all) ? "ZA" : "GB",
  // "At Cambridge University" says who found it out. "In Cambridge" says where it happened.
  cambridge: ({ all, last, next }) => !BEFORE_TOWN.test(last) && !/^(?:police|man|woman|residents?|hospital)/i.test(next) ? void 0 : /\b(?:Massachusetts|Mass\.|MIT|Harvard)\b/.test(all) ? "US" : /\bOntario\b/.test(all) ? "CA" : "GB",
  oxford: ({ all, last, next }) => !BEFORE_TOWN.test(last) && !/^(?:police|man|woman|residents?|hospital)/i.test(next) ? void 0 : /\b(?:Mississippi|Ole Miss)\b/.test(all) ? "US" : "GB",
  cleveland: ({ last, next, all }) => /\bCleveland Police\b|\b(?:Middlesbrough|Hartlepool|Teesside|Redcar)\b/.test(all) ? "GB" : /\b(?:Ohio|Browns|Cavaliers|Cavs|Guardians)\b/.test(all) || BEFORE_TOWN.test(last) || AFTER_TOWN.test(next) ? "US" : void 0,
  halifax: ({ all }) => /\b(?:bank|lender|house prices?|mortgages?|Yorkshire|Calderdale|England)\b/i.test(all) ? "GB" : "CA",
  windsor: ({ all }) => /\b(?:Ontario|Detroit|Canad\w+)\b/.test(all) ? "CA" : /\b(?:Castle|Queen|King|Prince|Berkshire|England)\b/.test(all) ? "GB" : void 0,
  surrey: ({ all }) => /\bB\.?C\.|\b(?:British Columbia|Vancouver|RCMP|Canad\w+)\b/.test(all) ? "CA" : "GB",
  punjab: ({ all }) => /\b(?:Pakistan\w*|Lahore|Maryam|Rawalpindi|Multan|Faisalabad|Islamabad|Sheikhupura|Sialkot|Gujranwala|PKR|PML|PTI)\b/.test(all) ? "PK" : /\b(?:India\w*|Chandigarh|Amritsar|Ludhiana|Jalandhar|Patiala|Bhagwant|AAP|BJP|Delhi|Haryana|Sikhs?|Akali|Punjab Kings)\b/.test(all) ? "IN" : void 0,
  portland: ({ last, next, all }) => /\b(?:Jamaica\w*|Port Antonio|Buff Bay)\b/.test(all) ? "JM" : /^(?:cement|stone)/i.test(next) ? void 0 : /\b(?:Oregon|Maine|Trail Blazers|Timbers)\b/.test(all) || BEFORE_TOWN.test(last) || AFTER_TOWN.test(next) ? "US" : void 0,
  pamplona: ({ all }) => /\b(?:Colombian?|ELN)\b/.test(all) ? "CO" : "ES",
  chad: ({ next, loud }) => /^(Kelly|Smith|Johnson|Kroeger|Wolf|Daybell|Reed|Michael|Hurley|Boyd|Mendes|Le|Baker|Brown|White|Lindberg|Ochocinco)\b/.test(next) || !loud && surname(next) ? void 0 : "TD",
  jordan: ({ last, next, loud }) => /^(Love|Clarkson|Thompson|Davis|Walker|Stolz|Ayew|Brown|Smith|Addison|Mailata|Larmour|Cox|Nobbs|Thomas|Neely)\b/.test(next) || /^(Vernon|Barbara|DeAndre|Eddie|Montell|Neil|Kevin|Alexis)$/.test(last) || !loud && surname(next) ? void 0 : "JO",
  georgia: ({ all }) => /\b(state of georgia|ocmulgee|national parks?|atlanta|savannah|augusta|macon|fulton county|kemp|ossoff|warnock|peach state|bulldogs|alabama|florida|carolina|tennessee|governor|sheriff|counties|state senat\w+|general assembly|republicans?|democrats?|trump|u\.s\.|gop|georgia (tech|state|power|southern|voters?|election board|secretary of state|supreme court|teen|high school|football|runoff))(?![\w])/i.test(all) && !/\b(tbilisi|georgian|turkey|t[uü]rkiye|turkish|erzurum|trabzon|kutaisi|russian?|ukraine|caucasus|abkhazia|ossetia|batumi|armenia|azerbaijan|black sea|european union)\b/i.test(all) ? "US" : "GE",
  guinea: () => "GN",
  // In Malay "lima" is the number five, and it stands in the names of many streets.
  lima: ({ word, last, all }) => !/^L/.test(word) || /^(?:Jalan|Lorong|Paku|Susur|Tanjung|Taman|Kampung|Kampong|Pulau|Batu|Raya|Dua|Tiga|Empat|Puluh|Belas|Seksyen|Bandar|Balai)$/i.test(last) || /\b(?:Butterworth|Penang|Malaysian?s?|Kuala|Johor|Selangor|Perak|Kedah|ringgit|RM\d+|Jakarta|Indonesian?s?|rupiah|Brunei)\b/i.test(all) ? void 0 : "PE",
  korea: ({ all }) => /\b(north korean?|pyongyang|kim jong|dprk)\b/i.test(all) && !/\b(seoul|south korean?)\b/i.test(all) ? "KP" : "KR",
  jersey: ({ word, next, loud }) => !loud && word === "Jersey" && !/^(City|Shore|Boys|Turnpike|Number|No|Mike|Devils)\b/.test(next) ? "JE" : void 0,
  // Only with its accent, or it is a class reunion.
  reunion: ({ word }) => /é/i.test(word) ? "RE" : void 0,
  turkey: ({ next }) => /^(dinner|sandwich|sandwiches|breast|recipes?|trot|farm|farms|farmers?|meat|leg|shoot|bacon)\b/i.test(next) ? void 0 : "TR"
};
var DOUBT = table(Object.fromEntries(Object.entries({
  US: "phoenix austin charlotte orlando columbus buffalo brooklyn queens savannah madison aurora arlington syracuse lansing dayton aspen boulder napa",
  GB: "kent devon norfolk suffolk stirling hull derby york lancaster bolton preston blackburn dudley slough torquay",
  FR: "nice tours angers nancy brest cannes lourdes versailles",
  DE: "essen cologne munster",
  IT: "florence como",
  IE: "cork limerick kerry mayo clare",
  PT: "faro",
  GR: "rhodes kos",
  AU: "darwin",
  CA: "regina",
  JP: "kobe kawasaki nara",
  ID: "java flores",
  NG: "jos",
  BR: "salvador santos natal",
  RU: "samara perm",
  MX: "chihuahua guerrero tabasco",
  EG: "alexandria",
  HR: "split pula",
  TR: "van bursa",
  PS: "bethlehem jericho",
  AR: "patagonia",
  CO: "buenaventura",
  UA: "chernobyl chornobyl",
  IL: "nazareth",
  RS: "nis",
  IN: "puri",
  ML: "gao",
  PE: "trujillo",
  BF: "djibo",
  JM: "clarendon"
}).flatMap(([iso, l]) => l.split(" ").map((w) => [w, iso]))));
var BEFORE_TOWN = /^(?:in|near|outside|around|downtown|central|greater|across)$/i;
var AFTER_TOWN = /^(?:police|mayor|man|woman|teen|teenager|couple|shooting|stabbing|airport|fire|county|zoo|hospital|university|council|sheriff|residents?|suburb|area|metro)[.,]?$/i;
var FAMILY = new Set("butterworth bergen leeds sheffield lyon london berlin houston washington holland ireland england france cuban cuba german lima dallas israel paris milan santiago valencia cordoba medina french english irish brazil perth malta".split(" "));
var GIVEN = new Set("jez candice candace aaron adam adriana alan albert alessandra alex alexander amanda amy anatole andrea andrew angela anna anthony ashley barbara ben benjamin bill billy bob booker brandon brenda brian bruce carl carol charles chris christian christina christopher cynthia daniel david dawn deborah denis dennis denzel diane domingo donald donna douglas edward elizabeth emily emma eric ethan eugene evelyn frank fred gary george gerald gina greg gregory harold harry heather helen henry irving isaiah jack jacob james janet jason jeff jennifer jeremy jerry jessica jim joan joe john johnny jon jonathan jose joseph joshua joyce judith julie justin kamasi karen katherine kathleen kathy keith kelly kenneth kerry kevin kimberly kyle larry laura lauren lawrence linda lisa luke maria mark martha mary matt matthew megan melissa michael michelle mike nathan nicholas nicole olivia pamela patricia patrick paul peter philip phil rachel ralph randy raymond rebecca richard robert rod roger ronald roy ryan sam samantha samuel sandra sarah scott sean sharon shirley simon stephanie stephen steve steven susan theo thomas tim timothy todd tom tyler vincent walter whitney william zachary".split(" "));
var FIRST = Object.assign(/* @__PURE__ */ Object.create(null), { memphis: /^Depay\b/, bari: /^Weiss\b/, aden: /^(?:Duale|Durde|Ridgeway)\b/, cavan: /^(?:Biggio|Sullivan)\b/, samar: new RegExp("^\\p{Lu}\\p{Ll}", "u"), darlington: /^(?:Nagbe|Raceway)\b/, chelsea: /^(?!)/, israel: /^(Adesanya|Folau|Keyes|Broussard)\b/, sydney: /^(Sweeney|McLaughlin|Pollack|Chandler|Lemmon)/, santiago: /^(Gim[eé]nez|Abascal|Pe[ñn]a|Caputo|Solari|Ca[ñn]izares|Lange|Espinal)\b/, milan: /^(Kundera|Lucic|Momcilovic|[ŠS]kriniar|Baro[sš])\b/, india: /^(Walton|Arie|Royale|Willoughby)\b/, kenya: /^(Moore|Barris)\b/, cairo: /^Santos\b/, ireland: /^Baldwin\b/, dallas: /^(Goedert|Turner|Jenkins)\b/, austin: /^Butler\b/, vienna: /^Teng\b/ });
var surname = (w) => /^[A-Z][a-z]{2,}/.test(w) && !/^(Valley|River|President|King|Queen|Prince|Crown|Prime|Minister|Army|Air|Armed|Government|Parliament|Republic|Basin|National|Foreign|Rebels|Opposition|Football|Museum|Times|News|Border|Police|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|And|Has|Says|Will|Vows|Calls|Condemns)/.test(w);
var LARGE = new Set("US GB CA AU NZ IE IN PK BD CN HK TW JP KR SG MY ID PH TH VN DE FR IT ES PT NL BE CH AT SE NO DK FI PL CZ GR TR RU UA IL IR SA AE QA EG ZA NG KE GH ET MA BR MX AR CO CL VA".split(" "));
var HOME = /\b(minister|ministry|government|parliament\w*|lawmakers?|mps?|police|court|president|prime|council\w*|mayor|residents?|villag\w+|national|nationwide|the country|cabinet|senat\w+|districts?|provinc\w+|islands?|commissioner|magistrate|opposition|elector\w+|elections?|central bank|hospitals?|schools?|teachers?|farmers?|fishermen|citizens?|governor|customs|airport|ferry|cyclone|floods?|road|capital)\b/i;
var AT_HOME = /\b(?:in|across|around|throughout|into|of) the country\b|\bthe country['’]s\b|\bnationwide\b/i;
var WORLDWIDE = new Set("US GB QA DE FR AE SG HK CH".split(" "));
var isWorldwide = (iso) => !iso || WORLDWIDE.has(iso);
var placesOf = (title, body, paper, sure = false) => {
  const found = placesIn(title, body);
  const own = sure || AT_HOME.test(`${title} ${body}`) && !WORLDWIDE.has(paper ?? "");
  return found.length || !paper || LARGE.has(paper) && !own || !COUNTRIES[paper] || !HOME.test(`${title} ${body}`) ? found : [paper];
};
var bare = (x) => x.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase();
var untie = (x) => {
  if (!new RegExp("\\p{L}-\\p{Lu}", "u").test(x) || WORDS[bare(x)] !== void 0) return [x];
  const p = x.split("-");
  return p.every((y) => new RegExp("^\\p{Lu}", "u").test(y)) && p.some((y) => WORDS[bare(y)] || y === "US") ? p : [x];
};
function placesIn(title, body = "") {
  [title, body] = [title, body].map((t) => t.replace(/\b(?:the )?(?:U\.?S\.?|United States|American) (?:Geological Survey|National Hurricane Cent(?:er|re))\b|\bUSGS\b/gi, " "));
  const score = /* @__PURE__ */ new Map(), all = `${title} ${body}`;
  const people = /* @__PURE__ */ new Set(), words = all.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").match(/[\p{L}'-]+/gu) ?? [];
  words.forEach((x, i) => {
    const w = x.toLowerCase().replace(/'s$/, "");
    if (FAMILY.has(w) && (GIVEN.has((words[i - 1] ?? "").toLowerCase()) || w === "lyon" && /\b(spinner|wickets?|Ashes|Test (series|squad|match))\b/.test(all))) people.add(w);
  });
  const scan = (s, weight) => {
    const text = (s.replace(/[’ʻ]/g, "'").replace(/'s\b/gi, "").match(/[\p{L}\p{M}.'-]+/gu) ?? []).flatMap(untie);
    const w = text.map((x) => x.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase());
    const long = text.filter((x) => x.length > 3), loud = long.length > 2 && long.filter((x) => new RegExp("^\\p{Lu}", "u").test(x)).length > long.length * 0.8, shout = long.length > 2 && long.every((x) => x === x.toUpperCase());
    for (let i = 0; i < w.length; i++) {
      let iso, part = 1, n = Math.min(LONGEST.get(w[i]) ?? 1, w.length - i);
      for (; n > 0; n--) {
        const name = w.slice(i, i + n).join(" ");
        iso = WORDS[name] ?? WORDS[name.replace(/[.,'-]+$/, "")] ?? (n === 1 && /(?:ans|is)[.,'-]*$/.test(name) ? WORDS[name.replace(/s[.,'-]*$/, "")] : void 0);
        if (iso) break;
      }
      const one = w[i].replace(/[.,'-]+$/, "");
      if (iso && n === 1 && (FAMILY.has(one) && new RegExp("^\\p{Lu}", "u").test(text[i]) && (GIVEN.has(w[i - 1] ?? "") || people.has(one)) || one === w[i] && FIRST[one]?.test(text[i + 1] ?? ""))) continue;
      const there = /^(?:in|near|inside|across)$/i.test(text[i - 1] ?? "") && !/^(?:washington|beijing|moscow|brussels|geneva|new|trump)\b/.test(w[i]) ? 1.6 : 1;
      if (iso) i += n - 1;
      else {
        const word = w[i].replace(/[.,'-]+$/, "");
        if (word === "us" && /^US\b/.test(text[i]) && !shout) {
          iso = "US";
          part = 0.2;
        } else if (word === "nz" && /^NZ\b/.test(text[i])) iso = "NZ";
        else iso = Object.prototype.hasOwnProperty.call(MAYBE, word) ? MAYBE[word]({ word: text[i], last: text[i - 1] ?? "", next: /[.,]$/.test(text[i]) ? "" : text[i + 1] ?? "", all, loud }) : DOUBT[word] && new RegExp("^\\p{Lu}", "u").test(text[i]) && !shout && (BEFORE_TOWN.test(text[i - 1] ?? "") || !/[.,]$/.test(text[i]) && AFTER_TOWN.test(text[i + 1] ?? "")) ? DOUBT[word] : void 0;
      }
      if (iso && iso !== "-") score.set(iso, (score.get(iso) ?? 0) + weight * part * there / (1 + i / 30));
    }
  };
  scan(title, 3);
  scan(body, 1);
  return [...score].sort((a, b2) => b2[1] - a[1]).map(([k]) => k).slice(0, 4);
}

// src/lib/glossary.ts
var RAW = `
ceasefire|truce = An agreement to stop fighting, for a while or for good.
sanctions|sanction = Penalties that block trade, travel or money to push a country to change.
tariff|tariffs = A tax on goods that come in from another country.
airstrike|airstrikes|air strike|air strikes = An attack from planes or drones.
blockade = Using force to stop goods or people from getting in or out.
insurgency|insurgents|insurgent = Armed groups fighting their own government.
militia|militias|paramilitary = An armed group that is not the regular army.
coup = When a group, often the army, seizes power by force.
junta = A government run by army officers.
sovereignty = A country's right to run its own affairs.
annexation|annex|annexed = Taking another country's land and calling it your own.
veto|vetoed = The power to stop a decision, even if everyone else agrees.
resolution = A formal decision that a council or parliament votes on.
Security Council = The 15-country UN group that decides on war and peace. Five members can veto.
General Assembly = The UN meeting where all 193 member countries have one vote each.
secretary-general = The person who leads an organisation such as the UN.
referendum = A vote where the public answers one question directly.
impeachment|impeach|impeached = The formal process of charging a leader with wrongdoing.
coalition = Parties or countries that team up because none is strong enough alone.
snap election = An election called earlier than planned.
run-off|runoff = A second vote between the top two candidates.
caretaker|interim = Someone who does a job for a short time until a permanent person is chosen.
midterms|midterm = US elections held halfway through a president's four years.
filibuster = Talking or stalling to stop a vote in the US Senate.
executive order = An instruction from the US president that does not need a vote.
Supreme Court = A country's highest court. Its rulings are usually final.
extradition|extradite|extradited = Sending a suspect to another country to face trial.
asylum = Protection given to someone who is not safe in their own country.
refugee|refugees = Someone forced to leave their country because of war or danger.
displaced|internally displaced = Forced to leave home, but still in the same country.
humanitarian = About keeping people alive and safe: food, water, shelter, medicine.
famine = So little food that many people starve. Experts declare it using set limits.
genocide = Trying to destroy a whole people. It is a crime under international law.
war crimes|war crime = Acts that break the rules of war, such as attacking civilians on purpose.
International Criminal Court|ICC = The court in The Hague that tries people for war crimes.
International Cricket Council|ICC = The body that runs cricket in the world.
prisoners of war|POWs|prisoner of war = Soldiers captured by the other side.
NATO = A group of North American and European countries that promise to defend each other.
European Union|EU = 27 European countries that share many laws and one market.
BRICS = A club of big emerging economies, including Brazil, Russia, India, China and South Africa.
G20 = The 19 biggest economies plus the EU and African Union, who meet every year.
G7 = Seven rich democracies that meet to agree on world issues.
IMF|International Monetary Fund = A world lender that helps countries that run out of money.
World Bank = A lender that funds roads, schools and health in poorer countries.
OPEC = Oil-selling countries that agree how much to pump.
inflation = How fast prices rise. At 5%, a 100 basket costs 105 a year later.
interest rate|interest rates = The cost of borrowing money, set mostly by a central bank.
central bank = The bank that runs a country's money and sets interest rates.
Federal Reserve|the Fed = The central bank of the United States.
recession = When an economy shrinks for months and jobs get harder to find.
GDP|gross domestic product = The value of everything a country makes and sells in a year.
bond|bonds = A loan you give to a government or company, which pays you interest.
yield|yields = What a bond pays you each year, as a share of its price.
deficit = Spending more than you earn.
stimulus = Extra government spending or tax cuts to get an economy moving.
subsidy|subsidies = Government money that keeps a price low or helps an industry.
IPO|initial public offering = The first time a company sells its shares to the public.
merger = When two companies become one.
antitrust = Rules that stop one company from controlling a whole market.
Brent crude|Brent = The oil price that most of the world uses as its guide.
barrel = The standard unit of oil: about 159 litres.
supply chain|supply chains = Every step that gets a product from raw material to shop.
commodity|commodities = Raw goods that are traded in bulk, such as oil, wheat or coffee.
default|defaulted = Failing to pay back a debt on time.
export controls|export control = Rules on what may be sold to other countries, often for security.
bankruptcy|bankrupt = A legal process for a person or company that cannot pay its debts.
cryptocurrency|crypto = Digital money that runs on computers, not through a bank.
blockchain = A shared digital record that is very hard to change later.
stablecoin|stablecoins = Digital money built to keep a steady value, usually one US dollar.
crypto exchange|cryptocurrency exchange = A website where people buy, sell and store digital money.
artificial intelligence|AI = Computer systems that do tasks which normally need human thinking.
semiconductor|semiconductors = The material and tiny chips that run phones, cars and computers.
data centre|data center|data centres|data centers = Large buildings full of computers that run websites and AI.
ransomware = Software that locks your files until you pay.
spyware = Software that secretly watches what you do on a device.
zero-day = A software hole that attackers find before the maker can fix it.
deepfake|deepfakes = A fake video, picture or voice made to look real.
quantum computer|quantum computing = A new kind of computer that uses the odd rules of tiny particles.
vaccine|vaccines = A shot that teaches your body to fight a disease before you catch it.
epidemic = A disease spreading fast in one area.
pandemic = A disease spreading across many countries at once.
clinical trial|clinical trials = A careful test of a medicine on volunteers.
antibiotic resistance|antimicrobial resistance = When germs stop responding to the medicines meant to kill them.
cholera = A dangerous illness spread by dirty water. Clean water and quick treatment save lives.
Ebola = A rare but often deadly virus that spreads through body fluids.
measles = A very catching virus that a vaccine prevents.
World Health Organization|WHO = The UN agency that guides countries on health.
greenhouse gas|greenhouse gases = Gases such as carbon dioxide that trap heat around Earth.
carbon emissions|emissions = Gases released by burning fuel, which warm the planet.
net zero = Adding no more warming gas to the air than you take out.
deforestation = Clearing forest, usually for farms, timber or mines.
biodiversity = The variety of plants and animals in a place.
El Ni\xF1o = A warm phase in the Pacific that shifts weather around the world.
drought = A long time with too little rain.
monsoon = The season of heavy rain in South and Southeast Asia.
cyclone|hurricane|typhoon = The same kind of giant storm, with a different name in each ocean.
magnitude = How strong an earthquake is. Each whole step is about 32 times more energy.
fossil fuels|fossil fuel = Coal, oil and gas.
renewable energy|renewables = Power that does not run out, such as sun, wind and water.
COP31|COP32|COP30 = The yearly UN meeting where countries agree on climate action.
exoplanet|exoplanets = A planet that circles a star other than our sun.
nebula = A giant cloud of gas and dust in space where stars can form.
galaxy|galaxies = A huge group of stars held together by gravity. Ours is the Milky Way.
light-year|light-years = How far light travels in a year: about 9.5 trillion kilometres.
dark matter = Something in space we cannot see but whose pull we can measure.
Strait of Hormuz = The narrow sea lane by Iran that much of the world's oil passes through.
Red Sea = The sea between Africa and Arabia. Ships use it to reach the Suez Canal.
Houthis|Houthi = An armed group that controls much of northern Yemen.
Hezbollah = An armed group and political party in Lebanon, backed by Iran.
Hamas = The armed Palestinian group that has ruled Gaza.
Taliban = The group that rules Afghanistan.
Kremlin = The Russian government, named after its fortress in Moscow.
Pentagon = The US defence department, named after its five-sided building.
drone|drones = An aircraft or boat with no person on board.
ballistic missile|ballistic missiles = A rocket that flies high and falls onto its target.
cruise missile|cruise missiles = A missile that flies low and steers itself to a target.
hypersonic = Faster than five times the speed of sound.
lithium = A light metal used in the batteries of phones and electric cars.
rare earths|rare earth = Metals needed for magnets, phones and motors. China mines most of them.
strike action|walkout = Workers stopping work to push for better pay or conditions.
indictment|indicted = A formal charge that someone must answer in court.
bail = Money or a promise that lets someone wait for trial at home.
plebiscite = A direct public vote on one question.
prorogue|prorogued = To end a parliament session without an election.
crore = Ten million, used in India and nearby countries.
lakh = One hundred thousand, used in India and nearby countries.
wicket|wickets = In cricket, getting a batter out.
penalty shootout|penalty shoot-out = Taking turns at penalty kicks to settle a drawn match.
`;
var ENTRIES = RAW.trim().split("\n").map((line) => {
  const [names, meaning] = line.split(" = ");
  const all = names.split("|");
  const esc = all.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b2) => b2.length - a.length);
  const short = (n) => /^[A-Z0-9]{2,}$/.test(n);
  const find = (list, flags) => list.length ? [new RegExp(`(^|[^\\p{L}\\p{N}])(${list.join("|")})(?=$|[^\\p{L}\\p{N}])`, flags)] : [];
  return { term: all[0], meaning, re: [...find(esc.filter(short), "u"), ...find(esc.filter((n) => !short(n)), short(all[0]) ? "u" : "iu")] };
});
var CRICKET = /\b(?:cricket\w*|T20\w*|ODIs?|wickets?|batters?|bowlers?)\b/i;
function hardWords(text, max = 3) {
  const out = [], cricket = CRICKET.test(text) && !/\bCriminal Court\b/.test(text);
  for (const e of ENTRIES) {
    if (e.term === (cricket ? "International Criminal Court" : "International Cricket Council")) continue;
    const m = e.re.map((re) => re.exec(text)).filter((x) => !!x).sort((a, b2) => a.index - b2.index)[0];
    if (m) out.push({ term: m[2].length > 2 ? m[2].replace(/^./, (c2) => c2.toUpperCase()) : m[2], meaning: e.meaning, at: m.index });
  }
  return out.sort((a, b2) => a.at - b2.at).slice(0, max).map(({ term, meaning }) => ({ term, meaning }));
}

// src/lib/topics.ts
var HINTS = [
  ["sport", /\b(cricket|football|soccer|rugby|tennis|olympic|world cup|premier league|la liga|nba|nfl|formula 1|grand prix|wicket|innings|striker|goalkeeper|quarter-?finals?|semi-?finals?|coach(?! (?:carrying|bound|crash\w*|trip|operator|passengers|plung\w*|overturn\w*|lost))|championship)\b/i],
  ["health", /\b(vaccin|virus|outbreak|cancer|hospital|disease|ebola|cholera|measles|malaria|patients?|who chief|world health|epidemic|pandemic|clinical trial|obesity|surgeon|infections?\b|mers\b|h5n1|bird flu|mpox|zika|dengue|polio\b|tuberculosis|aerobic exercise|mental health|dementia|alzheimer['’]?s|diabetes|heart disease|blood pressure|antibiotics?|antidepressants?|(?:easing|treating|against|with) depression)/i],
  ["climate", /\b(climate|emissions?|carbon|heatwave|drought|flood|wildfire|deforestation|glacier|cop3\d|biodiversity|cyclone|hurricane|typhoon|(?:super )?el ni[ñn]o|la ni[ñn]a|storms?\b(?! (parliament|the\b|into|out|off|back|past|embass|offices?|stage|palace|to (victory|win|power)))|snowstorm|rainstorm|renewable|solar power|wind farm)/i],
  ["science", /\b(scientists?|researchers?|telescope|nasa|spacecraft|asteroid|galaxy|fossil(?! fuel)|physic(s|ists?)\b|quantum|astronom|species|archaeolog|dna\b|genome|moon mission|rocket launch|meteor showers?|(?:solar|lunar) eclipses?|skywatch\w*|stargaz\w*|supermoons?|night sky|northern lights|geomagnetic storm)/i],
  ["politics", /\b(elections?|electoral|voters?|ballots?|opinion polls?|referendum|candidates? for (president|prime minister|governor|mayor)|presidential (candidates?|race|election|bid|run|nominee|campaign)|nominee|primar(y|ies) (race|election|debate)|parliament\w*|lawmakers?|legislat(ors?|ure|ion)|congress(man|woman|ional)?|senat(e|ors?)|(cabinet|government) reshuffle|reshuffles? cabinet|new cabinet|cabinet ministers?|coalition (government|talks|partners?|deal)|opposition (leaders?|party|parties|mps?|figures?)|ruling party|(vice[- ]president|president-elect|governor|mayor|prime minister|premier|minister) (resigns?|quits|sworn in|steps down|ousted|sacked|fired|elected)|sworn in as|inauguration|impeach\w*|no-confidence|confidence vote|republicans?|democrats?|gop|tories|labour party|constitution(al)? (court|council|amendment|change|reform|crisis)|supreme court|signs? (a |the )?(new )?(bill|law|order|legislation|executive order)|executive orders?|(senate|house|parliament|congress|mps) (passes|approves|votes|rejects|backs|blocks)|far[- ]right|left[- ]wing|right[- ]wing|party (leader|chief|congress|conference)|political (party|parties|crisis|deadlock|rivals?|future|prisoners?))\b/i],
  ["tech", /\b(artificial intelligence|\bai\b|chatbot|chatgpt|openai|google|apple|microsoft|nvidia|snapchat|instagram|whatsapp|semiconductor|chips?\b|smartphone|software|cyber\w*|hackers?|crypto|bitcoin|startup|robot|social media|tiktok|data cent(er|re))/i],
  ["business", /\b(stocks?|shares(?! (?:her|his|their|its|my|the|a|an|how|why|what|photos?|pictures?|videos?|tips|secrets|stor(?:y|ies)|glimpses?|details|views|memories|advice|first|new|heartfelt|emotional)\b)|markets?|inflation|interest rates?|central bank|the fed\b|federal reserve|gdp|tariffs?|trade deal|earnings|profits?|prices|economy|economic|bond yields?|layoffs?|merger|imf|currency|billionaires?|investors?|investments?|ceos?|luxury (?:brands?|group|house))\b/i],
  ["entertainment", /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|k-?drama|anime|music|albums?|singers?|rapper|songs?|concerts?|actor|actress|oscars?|grammys?|golden globes?|emmys?|netflix|hbo|hulu|disney\+|prime video|tv (series|shows?|drama)|season (finale|\d+)|episodes?|premieres?|showrunner|viewers|red carpet|trailer|video ?games?|playstation|xbox|nintendo|musical|broadway|comedian|girl groups?|boy bands?|rock (?:bands?|groups?|stars?)|pop stars?|singer-songwriters?|songwriters?|hit[- ]?makers?|guitarist|drummer|bassist|chart-topping|JYP|HYBE|(?:SM|YG) Entertainment)\b/i],
  ["lifestyle", /\b(recipes?|cooking|cookbooks?|celebrity chefs?|restaurants?|cuisine|baking|cocktails?|travel (tips?|guide|destinations?|trends?)|holiday destinations?|best (beaches|hotels|places to)|skincare|beauty (tips?|trends?|products?)|make-?up (tips?|artist)|fashion (week|trends?|show)|wardrobe|home decor|gardening|interior design|parenting|dating (apps?|advice)|wedding (dress|trends?)|dog owners?|cat owners?|workouts?|yoga|weight loss|healthy eating|wellness|self-care|new year(?:['’]?s)? resolutions?|resolutions? stick)\b/i],
  ["culture", /\b(festival|museum|novel|author|book|poet|painter|artist|exhibition|heritage|archaeolog|temple|monument|language)\b/i]
];
var KINDS = [
  ["games", /\b(video ?games?|gam(ing|ers?)|playstation|xbox|nintendo|steam deck|esports?|grand theft auto|gta)\b/i],
  ["music", /\b(music|albums?|singers?|rappers?|songs?|concerts?|k-?pop|bands?|billboard|grammys?|tour|dj|orchestra|hot 100)\b/i],
  ["series", /\b(series|netflix|k-?drama|tv|television|season|episodes?|emmys?|sitcom|streaming|soap)\b/i],
  ["stage", /\b(theatre|theater|broadway|west end|musical|opera|ballet|stand-?up|comedian)\b/i],
  ["film", /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|oscars?|golden globes?|director|trailer|sequel|anime)\b/i]
];
var guessShow = (title, body) => KINDS.find(([, re]) => re.test(title))?.[0] ?? KINDS.find(([, re]) => re.test(body))?.[0] ?? "people";
var HARD = /\b(kill(s|ed|ing)?|dead|death toll|stampede|crush|bomb(s|ed|ing)?|shoot(s|ing|out)?|shot|missiles?|hostages?|troops|crash(es|ed)?|earthquake|floods?)\b/i;
var GAME = new RegExp([
  /\b(EPL|Premier League|La Liga|Serie A|Bundesliga|Ligue 1|Champions League|Europa League|Afcon|FA Cup|Carabao Cup|Super Bowl|World Cup|World Series|Grand Slam|Grand Prix|Formula (1|One)|F1|MotoGP|NBA|NFL|NHL|MLB|WNBA|MLS|UFC|ATP|WTA|IPL|PSL|BBL|ODIs?|T20Is?|T20|Ashes|AFCON|Olympics?|Olympians?|Paralympics?|Wimbledon|Roland Garros|(Australian|French|US) Open)\b/,
  /\b(Man(chester)? (Utd|United)|Man(chester)? City(?! (Council|centre|center|Hall|police|mayor))|Tottenham|Aston Villa|Newcastle United|West Ham|Crystal Palace|Real Madrid|Atl[eé]tico Madrid|FC Barcelona|Bayern( Munich)?|Ajax|Borussia Dortmund|Juventus|AC Milan|Inter Milan|Inter Miami|Paris Saint-Germain|PSG|Al[- ]Nassr|Al[- ]Hilal|Lakers|Celtics|Yankees|Dodgers|Cowboys|Chiefs|Springboks|All Blacks|Wallabies|Super Eagles|Bafana Bafana|Black Stars|Harambee Stars)\b/,
  /(?:^|[,:;.!?“"(–—-]\s*|\b(?!(?:nuclear|weapons|missile|military|its|his|their|Nuclear|Weapons|Missile|Military|Its|His|Their)\b)[A-Za-z]{2,} )Arsenal\b/,
  /\b(Djokovic|Alcaraz|Sinner|Swiatek|Sabalenka|Gauff|Messi|Ronaldo|McIlroy|Scheffler|Tiger Woods|Mbapp[eé]|Haaland|Verstappen|Lewis Hamilton|LeBron|Ohtani|Kohli|Bumrah|Neymar)\b/,
  /\b([Ff]irst|[Ss]econd|[Tt]hird|[Ff]ourth|[Ff]ifth|[Mm]en[’']?s|[Ww]omen[’']?s|Boxing Day|MCG|SCG) Test\b(?! ([Ff]light|[Ll]aunch|[Oo]f|[Ss]hows?|[Rr]esults?|[Pp]ositive|[Ss]core|[Ss]ite))/,
  /\b(PGA|LIV Golf|Ryder Cup|golf(?! (?:course|club|resort))|[Gg]olfers?)\b/,
  /\b(Adelaide Strikers|Sydney (Sixers|Thunder)|Melbourne (Stars|Renegades)|Perth Scorchers|Brisbane Heat|Hobart Hurricanes|Six Kings Slam|Leeds United|Everton|Fulham|Brentford|Sunderland AFC|Musetti|Medvedev|Zverev|Rublev|Rybakina|Osaka Naomi|[Bb]all[- ]tampering|[Aa]ll-round(er|ers| show)|[Ss]trikers? (signs|scores|joins)|signs new (contract|deal) with (high-flying )?(Leeds|Chelsea|Liverpool|Everton|Rangers|Celtic|Spurs))\b/,
  new RegExp("\\b(Big Bash|[Hh]alf-century|\\p{Lu}[\\p{L}]+ FC|FC \\p{Lu}[\\p{L}]+|(?:[Gg]oal|[Tt]itle|[Tt]rophy|[Ww]inless) (?:drought|streak))\\b", "u"),
  /\b([Cc]ricket(ers?)?|[Ff]ootball(ers?)?|[Ss]occer|[Rr]ugby|[Tt]ennis|[Hh]at-?tricks?|[Pp]oints clear|[Cc]omeback win|[Ii]njury (blow|time)|[Tt]itle race|[Rr]elegation|[Tt]ransfer window|[Mm]idfielders?|[Gg]oalkeepers?|[Qq]uarterbacks?|[Tt]ouchdowns?|[Hh]ome runs?|[Pp]enalty shoot-?out|[Cc]lean sheet|[Bb]atsm[ae]n|[Bb]owlers?|[Ww]ickets?|[Ii]nnings|[Hh]eavyweight|[Ss]emi-?finals?|[Qq]uarter-?finals?|[Mm]atch(day| report| preview)|[Kk]ick-?off|(MCG|SCG) (draw|fightback|win))\b/
].map((r) => r.source).join("|"), "u");
var SCORE = /\b(beats?|win|wins|won|edge|thrash(es|ed)?|defeats?|draws?|drew|holds?|held|lose|loses|lost|down)\b.{0,60}\b\d{1,3}[-–]\d{1,3}\b/i;
var VOTE = /\b(votes?|voted|voting|senate|house|courts?|parliament|poll|bill|ruling|justices?)\b/i;
var GRIEF = /\b(martyr\w*|funerals?|farewell|assassinat\w*|killed|murder\w*)\b/i;
var POLL = /\b(voters?|elections?|polls?|ballots?|campaign rally)\b/i;
var QUARREL = /\b(strikes? (on|threaten|against)|troops|war|spying|spies|missiles?|sanctions|embargo|blockade)\b/i;
var CRIME = /\b(police|custody|firecrackers?|stabb\w+|shooting|gunm[ae]n|arrest(s|ed)?|assault\w*|murder\w*|kidnap\w*|missing (?:\w+ians?|people|persons?|man|woman|girl|boy|child(?:ren)?|hikers?|tourists?)|remains (?:found|identified))\b|\bDNA of\b/i;
var SICK = /\b(virus\w*|diseases?|vaccin\w*|outbreaks?|cancer|epidemic|pandemic|ebola|cholera|malaria|measles|drugs?|medicines?|treatments?|clinic\w*|overdose|mental health|stud(?:y|ies)|scientists?|scientific|doctors?|nurses?)\b/i;
var GADGET = /\b(iOS|iPhones?|iPads?|Android|Galaxy (?:phones?|S\d+|Watch|Z|A\d+)|Samsung|Pixel \d+|Wi-?Fi|[Hh]ackers?|[Mm]alware|[Ss]martphones?|Windows 1\d|macOS|[Ll]aptops?)\b/;
var MONEY = /\b(exports?|imports?|gdp|econom(?:y|ic)|trade (?:surplus|deficit)|inflation|interest rates?|(?:mortgage|lending) rates?)\b/i;
function guessTopic(title, body, hint) {
  const t = byWords(title, body, hint);
  if ((t === "health" || t === "science") && CRIME.test(title) && !SICK.test(title)) return "world";
  if ((t === "health" || t === "science" || t === "lifestyle" || t === "culture" || t === "world") && GADGET.test(title) && !HARD.test(title)) return "tech";
  if (t === "tech" && /\b(?:president|prime minister|premier|chancellor|foreign minister)\b/i.test(title) && !/\b(AI|artificial|chips?|cyber\w*|tech\w*|software|data|internet|apps?|social media|semiconductors?|digital|online|hack\w*|robots?|satellites?)\b/i.test(title)) return "politics";
  if ((t === "climate" || t === "health") && /\b(cyber\w*|hackers?|ransomware|data breach)\b/i.test(title)) return "tech";
  if ((t === "tech" || t === "world") && MONEY.test(title) && !/\b(export (?:controls?|curbs?|bans?|licen[cs]es?)|sanctions|war|strikes?|troops)\b/i.test(title)) return "business";
  if (t === "culture" && /^(?:author|writer|historian|professor)\b.{0,60}\b(?:discuss(?:es)?|explains?|talks?|on)\b/i.test(title) && /\b(president|policy|war|elections?|government)\b/i.test(body)) return "politics";
  return t;
}
function byWords(title, body, hint) {
  title = title.replace(/\b(where|his|her|whose|their) ashes\b/gi, " ");
  const hard = HARD.test(title);
  if (/\bhono(u)?rs list\b/i.test(title)) return "culture";
  if (HARD.test(title) && /\b(bus|coach|minibus|truck|lorry|train|plane|aircraft|helicopter|boat|ferry|ship)\b/i.test(title) && !GAME.test(title)) return "world";
  if (/\b(bitcoin|ethereum|cryptocurrenc\w+|stablecoins?)\b/i.test(title) && !/\b(sentenced|jailed|arrested|charged|murder\w*|kidnap\w*)\b/i.test(title)) return "business";
  if (/\b(weather (warning|alert)|(yellow|amber|red) (weather|snow|ice|wind|rain) warning|cold health alert|heatwave)\b/i.test(title)) return "climate";
  if (/\b(OpenAI|Anthropic|ChatGPT|Gemini|Claude|AI (model|chip|job|agent|lab|boss|research\w*)s?)\b/.test(title) && hint !== "business" && !QUARREL.test(title)) return "tech";
  if (hint && /^(entertainment|lifestyle|sport|science|culture)$/.test(hint) && /\b(gov(ernorship)? candidate|governorship|APC|PDP|INEC|polls|by-election|senator|lawmakers?|ballot)\b/.test(title) && !GAME.test(title)) return "politics";
  if (hint === "sport" && !GAME.test(`${title} ${body}`) && !/\b(sport\w*|match|team|club|coach|player|league|cup|season|goal|champion\w*|race|medal|athlet\w*|squad|captain|title)\b/i.test(`${title} ${body}`)) hint = void 0;
  if (GAME.test(title) || SCORE.test(title) && !VOTE.test(title)) return "sport";
  if (hint && hint !== "world" && !(hard && (hint === "entertainment" || hint === "politics" || hint === "lifestyle")) && !(hint === "politics" && QUARREL.test(title))) return hint;
  for (const [t, re] of HINTS) if (re.test(title) && !(hard && t === "entertainment") && !(t === "science" && GRIEF.test(title)) && !(t === "tech" && POLL.test(title)) && !(t === "climate" && (QUARREL.test(title) || /\b(warship|submarine|aircraft carrier)\b/i.test(title))) && !((t === "politics" || t === "lifestyle") && (hard || QUARREL.test(title)))) return t;
  let best = "world", n = 1;
  for (const [t, re] of HINTS) {
    const c2 = body.match(new RegExp(re.source, "gi"))?.length ?? 0;
    if (c2 > n && !(hard && (t === "entertainment" || t === "politics" || t === "lifestyle"))) {
      n = c2;
      best = t;
    }
  }
  return best;
}
var VIEWS = [
  ["politics", /\b(elections?|voters?|vot(e|es|ing)|parliament|congress|senate|president(s|ial)?|prime minister|ministers?|constitution(al)?|politic(s|al|ians?)|opposition|leftists?|socialists?|far[- ]right|courts?|judges?|judiciary|corruption|impunity|impeach(ed|ment)|protest(s|ers)?|democra(cy|tic|cies)|republicans?|democrats?|governments?|bureaucracy|laws?|legislation|candidates?|coalition|disqualified)\b/gi],
  ["world", /\b(wars?|military|troops|army|air ?strikes?|strikes? (on|in|against)|invasion|sovereignty|diploma(cy|tic|ts?)|foreign (policy|ministers?|affairs)|regimes?|dictators?|nato|united nations|u\.?n\.?|peacekeep(ing|ers?)|humanitarians?|borders?|refugees?|migrants?|immigration|ceasefire|treaty|alliance|geopolitic(s|al)|defen[cs]e|security|kremlin|putin|gaza|hamas|junta|militias?|militants?|coup|doctrine|imperialis[mt])\b/gi],
  ["business", /\b(stocks?|shares(?! (?:her|his|their|its|my|the|a|an|how|why|what|photos?|pictures?|videos?|tips|secrets|stor(?:y|ies)|glimpses?|details|views|memories|advice|first|new|heartfelt|emotional)\b)|markets?|inflation|interest rates?|central banks?|gdp|tariffs?|trade|earnings|profits?|oil prices?|econom(y|ics?|ies|ically)|layoffs?|merger|imf|currency|loans?|lend(ing|ers?)|borrow(ing|ers?)|debts?|budgets?|tax(es|ation)?|vat|prices?|cost[- ]of[- ]living|savings?|wages?|salar(y|ies)|jobs?|employe(rs?|es)|workers?|workplace|unemployment|poverty|inequality|billionaires?|wealth|invest(ors?|ments?|ing)|industr(y|ies|ial)|textiles?|banks?|banking|cash|cashless|consumers?|private equity|infrastructure|mining|miners?|supply chains?|pensions?|housing|compan(y|ies)|corporate|entrepreneurs?|privati[sz]ation)\b/gi],
  ["health", /\b(vaccin\w*|virus(es)?|outbreaks?|cancer|hospitals?|diseases?|ebola|malaria|patients|epidemics?|pandemic|obesity|surgeons?|(mental|public|world) health|health ?care|healthy?|doctors|nurses?|medicines?|drugs?|therap(y|ies)|age?ing|births?|baby bust|fertility|diets?|sleep|addiction|abortion|disabilit(y|ies)|dementia|well-?being)\b/gi],
  ["climate", /\b(climate|emissions?|carbon|heatwaves?|droughts?|floods?|wildfires?|deforestation|glaciers?|cop3\d|biodiversity|cyclones?|hurricanes?|typhoons?|storms?|renewables?|solar|wind farms?|nuclear (power|energy)|energy|endangered|pollution|conservation|environment(al)?|sea levels?|coal|fossil fuels?|natural beauty|wildlife|rainforests?)\b/gi],
  ["science", /\b(scien(ces?|tists?|tific)|researchers?|telescope|nasa|spacecraft|asteroids?|galax(y|ies)|fossils?|physics|quantum|astronom\w+|species|archaeolog\w+|dna|genom\w+|evolution|mathematics|brains?|neuroscien\w+|psycholog\w+)\b/gi],
  ["tech", /\b(artificial intelligence|a\.?i\.?|chatbots?|openai|google|apple|microsoft|nvidia|semiconductors?|chips?|smartphones?|software|cyber\w*|hackers?|crypto\w*|bitcoin|startups?|robots?|social media|tiktok|data cent(er|re)s?|algorithms?|internet|online|digital|tech(nolog(y|ies))?)\b/gi],
  ["sport", /\b(cricket|football(ers?)?|soccer|rugby|tennis|olympics?|world cup|premier league|nba|nfl|athletes?|coach(es)?|hockey|championships?|stadiums?|sports?|marathon|golf|boxing)\b/gi],
  ["entertainment", /\b(films?|movies?|cinemas?|box office|bollywood|nollywood|hollywood|k-?pop|anime|music(al|ians?)?|albums?|singers?|rappers?|songs?|concerts?|actor|actress(es)?|oscars?|grammys?|netflix|tv|television|documentar(y|ies)|video ?games?|broadway|comed(y|ians?)|celebrit(y|ies)|supervillains?|superhero(es)?)\b/gi],
  ["lifestyle", /\b(cuisine|food|recipes?|cooking|restaurants?|fashion|beauty|hotels?|travel(l?ers?)?|tourists?|holidays?|marriage|dating|parent(s|ing|hood)|friendship|pleasure|pets?|dogs?|self-help|resolutions?|habits?|happiness|wellness|gardens?|weddings?)\b/gi],
  ["culture", /\b(festivals?|museums?|novel(s|ists?)?|authors?|books?|poe(ts?|try)|painters?|artists?|exhibitions?|heritage|temples?|monuments?|languages?|histor(y|ians?|ical)|awards?|litera(ture|ry)|writers?|theatre|religio(n|us)|church|clergy|christmas|santa claus|hind(us?|utva)|mosque|education|schools?|universit(y|ies)|students?|scholarships?|child(hood|care)|teenagers?|masculinity|architecture|philosoph(y|ers?|ical)|cultur(es?|al)|nostalgia|traditions?)\b/gi]
];
function viewTopic(title, body) {
  let best = "world", top = 1;
  for (const [t, re] of VIEWS) {
    const n = 2 * (title.match(re)?.length ?? 0) + (body.match(re)?.length ?? 0);
    if (n > top) {
      top = n;
      best = t;
    }
  }
  return best;
}

// src/lib/text.ts
var NAMED = new Map(Object.entries({
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
  bull: "\u2022",
  middot: "\xB7",
  copy: "\xA9",
  reg: "\xAE",
  trade: "\u2122",
  deg: "\xB0",
  pound: "\xA3",
  euro: "\u20AC",
  yen: "\xA5",
  cent: "\xA2",
  times: "\xD7",
  frac12: "\xBD",
  eacute: "\xE9",
  egrave: "\xE8",
  ecirc: "\xEA",
  euml: "\xEB",
  aacute: "\xE1",
  agrave: "\xE0",
  acirc: "\xE2",
  auml: "\xE4",
  atilde: "\xE3",
  aring: "\xE5",
  ccedil: "\xE7",
  iacute: "\xED",
  icirc: "\xEE",
  iuml: "\xEF",
  ntilde: "\xF1",
  oacute: "\xF3",
  ocirc: "\xF4",
  ouml: "\xF6",
  otilde: "\xF5",
  oslash: "\xF8",
  uacute: "\xFA",
  ucirc: "\xFB",
  uuml: "\xFC",
  szlig: "\xDF",
  zwnj: "",
  zwj: "",
  lrm: "",
  rlm: "",
  shy: "",
  ensp: " ",
  emsp: " ",
  thinsp: " "
}));
var ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|St|Sen|Rep|Gov|Gen|Maj|Brig|Capt|Lt|Col|Sgt|Adm|Rev|Rt|Hon|Prof|Eng|Jr|Sr|No|vs|Inc|Ltd|Co|Corp|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec|a\.m|p\.m)|\b[A-Z]|\b[A-Z]\.[A-Z])\.$/;
function sentences(s) {
  const out = [];
  let start = 0;
  const re = /[.!?…]["”’')\]]*\s+(?=["“‘'(]?[A-Z0-9À-Þ])/g;
  let m;
  while (m = re.exec(s)) {
    const end = m.index + m[0].trimEnd().length;
    const piece = s.slice(start, end);
    if (ABBR.test(piece) || /\b[ap]\.m\.$/i.test(piece)) continue;
    out.push(piece.trim());
    start = m.index + m[0].length;
  }
  const rest = s.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}
var wordCount = (s) => s.trim() ? s.trim().split(/\s+/).length : 0;
function closed(t) {
  const open = (x) => /“[^”]*$/.test(x), all = sentences(t);
  if (!open(t)) return t;
  for (let n = all.length - 1; n > 0; n--) {
    const less = all.slice(0, n).join(" ");
    if (!open(less)) {
      if (wordCount(less) >= 12) return less;
      break;
    }
  }
  return /[.!?]$/.test(t) ? `${t}\u201D` : t;
}
function shorten(s, max = 60) {
  if (wordCount(s) <= max) return s;
  let out = "";
  for (const part of sentences(s)) {
    if (wordCount(out) + wordCount(part) > max) break;
    out = out ? `${out} ${part}` : part;
  }
  if (wordCount(out) >= 8) return closed(out);
  return `${s.split(/\s+/).slice(0, max).join(" ").replace(/[,;:–—-]+$/, "")}\u2026`;
}
var DAY = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.? \\d{1,2}(?:,? \\d{4})?";
var PLACE_FIRST = new RegExp([
  // MOSCOW, December 31. /TASS/. Russia ...
  `^[A-Z][\\p{L}.'\u2019 -]{2,28}, ${DAY}\\.? ?/[A-Z]{2,12}/\\.?\\s*`,
  // Kuala Lumpur, Dec 31 (Bernama) -- Malaysia ...
  `^[A-Z][\\p{L}.'\u2019 -]{2,28}, (?:[\\p{L}. ]{2,24}, )?${DAY}\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  // KYIV, Ukraine (AP) — Russia ... and BEIJING (Reuters) -China ...
  `^[A-Z][A-Z.'\u2019 -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?\\([^)]{2,30}\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  // RIYADH — A projectile ... and ALBAWABA - Italian ...
  `^[A-Z][A-Z.'\u2019 -]{2,28}(?:, [A-Za-z0-9., ]{2,30})?\\s?(?:[:\u2014\u2013]|-{1,2})\\s+`,
  `^\\(\\p{L}[^)]{2,24}\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  // KEY POINTS Dangote refinery ...
  `^(?:KEY (?:POINTS?|TAKEAWAYS?|FACTS|HIGHLIGHTS)|HIGHLIGHTS|AT A GLANCE|TL;?DR)\\s?:?\\s+(?=[\\p{Lu}\\d])`,
  // BEIJING/TAIPEI, Dec 31 - Chinese ... and by our Correspondent Roseau, Dominica – December 31 2026 – Dominican ...
  `^[A-Z][A-Z.'\u2019 -]{2,28}/[A-Z][A-Z.'\u2019 /-]{2,28}(?:, ${DAY})?\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:\u2014\u2013]|-{1,2})\\s+`,
  `^[Bb]y (?:our|a|the) (?:\\p{L}+ )?[Cc]orrespondent\\s+`,
  `^\\p{Lu}[\\p{L}.'\u2019 -]{2,28}, \\p{Lu}[\\p{L}.'\u2019 -]{2,24}\\s?[\u2014\u2013-]\\s?${DAY}\\s?[\u2014\u2013-]\\s?`,
  // Havana [Cuba], December 31 (ANI): Cuba ... and Addis Ababa -- Ethiopia ...
  `^\\p{Lu}[\\p{L}.'\u2019 -]{2,28} ?\\[[^\\]]{2,30}\\],? ${DAY}\\s?(?:\\([^)]{2,30}\\))?\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  `^\\p{Lu}[\\p{L}.'\u2019]{2,20}(?: \\p{Lu}[\\p{L}.'\u2019]{1,20}){0,2} ?(?:\u2014|--) ?(?=\\p{Lu})`,
  // Dec 31 - Revelers ... and Tehran, IRNA – Seven tankers ... and Santo Domingo.- President ...
  `^${DAY}\\s?(?:[\u2014\u2013]|-{1,2})\\s+`,
  `^\\p{Lu}[\\p{L}.'\u2019 -]{2,28}, [A-Z]{2,12}\\s?(?:[\u2014\u2013]|-{1,2})\\s+`,
  `^\\p{Lu}[\\p{L} ]{2,24}\\.\\s?(?:[\u2014\u2013]|-{1,2})\\s?(?=\\p{Lu})`,
  // [New Times] President ...
  `^\\[\\p{L}[^\\]]{1,40}\\]\\s*`,
  `^FOR IMMEDIATE RELEASE\\s*`,
  // Dec 31 (Reuters) - The UN ...
  `^${DAY}\\s?\\([^)]{2,30}\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  // Dec 31 (Prensa Latina) Dominican ... and Uganda | THE INDEPENDENT & AGENCIES | The Uganda ...
  `^${DAY}\\s?\\([^)]{2,30}\\)\\s+(?=\\p{Lu})`,
  `^(?:\\p{Lu}[\\p{L} ]{2,24} \\| )?[A-Z][A-Z &.'\u2019-]{3,40} \\|\\s+(?=\\p{Lu})`,
  // Kathmandu, December 31 US President ... and Minsk/Moscow, January 1 A two-day ...
  `^\\p{Lu}[\\p{L}.'\u2019 /-]{2,38}, ${DAY}\\s+(?=\\p{Lu})`,
  // Peter Hoskins Business reporter (BBC) – US President ...
  `^(?:\\p{Lu}[\\p{L}.'\u2019-]+ ){1,4}(?:[\\p{L}]+ ){0,3}(?:reporter|correspondent|editor|writer|staff)\\s?(?:\\([^)]{2,20}\\))?\\s?(?:[:\u2014\u2013]|-{1,2})\\s+`,
  // BBC A Catholic bishop ...
  `^(?:BBC|AFP|AP|CNN|DW|ANI|PTI|IANS|EFE|dpa|ANSA|Reuters|Xinhua|Bernama)\\s+(?=(?:An?|The)\\s)`,
  // Sydney, Australia (AFP) — Fireworks ... and Khartoum, (SUNA) - The ... and Maputo, 27 Dec (AIM) – Mozambique ... and (270101) -- BEIJING, ...
  `^\\p{Lu}[\\p{L}.'\u2019 /-]{2,28}(?:, [\\p{L}., ]{2,30})?,?\\s?\\((?:[A-Z]{2,8}|Reuters|Xinhua|Bernama)\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  `^\\p{Lu}[\\p{L}.'\u2019 -]{2,28}, \\d{1,2} (?:de )?\\p{Lu}\\p{Ll}{2,8}\\.?(?: \\d{4})? \\([A-Z]{2,8}\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  `^\\(\\d{6}\\)\\s?-{1,2}\\s?`,
  // By Steve Holland and Humeyra Pamuk. WASHINGTON, Dec 30 (Reuters) - Donald ... and Dan Johnson, Ukraine correspondent, Kyiv (BBC) – Two ...
  `^[Bb]y [^()]{5,140}\\((?:Reuters|Xinhua|AP|AFP|CNN|BBC|UPI)\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  `^\\p{Lu}[^().!?]{4,110}\\b(?:correspondent|reporter|editor)\\b[^().!?]{0,60}\\([A-Z]{2,8}\\)\\s?(?:[:\u2014\u2013]|-{1,2})\\s*`,
  // Washington, D.C. -- The Committee ... and Amsterdam / Addis Ababa -- The Arab League ...
  `^\\p{Lu}[\\p{L}.]{1,}(?:(?:,? | ?/ ?)\\p{Lu}[\\p{L}.]*){0,4} -{2,3} ?(?=["\u201C]?\\p{Lu})`,
  // European Commission Press release Brussels, 01 Jan 2027 Today ...
  `^(?:The )?(?:European Commission|Council of the EU|European Parliament|European Council) (?:- )?(?:[Pp]ress [Rr]elease|[Ss]tatement|[Dd]aily [Nn]ews|[Ss]peech|[Nn]ews)\\s+\\p{Lu}\\p{L}+, \\d{1,2} \\p{Lu}\\p{Ll}+\\.? \\d{4}\\s+`,
  // Staff and Reuters Since Cuba's ... and BBC Google said ...
  `^(?:Staff(?: (?:and|&) (?:Reuters|AFP|AP|[Aa]gencies))?|Staff [Ww]riters?|Agencies)\\s+(?=\\p{Lu}\\p{Ll}*\\s)`,
  `^BBC\\s+(?!(?:News|Sport|World|Radio|Verify|Scotland|Wales|Africa|Persian|Arabic|One|Two|Three|Four|iPlayer|Breakfast|Newsnight|Studios)\\b)(?=\\p{Lu}[\\p{L}\u2019'-]+ (?:said|says|has|have|is|was|were|will)\\b)`,
  // (Photo: Social media) At least 65 ...
  `^\\((?:[Pp]hoto|[Ii]mage|[Pp]icture|[Ff]ile|[Cc]redit|[Cc]ourtesy|[Ss]ource|[Vv]ideo)[^)]{0,60}\\)\\s*`
].map((x) => `(?:${x})`).join("|") + "", "u");
var TOWNS = "Pretoria|Johannesburg|Cape Town|Durban|Luanda|Monrovia|Nairobi|Kampala|Kigali|Lusaka|Harare|Maputo|Accra|Lagos|Abuja|Dakar|Bamako|Cairo|Tunis|Algiers|Rabat|Tripoli|Khartoum|Juba|Addis Ababa|Mogadishu|Dodoma|Dar es Salaam|Windhoek|Gaborone|Maseru|Mbabane|Antananarivo|Port Louis|Freetown|Conakry|Bissau|Banjul|Nouakchott|Niamey|N['\u2019]Djamena|Yaound[e\xE9]|Libreville|Kinshasa|Brazzaville|Bujumbura|Asmara|Brussels|London|Paris|Berlin|Rome|Madrid|Lisbon|Vienna|Geneva|Zurich|Bern|Amsterdam|The Hague|Copenhagen|Stockholm|Oslo|Helsinki|Reykjavik|Dublin|Edinburgh|Warsaw|Prague|Budapest|Bucharest|Sofia|Athens|Belgrade|Zagreb|Sarajevo|Skopje|Tirana|Pristina|Podgorica|Ljubljana|Bratislava|Kyiv|Minsk|Moscow|Vilnius|Riga|Tallinn|Chisinau|Tbilisi|Yerevan|Baku|Ankara|Istanbul|Nicosia|Valletta|Beirut|Damascus|Amman|Jerusalem|Tel Aviv|Gaza City|Ramallah|Baghdad|Tehran|Riyadh|Jeddah|Doha|Dubai|Abu Dhabi|Muscat|Manama|Sanaa|Aden|Kuwait City|Kabul|Islamabad|Karachi|Lahore|New Delhi|Mumbai|Dhaka|Colombo|Kathmandu|Thimphu|Yangon|Bangkok|Hanoi|Phnom Penh|Vientiane|Kuala Lumpur|Singapore|Jakarta|Manila|Beijing|Shanghai|Hong Kong|Taipei|Seoul|Pyongyang|Tokyo|Ulaanbaatar|Astana|Almaty|Tashkent|Bishkek|Dushanbe|Ashgabat|Sydney|Melbourne|Canberra|Wellington|Auckland|Suva|Port Moresby|Honiara|Washington|New York|Ottawa|Toronto|Mexico City|Guatemala City|San Salvador|Tegucigalpa|Managua|San Jos[e\xE9]|Panama City|Havana|Kingston|Port-au-Prince|Santo Domingo|San Juan|Port of Spain|Bridgetown|Georgetown|Paramaribo|Caracas|Bogot[a\xE1]|Quito|Lima|La Paz|Santiago|Buenos Aires|Montevideo|Asunci[o\xF3]n|Bras[i\xED]lia|S[a\xE3]o Paulo|Rio de Janeiro";
var TOWN_FIRST = new RegExp(`^(?:${TOWNS}) ?[\u2013-] (?=\\p{Lu})(?!(?:${TOWNS})\\b)|^(?!(?:Moscow|Beijing|Tehran|Kyiv|London|Brussels|Berlin|Paris|Jerusalem|Ankara|Pyongyang|Seoul|Tokyo|New Delhi|Islamabad|Kabul|Cairo|Riyadh|Damascus|Baghdad|Beirut|Taipei|Athens|Rome|Madrid|Minsk|Baku|Yerevan|Belgrade|Budapest|Warsaw)\\b)(?:${TOWNS}): (?=\\p{Lu}\\p{L}* \\p{L})`, "u");
function noPlace(s) {
  for (let i = 0; i < 3; i++) {
    const t = s.replace(PLACE_FIRST, (all, at, text) => /^["“‘']?[\p{Lu}\d]/u.test(text.slice(all.length)) ? "" : all);
    if (t === s) break;
    s = t;
  }
  return s.replace(TOWN_FIRST, "");
}
var NAME = "\\p{Lu}[\\p{L}'\u2019-]+(?: (?:\\p{Lu}\\.|de|da|bin|al|el|van|von))?(?: \\p{Lu}[\\p{L}'\u2019-]+)";
var LATE_NAME = new RegExp("^.{8,120}?\\bBy (?:(?!(?:On|In|At|The|An?|As|After|Before|When|While|Since|It|He|She|They|We|For|From|With)\\b)\\p{Lu}[\\p{L}.'\u2019-]+ ){2,3}(?=\\p{Lu}|\\d)", "u");
var BYLINE = new RegExp(`^(?:[Bb]y |BY )(?:our |a |the )?(?:[\\p{L}]+ ){0,3}?${NAME}(?:, ${NAME})*(?:,? (?:and|&) ${NAME})?[,:]?\\s+(?=(?:An?|The|In|On|At|As|After|Before|When|While|It|He|She|They|We|For|From|With|Two|Three|More|Some|Police|Government|President|Prime|Businessman|\\d|\\p{Lu}[\\p{L}'\u2019-]+(?:'s|\u2019s)?\\s+[\\p{Ll}\\d]))`, "u");
var WRITERS = new RegExp(`^(?:${NAME}, )+(?:and )?${NAME} (?:\\p{Lu}[\\p{L}]+ ){1,4}(?=(?:An?|The|In|On|At|As|After|When) )|^[Bb]y ${NAME}[^:.!?]{0,40}, [A-Z][A-Z ]{1,20}, [^:!?]{3,40}20\\d\\d: `, "u");
var DAY_FIRST = new RegExp(`^(?:\\p{Lu}[\\p{L}\u2019'-]*)(?: (?:\\p{L}[\\p{L}\u2019'-]+|&)){0,5} \xB7 (?:\\p{Lu}[\\p{L}\u2019'-]+ ){1,3}?(?=\\p{Lu}\\p{Ll}+ \\p{Ll})|^\\p{Lu}[\\p{L}'\u2019. -]{3,40}: (?:\\d{1,2}(?:st|nd|rd|th)? \\p{Lu}\\p{Ll}{2,8},? 20\\d\\d|\\p{Lu}\\p{Ll}{2,8}\\.? \\d{1,2},? 20\\d\\d): ?(?=["\u201C\u2018']?(?:\\p{Lu}|\\d))|^(?:Exclusive|EXCLUSIVE|Breaking|BREAKING|Breaking [Nn]ews|Just [Ii]n|Explainer|EXPLAINER|Update|UPDATE) ?[:|] (?=["\u201C\u2018']?(?:\\p{Lu}|\\d))`, "u");
var MORE_HEAD = new RegExp(`^(?:\u2026|\\.\\.\\.)[^.!?]{8,200}? [Bb]y ${NAME} (?=\\p{Lu})`, "u");
var KICKER = /^(breaking( news)?|exclusive|just in|(?:the )?latest (?:developments?|updates?|news)|updated?|latest|developing|alert|flash|urgent|social media|politics|business|economy|health|education|crime|sports?|technology|tech|world|national|local|regional|features?|news|top story|headline)\s?[:|–—-]\s+(?=["“‘']?\S+\s+\S+\s+\S)/i;
var SHOUT = /^[A-Z][A-Z0-9 &’'.-]{2,34}\s?\|\s+(?=\S+\s+\S)/;
var TWICE = /^([\p{L}][\p{L}'’ -]{2,30}): (?=\1\b)/u;
function tidyTitle(title, outlet = "") {
  let t = title.replace(/<!\[CDATA\[|\]\]>/g, "").trim().replace(SHOUT, "").replace(KICKER, "").replace(TWICE, "").replace(new RegExp("^\u2019(?=\\p{L}[^\u2019]{2,}\u2019)", "u"), "\u2018").replace(new RegExp("^\u201D(?=\\p{L})", "u"), "\u201C").replace(/\s+[–—-]\s+MOI Eritrea$/, "");
  const end = /\s+[|–—-]\s+([^|–—]{3,40})$/.exec(t), bare2 = (x) => x.toLowerCase().replace(/^the\s+|[^\p{L}\d]/gu, "");
  if (end && outlet && bare2(end[1]) && (bare2(outlet).includes(bare2(end[1])) || bare2(end[1]).includes(bare2(outlet))) && wordCount(t.slice(0, end.index)) >= 3) t = t.slice(0, end.index);
  return t.replace(/\s*[([](with )?(videos?|photos?|watch|pictures?|pics|updated?|live|graphic|images?|audio)[)\]]\s*$/i, "").replace(/\s+[|–—-]\s+(?:watch(?: (?:video|here|now|live))?|videos?|photos?|in pictures|listen|read (?:here|more|full story)|see (?:photos?|pics|here)|details (?:here|inside)|check (?:here|details)|know (?:more|details|here))[!.]?\s*$/i, "").trim().replace(new RegExp("^([^.!?]+(?:\\p{Ll}{3}|\\d))\\.$", "u"), "$1").replace(new RegExp("\\s+[\u2014\u2013|-]\\s+(?:\\p{Lu}[\\p{L}]+ ){1,2}(?:News|Times|Post|Media|TV|Radio|Agency)$", "u"), "");
}
var CUT = /\s*(?:…|\.\.\.)(["”’)]?)$/;
var CAPTION = /\((L|R|C|left|right|cent(er|re)|from left|top|bottom)\)|^(satellite|aerial|file|handout|undated|combination) (image|photo|picture|view)s?\b|, (January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\.?$|\b(is|are|was|were) (seen|pictured|shown|photographed)\b|\bpictured\b|\bin this (photo|picture|image|frame|handout|illustration|screengrab|still|file)\b|\b(photo|picture|image|illustration|photograph)s? (shows?|taken|by|courtesy)\b|^(an? |the )?(\w+ ){0,2}(advertisement|view|man|woman|child|boy|girl|people|visitors?|residents?|protesters?|demonstrators?|soldiers?|supporters?|smoke|signs?|logos?|flags?)\b.*\bon ([A-Z][a-z]+day, )?((January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}|\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)),? \d{4}\.?$/i;
var withStops = (s) => s.replace(new RegExp("(^|[^\\p{L}\\p{N}])(\\p{Ll}{4,})(?=\\p{Lu}\\p{Ll}*\\s)", "gu"), "$1$2. ").replace(/([.!?])(["”’)]+)\.(?=\s|$)/g, "$1$2").replace(new RegExp('(\\p{L}|\\d|[)\u201D"\u2019]) +([.,])(?=\\s|$)', "gu"), "$1$2").replace(/(?:\s+#[\p{L}\p{N}_]+){2,}[.…]*\s*$/u, "").replace(/(^|\s)([a-zß-ÿ][\p{L}'’-]*|\d[\d,.]*\d)(\s+)(?=(?:The\s+[a-z\d]|An?\s+[\p{L}\d]|(?:It|He|She|They|We|But|When|After|This|These|There|While|However|Meanwhile)\s+[\p{L}\d]))/gu, (all, a, word, gap) => /^(vitamin|hepatitis|type|grade|class|plan|group|section|block|route|part|level|influenza|schedule|category|side|team|student|series|and|or|in|at|by|to|of|from|with|for|the|a|on|near|called|named|titled|entitled|says|said|told|asked|newspaper|magazine|film|movie|book|song|show|album|via|per|as|than|that|if|is|was|are)$/i.test(word) ? all : `${a}${word}.${gap}`).replace(new RegExp(`(^|[.!?]["\u201D\u2019)]?\\s)(\\p{Lu}[\\p{L}'\u2019-]*(?:\\s[\\p{Ll}][\\p{L}'\u2019-]*){1,4})(\\s+)(?=(?:In|On|At|Early|Earlier|Late|Last|Since|Before|During|According|Speaking|Asked)\\s+[\\p{L}\\d]+[\\s,])`, "gu"), "$1$2.$3").replace(new RegExp("(\\p{Lu}\\p{Ll}{2,})(\\s+)(?=(?:It|He|She|They) (?:said|says|is|was|has|had|will|would|also|told|added|called|came|were|have)\\b)", "gu"), "$1.$2");
var hasMenu = (s) => (s.match(new RegExp("(?:\\p{Lu}[\\p{L}\\p{M}\u2019'&]*[ |\u2022\xB7]+){9,}", "gu")) ?? []).some((m) => /\b(?:Search|Menu|Home|About|Archive|Contact|RSS|Login|Subscribe|Submissions|Newsletter|Skip)\b/.test(m));
function tidyText(s) {
  let t = withStops(noPlace(s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<\/?(?:span|time|p|div|a|br|b|i|em|strong|img|ul|ol|li|h[1-6]|figure|article|section)\b[^<>]{0,400}>/gi, " ").replace(/\s{2,}/g, " ").trim().replace(new RegExp('([\\p{Ll}\\d]{3}[.!?][\u201D"\u2019)]?)(?=\\p{Lu}\\p{Ll})', "gu"), "$1 ")));
  const news = sentences(t).filter((x) => !CAPTION.test(x)).join(" ");
  if (news.length < t.length - 9 && wordCount(news) >= 12) t = noPlace(news);
  const open = !/[.!?…]["”’')\]]*$/.test(t);
  if (!CUT.test(t) && !open) return t;
  const all = sentences(t), kept = all.slice(0, -1).join(" ");
  if (wordCount(kept) >= 12) return kept;
  return open ? `${t.replace(/[\s,;:–—-]+$/, "")}${/\b(the|an?|of|in|on|at|to|for|by|with|from|and|or|but|as|that|which|who|is|are|was|were|has|have|had|will|said|says|after|before|its|his|her|their)$/i.test(t) ? "\u2026" : "."}` : t.replace(CUT, "\u2026$1");
}
var LABEL = "(?:opinion|editorial|comment|commentary|analysis|op-?ed|column|voices|viewpoint|letters?(?: to the editor)?|guest (?:essay|column|post))";
var LABEL_FIRST = new RegExp(`^(?:${LABEL}|contributor|leader|perspective)\\s*:\\s*(?=\\S)`, "i");
var SHORT_NAMES = new Set("NATO UNICEF UNESCO OPEC ASEAN NASA BRICS COVID AUKUS CIA FBI IMF WHO ICC UAE USA USSR GDP NHS BBC CNN HIV AIDS LGBT NGO NGOS FIFA UEFA AIPAC ECOWAS SAARC IDF IRGC MAGA DOGE ICE AI UN US UK EU".split(" "));
var calmStart = (t) => {
  const m = new RegExp("^(?:\\p{Lu}+(?:['\u2019]\\p{Lu}+)?\\s+){1,7}(?=\\p{Ll})", "u").exec(t);
  if (!m || !m[0].trim().split(/\s+/).some((w) => w.length > 3 && !SHORT_NAMES.has(w))) return t;
  const rest = t.slice(m[0].length), title = (w) => w.charAt(0) + w.slice(1).toLowerCase();
  return m[0].split(/(\s+)/).map((w, i) => w === "I" || SHORT_NAMES.has(w) ? w : !i || rest.includes(title(w)) ? title(w) : w.toLowerCase()).join("") + rest;
};
var viewText = (s) => {
  const t = s.replace(/^This (?:article|essay|piece|story|interview) (?:was )?(?:first|originally) (?:published|appeared)\b.{0,60}?(?:\b(?:19|20)\d\d\b\.?|[.!])\s*/i, "").replace(/\s*\*{3,}\s*/g, " ").trim().replace(LABEL_FIRST, "").replace(/\s*Artykuł .{3,300}? pochodzi z serwisu [^.]{2,60}\.?/u, "").replace(new RegExp("\\s+[-\u2013\u2014]\\s+by \\p{Lu}[^.]{2,60}(?:Read|Watch|Listen) on Aeon\\.?", "u"), ".").replace(new RegExp("^(\\p{Lu})(\\p{Lu}+)(?=\\s\\p{Ll})", "u"), (all, a, b2) => /^(WHILE|WHEN|THE|IN|AS|A|AN|ON|AT|THERE|IT|THIS|THAT|FOR|FROM|AFTER|BEFORE|WITH|IF|SINCE|EVEN|EVERY|FEW|MANY|MOST|SOME|TO|BY|WHAT|HOW|WHY|WHO|WHERE|NOT|ONE|TWO|THREE|OVER|UNDER|AMID|ALTHOUGH|THOUGH|DESPITE|NEARLY|ONCE|LAST|EARLY|LATE)$/.test(all) ? a + b2.toLowerCase() : all).replace(new RegExp("^(\\p{Lu})(\\p{Lu})(?=\\p{Ll}{3,})", "u"), (_, a, b2) => a + b2.toLowerCase()).replace(/,\s*(?:writes|argues|says|explains)\s+[^,.“”]{3,70}\.(?=\s|$)/, ".").replace(/\s*(?:Watch|Listen to) [^.]{3,80}\bshare (?:his|her|their) take\./, "").trim();
  const calm = calmStart(t);
  return new RegExp("^\\p{Ll}\\p{Lu}", "u").test(calm) ? calm : calm.charAt(0).toUpperCase() + calm.slice(1);
};
var PERSON = "\\p{Lu}[\\p{L}.'\u2019-]+(?: (?:de|da|di|van|von|bin|al|el|del|la|le|\\p{Lu}[\\p{L}.'\u2019-]*)){1,4}";
var LABELS = new RegExp(`^${LABEL}\\s*[|:\u2013\u2014-]\\s+|\\s*[|\u2013\u2014-]\\s*${LABEL}\\.?$`, "giu");
var WRITER = new RegExp(`(?:\\s*\\|\\s*|,\\s+by:?\\s+)(${PERSON}(?:(?:,| and| &) ${PERSON})*)$`, "u");
var WRITER_BY = new RegExp(`,\\s+By:?\\s+(${PERSON})$`, "u");
var same = (a, b2) => a.toLowerCase().replace(/[^\p{L}]/gu, "") === b2.toLowerCase().replace(/[^\p{L}]/gu, "");
function viewTitle(title, author, loudNames = false) {
  let t = title.trim().replace(/\s+:\s/g, ": ").replace(LABELS, "").replace(LABELS, "").replace(LABEL_FIRST, ""), by = author && NOBODY.test(author) ? void 0 : author?.replace(/\*+$/, "").replace(new RegExp("(\\p{L})- (?=\\p{Lu})", "gu"), "$1-").replace(new RegExp("^(?!Mac|De|La|Le|Van|Von|Di|Du|Al|El)(\\p{Lu}\\p{Ll}{2,})(\\p{Lu}\\p{Ll}{2,})$", "u"), "$1 $2");
  const loud = loudNames ? new RegExp("^(\\p{Lu}{2,}(?:[ .'\u2019-]+\\p{Lu}+){1,3}):\\s+(?=\\S)", "u").exec(t) : null;
  if (loud && loud[1].length < 34) {
    t = t.slice(loud[0].length);
    by ??= loud[1].toLowerCase().replace(new RegExp("(^|[ .'\u2019-])(\\p{L})", "gu"), (_, a, b2) => a + b2.toUpperCase());
  }
  const end = WRITER.exec(t) ?? WRITER_BY.exec(t);
  if (end) {
    t = t.slice(0, end.index);
    by ??= end[1];
  }
  const first = /^([^:]{4,40}):\s+(?=\S)/.exec(t);
  if (first && by && same(first[1], by)) t = t.slice(first[0].length);
  return wordCount(t) >= 2 ? { title: t.trim(), author: by } : { title: title.trim(), author };
}
var NOBODY = /^(the )?(editorials?|opinions?|commentary|staff|admin|editors?|(web|news|digital|online|editorial|opinion) ?(desk|team|staff)|newsroom|agencies|.{0,30}\b(news|times|post|reporters?|correspondents?|digital|editorials?|online|bureau|web|administrator|video|magazine))$/i;
function hash(s) {
  let a = 2166136261, b2 = 16777619;
  for (let i = 0; i < s.length; i++) {
    const c2 = s.charCodeAt(i);
    a = Math.imul(a ^ c2, 16777619);
    b2 = Math.imul(b2 ^ c2, 1540483477);
  }
  return (a >>> 0).toString(36) + (b2 >>> 0).toString(36);
}
var even = (t) => (t.match(/["“”„«»]/g)?.length ?? 0) % 2 === 0 && (t.match(/[\p{L}\d)][,.!?]['’](?=\s|$)/gu)?.length ?? 0) <= (t.match(/(?:^|[\s(“"])['‘’](?=[\p{L}\d])/gu)?.length ?? 0) && !new RegExp("(?:^|[\\s(])['\u2018](?=[\\p{L}\\d])(?!\\d0s\\b)(?![^'\u2019]*(?:[^'\u2019]['\u2019]\\p{L}[^'\u2019]*)*['\u2019](?!\\p{L}))", "u").test(t);

// src/lib/explain.ts
var COMES = [
  [/\b(could|may|might|would) (also |now |soon |further |effectively |eventually |still )?(prevent|lead|mean|force|make|push|cost|leave|trigger|spark|affect|hit|disrupt|reshape|change|end|open|allow|help|draw|deepen|worsen|raise|rise|fall|grow|spread|return|collapse|close|decide|delay|threaten|undermine|weaken|strengthen|become|bring|cause|limit|lose|face|shut|harm|hurt|damage|destabili[sz]e|escalate|expand|increase|reduce|cut|boost|drive|encourage|discourage|set|complicate|strain|squeeze|ease|shape|divide|unite|isolate|foreshadow|herald|signal|reignite|revive|jeopardi[sz]e|hamper|hinder|block|derail|stall|slow|speed|accelerate|redraw|reverse|erode|embolden|provoke|inflame|stoke|fuel|benefit|drag|plunge|send|turn|mark|create|protect|save|prolong|repeat|replace|wipe|upend|overwhelm|exacerbate|aggravate|dent|hobble|cripple)\b/i, 3],
  [/\b(threaten(s|ing) (to|the|its|their|his|her|our)|rais(e|es|ed|ing) (\w+ )?(concerns?|fears?|questions?|doubts?|hopes?|tensions?|pressure|the stakes)|fears? (of|that|over)|concerns? (that|over|about)|at (stake|risk)|in danger|\w+ means (that|the|an?|no|more|less|fewer|it|he|she|they|people|millions|thousands|some|many|most)|(paves?|paving) the way)\b/i, 3],
  [new RegExp("\\b(requires?|will (not |now |soon )?(have to|no longer|be able to|force|cost(?! (?:\\p{Sc}|\\d|about|around|up|between|just|only|\\p{Lu}\\p{L}{0,2}\\.?\\s?\\d))|affect)|leav(e|es|ing) (\\w+ ){0,4}(without|homeless|stranded)|accounts? for|accounting for|depends? on|relies on)\\b", "iu"), 2],
  [/\b(consequences?|implications?|ripple effects?|knock-on|sets? a precedent|opens? the door|in the long (?:run|term)|for (?:years|decades|generations) to come|livelihoods?|a lifeline|turning point|marks? (?:a|the) (?:new|dramatic|significant|major|historic) (?:era|chapter|shift|change|phase)|(?:big|biggest|heavy|major|serious|severe|fresh|new) (?:blow|setback|test) (?:to|for)|a (?:blow|setback|test) (?:to|for))\b/i, 2]
];
var RARE = [/\b(first (?!(?:\w+ed|came|was|seen|held) )\w+ (since|in)|(biggest|largest|worst|deadliest|highest|lowest|longest|strongest|heaviest|most \w+) (\w+ ){0,4}(since|ever|on record|in (years|decades|history|the world|the country))|unprecedented|turning point|landmark|major (step|blow|setback|test|shift))\b/i, 3];
var REASON = [
  ...COMES,
  RARE,
  [/\b(could|may|might|risks?|warn(s|ed|ing)?|pressure|crisis|shortages?|escalat\w+|setback|blow|impact|consequences?|expected to|likely to|worsen\w*|critical|crucial|key|criticism)\b/i, 1]
];
var implies = (s) => points(s, COMES);
var rare = (s) => RARE[0].test(s) ? 1 : 0;
var TOLL = /\b(kill(?:s|ed|ing)?|dead|died|dies|deaths?|death toll|bodies|perished|lost their lives)\b/i;
var otherToll = (s, shown) => /\b(kill(?:s|ed|ing)?|dead|died|deaths?)\b/i.test(s) && /\d/.test(s) && !TOLL.test(shown) && s.search(DATES) < 0 && /^(?:The|This|That|At least|More than|About|Nearly|Some|\d)/.test(s);
var BEFORE = [
  [/\bsince (early |late |mid-?|the )?(\w+ )?(19|20)\d\d\b|\b(began|started|founded|formed|launched|signed|elected|introduced|established) (\w+ ){0,3}(in|on|after|last)\b|\b(\d+|two|three|four|five|six|seven|eight|nine|ten|\w+ty)[- ](year|month|week|decade)s?[- ](old|long|war|conflict|ago|campaign|siege)\b/i, 3],
  [/\b(the (day|week|month|year) before|(last|earlier this|the previous) (year|month|week|summer|winter|spring|autumn|season)|(years?|months?|weeks?) ago|decades?|for (years|months|decades)|has (long|been) |had (been|already|previously)|previously|formerly|(comes?|came|follow(s|ed)?) (as|after|amid|days|weeks|months|\w+ (days|weeks|months) after)|amid|in power)\b/i, 2],
  [/\b(after|already|again|still|second|third|latest|following)\b/i, 1]
];
var points = (s, list) => list.reduce((n, [re, p]) => n + (re.test(s) ? p : 0), 0);
var DATES = /\b(19|20)\d\d\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}\b|\b\d{1,2}(st|nd|rd|th)? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\b\d{1,2}[:.]\d\d ?([ap]\.?m\.?|GMT|UTC)?|\b\d{3,4} ?GMT\b|\b(?:last|past|next|previous|coming|first) \d+ (?:hours|days|weeks|months|years)\b/g;
var HAS_NUMBER = /\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|hundreds|thousands|millions|billions|half|doubled?|tripled?|killed|injured|wounded|arrested|dead|died)\b/i;
var numbers = (s) => !HAS_NUMBER.test(s.replace(DATES, "")) ? 0 : Math.min(3, s.replace(DATES, "").match(/\d[\d,.]*/g)?.length ?? 0) + (/\b(killed|injured|wounded|arrested|dead|died|percent|per cent|million|billion|km|kilomet\w+|miles|hectares|votes?|according to|confirmed)\b|%|\$|€|£/i.test(s) ? 1 : 0);
var COUNT = { two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12" };
var figuresIn = (s) => [...s.replace(DATES, "").match(/\d[\d,.]*\d|\d/g) ?? [], ...(s.toLowerCase().match(/\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g) ?? []).map((w) => COUNT[w])].map((x) => x.replace(/,/g, ""));
var shared = (a, b2) => {
  const A = new Set(tokens(a)), B = new Set(tokens(b2));
  let n = 0;
  for (const t of A) if (B.has(t)) n++;
  return n / Math.max(1, Math.min(A.size, B.size));
};
var amounts = (s) => new Set([...s.replace(DATES, "").matchAll(/(\d[\d,.]*\d|\d{2,})\s?-?(km|kilomet\w+|miles?|met(?:re|er)s?|percent|per cent|pc|%|million|billion|trillion|people|flights|countries|prisoners|dollars)/gi)].map((m) => `${m[1].replace(/,/g, "")}${m[2].toLowerCase().replace(/^kilomet.*/, "km").replace(/^(?:percent|per cent|pc)$/, "%").replace(/s$/, "")}`));
var sameThing = (a, b2) => {
  if (shared(a, b2) > 0.4) return true;
  const q = amounts(a), t = new Set(tokens(b2));
  if (q.size && [...amounts(b2)].some((x) => q.has(x)) && tokens(a).filter((x) => t.has(x)).length > 1) return true;
  const A = new Set(tokens(a).slice(0, 5));
  let n = 0;
  for (const t2 of new Set(tokens(b2).slice(0, 5))) if (A.has(t2)) n++;
  return n >= 3;
};
var PROMO = new RegExp("https?:|\\bwww\\.|@|\\b(photo|image|watch|video|in short|read also|see also|also read):|^by \\p{Lu}|\\b(click|subscribe|sign up|newsletter|read more|follow us|file photo|getty|stay tuned|live (blog|updates|coverage)|as it happened|for more (analysis|on|details|information)|(is|are) joined by|our (correspondent|reporter|podcast)|(has|have) all the (updates|latest)|reports for (?:TODAY|NBC|CBS|ABC|CNN|Fox|MSNBC|Sky News|the BBC)|(?:NBC|CBS|ABC|CNN|MSNBC|Fox News|BBC|Sky News)['\u2019]s \\p{Lu}[\\p{L}'\u2019-]+ \\p{Lu}[\\p{L}'\u2019-]+ (?:reports|explains|speaks|joins|talks|breaks|has (?:more|the))|the following is|view the (full|whole)|appeared first|here(\u2019|')?s what|here are|this (article|story|report|post|page) (was|is|has|first|originally))\\b", "iu");
var QUOTE = /^["“‘']/;
var PHOTO = /^(?:(?:An?|The|Two|Three|Some|Several|Local|Young|Indian|Ukrainian|Russian|Israeli|Palestinian) )?(?:[\w-]+ )?(?:people|police(?: personnel| officers?)?|residents?|rescuers?|rescue workers?|emergency (?:workers?|services)|soldiers?|troops|workers?|m[ae]n|wom[ae]n|child(?:ren)?|boys?|girls?|protesters?|demonstrators?|supporters?|fans|revellers?|pedestrians?|commuters?|visitors?|tourists?|worshippers?|mourners?|relatives|firefighters?|volunteers?|villagers?|shoppers?|customers?|smoke|flames|fireworks|vehicles?|cars?|view|person|boats?|ships?) (?:[\w-]+ )?(?:stands?|walks?|sits?|looks?|poses?|gathers?|holds?|carry|carries|waves?|watch(?:es)?|rides?|rises?|clears?|inspects?|shovels?|waits?|pass(?:es)?|drives?|light(?:s)? up|explodes?|illuminate|embrace|cheer|dance|pray|queue|line up)\b/i;
var POLITE = /\b(condolences|speedy recovery|sympath(?:y|ies) (?:to|with|for)|thoughts and prayers|wish(?:ed|es) (?:\w+ ){0,4}(?:recovery|happy|success)|season['’]s greetings|extend(?:ed|s)? (?:his|her|their|its) (?:greetings|wishes))\b/i;
var untied = (s) => {
  const t = s.replace(/^(?:However|Meanwhile|Moreover|Furthermore|Additionally|In addition|Nevertheless|Nonetheless|Still|Yet|Indeed|In fact|Notably|Separately|Also|Of course|Overall|Importantly|Significantly|And|But),\s+(?=\S)/, "");
  return t === s ? s : t.charAt(0).toUpperCase() + t.slice(1);
};
var LEANING = new RegExp("^(?:Its|Their|In (?:this|that) (?:context|case|way)|In response\\b|One of (?:them|these)|None of (?:this|them|these)|Failure to do so|Nevertheless|Nonetheless|However|Still|The first (?:came|was|of)|The (?:second|other|latter|former)\\b|It was the latest|Because of this|As a result|As such|At that|By then|Since then|Then|Therefore|Thus|Instead|Later|Afterwards?|For (?:example|instance)|Similarly|Likewise|Such|Both (?:men|women|sides|countries)|Neither|Not only)\\b|\\b(?:than when|today than|further (?:claimed|said|added|stated|noted|alleged))\\b|^(?:\\p{Lu}[\\p{L}\u2019'-]+ ){1,3}then \\p{Ll}", "iu");
var BROKEN = new RegExp("^(?:\u2026|\\.\\.\\.)|\\b(?:published|recorded|reached|drew|attracted)\\b.{0,60}\\b(?:articles|page ?views|views|readers|subscribers|followers)\\b|(?:\\b(?:is|are|was|were)n['\u2019]t looking\\b)|\\blooking (?:so|pretty|rather) \\p{Ll}|\\bconfirm(?:s|ed)? (?:the )?trends? (?:observed|seen)\\b|^[\\p{Lu}][\\p{L}\\d -]{2,24}: (?:about |around |more than |nearly )?\\d+(?:\\.\\d+)? ?(?:percent|per cent|%)|\\bPost Date Override\\b|\\{\\w+\\}|^(?:January|February|March|April|May|June|July|August|September|October|November|December) \\d{1,2}: |^(?:The|An?) (?:comprises?|is|are|was|were|has|have|had|will|said|says)\\b|\\bmade (?:the|this) (?:announcement|disclosure|remarks?|statement|comments?|revelation)s?\\b", "u");
var NO_REASON = /^No (?:final |formal )?decision\b|\b(?:said|says) (?:he|she|it|they) would not\b|^(?:\S+ ){1,4}also (?:dismissed|denied|rejected|said|told|thanked|praised)\b|\bchange (?:his|her|their|its) mind\b/i;
var STREET = /\bdeclined to (?:give|share|be (?:named|identified))\b|\b(?:wh?o|and) (?:only )?gave (?:only )?(?:his|her|their) (?:first|last|sur)\s?name\b|\bone (?:moviegoer|cinemagoer|shopper|passer-?by|onlooker|visitor|tourist|commuter|customer|fan|resident|local|spectator|diner|traveller|traveler) (?:in|who|said|told)\b|\b(?:previously|earlier) (?:reported|wrote|covered|published) (?:on|about|how|that)\b/i;
var ofMine = (t) => STREET.test(t) || /\b(?:I|I['’]\w+|me|my|[Ww]e|[Ww]e['’]\w+|[Oo]ur|us)\b/.test(t.replace(/[“"][^”"]*[”"]|‘[^’]*’/g, " "));
var unlabelled = (s) => s.replace(new RegExp("^\\p{Lu}[\\p{Ll}-]+(?: [\\p{Ll}-]+){1,5}: (?=\\p{Lu}\\p{Ll}+ )", "u"), (m) => /\b(?:say|says|said|warns?|warned|asks?|asked|tells?|told|adds?|added|writes?|wrote|is|are|was|were|has|have|had|will)\b/.test(m) ? m : "");
var LOADED = /\b(?:(?:violating|offending) (?:oil )?(?:vessels?|tankers?|ships?|boats?)|imperium|imperialis(?:t|ts|tic|m)|gangster\w*|psychosis|psychopath\w*|lunatics?|madm[ae]n|scorned|soiled|shameful(?:ly)?|disgraceful(?:ly)?|despicable|monstrous|hypocri(?:sy|tes?|tical)|cowardly|barbaric|thuggish|warmonger\w*|stooges?|lackeys?|bloodthirsty|idiotic|idiots?|morons?|grotesque|sickening|unprovoked|so-called|genocidal|zionist (?:entity|regime|enemy)|(?:israeli |zionist )?occupation (?:forces|army|authorities)|israeli occupation|martyr(?:s|ed|dom)?|terrorist (?=houthi|hezbollah|hamas|regime|state|militia)|illegal (?:entity|invaders?)|possessing a functioning brain)\b/i;
var oneSided = (t) => LOADED.test(t.replace(/[“"][^”"]*[”"]|‘[^’]*’/g, " "));
var whole = (s) => {
  const n = wordCount(s);
  return n >= 8 && n <= 36 && /[.!]["”’]?$/.test(s) && !/(\.\.\.|…)["”’]?$/.test(s) && !CAPTION.test(s) && !PHOTO.test(s) && !POLITE.test(s) && !LEANING.test(s) && (!/^(and|but|or|so|he|she|it|they|this|that|these|those|his|her|their|here|there|also)\b/i.test(s) || /^it('s| is| was) (the|an?)\b/i.test(s)) && !PROMO.test(s) && !BROKEN.test(s) && !oneSided(s) && (s.match(/["“”]/g)?.length ?? 0) % 2 === 0 && (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);
};
function saidBy(shown, headline) {
  const shownNumbers = new Set(figuresIn(shown)), cover = new Set(tokens(shown)), title = new Set(tokens(headline)), dead = TOLL.test(shown);
  return (s) => {
    const t = [...new Set(tokens(s))], old = t.filter((x) => cover.has(x)).length, head = t.filter((x) => title.has(x)).length;
    const n = figuresIn(s);
    return old >= t.length * 0.55 || n.length > 0 && old >= t.length * 0.36 && n.every((x) => shownNumbers.has(x)) || title.size > 2 && head >= title.size * 0.6 || t.length - old < 4 || dead && TOLL.test(s);
  };
}
var HOW_MANY = "(\\d[\\d,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty)";
var STATE = [["missing", "missing|unaccounted for"], ["hurt", "injur(?:ed|ing|ies)|wound(?:ed|ing)|hurt"], ["away", "displac(?:ed|ing)|evacuat(?:ed|ing|ions?)"], ["caught", "arrest(?:ed|ing|s)|detain(?:ed|ing)"], ["saved", "rescu(?:ed|ing)"], ["shut in", "trapped"], ["ill", "hospitali[sz]ed"]];
var STATES = STATE.map(([key, w]) => [key, new RegExp(`\\b${HOW_MANY}\\s+(?:(?!and\\b|dead\\b|killed\\b)[\\p{L}-]+\\s+){0,3}?(?:${w})\\b|\\b${HOW_MANY}\\s+(?:(?!and \\d|dead\\b|killed\\b)[\\p{L}-]+\\s+){1,7}?(?:were|was|are|is|(?:have|has|had) been)\\s+(?:\\p{L}+ly\\s+)?(?:${w})\\b|\\b(?:${w})\\s+(?:at least |more than |about |around |nearly |almost |some |another |a further |over )?${HOW_MANY}\\b`, "giu")]);
var statesIn = (t) => {
  const out = /* @__PURE__ */ new Map();
  for (const [key, re] of STATES) for (const m of t.replace(DATES, " ").matchAll(re)) {
    const n = (m[1] ?? m[2] ?? m[3]).toLowerCase();
    out.set(key, (out.get(key) ?? /* @__PURE__ */ new Set()).add(COUNT[n] ?? (n === "one" ? "1" : n === "twenty" ? "20" : n.replace(/,/g, ""))));
  }
  return out;
};
function otherCount(a, b2) {
  if (/\b(?:19|20)\d\d\b|\b(?:last|previous|earlier) (?:year|month|week|attack|strike|accident)|\bago\b/i.test(a) !== /\b(?:19|20)\d\d\b|\b(?:last|previous|earlier) (?:year|month|week|attack|strike|accident)|\bago\b/i.test(b2)) return false;
  const A = statesIn(a), B = statesIn(b2);
  return [...B].some(([k, n]) => A.has(k) && ![...n].some((x) => A.get(k).has(x)));
}
var NAMELESS = /^(?:The|This) (?:city|town|village|country|nation|kingdom|republic|island|archipelago|state|province|region|capital|district)\b(?! of\b)/;
var elsewhere = (s, its, here) => its.length > 0 && NAMELESS.test(s) && !its.some((iso) => here.includes(iso));
var abroad = (s, here) => {
  const m = new RegExp("^(?:In |Across )?(?:the )?((?:\\p{Lu}[\\p{L}'\u2019.-]+\\s+){1,3})", "u").exec(s), at = m && here.length ? placesIn(m[1]) : [];
  return at.length > 0 && !at.some((iso) => here.includes(iso));
};
var SIGNPOST = /^(?:Why it matters|Driving the news|The big picture|The latest|The bottom line|The intrigue|The other side|Zoom (?:in|out)|Between the lines|State of play|Catch up quick|By the numbers|Flashback|Go deeper|Reality check|How it works|Yes, but|Context|Background|Details|Behind the scenes|What(?:['’]s| to| they['’]re| we['’]re)[^:]{2,22}|Threat level|Friction point|Follow the money|Breaking it down|Worth noting|Case in point|What happened|Key facts?)\s*:\s+/i;
function explain(docs, lead, shown) {
  const all = [];
  const known = /* @__PURE__ */ new Set();
  const cover = new Set(tokens(shown)), again = saidBy(shown, lead.title), here = placesIn(lead.title, lead.summary.slice(0, 300));
  for (const d of [...docs].sort((a, b2) => a.depth - b2.depth)) for (const x of sentences(withStops(noPlace(d.summary)))) {
    const s = untied(unlabelled(noPlace(x).trim().replace(SIGNPOST, ""))), key = s.toLowerCase();
    if (!whole(s) || ofMine(s) || known.has(key) || again(s) || otherCount(shown, s) || elsewhere(s, placesIn(d.title), here)) continue;
    known.add(key);
    all.push({ s, d });
  }
  const used = [];
  const fresh = (s) => used.every((u) => !sameThing(s, u));
  const take = (score, least, ok = () => true) => {
    let best, top = least - 1e-3;
    for (const x of all) {
      if (!ok(x.d) || !fresh(x.s)) continue;
      const v = score(x.s);
      if (v > top + (best ? 0.2 : 0)) {
        top = v;
        best = x;
      }
    }
    if (best) used.push(best.s);
    return best;
  };
  const said = (x) => x ? { text: x.s, by: x.d.outlet, url: x.d.url } : void 0;
  const near2 = (s) => tokens(s).some((t) => cover.has(t));
  const why = said(take((s) => QUOTE.test(s) || NO_REASON.test(s) || !near2(s) || implies(s) < 2 || abroad(s, here) ? 0 : points(s, REASON), 2));
  const before = said(take((s) => QUOTE.test(s) ? 0 : points(s, BEFORE), 3));
  const facts = [];
  for (let i = 0; i < 3; i++) {
    const f = said(take((s) => QUOTE.test(s) || otherToll(s, shown) || abroad(s, here) ? 0 : numbers(s) + rare(s), 1, (d) => facts.filter((x) => x.by === d.outlet).length < 2));
    if (f) facts.push(f);
  }
  const heard = /* @__PURE__ */ new Set([lead.outlet, why?.by, before?.by, ...facts.map((f) => f.by)]), more = [];
  for (let i = 0; i < 3; i++) {
    const x = take(() => 1, 1, (d) => !heard.has(d.outlet) && !(lead.published - d.published > 20 * 36e5));
    if (!x) break;
    heard.add(x.d.outlet);
    more.push(`${x.d.outlet}: ${x.s}`);
  }
  return { why, before, facts, points: more };
}

// src/lib/compose.ts
var HANGS = /^(including|which|who|whose|whom|but|and|or|nor|so|yet|as|while|whilst|after|before|with|without|where|when|whether|because|since|although|though|even|despite|amid|following|that|than|if|unless|until|a move|a decision|a step|according|especially|particularly|such|like|citing|adding|saying|noting|leaving|making|raising|bringing|among|from|in|on|at|by|for|of|to)\b/i;
var POINTS = /^(it|its|it[’']s|he|she|they|their|his|her|this|that|these|those|there|here|we|our|i|you|some|others|one|another|both|such|what)\b/i;
var TELLS = /\b(said|says|told|tells|added|wrote|reported|reports|announced|according to|confirmed)\b/i;
var ACTS = /\b(is|are|was|were|be|been|has|have|had|will|would|can|could|may|might|must|should|do|does|did|said|says|told|took|take|takes|taken|began|begun|begins?|became|becomes?|came|comes?|went|goes|gone|gave|gives?|given|made|makes?|won|wins?|lost|loses?|left|leaves?|hit|hits|struck|strikes|fell|falls|rose|rises?|sank|sinks|shot|stole|found|finds?|held|holds?|met|meets?|sent|sends?|set|sets|put|puts|saw|sees?|ran|runs?|led|leads?|broke|breaks?|kept|keeps?|brought|brings?|drew|draws?|grew|grows?|knew|knows?|spoke|speaks?|stood|stands?|threw|wore|wrote|writes?|fled|flees?|sought|seeks?|paid|pays?|sold|sells?|bought|buys?|built|builds?|cut|cuts|shut|quit|spent|swept|lit|fought|chose|flew|froze|hid|rode|sang|slid|spread|burst|cost|laid|lay|launche?s|calls?|signs|plans|wants?|faces|warns|urges|rejects|joins|remains?|means|shows?|gets?|got|needs?|dies|kills|names|taps|bans|backs|blocks|vows|denies|claims|hopes?|expects?|opens|closes|ends|starts|returns|moves|imposes|announces|approves|defends|condemns|threatens|celebrates?|marks|sues|wins)\b|\b[a-z]{3,}(?:ed|ied)\b/;
var ONLY_SAID = /^(?:\S+ ){1,9}(?:said|says|told|added|announced|reported|wrote)(?: \S+){0,4}$/i;
var ASIDE = new RegExp("^(?:who|which|whose|where|(?:\\p{Lu}\\S*['\u2019]s|the|an?|his|her|its|their|our|one|once|then|now|also|both|part|home)\\s(?!.*\\b(?:has|have|had|is|are|was|were|will|said|says)\\b)|(?:the|an?|his|her|its|their)\\s.*\\b(?:who|which|that|whose|where)\\b|(?:\\p{Ll}+ed|known|led|made|built|seen|held|born|set|run)\\s(?:as|by|in|at|for|to|with|on)\\b)", "u");
var BREAKS = /\b(the|an?|of|in|on|at|to|for|by|with|from|and|or|but|as|that|which|who|is|are|was|were|be|been|has|have|had|will|would|its|his|her|their|our|your|this|these|those|than|into|over|about|even|against|between|through|under|during|without|within|including|according|using|making|becoming|being|having|seeking|due|such|not|also|very|more|when|while|where|after|before|since|until|because|if|so|what|how|why|whose|whom|where|am|known|billed|called|dubbed|accused|based|described|named)$/i;
var HEADLESS = /^(?:has|have|had|is|are|was|were|will|would|said|says|saying|and|but|or|also|then|who|which|that)\b/i;
var STOPS = /\s(?=(?:as|after|because|while|when|amid|following|despite|although|though|before|since|until|where|who|which|whose|but|in what|in a move|as part of|in order to|ahead of|aimed at)\s)/g;
function pickKeyline(text, weights, title = "") {
  const pieces = [], head = new Set(tokens(title));
  const bare2 = (raw) => {
    const t = raw.trim().replace(/[.!?…]+["”’]?$/, "").replace(/^["“‘']\s*(?=[^"”’']*$)/, "").trim();
    return even(t) || !even(raw) ? t : raw.trim();
  };
  sentences(text).forEach((s, at) => {
    const place = at === 0 ? 1.3 : at === 1 ? 1 : 0.9, whole2 = bare2(s), clauses = s.split(/(?:[,;:]\s|\s[–—-]\s)/);
    pieces.push({ t: whole2, worth: place * 1.05, ends: true });
    clauses.forEach((clause, i) => {
      const t = bare2(clause), hangs = HANGS.test(clause.trim()) && clauses.length > 1;
      pieces.push({ t, ends: i === clauses.length - 1, worth: place * (hangs ? 0.3 : i === 0 ? 1 : 0.85) * (ACTS.test(t) ? 1 : 0.3) * (i && HEADLESS.test(t) ? 0.3 : 1) * (ONLY_SAID.test(t) && !/\b(?:that|to|it|he|she|they|his|her|the|an?)\b/i.test(t.split(/\b(?:said|says|told|added|announced|reported|wrote)\b/i)[1] ?? "") ? 0.1 : 1) });
    });
    if (clauses.length > 2 && !ACTS.test(clauses[0]) && !HANGS.test(clauses[0])) for (let i = 1, end = s.indexOf(clauses[1], clauses[0].length); i < clauses.length; i++) {
      end = s.indexOf(clauses[i], end) + clauses[i].length;
      if (ACTS.test(clauses[i]) && (i === clauses.length - 1 || !ASIDE.test(clauses[i].trim()))) {
        pieces.push({ t: bare2(s.slice(0, end)), worth: place, ends: i === clauses.length - 1 });
        break;
      }
    }
    const main = clauses.length > 1 && HANGS.test(whole2) ? whole2.slice(clauses[0].length + 1).trim() : whole2;
    for (const part of main === whole2 ? [whole2] : [whole2, main]) for (const m of part.matchAll(STOPS)) {
      const t = bare2(part.slice(0, m.index)).replace(/,$/, "");
      if (wordCount(t) >= 7) pieces.push({ t, ends: false, worth: place * (part === whole2 ? 0.97 : 0.9) * (ACTS.test(t) ? 1 : 0.3) });
    }
  });
  const pick = (most, acts = true) => {
    let best = "", top = -1;
    for (const { t, worth, ends } of pieces) {
      const n = wordCount(t);
      if (n < 4 || n > most || acts && !ACTS.test(t) || BREAKS.test(t) || !ends && /,\s\S+$/.test(t) || !text.includes(t) || !even(t)) continue;
      let sum = 0;
      for (const x of new Set(tokens(t))) sum += (weights.get(x) ?? 0.05) * (head.has(x) ? 1.6 : 1);
      const score = worth * sum * (POINTS.test(t) || new RegExp("^\\p{Ll}+ing\\b", "u").test(t) ? 0.6 : 1) * (TELLS.test(t) && n < 9 ? 0.45 : 1) * (n > 22 ? (22 / n) ** 0.8 : 1) / Math.pow(n + 2, 0.62);
      if (score > top) {
        top = score;
        best = t;
      }
    }
    return best;
  };
  return pick(33) || pick(48) || pick(48, false);
}
var notTwice = (text, title) => {
  const t = title.replace(/[.!?…]+$/, "");
  if (!text.toLowerCase().startsWith(t.toLowerCase())) return text;
  const rest = text.slice(t.length).replace(/^[\s.:;,!?…–—-]+/, "");
  return wordCount(rest) >= 9 && /^["“‘']?[\p{Lu}\d]/u.test(rest) ? rest : text;
};
var NO_NEWS = /\?.*\?|^(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}, (?:1\d|20)\d\d: |^we (?:must|should|need to|cannot|can(?:’|')?t)\b(?!.*(?:\bsa(?:ys?|id)\b| [–—-] |: ))|^(?:imagine|remember|beware|let(?:’|')?s|let us|don(?:’|')?t|do not) (?!.*(?:\bsa(?:ys?|id)\b|\b(?:warns?|tells?|urges?)\b| [–—-] |: ))|\bcannot pretend\b|\bpredictions? for (?:19|20)\d\d\b|\b(?:daily|weekly) (?:guide|planner|horoscope)\b|\bthe year that (?:might|could|was|will)\b|\b(?:legal|public|official|government|govt\.?) (?:(?:&|and) \w+ )?notices?\b|^(predictions? (for|of|about)\b|(?:(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|our|my|the|bold|big) ){1,3}(?:\w+ ){0,2}predictions\b|what (?:to expect|will happen|lies ahead) (?:in|for) 20\d\d\b|how (much|many|to|do|does|can|should|i)\b|why (you|your|i)\b|what (to|you)\b|where to\b|when is\b|here(’|')?s (how|what|why)\b|the best\b(?!-known)|best \d|top \d+|(the )?\d+ ([a-z-]+ ){0,2}(things|ways|reasons|tips|best|takeaways|facts|questions|photos|pictures|quotes|predictions|moments|stories|lessons|trends|charts|books|films|movies|songs|albums|players|resolutions|challenges|habits|mistakes|signs|ideas|gadgets|products|celebrities)\b|today in\b|[\p{L} ]{3,40} \d{1,2} (january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d\b|(person|man|woman|player|team|word|book|film|song|photo) of the year\b|flight watcher|(watch|live|video|photos?|pictures?|gallery|quiz|podcast|opinion|editorial|comment|commentary|analysis|column|review|interview|letters?( to the editor)?|obituar(y|ies)|sponsored|(the )?20\d\d|advertorial|press release|notice|classifieds?)( live)?\s?[:|–-]|(morning|evening|daily|weekly|nightly) (briefing|digest|brief|guide|update|bulletin|wrap|roundup)|news (in brief|bulletin|wrap|summary)|today(’|')?s (headlines|papers?|front pages?|weather|horoscope)|front page|weather (forecast|report|today)|(public|tender|death|funeral) notice|invitation (to|for) (bid|tender)|request for (proposals?|quotation|tender)|vacanc(y|ies)|job (vacancy|opening)|happy new year|.{2,30} wishes (everyone|you|all|its|our)\b|.{2,60} wish(es)? .{2,60} (happy|merry|prosperous|blessed) (new|christmas|20\d\d)\b|the (most|biggest|best|worst|top) .{3,60} (of|for|in) (20\d\d|the year)[.!]?$|20\d\d was (a|the) year\b|merry christmas|new year(’|')?s? (message|greetings?|resolutions?)|if (you|i|we)\b|i('m| am| was|(’|')ve)\b|dear\b)|\b(crossword|sudoku|horoscopes?|(lottery|lotto|ez2|swertres|powerball|mega millions|euromillions|jackpot) (results?|numbers|draw)|winning numbers|exchange rates? (today|for)|gold rates? (today|in)|live (updates?|blog)|in (pictures|photos)|photo gallery|(year|week|20\d\d) in (review|pictures|photos)|a round-?up of|(?:the )?sky (?:today|tonight|this week)|(?:planets|stars) and night sky|night[- ]sky guide|apod|\d+ most[- ](?:read|viewed|watched|popular|shared)|feel-good moments of 20\d\d|news digest|what to expect|stock markets? predictions?|forecast by experts|top \d+ (?:[\p{L}-]+ ){0,2}(?:stories|moments|photos|images)|(?:quirkiest|weirdest|strangest|biggest|best|top) (?:[\p{L}-]+ ){0,3}stories (?:from|of|in)|(?:and|plus|in) other news|other (?:[\p{L}'’-]+ ){0,3}(?:news|headlines)(?=\.?$)|(?:and|plus|&) more(?: (?:top )?(?:headlines|stories|news))?(?=\.?$)|round[- ]trip (from|for|fares?)|resolution for\b|front pages?|(launches|introducing) .{0,30}(rewind|podcast|newsletter)|things to do|recipes?|gift guide|(new year(’|')?s?|your) resolutions)\b|\b(stocks? to (buy|own|sell|watch)|(buy|sell) (these|this) stocks?|should you buy|is it time to buy|price target|dividend stocks?|(best|top) .{0,30}\b(stocks|etfs|credit cards|savings accounts|mattress(es)?|vpns?|deals|gifts)|promo codes?|coupons?|gift guide|black friday|cyber monday|prime day)\b|\((many|all|some) [a-z]+\)/iu;
var TALKS = /(\?|…|\.\.\.)["”’)]?$|: (how|why|what|when|where|is|are|can)\b|\b(urgent need|the case for|lessons (from|for|of)|a call (for|to)|the year that|time to)\b|^((dramatic|shocking|new) )?(video|footage|photos?|images?)\b|^(why|what|how|who|when|where|is|are|can|could|should|will|would|does|do|if|afterthought|behind the scenes|the (year|day|week|case|trouble|problem|art|curse|myth|real|quiet|long) )\b/i;
var SPEECH = /\b(?:message|speech|address|full text|transcript|statement|remarks|greetings)["”’)]?$|^[^:]{3,40}: ["“‘']?(?:let us|let[’']s|we (?:must|will|shall|need)|i |my |our )/i;
var QUOTES = new RegExp(`^(?:\\p{Lu}[\\p{L}\u2019'-]+ )?\\p{Lu}[\\p{L}\u2019'-]+ \\p{Lu}[\\p{L}\u2019'-]+: ["\u201C\u2018']?\\p{Lu}`, "u");
var CITES = /^(?:Bild|Reuters|CNN|AP|AFP|NYT|New York Times|WSJ|Wall Street Journal|FT|Financial Times|BBC|Bloomberg|Axios|Politico|Washington Post|NBC|CBS|ABC|Fox News|Al Jazeera|Kyodo|Yonhap|TASS|Xinhua|DPA|Le Monde|El Pa[ií]s|Haaretz|The Guardian|The Times|Media|Reports?|Sources?)\s?: /;
var headOf = (d) => {
  const t = tidyTitle(d.title, d.outlet), m = /^([A-Z][A-Z0-9 &’'/-]{4,34}):\s+(?=\S+\s+\S+\s+\S)/.exec(t);
  return m && /[a-z]/.test(t) && !placesIn(m[1].toLowerCase()).length ? t.slice(m[0].length) : t;
};
var odd = { n: 0 };
var careful = (make) => (...a) => {
  try {
    return make(...a);
  } catch {
    odd.n++;
    return null;
  }
};
var COMMON = new Set("new year years day days eve happy january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday christmas easter ramadan president prime minister ministers ministry ministries government governor mayor cabinet police army navy force forces national international federal central regional local state states world global united nations first second third last health education finance energy transport interior foreign defence defense justice agriculture environment labour labor commerce trade industry department office agency authority authorities commission committee council board chamber association union federation society organisation organization foundation institute centre center university college school hospital church bank banks court courts supreme high constitutional parliament congress senate house assembly party government council north south east west northern southern eastern western city town village district province region county river lake island islands mount street road airport port station club league cup company companies group limited ltd inc service services official officials officer officers chief director general secretary chairman chairperson commissioner spokesperson spokesman spokeswoman professor doctor dr mr mrs ms internet english black white the and but for with from this that these those his her its their our your who what when where why how there here they she you one two three four five six seven eight nine ten covid reuters afp associated press news agency oil gas petroleum marketing electricity water road roads traffic weather meteorological met revenue tax customs immigration elections electoral olympic olympics games storm act bill".split(" "));
function namesOf(title, body) {
  const out = /* @__PURE__ */ new Set(), long = title.match(new RegExp("\\p{L}{4,}", "gu")) ?? [], loud = long.length > 2 && long.filter((x) => new RegExp("^\\p{Lu}", "u").test(x)).length > long.length * 0.7;
  const scan = (t, all) => {
    for (const m of t.matchAll(new RegExp('(?<before>^|[.!?:;\u2013\u2014|]["\u201D\u2019)]?\\s+|["\u201C\u2018(]|[^\\p{L}\\p{N}])(?<word>\\p{Lu}[\\p{L}\\p{M}\\p{N}-]*[\\p{L}\\p{N}])', "gu"))) {
      const { before, word } = m.groups, first = before === "" || /[.!?:;–—|"“‘(]/.test(before), odd2 = new RegExp("\\d|^.+\\p{Lu}", "u").test(word);
      if ((first || !all) && !odd2) continue;
      if (!COMMON.has(word.toLowerCase()) && !placesIn(word).length) out.add(word);
    }
  };
  scan(title, !loud);
  scan(body, true);
  return out;
}
var abroadOut = [];
function abroadFrom(lead, all = []) {
  let at = placesIn(lead.title, lead.summary.slice(0, 400));
  if (!at.length && all.length > 2) {
    const n = /* @__PURE__ */ new Map(), seats = all.filter((d) => d !== lead).map((d) => {
      const x = placesIn(d.title, d.summary.slice(0, 400));
      return x.length ? x[0] : isWorldwide(d.country) ? void 0 : d.country;
    }).filter((x) => !!x);
    for (const x of seats) n.set(x, (n.get(x) ?? 0) + 1);
    const top = [...n].sort((a, b2) => b2[1] - a[1])[0];
    if (top && top[1] > 1 && top[1] >= seats.length * 0.6) at = [top[0]];
  }
  if (!at.length || isParty(lead.title)) return () => false;
  const names = [...namesOf(lead.title, lead.summary)].map((n) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${n.replace(/-/g, "[- ]?")}(?![\\p{L}\\p{N}])`, "u"));
  return (d) => {
    if (d === lead) return false;
    const named = placesIn(d.title, d.summary.slice(0, 400)), seat = named.length || isWorldwide(d.country) ? named : [d.country], text = `${d.title} ${d.summary}`;
    return seat.length > 0 && !seat.some((x) => at.includes(x)) && !names.some((n) => n.test(text));
  };
}
var SEEKS = /\b(?:manhunt|on the run|at large|search(?:es|ing)? (?:for|under ?way|continues?)|hunt(?:s|ed|ing)? for|missing|trapped|stand-?off|under siege|hostages?)\b/i;
var ENDS = /\b(?:found|located|arrest(?:s|ed)?|captured|caught|in custody|detain(?:s|ed)|rescued|surrender(?:s|ed)?|freed|released|ends?|ended|charged)\b/i;
var isOver = (d, all) => SEEKS.test(d.title) && !ENDS.test(d.title) && all.some((x) => x.published > d.published + 18e5 && ENDS.test(x.title));
var COUNT2 = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
var HOW_MANY2 = `(\\d[\\d,]*|${Object.keys(COUNT2).join("|")})`;
var ABOUT = "(?:at least |more than |over |nearly |about |around |up to |some )?";
var DEAD = [`\\bkill(?:s|ed|ing)? ${ABOUT}${HOW_MANY2}\\b`, `\\b${HOW_MANY2} (?:[\\p{L}-]+ ){0,4}?(?:are |were )?(?:killed|dead|die|dies|died)\\b`, `\\b(?:death )?toll (?:[\\p{L}-]+ ){0,3}?(?:to |at |past |above )?${HOW_MANY2}\\b`, `\\bclaims? ${ABOUT}${HOW_MANY2} lives\\b`].map((x) => new RegExp(x, "iu"));
var tollIn = (t) => {
  for (const re of DEAD) {
    const m = re.exec(t)?.[1];
    if (m) return COUNT2[m.toLowerCase()] ?? Number(m.replace(/,/g, ""));
  }
  return void 0;
};
var isLow = (d, all) => {
  const n = tollIn(d.title);
  return n !== void 0 && new Set(all.filter((x) => {
    const m = x.published > d.published + 18e5 ? tollIn(x.title) : void 0;
    return m !== void 0 && m > n && m < n * 40;
  }).map((x) => x.outlet)).size > (all.length < 5 ? 0 : 1);
};
function spread(docs, places) {
  const seen = /* @__PURE__ */ new Set(), all = docs.filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)), out = all.slice(0, 4), lands = new Set(out.map((d) => d.country));
  const add = (d) => {
    if (d && !out.includes(d)) {
      out.push(d);
      lands.add(d.country);
    }
  };
  for (const iso of places) if (!lands.has(iso)) add(all.find((d) => d.country === iso));
  for (const d of all) if (d.country && !lands.has(d.country)) add(d);
  for (const d of all) add(d);
  return out.slice(0, 12);
}
var reports = /* @__PURE__ */ new Map();
var storyFrom = careful((c2, used = /* @__PURE__ */ new Map()) => {
  const core = new Map(c2.docs.map((d) => {
    const t = [...new Set(tokens(d.title))];
    return [d, t.reduce((n, x) => n + (c2.weights.get(x) ?? 0), 0) / Math.sqrt(t.length || 1)];
  }));
  const most = Math.max(...core.values()) || 1;
  const tell = new Map(c2.docs.map((d) => {
    const t = new Set(tokens(sentences(tidyText(d.summary)).slice(0, 2).join(" ")));
    return [d, [...t].reduce((n, x) => n + (c2.weights.get(x) ?? 0), 0) / Math.sqrt(Math.max(8, t.size))];
  }));
  const told1 = Math.max(...tell.values()) || 1;
  const quality = (d) => Math.min(wordCount(d.summary), 45) / 45 + (d.picture ? 0.35 : 0) + (1 - d.depth) * 0.3 + (c2.docs.length > 2 ? 0.7 * core.get(d) / most + 0.6 * tell.get(d) / told1 : 0) - (/^[^,.]{4,90}, (?:who|which|whose|where|seen|pictured)\b[^,.]*\.?$/.test(tidyText(d.summary).trim()) ? 0.8 : 0) - (oneSided(d.summary) ? 0.6 : 0) - (isOver(d, c2.docs) ? 0.7 : 0) - (isLow(d, c2.docs) ? 0.5 : 0) - (used.get(d.outlet) ?? 0) * 0.25 - (/(…|\.\.\.)["”’)]?$/.test(d.summary) ? 0.3 : 0) - (NO_NEWS.test(d.title) ? 0.9 : TALKS.test(d.title) ? 0.45 : SPEECH.test(d.title) ? 0.6 : CITES.test(d.title) ? 0.5 : QUOTES.test(d.title) ? 0.4 : 0);
  const best = [...c2.docs].sort((a, b2) => quality(b2) - quality(a));
  const lead = best.find((d) => wordCount(d.summary) >= 9 && !hasMenu(d.summary)) ?? best[0];
  if (wordCount(lead.summary) < 9 || hasMenu(lead.summary)) return null;
  const where = (d) => placesIn(d.title, d.summary.slice(0, 400)), at = where(lead), others = best.length < 5 || isParty(lead.title) ? [] : best.filter((d) => d !== lead).map(where).filter((w) => w.length);
  const mixed = others.length > 3 && others.filter((w) => w.some((x) => at.includes(x))).length < others.length * 0.5, here = best.length < 5 || mixed ? at : [];
  const far = abroadFrom(lead, best);
  const docs = (here.length ? best.filter((d) => {
    const w = d === lead ? [] : where(d);
    return mixed ? w.some((x) => here.includes(x)) || d === lead : !w.length || w.some((x) => here.includes(x));
  }) : best).filter((d) => {
    const out = far(d);
    if (out && abroadOut.length < 400) abroadOut.push(`"${d.title}" (${d.outlet}) is not about "${lead.title}"`);
    return !out;
  });
  const [outlets, nations] = docs.length === best.length ? [c2.outlets, c2.countries] : [new Set(docs.map((d) => d.outlet)).size, landsOf(docs)];
  const summary = closed(shorten(notTwice(tidyText(lead.summary), lead.title), 60));
  if (/^[\p{L} ]{5,60}, 20\d\d\. /u.test(summary) && !ACTS.test(summary)) return null;
  const text = `${lead.title}. ${summary}`;
  const near2 = docs.length > 3 ? docs.filter((d) => d === lead || core.get(d) >= most * 0.42) : docs;
  const { why, before, facts, points: points2 } = isParty(lead.title) ? { why: void 0, before: void 0, facts: [], points: [] } : explain(near2, lead, text);
  const known = { ...why ? { why } : {}, ...before ? { context: [before] } : {}, ...facts.length ? { facts } : {} };
  const own = placesIn(lead.title, summary), told = docs.slice(0, 5).map((d) => ({ title: d.title, at: placesIn(d.title) }));
  const titles = told.filter((x, i) => !x.at.length || !i || x.at.some((iso) => own.includes(iso) || told.some((y, k) => k !== i && y.at.includes(iso)))).map((x) => x.title);
  const places = placesOf(lead.title, `${summary} ${titles.join(" ")}`, nations === 1 ? lead.country : void 0, outlets > 1 || !!lead.home);
  const votes = /* @__PURE__ */ new Map();
  for (const d of docs) if (d.topic && d.topic !== "world") votes.set(d.topic, (votes.get(d.topic) ?? 0) + 1);
  const hint = [...votes].sort((a, b2) => b2[1] - a[1])[0];
  const topic = guessTopic(lead.title, summary, hint && hint[1] * 2 > docs.length ? hint[0] : void 0);
  const sources = spread([lead, ...docs.filter((d) => d !== lead)], places).map((d) => ({ outlet: d.outlet, country: d.country, title: d.title, url: d.url }));
  const withPicture = lead.picture ? lead : docs.find((d) => d.picture);
  const oldest = Math.min(...docs.map((d) => d.published)), id = storyId({ ...c2, docs });
  reports.set(id, docs);
  return {
    id,
    topic,
    ...topic === "entertainment" ? { show: guessShow(lead.title, summary) } : {},
    countries: places,
    place: places.slice(0, 2).map(countryName).join(", "),
    headline: headOf(lead),
    summary,
    keyline: pickKeyline(summary, c2.weights, lead.title),
    points: points2,
    why: "",
    ...Object.keys(known).length ? { known } : {},
    words: hardWords([lead.title, summary, why?.text, before?.text, ...facts.map((f) => f.text), ...points2].filter(Boolean).join(" ")),
    picture: withPicture?.picture ? { url: withPicture.picture, credit: withPicture.outlet, link: withPicture.url } : void 0,
    sources,
    outlets,
    nations,
    publishedAt: new Date(oldest).toISOString(),
    updatedAt: new Date(c2.newest).toISOString(),
    toldAt: new Date(lead.published).toISOString()
  };
});
function storyId(c2) {
  const first = [...c2.docs].sort((a, b2) => a.published - b2.published || (a.url < b2.url ? -1 : 1))[0];
  return hash(first.url);
}
var BRIEF = "The Economist";
var NO_VIEW = /^from the past pages\b|^out now\b|\b(crossword|sudoku|horoscopes?|promo codes?|coupons?|discount codes?|gift guides?|cyber monday|black friday|prime day)\b|\b\d+% off\b|^(?:(?:the |our )?\d+ )?best .{3,60} deals\b/i;
var itself = (author, outlet) => {
  const bare2 = (x) => x.toLowerCase().replace(/^the\s+|[^\p{L}\d]/gu, "");
  return author && bare2(author).startsWith(bare2(outlet)) ? void 0 : author;
};
var SLOW = /\b(brookings\.edu|cfr\.org|cepr\.org|fpri\.org|fpriinsights|imf\.org)\b/;
var ANALYSIS = new RegExp(`theconversation|${SLOW.source}`);
var opinionFrom = careful((d) => {
  const enough = d.outlet === BRIEF ? wordCount(d.summary) >= 3 && wordCount(`${d.title} ${d.summary}`) >= 7 : wordCount(d.summary) >= 10;
  if (!enough || NO_VIEW.test(d.title)) return null;
  const { title, author } = viewTitle(d.title, d.author && !/http|@/.test(d.author) && d.author.length < 60 ? d.author.replace(/,.*$/, "") : void 0, d.outlet === "Fox News");
  const summary = shorten(notTwice(viewText(tidyText(d.summary)), title), 60);
  const head = new Set(tokens(title)), more = tokens(summary).filter((t) => !head.has(t)).length;
  if (more < 3 && more < tokens(summary).length * 0.34) return null;
  const w = new Map(tokens(`${d.title} ${summary}`).map((t) => [t, 1]));
  return {
    id: hash(d.url),
    kind: d.magazine ? "Magazine" : /editorial/i.test(`${d.url} ${d.title}`) ? "Editorial" : ANALYSIS.test(d.url) ? "Analysis" : "Opinion",
    // A science magazine writes about science, also when the words do not say so.
    topic: d.topic && d.topic !== "world" ? d.topic : viewTopic(d.title, summary),
    outlet: d.outlet,
    country: d.country,
    author: itself(author, d.outlet),
    headline: title,
    summary,
    keyline: pickKeyline(summary, w, title),
    points: [],
    words: hardWords(`${d.title} ${summary}`),
    url: d.url,
    publishedAt: new Date(d.published).toISOString()
  };
});
var BIG = new Set("US CA MX BR AR GB FR DE IT ES PL UA RU TR IL IR SA EG NG ZA KE ET CN IN PK BD JP KR ID AU".split(" "));

// src/lib/scenes.ts
var n1 = (x) => +x.toFixed(1);
var c = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
var b = (x, y, w, h, q = 0) => q ? `M${n1(x + q)} ${y}h${n1(w - 2 * q)}a${q} ${q} 0 0 1 ${q} ${q}v${n1(h - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${q}h${n1(2 * q - w)}a${q} ${q} 0 0 1 ${-q} ${-q}v${n1(2 * q - h)}a${q} ${q} 0 0 1 ${q} ${-q}Z` : `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
var many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
var each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
var land = (y) => b(-200, y, 800, 260 - y);
var wave = (y, a = 10) => `M-200 ${y}${many(20, () => `q10 ${-a} 20 0t20 0`)}`;
var water = (y, a = 10) => `${wave(y, a)}V260H-200Z`;
var turned = (points2, deg, x, y) => {
  const s = Math.sin(deg * Math.PI / 180), k = Math.cos(deg * Math.PI / 180);
  return points2.map(([a, d], i) => `${i ? "L" : "M"}${n1(x + a * k - d * s)} ${n1(y + a * s + d * k)}`).join("");
};
var around = (n, x, y, from, to, start = 0) => many(n, (i) => {
  const a = start + i * 2 * Math.PI / n;
  return `M${n1(x + from * Math.cos(a))} ${n1(y + from * Math.sin(a))}L${n1(x + to * Math.cos(a))} ${n1(y + to * Math.sin(a))}`;
});
var shape = (sides, x, y, r, start = -Math.PI / 2) => `${many(sides, (i) => `${i ? "L" : "M"}${n1(x + r * Math.cos(start + i * 2 * Math.PI / sides))} ${n1(y + r * Math.sin(start + i * 2 * Math.PI / sides))}`)}Z`;
var cut = (d, tone = "k", edge = 6) => [["m", d, edge], [tone, d]];
var person = (x, y, r) => [...cut(b(x - r * 1.5, y + r * 0.82, r * 3, 140, r * 1.1)), ...cut(c(x, y, r))];
var pine = (x, y, s) => `M${x} ${y}L${x + 22 * s} ${y + 34 * s}H${x + 12 * s}L${x + 30 * s} ${y + 64 * s}H${x + 17 * s}L${x + 38 * s} ${y + 98 * s}H${x + 6 * s}V${y + 116 * s}H${x - 6 * s}V${y + 98 * s}H${x - 38 * s}L${x - 17 * s} ${y + 64 * s}H${x - 30 * s}L${x - 12 * s} ${y + 34 * s}H${x - 22 * s}Z`;
var cloud = (x, y, s = 1) => c(x - 52 * s, y + 14 * s, 30 * s) + c(x - 14 * s, y - 10 * s, 40 * s) + c(x + 34 * s, y, 32 * s) + c(x + 64 * s, y + 20 * s, 24 * s) + b(x - 52 * s, y + 4 * s, 116 * s, 40 * s);
var SKYLINE = "M-200 260V178H-150V150H-112V178H-70V132H-40V166H2V140H40V170H70V116H84V98H92V116H108V170H140V142H176V168H204V126H236V168H268V146H300V174H330V120H344V104H352V120H368V174H402V148H440V176H480V130H520V166H600V260Z";
var DRAWINGS = {
  // ---- Nature and weather ----
  flood: [
    ["p", b(66, 80, 84, 100)],
    ["k", "M52 84L108 38L164 84Z"],
    ["k", b(82, 98, 20, 24) + b(114, 98, 20, 24)],
    ["k", b(202, 92, 128, 100) + "M184 96L266 36L348 96Z"],
    ["p", b(220, 110, 22, 24) + b(255, 110, 22, 24) + b(290, 110, 22, 24)],
    ["m", water(150)],
    ["k", water(160)],
    ["m", wave(184, 8), 4],
    ["m", wave(206, 8), 4]
  ],
  storm: [
    ["k", cloud(196, 66, 1.25)],
    ["k", "M116 138l-16 40M150 138l-22 56M266 138l-16 40M300 138l-22 56", 9],
    ...cut("M212 92L164 158H194L174 214L246 136H214L240 92Z", "p", 7)
  ],
  heat: [
    ["p", c(286, 74, 40)],
    ["p", around(12, 286, 74, 52, 72), 8],
    ["k", "M-200 156Q200 134 600 156V260H-200Z"],
    ["m", "M34 152l28 30l-12 40M62 182l54 6l28-40M116 188l12 40M196 144l-10 36l46 20l-6 40M232 200l60-10l20-42M292 190l22 40M362 146l-14 44l32 34", 4],
    ["k", "M112 146V72M112 108L84 80L68 84M84 80L86 54M112 92L140 64L160 66M140 64L136 40M112 72L102 48", 7]
  ],
  fire: [
    ["k", pine(56, 96, 1) + pine(344, 96, 1) + pine(-24, 110, 0.9) + pine(424, 110, 0.9)],
    ...cut("M202 18C214 64 272 92 272 148C272 190 242 214 200 214C158 214 128 190 128 148C128 120 146 104 154 80C162 98 172 106 182 108C174 76 186 46 202 18Z", "k", 8),
    ["m", "M206 94C210 122 240 138 240 170C240 194 222 210 200 210C178 210 160 194 160 170C160 152 176 142 180 122C188 134 194 138 200 138C196 122 198 106 206 94Z"],
    ["p", "M204 150C206 164 220 172 220 186C220 199 211 208 200 208C189 208 180 199 180 187C180 176 190 172 192 160C196 165 199 167 201 167C200 161 201 155 204 150Z"],
    ["k", land(208)]
  ],
  quake: [
    ["p", "M92 178L70 62L150 46L174 178Z"],
    ["k", "M90 80l20-4 4 22-20 4zM122 74l20-4 4 22-20 4zM98 118l20-4 4 22-20 4zM130 112l20-4 4 22-20 4z"],
    ["k", "M216 178L238 30L330 46L312 178Z"],
    ["p", "M256 54l20 3-3 22-20-3zM290 60l20 3-3 22-20-3zM250 96l20 3-3 22-20-3zM284 102l20 3-3 22-20-3z"],
    ["m", "M292 38L276 84L294 98L268 132L282 150L270 180", 6],
    ["k", "M-200 176H184L172 198L196 214L184 260H-200ZM204 176H600V260H200L214 214L190 198Z"],
    ["k", "M178 158l12 8-6 10h-16zM330 164l14 2 4 10h-22z"]
  ],
  volcano: [
    ["p", c(150, 44, 24) + c(188, 22, 34) + c(232, 34, 30) + c(270, 16, 26) + c(306, 34, 18)],
    ["k", "M-60 232L154 84H246L460 232V260H-60Z"],
    ["p", "M154 84H246L266 98C250 100 252 132 238 134C224 136 228 108 214 108C202 108 210 172 194 172C178 172 188 118 174 116C162 114 164 130 152 128C140 126 146 104 134 98Z"],
    ["k", "M200 74V56M168 74L156 54M232 74L244 54", 8]
  ],
  snow: [
    ["p", "M-200 190Q60 150 240 182T600 176V260H-200Z"],
    ["p", c(70, 50, 9) + c(112, 120, 7) + c(330, 44, 8) + c(300, 128, 9) + c(42, 128, 6) + c(364, 104, 7)],
    ["k", many(6, (i) => {
      const a = i * Math.PI / 3 + Math.PI / 2, p = (r, t = 0) => `${n1(200 + r * Math.cos(a + t))} ${n1(98 + r * Math.sin(a + t))}`;
      return `M200 98L${p(82)}M${p(46)}L${p(68, 0.42)}M${p(46)}L${p(68, -0.42)}`;
    }), 10]
  ],
  weather: [
    ["p", c(262, 74, 40)],
    ["p", around(12, 262, 74, 52, 70), 8],
    ...cut(cloud(180, 124, 1.35), "k", 10)
  ],
  // ---- War, power and law ----
  strike: [
    ["p", c(300, 168, 74)],
    ["k", SKYLINE],
    ["p", turned([[-62, -9], [-420, -40], [-420, 40], [-62, 9]], 36, 176, 62)],
    ["k", `${turned([[-58, -12], [34, -12], [52, -7], [66, 0], [52, 7], [34, 12], [-58, 12]], 36, 176, 62)}Z${turned([[-60, -10], [-76, -30], [-50, -30], [-28, -10]], 36, 176, 62)}Z${turned([[-60, 10], [-76, 30], [-50, 30], [-28, 10]], 36, 176, 62)}Z`],
    ["m", turned([[24, -13], [24, 13]], 36, 176, 62), 4]
  ],
  soldiers: each(3, (i) => {
    const x = [98, 302, 200][i], y = [104, 104, 84][i], s = [0.94, 0.94, 1.14][i];
    return [
      ...cut(`M${x - 66 * s} 260V${y + 104 * s}Q${x - 62 * s} ${y + 66 * s} ${x - 26 * s} ${y + 60 * s}H${x + 26 * s}Q${x + 62 * s} ${y + 66 * s} ${x + 66 * s} ${y + 104 * s}V260Z`, "k", 7),
      ["p", `M${x - 27 * s} ${y + 8 * s}H${x + 27 * s}V${y + 30 * s}Q${x + 24 * s} ${y + 58 * s} ${x} ${y + 62 * s}Q${x - 24 * s} ${y + 58 * s} ${x - 27 * s} ${y + 30 * s}Z`],
      ...cut(`M${x - 44 * s} ${y + 16 * s}C${x - 48 * s} ${y - 58 * s} ${x + 48 * s} ${y - 58 * s} ${x + 44 * s} ${y + 16 * s}L${x + 30 * s} ${y + 8 * s}H${x - 30 * s}Z`, "k", 5),
      ["k", `M${x - 29 * s} ${y + 14 * s}Q${x - 24 * s} ${y + 56 * s} ${x} ${y + 58 * s}Q${x + 24 * s} ${y + 56 * s} ${x + 29 * s} ${y + 14 * s}`, 4 * s]
    ];
  }),
  talks: [
    ["k", `${b(70, 26, 166, 100, 24)}M100 120L84 168L146 124Z`],
    ["m", c(114, 76, 10) + c(153, 76, 10) + c(192, 76, 10)],
    ...cut(`${b(186, 90, 150, 84, 22)}M300 168L324 206L258 172Z`, "p", 9),
    ["k", `${b(210, 114, 102, 10, 5)}${b(210, 138, 66, 10, 5)}`]
  ],
  vote: [
    ["k", `${b(84, 116, 232, 110, 6)}${b(70, 104, 260, 26, 6)}`],
    ["m", b(128, 112, 144, 10, 5)],
    ["m", "M70 134H330", 4],
    ["w", b(146, 14, 108, 103)],
    ["k", "M170 62L192 84L232 38", 12],
    ["p", "M200 150l8 18 20 2-15 13 5 19-18-10-18 10 5-19-15-13 20-2z"]
  ],
  government: [
    ["p", b(90, 112, 220, 66)],
    ["k", `${b(54, 194, 292, 14)}${b(74, 178, 252, 16)}${many(7, (i) => b(88 + i * 34.7, 112, 16, 66))}M66 112L200 62L334 112Z`],
    ["p", c(200, 92, 10)],
    ["k", "M160 66A40 36 0 0 1 240 66Z"],
    ["k", "M200 32V4", 5],
    ["p", "M203 4H236V22H203Z"],
    ["k", land(208)]
  ],
  court: [
    ["k", "M200 34V194", 11],
    ["k", `${b(138, 192, 124, 16, 8)}${c(200, 30, 14)}`],
    ["k", "M88 62Q144 64 200 46Q256 64 312 62", 9],
    ["k", "M88 62L50 136M88 62L126 136M312 62L274 136M312 62L350 136", 4],
    ["p", "M38 134H138A50 42 0 0 1 38 134Z"],
    ["k", "M262 134H362A50 42 0 0 1 262 134Z"]
  ],
  protest: [
    ["k", "M92 60V190M206 50V190M318 66V190", 8],
    ["p", b(48, 34, 88, 54, 4)],
    ["k", b(156, 14, 100, 62, 4)],
    ["p", b(272, 40, 92, 54, 4)],
    ["k", "M62 52H122M62 68H102", 7],
    ["m", "M172 36H240M172 54H220", 7],
    ["k", "M286 58H350M286 74H326", 7],
    ...each(9, (i) => person(-60 + i * 62, 146, 19)),
    ...each(9, (i) => person(-30 + i * 62, 182, 22))
  ],
  police: [
    ["p", "M176 112L-200 -30V160ZM224 112L600 -30V160Z"],
    ["k", "M200 28V4M262 48L280 28M138 48L120 28", 9],
    ...cut("M140 172V110A60 60 0 0 1 260 110V172Z", "k", 8),
    ["m", "M164 158V112A38 38 0 0 1 196 74", 9],
    ["k", b(108, 168, 184, 30, 8)],
    ["k", land(196)]
  ],
  border: [
    ["p", "M-200 150Q0 122 200 146T600 130V260H-200Z"],
    ["k", land(204)],
    ["k", "M36 112L420 50V78L36 140Z"],
    ["p", many(6, (i) => {
      const x = 76 + i * 60, y = (q) => 112 - (q - 36) * 0.1615;
      return `M${x} ${n1(y(x))}L${x + 28} ${n1(y(x + 28))}L${x + 14} ${n1(y(x + 14) + 28)}L${x - 14} ${n1(y(x - 14) + 28)}Z`;
    })],
    ...cut(b(76, 82, 40, 130, 4), "k", 6),
    ["m", c(96, 116, 8)],
    ["m", "M96 146V190", 5]
  ],
  people: each(4, (i) => {
    const [x, y, s] = [[104, 72, 1.12], [174, 60, 1.22], [246, 104, 0.8], [306, 68, 1.14]][i];
    return [["k", c(x, y, 17 * s)], ["k", `M${x - 26 * s} ${y + 60 * s}Q${x - 26 * s} ${y + 24 * s} ${x} ${y + 24 * s}T${x + 26 * s} ${y + 60 * s}V${y + 78 * s}H${x + 16 * s}V${210}H${x + 3 * s}V${y + 92 * s}H${x - 3 * s}V${210}H${x - 16 * s}V${y + 78 * s}H${x - 26 * s}Z`], ...i % 2 ? [] : [["p", b(x - 42 * s, y + 80 * s, 30 * s, 34 * s, 4)]]];
  }).concat([["k", land(208)]]),
  // ---- Travel and transport ----
  ship: [
    ...each(21, (i) => {
      const r = Math.floor(i / 7), k = i % 7;
      return r === 2 && (k < 1 || k > 5) ? [] : [[(k + r * 2) % 3 ? "k" : "p", b(62 + k * 33, 122 - r * 24, 31, 22)]];
    }),
    ["k", `${b(302, 56, 44, 90)}M20 146H378L344 206H56Z`],
    ["p", b(310, 68, 28, 10)],
    ["k", "M324 56V30", 5],
    ["p", water(192, 9)],
    ["k", wave(208, 8), 4]
  ],
  plane: [
    ["p", cloud(66, 48, 0.62) + cloud(352, 164, 0.74)],
    ["k", `${turned([[96, 0], [84, -11], [60, -13], [20, -13], [-32, -94], [-54, -94], [-26, -13], [-70, -11], [-94, -40], [-108, -40], [-98, 0], [-108, 40], [-94, 40], [-70, 11], [-26, 13], [-54, 94], [-32, 94], [20, 13], [60, 13], [84, 11]], -28, 200, 106)}Z`]
  ],
  train: [
    ["k", "M150 200L112 260M250 200L288 260M132 224H268", 8],
    ["k", b(126, 16, 148, 176, 30)],
    ["p", b(144, 46, 112, 62, 12)],
    ["m", c(156, 142, 11) + c(244, 142, 11)],
    ["m", b(176, 26, 48, 9, 4.5)],
    ["m", b(176, 138, 48, 8, 4)],
    ["k", b(142, 186, 116, 18, 6)]
  ],
  car: [
    ["k", "M52 168V132C52 116 64 110 82 108L112 66C118 58 126 54 138 54H226C238 54 246 58 254 66L290 104C326 108 350 114 350 138V168Z"],
    ["p", "M132 74H174V104H108L126 78C128 75 130 74 132 74ZM188 74H224C230 74 234 75 238 79L262 104H188Z"],
    ...cut(c(116, 168, 28), "k", 8),
    ...cut(c(286, 168, 28), "k", 8),
    ["p", c(116, 168, 11) + c(286, 168, 11)],
    ["k", land(194)],
    ["m", many(8, (i) => b(-120 + i * 84, 206, 44, 5))]
  ],
  bus: [
    ["k", b(58, 46, 284, 126, 18)],
    ["p", many(4, (i) => b(78 + i * 49, 66, 40, 38, 5)) + b(276, 66, 50, 62, 6)],
    ["m", b(58, 120, 206, 9)],
    ["m", b(330, 142, 12, 14, 3)],
    ...cut(c(118, 170, 26), "k", 8),
    ...cut(c(282, 170, 26), "k", 8),
    ["p", c(118, 170, 10) + c(282, 170, 10)],
    ["k", land(194)],
    ["m", many(8, (i) => b(-120 + i * 84, 206, 44, 5))]
  ],
  // ---- Money and work ----
  oil: [
    ["p", b(212, 74, 100, 132, 6)],
    ["k", "M212 74H312M206 116H318M206 160H318M212 204H312", 8],
    ...cut(b(96, 46, 116, 160, 8), "k", 8),
    ["m", "M96 94H212M96 152H212", 5],
    ["m", "M154 104C162 118 170 124 170 134A16 16 0 0 1 138 134C138 124 146 118 154 104Z"],
    ["k", land(204)]
  ],
  power: [
    ["k", "M-200 40Q-20 92 146 60M146 60Q200 66 254 60M254 60Q420 92 600 40M-200 78Q-20 130 132 98M268 98Q420 130 600 78", 4],
    ["k", "M200 14L162 206M200 14L238 206M146 60H254M132 98H268M184 98L232 172M216 98L168 172M190 60L212 98M210 60L188 98M168 172H232", 7],
    ["p", c(146, 60, 8) + c(254, 60, 8) + c(132, 98, 8) + c(268, 98, 8)],
    ["k", land(204)]
  ],
  wind: [
    ["p", "M-200 176Q40 130 220 166T600 150V260H-200Z"],
    ...[[136, 78, 62, 0.3], [262, 54, 78, 0.9], [350, 104, 44, 0.1]].flatMap(([x, y, r, a]) => [["k", `M${x} ${y}V230`, r / 9], ["k", many(3, (i) => {
      const t = a + i * 2 * Math.PI / 3, q = (d, o) => `${n1(x + d * Math.cos(t) - o * Math.sin(t))} ${n1(y + d * Math.sin(t) + o * Math.cos(t))}`;
      return `M${q(2, -2)}L${q(r * 0.3, -r * 0.1)}L${q(r, 0)}L${q(r * 0.3, r * 0.04)}Z`;
    }) + c(x, y, r / 11)]])
  ],
  nuclear: [
    ["p", cloud(134, 34, 0.7) + cloud(268, 22, 0.8)],
    ["k", "M70 208C92 152 96 118 88 70H182C174 118 178 152 200 208ZM212 208C232 152 236 118 228 82H314C306 118 310 152 332 208Z"],
    ["m", "M90 78H180M230 90H312", 4],
    ["p", b(96, 176, 12, 32) + b(126, 176, 12, 32) + b(156, 176, 12, 32)],
    ["k", land(204)]
  ],
  factory: [
    ["p", c(126, 34, 16) + c(152, 18, 22) + c(190, 24, 16) + c(80, 44, 14) + c(56, 30, 20)],
    ["k", `${b(70, 62, 24, 120)}${b(116, 52, 24, 120)}M52 208V134L116 100V134L180 100V134L244 100V208ZM244 118H352V208H244Z`],
    ["p", many(4, (i) => b(72 + i * 42, 158, 26, 20)) + b(266, 138, 26, 20) + b(306, 138, 26, 20) + b(284, 172, 30, 36)],
    ["k", land(206)]
  ],
  mine: [
    ["p", "M210 206L252 134L306 118L356 158L392 206Z"],
    ["k", "M8 206L50 150L104 136L158 156L196 146L252 178L270 206Z"],
    ["m", "M104 136L122 172L158 156M122 172L112 206M196 146L190 180L208 206", 4],
    ["k", "M138 172L268 42", 13],
    ...cut("M196 20C250 20 296 60 300 118C288 82 256 48 196 20Z", "k", 6),
    ["k", "M196 20C250 20 296 60 300 118C284 84 256 50 196 20Z", 6],
    ["k", land(204)]
  ],
  money: [
    ["p", b(158, 22, 200, 104, 8)],
    ["k", c(258, 74, 30)],
    ["p", b(253, 54, 10, 40)],
    ["k", b(172, 34, 20, 9, 3) + b(324, 105, 20, 9, 3)],
    ...each(7, (i) => cut(b(56, 190 - i * 16, 92, 15, 7), i === 6 ? "p" : "k", 4)),
    ...each(4, (i) => cut(b(158, 190 - i * 16, 92, 15, 7), i === 3 ? "p" : "k", 4)),
    ...each(5, (i) => cut(b(260, 190 - i * 16, 92, 15, 7), i === 4 ? "p" : "k", 4)),
    ["k", land(206)]
  ],
  market: [
    ["p", b(58, 150, 42, 60) + b(118, 126, 42, 84) + b(178, 138, 42, 72) + b(238, 98, 42, 112) + b(298, 72, 42, 138)],
    ["k", "M58 116L138 82L198 100L262 54L318 30", 11],
    ["k", "M296 10L346 18L322 62Z"],
    ["k", land(206)]
  ],
  food: [
    ["k", c(200, 112, 88)],
    ["p", c(200, 112, 68)],
    ["k", c(200, 112, 42), 5],
    ["k", "M58 18V62Q58 84 76 88Q94 84 94 62V18M76 18V88", 7],
    ["k", "M76 88V202", 13],
    ["k", "M318 18C342 40 344 92 330 118H318Z", 7],
    ["k", "M318 18C342 40 344 92 330 118H318Z"],
    ["k", "M323 118V202", 13]
  ],
  shop: [
    ["k", "M58 36H96L136 158H300", 11],
    ["k", "M104 60H342L312 134H128Z"],
    ["p", many(4, (i) => b(140 + i * 46, 74, 30, 18)) + many(3, (i) => b(152 + i * 48, 104, 30, 16))],
    ["k", c(156, 188, 17) + c(282, 188, 17)],
    ["m", c(156, 188, 6) + c(282, 188, 6)]
  ],
  farm: [
    ["p", c(200, 116, 62)],
    ["k", land(124)],
    ["m", many(13, (i) => `M${200 + (i - 6) * 12} 124L${200 + (i - 6) * 112} 260`), 4],
    ...[62, 338].flatMap((x) => [["m", `M${x} 214V70`, 14], ["k", `M${x} 214V56`, 6], ...each(5, (i) => cut(`M${x} ${58 + i * 20}Q${x - 24} ${52 + i * 20} ${x - 22} ${30 + i * 20}Q${x - 2} ${36 + i * 20} ${x} ${58 + i * 20}ZM${x} ${58 + i * 20}Q${x + 24} ${52 + i * 20} ${x + 22} ${30 + i * 20}Q${x + 2} ${36 + i * 20} ${x} ${58 + i * 20}Z`, "k", 3))])
  ],
  // ---- Technology and science ----
  chip: [
    ["p", "M-200 62H116V84H-200M600 142H284V164H600M-200 176H60V-20M600 40H340V260", 5],
    ["k", many(6, (i) => b(128 + i * 25.6, 18, 13, 184)) + many(6, (i) => b(108, 38 + i * 25.6, 184, 13))],
    ...cut(b(122, 32, 156, 156, 8), "k", 6),
    ["p", b(156, 66, 88, 88, 4)],
    ["k", b(172, 82, 56, 56)],
    ["m", c(138, 48, 5)]
  ],
  phone: [
    ["k", b(138, 6, 124, 208, 20)],
    ["p", b(149, 30, 102, 154, 4)],
    ["m", b(182, 15, 36, 7, 3.5)],
    ["k", b(158, 42, 60, 34, 10)],
    ["m", b(182, 88, 60, 34, 10)],
    ["k", b(158, 134, 72, 34, 10)],
    ["m", c(200, 198, 7)],
    ["k", b(276, 34, 76, 48, 14) + "M288 74L274 98L308 78Z"],
    ["p", b(48, 88, 76, 48, 14) + "M112 128L126 152L92 132Z"],
    ["m", c(298, 58, 5) + c(314, 58, 5) + c(330, 58, 5)]
  ],
  robot: [
    ["k", "M200 44V20", 7],
    ["k", c(200, 16, 10)],
    ["k", b(94, 86, 26, 54, 8) + b(280, 86, 26, 54, 8)],
    ...cut(b(112, 42, 176, 132, 26), "k", 7),
    ["p", b(134, 66, 132, 58, 26)],
    ["k", c(170, 95, 14) + c(230, 95, 14)],
    ["m", b(164, 142, 72, 10, 5)],
    ["k", "M150 174H250V190H292Q312 192 316 260H84Q88 192 108 190H150Z"]
  ],
  lock: [
    ["p", many(5, (r) => many(10, (i) => i > 2 && i < 7 ? "" : (i * 7 + r * 5) % 3 ? b(12 + i * 40, 26 + r * 38, 7, 24, 3) : c(16 + i * 40, 38 + r * 38, 10)))],
    ["k", "M152 104V70A48 48 0 0 1 248 70V104", 20],
    ["k", b(122, 96, 156, 112, 14)],
    ["m", `${c(200, 142, 16)}M192 148H208L215 186H185Z`]
  ],
  space: [
    ["p", c(322, 62, 34)],
    ["k", "M276 82Q324 84 368 38", 7],
    ["p", c(56, 44, 5) + c(104, 96, 4) + c(74, 156, 6) + c(300, 150, 5) + c(352, 188, 6) + c(268, 28, 4) + c(28, 104, 4)],
    ["p", "M178 164H222L200 222Z"],
    ["k", "M200 8C234 38 242 78 238 116L232 160H168L162 116C158 78 166 38 200 8Z"],
    ["k", "M164 104L130 152V182L170 154ZM236 104L270 152V182L230 154Z"],
    ["p", c(200, 78, 17)],
    ["m", "M174 132H226", 5]
  ],
  lab: [
    ["k", b(166, 14, 68, 14, 5)],
    ["k", "M176 24H224V84L290 184C298 198 290 212 274 212H126C110 212 102 198 110 184L176 84Z"],
    ["p", "M154 140H246L272 180C278 190 274 198 264 198H136C126 198 122 190 128 180Z"],
    ["k", c(180, 172, 10) + c(212, 184, 7) + c(224, 160, 8)],
    ["p", c(204, 116, 6) + c(192, 96, 4)],
    ["k", b(318, 70, 30, 142, 14)],
    ["p", b(325, 134, 16, 70, 8)],
    ["k", b(312, 64, 42, 12, 5)],
    ["k", b(52, 104, 30, 108, 14)],
    ["m", b(59, 150, 16, 54, 8)],
    ["k", b(46, 98, 42, 12, 5)]
  ],
  virus: [
    ["k", around(12, 200, 110, 50, 84), 7],
    ["k", many(12, (i) => c(200 + 88 * Math.cos(i * Math.PI / 6), 110 + 88 * Math.sin(i * Math.PI / 6), 9))],
    ["k", c(200, 110, 60)],
    ["m", c(178, 92, 12) + c(222, 100, 9) + c(196, 134, 13) + c(232, 132, 6) + c(160, 122, 6)],
    ["p", c(52, 60, 16) + c(344, 176, 18) + c(346, 46, 10) + c(66, 172, 11)],
    ["p", around(8, 52, 60, 16, 28) + around(8, 344, 176, 18, 31) + around(8, 346, 46, 10, 18) + around(8, 66, 172, 11, 20), 4]
  ],
  health: [
    ["k", "M200 204C120 150 84 112 84 72C84 38 110 18 140 18C168 18 188 32 200 56C212 32 232 18 260 18C290 18 316 38 316 72C316 112 280 150 200 204Z"],
    ["m", "M-200 104H146L166 66L196 146L220 84L234 104H600", 10]
  ],
  hospital: [
    ["p", b(56, 104, 96, 108) + b(248, 104, 96, 108)],
    ["k", many(2, (r) => many(2, (i) => b(74 + i * 34, 122 + r * 36, 20, 20) + b(272 + i * 34, 122 + r * 36, 20, 20)))],
    ["k", b(128, 26, 144, 186)],
    ["m", "M186 48H214V72H238V100H214V124H186V100H162V72H186Z"],
    ["m", b(178, 156, 44, 60)],
    ["k", land(208)]
  ],
  medicine: [
    ["k", `${turned([[0, -30], [62, -30]], -32, 190, 92)}A30 30 0 0 1 ${turned([[62, 30]], -32, 190, 92).slice(1)}${turned([[0, 30]], -32, 190, 92).replace("M", "L")}Z`],
    ["p", `${turned([[0, -30], [-62, -30]], -32, 190, 92)}A30 30 0 0 0 ${turned([[-62, 30]], -32, 190, 92).slice(1)}${turned([[0, 30]], -32, 190, 92).replace("M", "L")}Z`],
    ["k", c(306, 146, 34)],
    ["m", "M282 146H330", 6],
    ["k", c(92, 172, 26)],
    ["m", "M76 184L108 160", 6],
    ["p", c(318, 48, 24)],
    ["k", "M302 48H334", 5],
    ["m", turned([[14, -17], [54, -17]], -32, 190, 92), 7]
  ],
  // ---- Nature ----
  animal: [
    ["k", "M200 104C240 104 276 142 276 172C276 196 256 204 238 202C224 200 214 194 200 194C186 194 176 200 162 202C144 204 124 196 124 172C124 142 160 104 200 104Z"],
    ["k", "M168 32A20 29 -8 1 1 167 90A20 29 -8 1 1 168 32ZM232 32A20 29 8 1 0 233 90A20 29 8 1 0 232 32ZM110 76A18 26 -24 1 1 128 128A18 26 -24 1 1 110 76ZM290 76A18 26 24 1 0 272 128A18 26 24 1 0 290 76Z"],
    ["p", c(48, 60, 8) + c(352, 60, 8) + c(36, 160, 6) + c(364, 160, 6)]
  ],
  forest: [
    ["p", many(9, (i) => pine(-80 + i * 72, 40 + i % 2 * 16, 1.3))],
    ["k", many(8, (i) => pine(-36 + i * 72, 62 + i % 3 * 14, 1.3))],
    ["k", land(204)]
  ],
  sea: [
    ["p", c(306, 56, 30)],
    ["k", "M200 206C196 156 190 126 160 108C132 92 104 96 82 60C122 50 172 62 200 92C228 62 278 50 318 60C296 96 268 92 240 108C210 126 204 156 200 206Z"],
    ["k", "M178 210C184 176 184 150 176 128H224C216 150 216 176 222 210Z"],
    ["m", water(162)],
    ["k", water(172)],
    ["m", wave(194, 8), 4],
    ["m", wave(214, 8), 4]
  ],
  // ---- Sport ----
  football: [
    ["k", c(200, 104, 88)],
    ["p", shape(5, 200, 104, 34)],
    ["p", around(5, 200, 104, 34, 62, -Math.PI / 2), 7],
    ["p", many(5, (i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5, q = (r, t) => `${n1(200 + r * Math.cos(a + t))} ${n1(104 + r * Math.sin(a + t))}`;
      return `M${q(62, 0)}L${q(80, 0.34)}A80 80 0 0 0 ${q(80, -0.34)}Z`;
    })],
    ["k", land(204)]
  ],
  cricket: [
    ["p", b(210, 60, 14, 150, 4) + b(244, 60, 14, 150, 4) + b(278, 60, 14, 150, 4)],
    ["k", b(206, 48, 44, 9, 4) + b(252, 48, 44, 9, 4)],
    ["k", land(204)],
    ["k", `${turned([[-19, -46], [19, -46], [21, 78], [14, 88], [-14, 88], [-21, 78]], 28, 128, 122)}Z`],
    ["k", turned([[0, -42], [0, -112]], 28, 128, 122), 13],
    ["m", turned([[0, -34], [0, 80]], 28, 128, 122), 4],
    ...cut(c(330, 170, 23), "k", 5),
    ["m", "M316 156Q332 170 318 186M328 152Q346 170 332 190", 4]
  ],
  race: [
    ["k", "M88 8V230", 11],
    ["p", "M94 22Q160 -4 226 26T352 24V154Q290 186 226 158T94 154Z"],
    ["k", many(4, (r) => many(8, (i) => {
      if ((i + r) % 2) return "";
      const x = 94 + i * 32.25, h = 33, y = (q) => 22 + 20 * Math.sin((q - 94) / 258 * 2 * Math.PI + Math.PI) * 0.7;
      return `M${n1(x)} ${n1(y(x) + r * h)}L${n1(x + 32.25)} ${n1(y(x + 32.25) + r * h)}V${n1(y(x + 32.25) + (r + 1) * h)}L${n1(x)} ${n1(y(x) + (r + 1) * h)}Z`;
    }))]
  ],
  trophy: [
    ["p", around(14, 200, 88, 104, 134), 8],
    ["k", "M140 44H96C96 92 120 112 152 112M260 44H304C304 92 280 112 248 112", 11],
    ["k", "M134 22H266C266 92 250 140 200 140C150 140 134 92 134 22Z"],
    ["k", b(188, 134, 24, 40)],
    ["k", b(152, 170, 96, 20, 5) + b(136, 190, 128, 20, 5)],
    ["m", "M200 46l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z"]
  ],
  // ---- Life ----
  house: [
    ["p", `${b(34, 112, 92, 100)}M20 116L80 66L140 116Z${b(274, 112, 92, 100)}M260 116L320 66L380 116Z`],
    ["k", b(54, 134, 20, 24) + b(86, 134, 20, 24) + b(294, 134, 20, 24) + b(326, 134, 20, 24)],
    ...cut(`${b(138, 92, 124, 130)}M118 98L200 24L282 98Z${b(236, 34, 18, 40)}`, "k", 8),
    ["p", b(156, 112, 32, 32) + b(212, 112, 32, 32)],
    ["m", b(184, 162, 32, 50)],
    ["k", land(208)]
  ],
  school: [
    ["k", "M112 116V168C112 200 288 200 288 168V116Z"],
    ...cut("M200 26L364 92L200 158L36 92Z", "k", 7),
    ["p", "M200 92L330 104V160", 6],
    ["p", c(330, 170, 11)],
    ["p", c(200, 92, 8)]
  ],
  book: [
    ["k", "M200 52C164 26 104 24 60 38V186C104 172 164 176 200 204C236 176 296 172 340 186V38C296 24 236 26 200 52Z"],
    ["p", "M190 62C160 42 112 40 74 50V168C112 160 160 164 190 184ZM210 62C240 42 288 40 326 50V168C288 160 240 164 210 184Z"],
    ["k", "M92 76Q136 70 172 86M92 102Q136 96 172 112M92 128Q136 122 172 138M308 76Q264 70 228 86M308 102Q264 96 228 112M308 128Q264 122 228 138", 6]
  ],
  paper: [
    ["p", b(108, 36, 220, 168, 4)],
    ["k", b(84, 18, 220, 188, 4)],
    ["p", b(102, 36, 184, 22)],
    ["p", b(102, 74, 88, 72)],
    ["p", many(5, (i) => b(204, 74 + i * 16, 82, 7)) + many(2, (i) => b(102, 160 + i * 16, 184, 7))],
    ["k", "M106 142L132 106L150 126L164 112L186 142Z"]
  ],
  museum: [
    ["k", "M148 34L200 4L252 34", 5],
    ["k", b(82, 32, 236, 160, 4)],
    ["p", b(100, 50, 200, 124)],
    ["m", c(252, 88, 18)],
    ["k", "M100 174V146L150 98L186 134L214 112L300 174Z"],
    ["k", land(214)]
  ],
  faith: [
    ["p", c(200, 70, 62) + c(112, 98, 46) + c(288, 98, 46)],
    ["k", b(180, 108, 40, 98, 4) + b(94, 132, 36, 74, 4) + b(270, 132, 36, 74, 4)],
    ["k", "M200 108V94M112 132V120M288 132V120", 5],
    ["k", "M200 34C212 54 220 64 220 78A20 20 0 0 1 180 78C180 64 188 54 200 34ZM112 72C121 87 127 95 127 106A15 15 0 0 1 97 106C97 95 103 87 112 72ZM288 72C297 87 303 95 303 106A15 15 0 0 1 273 106C273 95 279 87 288 72Z"],
    ["k", land(204)]
  ],
  city: [
    ["p", c(292, 62, 36)],
    ["k", SKYLINE],
    ["p", many(3, (r) => many(2, (i) => b(77 + i * 14, 126 + r * 14, 6, 7) + b(211 + i * 12, 134 + r * 14, 6, 7) + b(337 + i * 14, 130 + r * 14, 6, 7)))],
    ["k", land(196)]
  ],
  world: [
    ["p", c(200, 108, 92)],
    ["k", c(200, 108, 92), 8],
    ["k", "M108 108H292M122 62Q200 84 278 62M122 154Q200 132 278 154M200 16V200M200 16C152 46 152 170 200 200M200 16C248 46 248 170 200 200", 6]
  ]
};
var SCENES = Object.keys(DRAWINGS);

// newsroom/src/check.ts
var tidy = (s) => (s ?? "").replace(/\s+/g, " ").replace(/\s*—\s*|\s+[–-]{1,2}\s+/g, ", ").replace(/!+/g, ".").replace(/(^|[\s(“])"([^"]{1,200})"/g, "$1\u201C$2\u201D").replace(/(\w)'(\w)/g, "$1\u2019$2").replace(/,\s*,/g, ",").trim();
var SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
var TENS = { thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, dozen: 12, half: 50, quarter: 25, third: 33 };
var UNIT = {
  thousand: 1e3,
  k: 1e3,
  million: 1e6,
  m: 1e6,
  mn: 1e6,
  billion: 1e9,
  bn: 1e9,
  b: 1e9,
  trillion: 1e12,
  tn: 1e12,
  lakh: 1e5,
  crore: 1e7,
  mil: 1e3,
  millones: 1e6,
  mill\u00F3n: 1e6,
  millions: 1e6,
  milh\u00F5es: 1e6,
  milioni: 1e6,
  millionen: 1e6,
  milliarden: 1e9,
  milliards: 1e9,
  "\u4E07": 1e4,
  "\u842C": 1e4,
  "\u4EBF": 1e8,
  "\u5104": 1e8,
  "\uB9CC": 1e4,
  "\uC5B5": 1e8
};
var asciiDigits = (s) => s.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef\u0e50-\u0e59\u17e0-\u17e9\u1040-\u1049\uff10-\uff19]/g, (d) => String(d.charCodeAt(0) - (d >= "\uFF10" ? 65296 : d < "\u0670" ? 1632 : d < "\u0700" ? 1776 : d < "\u0980" ? 2406 : d < "\u0A00" ? 2534 : d < "\u1000" ? 3664 : d < "\u1700" ? 4160 : 6112)));
function valuesIn(raw) {
  const out = [];
  const s = asciiDigits(raw);
  for (const m of s.matchAll(/(\d[\d.,\u00a0\u202f']*\d|\d)\s?([\p{L}]+)?/gu)) {
    const n = m[1];
    const set = new Set([+n.replace(/[^\d]/g, ""), +n.replace(/[,'\u00a0\u202f]/g, ""), +n.replace(/[.\u00a0\u202f']/g, "").replace(",", ".")].filter((x) => Number.isFinite(x)));
    const word = m[2] ?? "";
    const u = UNIT[word.toLowerCase()] ?? UNIT[word[0] ?? ""];
    out.push({ shown: m[1] + (u && UNIT[word.toLowerCase()] ? ` ${word}` : ""), values: u ? [...set, ...[...set].map((x) => x * u)] : [...set] });
  }
  return out;
}
var near = (a, b2) => a === b2 || Math.abs(a) >= 100 && Math.abs(a - b2) <= Math.abs(b2) * 6e-3;
function strangeNumbers(text, reports2, dates) {
  const known = valuesIn(reports2).flatMap((x) => x.values);
  const w = reports2.toLowerCase();
  SMALL.forEach((name, i) => {
    if (new RegExp(`\\b${name}\\b`).test(w)) known.push(i);
  });
  for (const [name, v] of Object.entries(TENS)) if (new RegExp(`\\b${name}`).test(w)) known.push(v);
  for (const t of dates) for (let d = -4; d <= 4; d++) {
    const x = new Date(t + d * 864e5);
    known.push(x.getUTCDate(), x.getUTCFullYear());
  }
  const bad = [];
  for (const { shown, values } of valuesIn(text)) {
    if (values.every((v) => v < 4)) continue;
    const big = values.filter((v) => v >= 1e3);
    const test = / /.test(shown) && big.length ? big : values;
    if (!test.some((v) => known.some((k) => near(v, k)))) bad.push(shown);
  }
  return [...new Set(bad)];
}
var plainWords = (s) => s.toLowerCase().normalize("NFKC").replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
function copied(text, reports2, n = 9) {
  const seen = /* @__PURE__ */ new Set();
  for (const r of reports2) {
    const w2 = plainWords(r);
    for (let i = 0; i + n <= w2.length; i++) seen.add(w2.slice(i, i + n).join(" "));
  }
  const w = plainWords(text);
  for (let i = 0; i + n <= w.length; i++) {
    const run = w.slice(i, i + n).join(" ");
    if (seen.has(run)) return run;
  }
  return void 0;
}

// newsroom/src/pen.ts
var SYSTEM = `You write for a news app. People in every country read it, and many of them are still learning English. So you use short sentences and everyday words.

You get reports about one event from several papers. Tell this news in your own words.

headline: what happened, in 5 to 11 words, in the present tense, without a full stop. Only the first word and names begin with a capital letter. No question and no colon.
summary: 2 to 4 short sentences, 30 to 60 words together. First say who did what, and where. Then the most important numbers, the reason, and what comes next, if the reports give them.

Rules
1. Every sentence must stand in the reports. What they do not say, you leave out. Add nothing that you know or guess.
2. Names, numbers and places stay exactly as they are. "At least 65" stays "at least 65".
3. Name a day only when a report says that this very thing happened on that day. The day behind the name of a paper is only the day of its report.
4. Use other words than the reports. Never take more than five words in a row from them, except names.
5. When only one side says something, say who says it, for example "Cuba says" or "according to the police".
6. No opinion, no feelings and no general remarks. Do not speak of the reports or the papers.`;
var SCHEMA = { type: "object", properties: { headline: { type: "string", maxLength: 110 }, summary: { type: "string", maxLength: 520 } }, required: ["headline", "summary"], additionalProperties: false };
var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var dayOf = (t) => {
  const d = new Date(t);
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
var ask = (j) => `Today is ${dayOf(j.at)}.

${j.reports.map((r, i) => `[${i + 1}] ${r.outlet}${r.country ? ` (${countryName(r.country)})` : ""}, ${DAYS[new Date(r.on).getUTCDay()]}: ${r.title}${r.text ? `
${r.text}` : ""}`).join("\n\n")}

Now write the headline and the summary in your own words.`;
async function write(server, j, more = []) {
  const res = await fetch(`${server}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(24e4),
    body: JSON.stringify({
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: ask(j) }, ...more],
      temperature: more.length ? 0.6 : 0.2,
      top_p: 0.9,
      max_tokens: 330,
      cache_prompt: true,
      chat_template_kwargs: { enable_thinking: false },
      response_format: { type: "json_schema", json_schema: { name: "story", strict: true, schema: SCHEMA } }
    })
  });
  if (!res.ok) throw new Error(`The model answers ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const a = await res.json(), t = a.timings;
  const w = JSON.parse(a.choices[0].message.content);
  return { headline: tidy(w.headline).replace(/[.\s]+$/, ""), summary: tidy(w.summary), ...t ? { speed: { read: t.prompt_n, readSpeed: t.prompt_per_second, wrote: t.predicted_n, writeSpeed: t.predicted_per_second } } : {} };
}
var fold2 = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
var USUAL = new Set([...DAYS, ...MONTHS, "I", "God", "Internet", "English", ..."The A An It He She They We In On At By For From After Before But And Or As With This That These Those There Their His Her Its Some Many Most More Several Both All Every Each No Not Only Now Then When While If Since Under Over During About Around Between Against Until Also However Meanwhile Officials Police People Experts Scientists Researchers Leaders Workers".split(" ")].map(fold2));
var ALSO = [[/\b(?:US|U\.S\.|USA|America\w*|United States)\b/, "US United States America American Americans"], [/\b(?:UK|U\.K\.|Britain|British|United Kingdom|England)\b/, "UK United Kingdom Britain British"], [/\b(?:EU|European Union)\b/, "EU European Union"], [/\b(?:UN|U\.N\.|United Nations)\b/, "UN United Nations"], [/\b(?:UAE|Emirat\w*)\b/, "UAE United Arab Emirates"], [/\b(?:DRC|DR Congo)\b/, "Democratic Republic of Congo"]];
function strangeNames(text, given) {
  const all = fold2(`${given} ${ALSO.filter(([re]) => re.test(given)).map(([, x]) => x).join(" ")}`), words = new Set(all.match(/[\p{L}\p{N}]+/gu) ?? []), lands = Object.keys(COUNTRIES).map((c2) => fold2(countryName(c2)));
  const known = (w) => {
    const x = fold2(w);
    if (words.has(x) || USUAL.has(x) || x.length < 2) return true;
    const stem2 = x.slice(0, Math.max(4, x.length - 3));
    return x.length > 4 && [...words].some((y) => y.startsWith(stem2) || y.length > 3 && x.startsWith(y.slice(0, Math.max(4, y.length - 1))));
  };
  const bad = /* @__PURE__ */ new Set();
  for (const s of sentences(text)) for (const m of s.matchAll(new RegExp("\\p{Lu}[\\p{L}\\p{N}\u2019'-]*", "gu"))) {
    const parts = m[0].split(/[’'-]/).filter((x) => x.length > 1);
    if (m.index === 0 && !lands.includes(fold2(m[0]))) continue;
    if (parts.some((p) => !known(p))) bad.add(m[0]);
  }
  return [...bad];
}
function judge(w, j) {
  const texts = j.reports.flatMap((r) => [r.title, r.text]).filter(Boolean), all = `${texts.join("\n")}
${[.../* @__PURE__ */ new Set([...j.countries, ...j.reports.map((r) => r.country)])].filter(Boolean).map(countryName).join(" ")}`, out = [], n = wordCount(w.summary), h = wordCount(w.headline);
  if (h < 4 || h > 14 || w.headline.length > 100) out.push(`The headline has ${h} words. It needs 5 to 11.`);
  if (/[?:]/.test(w.headline)) out.push("The headline has a question mark or a colon.");
  if (n < 24) out.push(`The summary has ${n} words. It needs 40 to 70.`);
  if (n > 92) out.push(`The summary has ${n} words. Cut it to 70.`);
  const numbers2 = strangeNumbers(`${w.headline}. ${w.summary}`, all, [j.at]);
  if (numbers2.length) out.push(`These numbers stand in no report: ${numbers2.join(", ")}.`);
  const names = strangeNames(`${w.headline}. ${w.summary}`, all);
  if (names.length) out.push(`These names stand in no report: ${names.join(", ")}.`);
  const taken = copied(w.summary, texts, 8) ?? copied(w.headline, texts, 7);
  if (taken) out.push(`This is copied from a report: "${taken}". Say it in other words.`);
  if (/\b(?:the (?:reports?|articles?|papers?|outlets?|sources?) (?:says?|states?|mentions?|describes?)|according to (?:the )?(?:reports?|articles?|papers?|outlets?|sources)|this (?:news|article|report|event) )/i.test(w.summary)) out.push("The summary speaks of the reports.");
  return out;
}
function jobsFor(e, at) {
  return [...e.stories, ...e.good ?? [], ...e.lands ?? []].flatMap((s) => {
    const docs = reports.get(s.id) ?? [], lead = docs.find((d) => d.url === s.sources[0]?.url) ?? docs[0];
    if (!lead) return [];
    const own = new Set(tokens(`${lead.title} ${lead.summary}`)), seen = /* @__PURE__ */ new Set([lead.outlet]), text = (x) => shorten(tidyText(x), 80);
    const near2 = (d) => [...new Set(tokens(`${d.title} ${d.summary}`))].filter((w) => own.has(w)).length;
    const more = docs.filter((d) => d !== lead).map((d) => ({ d, n: near2(d) + Math.min(60, wordCount(d.summary)) / 12 })).filter((x) => x.n >= 4).sort((a, b2) => b2.n - a.n).map((x) => x.d).filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 4);
    return [{ id: s.id, at, headline: s.headline, summary: s.summary, countries: s.countries, reports: [lead, ...more].map((d) => ({ outlet: d.outlet, country: d.country, title: tidyText(d.title), text: text(d.summary), on: d.published })) }];
  });
}
async function tryIt(server, from, many2, out) {
  const all = JSON.parse(readFileSync(from, "utf8")), main = all.slice(0, 90), step = (l, n) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n);
  const list = [...main.slice(0, Math.ceil(many2 * 0.5)), ...step(main.slice(Math.ceil(many2 * 0.5)), Math.ceil(many2 * 0.25)), ...step(all.slice(90), Math.floor(many2 * 0.25))];
  let fine = 0, second = 0;
  const speeds = [], began = Date.now(), made = [];
  for (const j of list) {
    console.log(`
### ${j.reports.length} reports, ${wordCount(ask(j))} words`);
    for (const r of j.reports) console.log(`  [${r.outlet}, ${DAYS[new Date(r.on).getUTCDay()]}] ${r.title} | ${r.text}`);
    try {
      let w = await write(server, j), bad = judge(w, j);
      if (w.speed) speeds.push(w.speed);
      console.log(`  OURS  | ${w.headline} | ${w.summary}${bad.length ? `
  WRONG | ${bad.join(" ")}` : ""}`);
      if (bad.length) {
        w = await write(server, j, [{ role: "assistant", content: JSON.stringify({ headline: w.headline, summary: w.summary }) }, { role: "user", content: `${bad.join(" ")} Write both again and keep all rules.` }]);
        if (w.speed) speeds.push(w.speed);
        bad = judge(w, j);
        second++;
        console.log(`  AGAIN | ${w.headline} | ${w.summary}${bad.length ? `
  WRONG | ${bad.join(" ")}` : ""}`);
      }
      if (!bad.length) {
        fine++;
        made.push({ reports: j.reports, headline: w.headline, sentences: sentences(w.summary) });
      }
    } catch (x) {
      console.log(`  FAILED| ${x.message}`);
    }
  }
  const mid = (f) => (speeds.reduce((n, s) => n + f(s), 0) / Math.max(1, speeds.length)).toFixed(1);
  console.log(`
== ${fine} of ${list.length} texts may go out, ${second} needed a second try. ${((Date.now() - began) / 1e3 / Math.max(1, list.length)).toFixed(1)} seconds a story. Reads ${mid((s) => s.read)} tokens at ${mid((s) => s.readSpeed)} a second, writes ${mid((s) => s.wrote)} at ${mid((s) => s.writeSpeed)}`);
  if (out) writeFileSync(out, JSON.stringify(made));
}
if (process.argv[2] === "--try" && existsSync(process.argv[4] ?? "")) tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12), process.argv[6]).catch((e) => {
  console.error(`::error::${e.message}`);
  process.exit(1);
});
export {
  ask,
  jobsFor,
  judge,
  strangeNames,
  write
};
