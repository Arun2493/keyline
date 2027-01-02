// newsroom/src/pen.ts
import { existsSync as existsSync2, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import { join as join2 } from "node:path";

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
  const own3 = sure || AT_HOME.test(`${title} ${body}`) && !WORLDWIDE.has(paper ?? "");
  return found.length || !paper || LARGE.has(paper) && !own3 || !COUNTRIES[paper] || !HOME.test(`${title} ${body}`) ? found : [paper];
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
attrition = Wearing an enemy down slowly, loss by loss, until it cannot go on.
belligerent|belligerents = Taking part in a war, or eager for a fight.
brinkmanship = Pushing a conflict to the edge of disaster so that the other side gives in.
casus belli = An event that a country uses as its reason to go to war.
cessation = The ending or pausing of something, such as fighting.
clemency = Mercy from a leader or a court, such as a shorter sentence.
commute|commutes|commuted = To make a court's punishment milder.
condemnation = Very strong public criticism.
contagion = The spread of a disease, or of trouble from one market to the next.
decapitation strike = An attack meant to kill the leaders of an enemy.
de-escalation|de-escalate = Steps that make a conflict less tense.
demarcation = Fixing where a border runs.
denuclearization|denuclearisation = Giving up nuclear weapons.
d\xE9tente = A time when tension between rivals eases.
devaluation|devalue|devalued = Lowering the worth of a currency against others.
disinformation = False news that is spread on purpose.
dissident|dissidents = A person who openly opposes the rulers of a country.
embargo = An official ban on trade with a country.
emissary|emissaries = A person sent with a message or for talks.
enrichment = Making uranium stronger, for power plants or for weapons.
escalation|escalate|escalated|escalates = A conflict growing more serious, step by step.
expropriation|expropriate|expropriated = A state taking private property, often without fair payment.
extrajudicial = Done without a court or outside the law.
fiscal = About a government's taxes and spending.
flagrant = Done openly and without shame, although it is clearly wrong.
gerrymandering = Drawing voting districts so that one party gains.
hawkish = Favouring force, or higher interest rates.
dovish = Favouring talks, or lower interest rates.
hegemony = The power of one country over all the others.
impunity = Doing wrong without being punished.
incumbent|incumbents = The person who holds an office now.
injunction = A court order to do something or to stop it.
insolvency|insolvent = Being unable to pay what one owes.
irredentism = The wish to take back land that once belonged to a country.
jurisdiction = The area or the matters over which a court has power.
litigation = Taking a dispute to court.
mandate = The right to act that voters or the UN have given.
moratorium = An official pause in an activity.
munition|munitions = Bombs, shells and bullets.
nationalisation|nationalization|nationalise|nationalize = A state taking over a private company.
obstruction = Blocking the work of police, a court or a parliament.
ordnance = Weapons and ammunition, above all large ones.
partisan = Strongly for one party, and often unfair to the other.
plenary = A meeting that all members attend.
precedent = An earlier case that guides later decisions.
pre-emptive|preemptive = Done first, to stop an attack that is expected.
proliferation = The fast spread of something, such as nuclear weapons.
protectionism|protectionist = Shielding a country's own firms from foreign rivals.
protectorate = A land that a stronger country defends and partly controls.
provocation = An act meant to make somebody react in anger.
proxy|proxies = Somebody who fights or acts for another.
quorum = The number of members who must be present for a vote to count.
rapprochement = Two rivals growing friendly again.
ratify|ratified|ratification = To approve a treaty officially, so that it counts.
reparations = Money paid for harm done, often after a war.
reprisal|reprisals = An act of revenge for an attack.
retaliation|retaliate|retaliated|retaliates|retaliatory = Hitting back after an attack.
repatriation|repatriate|repatriated = Sending people or things back to their own country.
secession|secede = Leaving a country to form a new one.
sectarian = Between religious groups.
sedition|seditious = Calling on people to rise against their government.
stagflation = High prices and a weak economy at the same time.
stalemate = A point at which neither side can win or move.
subpoena|subpoenaed = A court order to appear or to hand over papers.
succession = Who takes over after a leader.
supermajority = Much more than half of the votes, often two thirds.
tenuous = Weak, and easily broken.
theocracy = A state that is ruled by religious leaders.
ultimatum = A last demand, with a threat if it is refused.
unilateral|unilaterally = Done by one side without asking the others.
bilateral = Between two countries.
multilateral = Between many countries.
volatility|volatile = Changing quickly and hard to predict.
whistleblower|whistleblowers = A person who reveals wrongdoing where they work.
austerity = Hard cuts in government spending.
liquidity = How easily something can be turned into cash.
arbitrage = Earning from different prices for the same thing in two markets.
tranche = One part of a larger sum of money.
prognosis = How doctors expect an illness to go on.
pathogen|pathogens = A germ that causes disease.
comorbidity|comorbidities = Another illness that a patient has at the same time.
zoonotic = Passing from animals to people.
genome = All the genes of a living thing.
seismic = About earthquakes, or as powerful as one.
aquifer|aquifers = Rock under the ground that holds water.
anthropogenic = Caused by people.
supernova = The huge explosion of a dying star.
posthumous|posthumously = Given or published after a person's death.
blockade = Using force to stop goods or people from getting in or out.
insurgency|insurgents|insurgent = Armed groups fighting their own government.
militia|militias|paramilitary = An armed group that is not the regular army.
coup = When a group, often the army, seizes power by force.
junta = A government run by army officers.
sovereignty = A country's right to run its own affairs.
annexation|annex|annexed = Taking another country's land and calling it your own.
veto|vetoed = The power to stop a decision, even if everyone else agrees.
Security Council = The 15-country UN group that decides on war and peace. Five members can veto.
General Assembly = The UN meeting where all 193 member countries have one vote each.
secretary-general = The person who leads an organisation such as the UN.
referendum = A vote where the public answers one question directly.
impeachment|impeach|impeached = The formal process of charging a leader with wrongdoing.
snap election = An election called earlier than planned.
run-off|runoff = A second vote between the top two candidates.
caretaker|interim = Someone who does a job for a short time until a permanent person is chosen.
midterms|midterm = US elections held halfway through a president's four years.
filibuster = Talking or stalling to stop a vote in the US Senate.
executive order = An instruction from the US president that does not need a vote.
extradition|extradite|extradited = Sending a suspect to another country to face trial.
asylum = Protection given to someone who is not safe in their own country.
displaced|internally displaced = Forced to leave home, but still in the same country.
humanitarian = About keeping people alive and safe: food, water, shelter, medicine.
famine = So little food that many people starve. Experts declare it using set limits.
genocide = Trying to destroy a whole people. It is a crime under international law.
International Criminal Court|ICC = The court in The Hague that tries people for war crimes.
International Cricket Council|ICC = The body that runs cricket in the world.
BRICS = A club of big emerging economies, including Brazil, Russia, India, China and South Africa.
G20 = The 19 biggest economies plus the EU and African Union, who meet every year.
G7 = Seven rich democracies that meet to agree on world issues.
IMF|International Monetary Fund = A world lender that helps countries that run out of money.
OPEC = Oil-selling countries that agree how much to pump.
Federal Reserve|the Fed = The central bank of the United States.
recession = When an economy shrinks for months and jobs get harder to find.
GDP|gross domestic product = The value of everything a country makes and sells in a year.
bond|bonds = A loan you give to a government or company, which pays you interest.
yield|yields = What a bond pays you each year, as a share of its price.
deficit = Spending more than you earn.
stimulus = Extra government spending or tax cuts to get an economy moving.
subsidy|subsidies = Government money that keeps a price low or helps an industry.
IPO|initial public offering = The first time a company sells its shares to the public.
antitrust = Rules that stop one company from controlling a whole market.
Brent crude|Brent = The oil price that most of the world uses as its guide.
commodity|commodities = Raw goods that are traded in bulk, such as oil, wheat or coffee.
export controls|export control = Rules on what may be sold to other countries, often for security.
blockchain = A shared digital record that is very hard to change later.
stablecoin|stablecoins = Digital money built to keep a steady value, usually one US dollar.
semiconductor|semiconductors = The material and tiny chips that run phones, cars and computers.
ransomware = Software that locks your files until you pay.
spyware = Software that secretly watches what you do on a device.
zero-day = A software hole that attackers find before the maker can fix it.
quantum computer|quantum computing = A new kind of computer that uses the odd rules of tiny particles.
clinical trial|clinical trials = A careful test of a medicine on volunteers.
antibiotic resistance|antimicrobial resistance = When germs stop responding to the medicines meant to kill them.
net zero = Adding no more warming gas to the air than you take out.
deforestation = Clearing forest, usually for farms, timber or mines.
biodiversity = The variety of plants and animals in a place.
El Ni\xF1o = A warm phase in the Pacific that shifts weather around the world.
COP31|COP32|COP30 = The yearly UN meeting where countries agree on climate action.
exoplanet|exoplanets = A planet that circles a star other than our sun.
nebula = A giant cloud of gas and dust in space where stars can form.
dark matter = Something in space we cannot see but whose pull we can measure.
Strait of Hormuz = The narrow sea lane by Iran that much of the world's oil passes through.
Houthis|Houthi = An armed group that controls much of northern Yemen.
Hezbollah = An armed group and political party in Lebanon, backed by Iran.
Kremlin = The Russian government, named after its fortress in Moscow.
Pentagon = The US defence department, named after its five-sided building.
ballistic missile|ballistic missiles = A rocket that flies high and falls onto its target.
cruise missile|cruise missiles = A missile that flies low and steers itself to a target.
hypersonic = Faster than five times the speed of sound.
lithium = A light metal used in the batteries of phones and electric cars.
rare earths|rare earth = Metals needed for magnets, phones and motors. China mines most of them.
indictment|indicted = A formal charge that someone must answer in court.
plebiscite = A direct public vote on one question.
prorogue|prorogued = To end a parliament session without an election.
crore = Ten million, used in India and nearby countries.
lakh = One hundred thousand, used in India and nearby countries.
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
  const calm2 = calmStart(t);
  return new RegExp("^\\p{Ll}\\p{Lu}", "u").test(calm2) ? calm2 : calm2.charAt(0).toUpperCase() + calm2.slice(1);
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
  const cover = new Set(tokens(shown)), again2 = saidBy(shown, lead.title), here = placesIn(lead.title, lead.summary.slice(0, 300));
  for (const d of [...docs].sort((a, b2) => a.depth - b2.depth)) for (const x of sentences(withStops(noPlace(d.summary)))) {
    const s = untied(unlabelled(noPlace(x).trim().replace(SIGNPOST, ""))), key = s.toLowerCase();
    if (!whole(s) || ofMine(s) || known.has(key) || again2(s) || otherCount(shown, s) || elsewhere(s, placesIn(d.title), here)) continue;
    known.add(key);
    all.push({ s, d });
  }
  const used = [];
  const fresh2 = (s) => used.every((u) => !sameThing(s, u));
  const take = (score, least, ok = () => true) => {
    let best, top = least - 1e-3;
    for (const x of all) {
      if (!ok(x.d) || !fresh2(x.s)) continue;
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
var NO_NEWS = /\bquiz$|^quiz\b|\b(?:take|try) (?:our|the|this) .{0,40}\bquiz\b|\btest your .{0,30}\bknowledge\b|\?.*\?|^(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}, (?:1\d|20)\d\d: |^we (?:must|should|need to|cannot|can(?:’|')?t)\b(?!.*(?:\bsa(?:ys?|id)\b| [–—-] |: ))|^(?:imagine|remember|beware|let(?:’|')?s|let us|don(?:’|')?t|do not) (?!.*(?:\bsa(?:ys?|id)\b|\b(?:warns?|tells?|urges?)\b| [–—-] |: ))|\bcannot pretend\b|\bpredictions? for (?:19|20)\d\d\b|\b(?:daily|weekly) (?:guide|planner|horoscope)\b|\bthe year that (?:might|could|was|will)\b|\b(?:legal|public|official|government|govt\.?) (?:(?:&|and) \w+ )?notices?\b|^(predictions? (for|of|about)\b|(?:(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|our|my|the|bold|big) ){1,3}(?:\w+ ){0,2}predictions\b|what (?:to expect|will happen|lies ahead) (?:in|for) 20\d\d\b|how (much|many|to|do|does|can|should|i)\b|why (you|your|i)\b|what (to|you)\b|where to\b|when is\b|here(’|')?s (how|what|why)\b|the best\b(?!-known)|best \d|top \d+|(the )?\d+ ([a-z-]+ ){0,2}(things|ways|reasons|tips|best|takeaways|facts|questions|photos|pictures|quotes|predictions|moments|stories|lessons|trends|charts|books|films|movies|songs|albums|players|resolutions|challenges|habits|mistakes|signs|ideas|gadgets|products|celebrities)\b|today in\b|[\p{L} ]{3,40} \d{1,2} (january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d\b|(person|man|woman|player|team|word|book|film|song|photo) of the year\b|flight watcher|(watch|live|video|photos?|pictures?|gallery|quiz|podcast|opinion|editorial|comment|commentary|analysis|column|review|interview|letters?( to the editor)?|obituar(y|ies)|sponsored|(the )?20\d\d|advertorial|press release|notice|classifieds?)( live)?\s?[:|–-]|(morning|evening|daily|weekly|nightly) (briefing|digest|brief|guide|update|bulletin|wrap|roundup)|news (in brief|bulletin|wrap|summary)|today(’|')?s (headlines|papers?|front pages?|weather|horoscope)|front page|weather (forecast|report|today)|(public|tender|death|funeral) notice|invitation (to|for) (bid|tender)|request for (proposals?|quotation|tender)|vacanc(y|ies)|job (vacancy|opening)|happy new year|.{2,30} wishes (everyone|you|all|its|our)\b|.{2,60} wish(es)? .{2,60} (happy|merry|prosperous|blessed) (new|christmas|20\d\d)\b|the (most|biggest|best|worst|top) .{3,60} (of|for|in) (20\d\d|the year)[.!]?$|20\d\d was (a|the) year\b|merry christmas|new year(’|')?s? (message|greetings?|resolutions?)|if (you|i|we)\b|i('m| am| was|(’|')ve)\b|dear\b)|\b(crossword|sudoku|horoscopes?|player ratings?|(lottery|lotto|ez2|swertres|powerball|mega millions|euromillions|jackpot) (results?|numbers|draw)|winning numbers|exchange rates? (today|for)|gold rates? (today|in)|live (updates?|blog)|in (pictures|photos)|photo gallery|(year|week|20\d\d) in (review|pictures|photos)|a round-?up of|(?:the )?sky (?:today|tonight|this week)|(?:planets|stars) and night sky|night[- ]sky guide|apod|\d+ most[- ](?:read|viewed|watched|popular|shared)|feel-good moments of 20\d\d|news digest|what to expect|stock markets? predictions?|forecast by experts|top \d+ (?:[\p{L}-]+ ){0,2}(?:stories|moments|photos|images)|(?:quirkiest|weirdest|strangest|biggest|best|top) (?:[\p{L}-]+ ){0,3}stories (?:from|of|in)|(?:and|plus|in) other news|other (?:[\p{L}'’-]+ ){0,3}(?:news|headlines)(?=\.?$)|(?:and|plus|&) more(?: (?:top )?(?:headlines|stories|news))?(?=\.?$)|round[- ]trip (from|for|fares?)|resolution for\b|front pages?|(launches|introducing) .{0,30}(rewind|podcast|newsletter)|things to do|recipes?|gift guide|(new year(’|')?s?|your) resolutions)\b|\b(stocks? to (buy|own|sell|watch)|(buy|sell) (these|this) stocks?|should you buy|is it time to buy|price target|dividend stocks?|(best|top) .{0,30}\b(stocks|etfs|credit cards|savings accounts|mattress(es)?|vpns?|deals|gifts)|promo codes?|coupons?|gift guide|black friday|cyber monday|prime day)\b|\((many|all|some) [a-z]+\)/iu;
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
  const tell2 = new Map(c2.docs.map((d) => {
    const t = new Set(tokens(sentences(tidyText(d.summary)).slice(0, 2).join(" ")));
    return [d, [...t].reduce((n, x) => n + (c2.weights.get(x) ?? 0), 0) / Math.sqrt(Math.max(8, t.size))];
  }));
  const told1 = Math.max(...tell2.values()) || 1;
  const quality = (d) => Math.min(wordCount(d.summary), 45) / 45 + (d.picture ? 0.35 : 0) + (1 - d.depth) * 0.3 + (c2.docs.length > 2 ? 0.7 * core.get(d) / most + 0.6 * tell2.get(d) / told1 : 0) - (/^[^,.]{4,90}, (?:who|which|whose|where|seen|pictured)\b[^,.]*\.?$/.test(tidyText(d.summary).trim()) ? 0.8 : 0) - (oneSided(d.summary) ? 0.6 : 0) - (isOver(d, c2.docs) ? 0.7 : 0) - (isLow(d, c2.docs) ? 0.5 : 0) - (used.get(d.outlet) ?? 0) * 0.25 - (/(…|\.\.\.)["”’)]?$/.test(d.summary) ? 0.3 : 0) - (NO_NEWS.test(d.title) ? 0.9 : TALKS.test(d.title) ? 0.45 : SPEECH.test(d.title) ? 0.6 : CITES.test(d.title) ? 0.5 : QUOTES.test(d.title) ? 0.4 : 0);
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
  const own3 = placesIn(lead.title, summary), told2 = docs.slice(0, 5).map((d) => ({ title: d.title, at: placesIn(d.title) }));
  const titles = told2.filter((x, i) => !x.at.length || !i || x.at.some((iso) => own3.includes(iso) || told2.some((y, k) => k !== i && y.at.includes(iso)))).map((x) => x.title);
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

// newsroom/src/agrees.ts
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

// newsroom/src/settings.ts
import { readFileSync } from "node:fs";

// site.json
var site_default = {
  publisher: "Keyline Studio",
  site: "https://arun2493.github.io/keyline",
  screenOff: true
};

// src/config.ts
var APP_NAME = "Keyline";
var PUBLISHER_NAME = site_default.publisher;
var SITE_URL = site_default.site.replace(/\/+$/, "");
var EDITION_URL = process.env.EXPO_PUBLIC_EDITION_URL ?? (/YOURNAME/i.test(SITE_URL) ? "" : `${SITE_URL}/edition.json`);
var SCREEN_OFF = site_default.screenOff === true;
var PREVIEW = process.env.EXPO_PUBLIC_PREVIEW === "1";

// newsroom/src/settings.ts
var own = (() => {
  try {
    return JSON.parse(readFileSync("settings.json", "utf8"));
  } catch {
    return {};
  }
})();
var env = process.env;
var num = (v, or) => v && Number.isFinite(+v) ? +v : or;
var settings = {
  app: APP_NAME,
  publisher: env.PUBLISHER_NAME || PUBLISHER_NAME,
  email: env.SUPPORT_EMAIL || own.supportEmail || "",
  site: (env.SITE_URL || SITE_URL).replace(/\/+$/, ""),
  /** Which Claude model writes the stories. */
  model: env.WRITER_MODEL || "claude-haiku-5-5",
  /** Writing stops for the day when it has cost this much, and starts again the next day. */
  dailyUsd: num(env.DAILY_BUDGET_USD, env.CLAUDE_MODE === "full" ? 1 : 0.25),
  /** Claude does everything: it chooses, combines reports and writes the editorials too. Without this it only retells the stories, which costs much less. */
  fullClaude: env.CLAUDE_MODE === "full",
  stories: num(env.STORIES, 84),
  /** Films, series, music and games, on top of the news. */
  entertainment: num(env.ENTERTAINMENT, 14),
  /** At least this many stories from every part of the world. */
  perRegion: num(env.STORIES_PER_REGION, 8),
  /** Editorials and magazine pieces together. */
  opinions: num(env.OPINIONS, 90),
  facts: num(env.FACT_CHECKS, 12),
  /** Posts from X are paid by the piece, so this is off until you add a key, and small by default. */
  xToken: env.X_BEARER_TOKEN || "",
  xStoriesADay: num(env.X_STORIES_A_DAY, 4),
  hasWriter: !!env.ANTHROPIC_API_KEY,
  /** Where the small free writer answers, when it runs on this computer. See pen.ts. */
  writer: (env.PEN_URL || "").replace(/\/+$/, ""),
  /** How long it may write. */
  penMinutes: num(env.PEN_MINUTES, 40),
  /** Only in a trial run: writes the data into the log. */
  show: env.SHOW_DATA === "true",
  sources: env.SOURCES_FILE || "newsroom/sources.json",
  corrections: env.CORRECTIONS_FILE || "newsroom/corrections.json",
  out: env.SITE_DIR || "site",
  cache: env.CACHE_DIR || "newsroom/.cache",
  web: "newsroom/web",
  /** Where the small model lies that tells what a text is about. */
  meaning: env.MEANING_DIR || `${env.HOME}/keyline-meaning`,
  /** Where the small model lies that tells whether a text says what a sentence says. See agrees.ts. */
  agree: env.AGREE_DIR || `${env.HOME}/keyline-writer`,
  /** Storms, floods, fires and more from GDACS, NASA and USGS, for the page "Earth now". */
  earth: env.EARTH !== "off",
  /** A word, a fact and the history of the day. */
  daily: env.DAILY_CARD !== "off",
  /** The news sites of single towns, for "Near you". */
  local: env.LOCAL_SITES !== "off",
  wikipedia: env.WIKIPEDIA_API || "https://en.wikipedia.org/w/api.php",
  commons: env.COMMONS_API || "https://commons.wikimedia.org/w/api.php",
  /** Milliseconds between two questions to Wikimedia. */
  wikiGap: num(env.WIKI_GAP, 140),
  xApi: env.X_API || "https://api.x.com/2",
  now: () => num(env.NEWSROOM_NOW, Date.now())
};

// newsroom/src/agrees.ts
async function openChecker(log) {
  if (!existsSync(join(settings.agree, "model.onnx")) || !existsSync(join(settings.agree, "tokenizer.json"))) return void 0;
  let p, said = "";
  try {
    p = spawn("python3", ["newsroom/meaning/agrees.py", settings.agree], { stdio: ["pipe", "pipe", "pipe"] });
    const own3 = p, waits = [];
    let over = false;
    const end = (why) => {
      over = true;
      for (const w of waits.splice(0)) w.no(new Error(why));
    };
    own3.stderr.on("data", (x) => {
      said = (said + x).slice(-600);
    });
    own3.stdin.on("error", () => end("it stopped"));
    own3.on("error", (e) => end(e.message));
    own3.on("close", (code) => end(said.trim().split("\n").pop() || `ended with ${code}`));
    createInterface({ input: own3.stdout }).on("line", (l) => waits.shift()?.ok(l));
    const next = (ms) => new Promise((ok, no) => {
      if (over) return no(new Error("it stopped"));
      const t = setTimeout(() => {
        no(new Error("no answer"));
        own3.kill("SIGKILL");
      }, ms);
      waits.push({ ok: (l) => {
        clearTimeout(t);
        ok(l);
      }, no: (e) => {
        clearTimeout(t);
        no(e);
      } });
    });
    await next(12e4);
    return {
      ask: async (news, list) => {
        if (!list.length) return [];
        const a = next(12e4);
        own3.stdin.write(`${JSON.stringify(list.map((s) => [news, s]))}
`);
        const out = JSON.parse(await a);
        if (out.length !== list.length || !out.every((x) => x >= 0 && x <= 1)) throw new Error("the checker gave a strange answer");
        return out;
      },
      stop: () => {
        own3.stdin.end();
        own3.kill();
      }
    };
  } catch (e) {
    p?.kill("SIGKILL");
    log(`The checker of our own words does not start: ${e.message}`);
    return void 0;
  }
}

// newsroom/src/case.json
var case_default = { small: "abaalmarinta abandon abandoned abandoning abandonment abandons abduct abducted abducting abduction abemaciclib abide abilities ability ablaze able aboard abolish abolished aborted abortion abound about above abroad abruptly absence absent absolute absolutely absorb absorbing abstentions abstract abstraction absurd abundance abundant abuse abused abuses abusing abusive ac academia academic academics accelerate accelerated accelerates accelerating acceleration accented accept acceptable acceptance accepted accepting accepts access accessed accessible accessing accession accessories accident accidental accidentally accidents acclaim acclaimed accolades accommodate accommodation accommodations accompanied accompanies accompanying accomplish accomplished accomplishment accomplishments accord accordance accorded according account accountability accountable accountant accounted accounting accounts accreditation accumulate accumulated accumulating accumulation accuracy accurate accurately accusations accuse accused accuses accusing accustomed ace achievable achieve achieved achievement achievements achievers achieving achy acknowledge acknowledged acknowledges acknowledging acoustic acquire acquired acquiring acquisition acquisitions acquittal acquitted acres across acted acting action action-packed actioner actions activate activated activates activation activations active actively activism activist activists activities activity activity' actor actor-director actors actress acts actual actually acute ad ada adapt adaptability adaptation adapted adapting add added addicting addiction addictive adding addition additional address addressed addresses addressing adds adequate adequately adhere adieu adios adjacent adjust adjusted adjusting adjustment adjustments adjuvant admin administered administration administrations administrative admire admirers admission admissions admit admits admitted admitting adolescents adopt adopted adopting adoption adoptions adopts adorable adored ads adult adulterated adulthood adults adults-only advance advanced advancement advancements advances advancing advantage advantages adventure adventures adventurous adversaries adverse adversities advertise advertised advertisement advertisements advertising advice advise advised adviser advisers advises advising advisories advisors advisory advocacy advocate advocated advocates advocating ae aerial aespa aesthetic aesthetics afar affair affect affected affecting affection affectionately affects affiliate affiliated affiliation affirm affirmed affirming afford affordability affordable afloat afoot afraid africanos after after-sales aftermath afternoon afternoons afterthought afterward afterwards ag again against age age-old age-related aged ageing agencies agenda agendas agent agentic agents ages aggravated aggression aggression' aggressive aggressively aggressor aging agitated ago agonists agony agree agreed agreeing agreement agreements agrees agri-food agricultural ah ahead aid aide aided aidee aides aim aimed aiming aims air airbag airborne aircraft aired airing airline airplane airplanes airports airs airspace airstrike airstrikes airwaves aisle akan akbar' al-ali al-alimi al-fityan al-numan al-quran al-shabab al-zaidi alarm alarmed alarming alarms album albums alcohol alcoholic alert alerted alerts algorithm algorithms alias aliases alienating alight align aligned aligning alignment aligns alii alike alive alive' all all' all-black all-inclusive all-new all-nighters all-out all-round all-time all-weather allegation allegations allege alleged allegedly alleges allegiance alleging alleviation alleys alliances allies allies' allocate allocated allocates allocation allotment allotted allow allowance allowances allowed allowing allows allure ally almonds almost alone along alongside aloud already also altar alter altercation altered alternative alternatives although altogether aluminum always am amabhungane amar amass amassed amazing ambassadors amber ambient ambition ambitions ambitious ambulances ambush amend amended amendments amenities amid amidst ammo ammonia ammunition amniga among amongst amount amounted amounts amphibious ample amplified amused an analog analyses analysing analysis analyst analysts analytics analyze analyzed analyzes analyzing ancaman ancestors ancestral ancestry anchor anchored ancient and anecdotes aneuploidy anew angels anger angers angles angry anguish animal animals animated animation anime animosity ankle annexation anniversaries anniversary announce announced announcement announcements announces announcing annoying annual annually annus anonymity anonymous another answer answered answering answers antara antelopes anthem anthems anti-air anti-aircraft anti-arab anti-communist anti-corruption anti-deforestation anti-drone anti-drug anti-gang anti-government anti-graft anti-israel anti-muslim anti-piracy anti-smuggling anti-social anti-us anti-vaccine anti-war antibiotic anticipate anticipated anticipating anticipation anticipatory anticriminality antics antideforestation antidote antihero antipathy antique antisemitic antisemitism antiviral anxieties anxiety anxious any anybody anymore anyone anything anyway anywhere apart apartment apartments apex apiece apocalypse apologies apologise apologised apologises apologize apologized apologizes apologizing apology app apparent apparently appeal appealed appealing appeals appear appearance appearances appeared appearing appears appendix appetite applaud applauded applause appliances applicable applicant applicants application applications applied applies apply applying appoint appointed appointees appointing appointment appointments appoints appreciate appreciated appreciated' appreciates appreciation apprehended apprenticeship apprised approach approached approaches approaching appropriate appropriately approval approvals approve approved approves approving approx approximately apps apt aquatic aquisition ar arbiter arbitrary archaeological archaeologist arches archipelago architect architectural architecture archive are area areas aren't arguably argue argued argues arguing argument arguments arid arise arises arising arm armies armoured arms around arraigned arrange arranged arrangement arrangements arranging arrest arrested arresting arrests arrival arrivals arrive arrived arrives arriving arrogance arsenic arson art art-filled arthritis article articles artifacts artificial artillery artisan artisanal artisans artist artiste artistes artistic artistry artists artwork artworks arty as ascent ash ashore aside ask asked asking asks asksingapore asleep aso aspect aspects asphalt asphyxiation aspirants aspiration aspirational aspirations aspired aspiring assailants assassinated assassination assault assaulting assaults assemble assembled assent assert asserted asserting assertions asserts assess assessed assesses assessing assessment assessments asset assets assign assigned assigning assist assistance assistant assistants assisting assists associate associates associations assume assumed assumes assumption assumptions assurance assurances assured assures assuring asteroid astonishing astounding astrologer astronaut astronauts astronomer astronomy asylum at at-home at-risk ate athlete athletes atmosphere atmospheres atmospheric atoll atom atoms atop atrocities attac attached attack attacked attacker attackers attacking attacks attainable attained attains attempt attempted attempting attempts attend attendance attendant attended attendees attending attends attention attitude attitude' attitudes attorney-general attorneys attract attracted attracting attraction attractions attractive attracts attributed attributes attribution au auction auctioned audience audiences audio audit audition auditors aunt aur aura austerity authentic authentication authenticity author authorised authorising authorities authorized authorizing authors autism autistic autobiography autoimmune automakers automated automatic automatically automation automobile automobiles automotive autonomous autonomy autos autotemcel autumn avail availability available avalanche avalanche-hit avalanche-prone avalanches avant-garde avatar avatars average averaged avert averted avid avoid avoidance avoided avoiding avoids await awaiting awaits awakens award award-winning awarded aware awareness away away' awe awful awkwardly axe axed axis ay ayaa ayam ba babies baboons baby bachelor back back' back-and-forth back-to-back backbone backchannel backdrop backed backers backfire background backing backlash backlog backlogs backroads backs backstage backtracks backup backups backward backwards backyard bacteria bacterial bad baddies badminton baffled bag bag-minding bagi bags baharu baht bail bailout baisas baked bakeries baking baklava balance balanced balances balancing balconies balcony bald bales ball ball-tampering ballad ballet ballistic balloon ballooned balloons ballot ballots ballroom balls balm bamboo ban band banditry bandits bandits' bands bane banging bangs bankers banking banknotes bankrupt bankruptcies bankruptcy banks banned banner banning bans bantuan baptism bar barbecues barbers bare barely bargain bargaining bargains barometer barrage barrages barred barrel barreled barrels barricades barrier barriers barring bars base baseball based baseless baseline basement bases basic basically basics basis basis' basketball bass bassist bat batch batches bath bathers bathing bathroom baths baton batter battered batteries battering batters battery batting battle battled battles battles' battling bauxite be beaches beachfront beachside beacon beam beams beans bear bearing bearings bears beat beaten beating beats beautiful beautifully beauty became because beckoning beckons become becomes becoming bed bedroom bedrooms bedtime bee beef beekeeping been beer bees beets before before' beforehand beg began begin beginning beginnings begins begun behalf behave behaving behavior behavioral behaviour beheaded beheadings behest behind behind-the-scenes being beings belief beliefs believe believed believes believing belligerent bells belong belonged belonging belongings belongs beloved below below-freezing bench benched benchmark benchmarking benchmarks beneath beneficial beneficiaries beneficiary benefit benefited benefiting benefits bent bereaved berkait berkata berth berths besar beset beside besides besieged bespoke best best-kept best-known best-performing best-selling bestiality bestsellers bet beta betray bets better betting between beverage bevy beyond bi bias biblical bicentennial bicycle bicycles bid bidder bidders bidding bids big big-budget big-screen bigger biggest biggest-ever bike bilateral bill billable billed billion billion-dollar billionaire billionaires billions bills bin binary binding binge binge-watch binoculars bins biodiversity biogas biographical biological biologist biology biomarkers biomass biomethane biopic biopunk biotechnology bipartisan bird birds birr birth birthday birthdays birthplace births biscuit biscuits bit bite-sized bites bits bitter bitterness bittersweet' bizarre black-and-white blacked blacklist blackmail blackout blackouts blame blamed blames blaming blanket blankets blast blasting blasts blatant blaze blazing bleaching bleeding blend blending blends blessed blessing blessings blight blinding blindly blink blistering blizzard blizzards bln bloc block blockade blockaded blockades blockbuster blockbusters blocked blocking blocks blocs blog blogger blood blood-based bloody bloom blooms blossom blossoms blow blown blowout blows blue-chip blueprint blunder blur blurred boarding boardroom boards boasted boasting boasts boat boat' boat-building boating boats boda bodies body bodycam bogong boil boil-water boiling bold boleh bolster bolstered bolstering bomb bombarded bombardment bombardments bombed bomber bombing bombings bombs bona bond bonded bonds bonfire bonfires bonus bonuses booed booing book booked bookended booking bookings bookmaker books bookstore bookstores boom booming boon boost boosted booster boosting boosts boots border borders boredom borehole boring born borrow borrowed borrowers borrowing boss bosses botanical botched both bother bothered bottle bottlenecks bottles bottom botulism bought bounce bounced bouncers bounces bouncing bound boundaries boundary bounds bourse bourses bout boutique bow bowel bowled bowler bowlers bowling bowls bows box-office boxed boxer boxes boycott boycotted boyfriend boys br bra brace braces bracing brain brainless brains brake brakes branch branches brand brand-new branded branding brands brass brave braving brawl brazen breach breached breaches breaching bread breadth break break' break-in break-ups breakdown breakdowns breakfast breakout breakouts breaks breakthrough breakthrough' breakthroughs breakup breast breath breathe breathing breathtaking breech breed breeding breeds breeze bribe bribery bribes bribing brick bricks bride bridges bridging brief briefed briefing briefings briefly bright brighter brightest brilliance brilliant bring bringing brings brink brisk broad broadband broadcast broadcaster broadcasters broadcasts broaden broader broadly broke broken broker brokerage brokered brokers bronze brooms bros brother brotherly brought browse browser bruising brunch brunt brush brushed brushing brushstroke brutal brutality bubble bubbles buck bucket bucks budget budget-friendly budget-priced budgets buds buffer buffs bugs build build-up builders building buildings buildout builds buildup built built-in bulk bulking bulky bullet bullets bullies bullish bullying bumper bumps bumpy bunch bundle bungalow bunkers buoyed burden burdens bureaucracy bureaucratic bureaucrats burgeoning burger burglary burial buried buries burly burn burned burning burnout burns burnt burqa-clad burst bursting bursts bus buses bushes busiest business businesses businesses' businessman businessmen businesspeople bust bustling busy busywork but butcher butchers butt butter butterflies buttons buy buy-bust buyback buyer buyers buying buys buzz buzzing buzzy by bypass bypassed b\xECnh cabins cable cadre cafes caf\xE9 caf\xE9s cage caged caiman cake cakes cal calculation calculations calendar calendars call called caller calling calls calm calmer calories came cameos camera cameraman cameras camp campaign campaigner campaigners campaigning campaigns campground camping camps campsite campus can can't can't-miss cancel canceled cancellation cancellations cancelled cancels cancer cancers candid candidate candidates candidly candle candles candy cane canister cannabis canned cannery cannibalism cannons cannot canopy cans canteen cantons canvas canvases cap capabilities capability capable capacities capacity capex capita capital capital' capitalisation capitalise capitalism capitalists capitals capped capping capsized capsule capsules captain captaincy caption captivated captivating captive captivity capture captured captures capturing capybaras car carbon card cardboard cardholders carding cardiovascular cards care career career-defining career-ready careers careful carefully caregiver caregiving carers cares caretaker cargo caring carmaker carmakers carnage carnivals carols carpet carriage carriageway carried carrier carries carry carrying cars cartels carton cartoon cartoonist cartoonists cartoons cartridge carve carved carving cascading case cases cash cashew cashless casinos cassava cassette cassettes cast castaway casting castration casts casual casualties casualty cat catalog catastrophe catastrophic catch catches catching catchy catechesis categorically categories categorized category catering cats cattle caucus caught cauldron cause caused causes causing caution cautioned cautioning cautions cautious cautiously caves caviar cavity cease cease-fire ceased ceasefire ceasefires cedi cedis ceiling ceilings celeb celeb-favorite celebrate celebrated celebrates celebrating celebration celebrations celebratory celebrities celebrity celebs celestial cell cellphone cellphones cells cement cemented cementing cemetery censor censure cent centered centerpiece centers centred centrepiece centres cents centuries centuries-old century ceramic ceremonies ceremony certain certainly certainty certificate certificates certification certified chain chains chair chaired chairing chairmanship chairmen chairs chairwoman chalet challenge challenged challenger challenges challenging chambers champagne champion championed championing champions chance chances chandeliers change change' changed changes changing channels chanting chants chaos chaos' chaotic chapter chapters char character characterised characterising characteristics characterized characters charge charged charges chargesheet chargesheets charging charismatic charitable charities charm charming charms chart charters charts chase chased chases chasing chassis chastening chat chatbot chats cheap cheaper cheapest cheating check checked checking checklist checks cheeky cheer cheered cheering cheese cheesy chef chefs chemical chemicals chemistry chemotherapy cheques cherished cherries cherry chest chestnuts chicken chickens chief chieftain child childbirth childcare childhood childhoods childminder children chill chilling chilly chimes chimpanzee chinensis chip chipmaker chipmaking chipotle chips chiseled chlorine-free chocolate chocolate-making chocolates choice choices choir chokepoint cholera choose chooses choosing chorale chord chores chose chosen christened chronic chronological chunks churches cider cigar cigarette cigarettes cinema cinemas cinematic circle circles circuits circular circulated circulating circulation circumcision circumstances circumstances' circus cited cites cities citing citizen citizens citizens' citizenship citizenship-by-investment citrus citywide civic civilian civilians civilians' civilization civilized claim claimants claimed claiming claims clamp clampdown clams clapped clarification clarified clarifies clarify clarifying clarity clash clashed clashes class classes classic classical classics classified classmates classroom classrooms clause clawing clay clean cleaner cleaners cleaning cleanse cleanser cleansing cleantech cleanup clear clearance cleared clearer clearest clearing clearly clears clemency clergy clever clich\xE9 clicked clicking clicks client clients climate climate-linked climate-related climate-resilient climb climbed climbing climbs clinch clinched clinging clinic clinical clinically clinician clinicians clinics clip clips clo cloak clock clocking clocks cloned close closed closed-door closely closer closes closest closets closing closure closures clot cloth clothed clothes clothing cloud cloud-based clouds clout club clubs clue clues cluster clusters clutch clutter co-accused co-author co-director co-founder co-heads co-host co-leader co-pilot co-produced co-star co-writer coach coached coaches coaching coal coal-fired coalition coalitions coastal coaster coastguard coastline coasts coat coating coats cobalt cobblestones cobras cobwebs cocaine cocktail cocktails cocoa coconut code codes coding coercion coercive coexist coexistence coffee coffin coffins cognitive coherence coherent coin coincide coincided coincidence coincides coinciding coins colder coldest collab collaborate collaboration collaborations collaborative collaborator collaborators collagen collapse collapsed collapses collapsing collateral colleague colleagues collect collected collectible collectibles collecting collection collections collective collectively collectors collects colleges collide collided collides colliding collision collisions colluded colluding collusion colobus colonel colonial colonialism colonies colonists colony color colorectal colorful colors colossal colossus colour colourful colours column columnist columnists com coma combat combat-related combatants combating combative combination combine combined combines combining combustion come comeback comedian comedians comedy comes comet comfort comfortable comfortably comforted comforting comfy comic comics coming commanded commander commander-in-chief commanders commanding commands commemorate commemorates commemorating commemoration commence commenced commencement commences commencing commendation commended comment commentary commentator commentators commented commenting comments commercial commercialisation commercialise commercially commissioned commissioners commissioning commissions commit commitment commitments commits committed committees committing commodities commodity common commonly commonplace communal commune communicate communicated communicating communication communism communist-led communist-ruled communities community community-based community-led commutations commute commuter commuters commuting compact companies companies' companion companions company comparable compare compared compares comparing comparison comparisons compassion compatriots compel compelled compelling compensate compensation compete competence competes competing competition competitions competitive competitiveness competitors compilation compiled complacency complain complained complaint complaints complement complementary complete completed completely completes completing completion complex complexity compliance complicate complicated complication complications complicity complimentary comply component components composed composer composition compositions composure compound compounding compounds comprehensive compressed compression comprise comprises comprising compromise compromised compromises compromising compulsory computational computer computers computing comrades con conceal concealing concede conceived concentrate concentrated concentrating concentration concentrations concept concepts concern concern' concerned concerned' concerning concerns concerns' concert concertgoers concerts concession concessions conclude concluded concludes concluding conclusion conclusions concrete condemn condemnation condemned condemning condemns condensate condition conditional conditioning conditions condolences condominium condoms conduct conducted conducting conductor conducts conference conferred confesses confession confessionals confidence confident confidential confidently configuration confine confined confinement confirm confirmation confirmed confirming confirms confiscate confiscated conflict conflict-hit conflicts confront confrontation confrontations confronted confronting confronts confused confusion congested congestion conglomerate congratulated congratulates congratulations congratulatory congregation congregations congressional congressman congressmen connect connected connecting connection connections connectivity connects connotation conquer conscience consciences consciousness consecutive consensus consent consents consequence consequences consequential consequently conservation conservative conservatives conservator conserve consider considerable considerably consideration considerations considered consideredreports considering considers consistency consistent consistently consists console consoles consolidate consolidated consolidating consolidation conspiracy conspiring constant constantly constellations constituents constitute constituted constitutes constitutional constraints construct constructed construction constructive constructors' consular consultancy consultant consultants consultation consultations consulted consume consumed consumer consumers consumers' consuming consumption contact contacted contacting contacts contagious contain contained containers containing containment contains contaminated contamination contemporary contempt contenders contending content contention contentious contents contest contestant contestants contested contesting contests context contextuality continent continental continentn continents contingency contingent continually continuation continue continued continues continuing continuity continuous contraband contract contracted contraction contractor contractors contracts contractual contradict contradicted contradicting contradiction contradictions contradicts contrast contrasting contravene contribute contributed contributing contribution contributions contributor contributors control controllable controlled controller controlling controls controversial controversies controversy convene convened convenes convenience convenient convening conventional converge convergence conversation conversational conversations conversion convert convertible converting converts convey conveyed convicted conviction convictions convince convinced convincing convoluted convoy convulsions cook cookbook cooked cookie cookies cooking cooks cookware cool cooled cooler coolest cooling cooling-off cooperate cooperation cooperatives coordinate coordinated coordination coordinator cop cope copied copies coping copious copper cops copy copying copyright coral cordoned core corn corner corners coroner corporate corporations corpses correct corrected correcting corrections correspondence correspondent correspondents corresponding corridors corroborated corrupt corruption corruption-related cortex cortical cosmic cosmos cost cost-cutting cost-of-living costing costly costs costume costumes cosy cottages cou couch cough could could've couldn't councillor councillors councils counsel counseling counselling count countdown countdowns counted counter counter-terrorism counterfeit counterfeiters countermeasures countermeasures' counteroffensive counterpart counterparts counterterrorism counties counting countless countries countries' country countryside counts coup couple couples coupling coupon coupons courage courier couriers course courses court-appointed court-ordered courtesy courting courts courtyard cousin cousins covenant cover coverage covered covering covers covert coveted cow cowards cowboy cowboys cows cows' coyote cozy crabs crack crackdown crackdowns cracked cracking cracks cradle craft crafted crafting crafts craftsmanship crash crashed crashes crashing cratered crates craving craze crazies' crazy cream creamy create created creates creatine creating creation creative creatives creativity creator creators creatures credential credentials credibility credible credit credited crediting creditors credits creeping creepy cremated cremation crept crested crew crews cricket cricketer cried cries crime crimes criminal criminalising criminally criminals crippled crippling crises crisis criteria critic critical critically criticised criticises criticising criticism criticisms criticize criticized criticizes criticizing critics critique crooner crop crops crore crores cross-borde cross-border cross-cultural cross-platform cross-strait crossed crosses crossing crossings crossover crossroads crossword crowd crowded crowds crowned crucial crude cruel cruelty cruise crumbled crumbling crush crushed crushing cry crying cryptic crypto cryptocurrencies cryptocurrency cryptographic cryptography crystal crystals cub cubic cubs cues cuisine cukai culinary culls culminated culprit cult cultivate cultivating cultivation cultural culturally culture culture' cultures cume cumulative cups curated curb curbing curbs cures curiosity curious currencies currency current currently curricula curriculum curse curtains curvature curve curved custody custom customary customer customers customers' cut cute cuts cutting cutting-edge cyber cyber-attack cyber-attacks cyber-security cyberattack cyberattacks cybercrime cybercriminals cybersecurity cycle cycles cycling cyclists d'affaires d'ivoire d'or d'urgell d'\xE9tat da dad dadah dagaalka daily dairy dalam damage damage' damaged damages damaging dames damns dampen dampening dance dancehall dancers dances dancing danger dangerous dangerous' dangerously dangers danh dare dared dares daring daripada dark darken darkened darkest darkness dashed data datacentres datasets date dated dates datetime dating daughter daughter-in-law daughters daunting dawned dawns day-to-day daycare daylight days days' daytime dazzle dazzled dazzling de de-escalate de-escalation dead deadliest deadline deadlines deadlock deadly deaf deal dealer dealers dealing dealings dealmaker deals dealt dean dear dearly dearth death death' deaths debate debated debates debauchery debit debris debt debts debunked debut debuted debuts decade decade-long decadent decades decades-long decades-old decarbonisation decay deceased deceive deceived decent deception decide decided decider decides deciding decision decision-making decisions decisive decisively deck decks declaration declarations declare declared declares declaring decline declined declines declining decode decoded decommissioned decor decorated decorating decoration decorations decorative decoupage decoy decrease decreased decree decry dedicated dedicating dedication deduction deductions deegaanno deemed deep deep-sea deep-seated deepen deepened deepening deepens deeper deepest deepfake deepfakes deeply deer deface defamation default defeat defeated defeating defeats defect defections defective defector-activist defectors defects defences defend defendant defendants defended defending defends defense' defenses defensive defiance defiant deficiencies deficit deficits defied defies define defined defining definitely definition definitive deforestation defraud defrauded defrauding defy defying deg degeneration degmada degradation degraded degree degrees dehydration delay delayed delaying delays delegate delegation deletes deliberate deliberately deliberation delicacies delicate delicately delicious delighted delightful deliver delivered deliveries delivering delivers delivery deluge demand demanded demanding demands dementia demerit demilitarised demise demo democracy demographic demolish demolished demolition demolitions demon demonstrate demonstrated demonstrates demonstrating demonstration demonstrations demonstrators denda dengan dengue denial denials denied denies denounce denounced denounces denouncing dense densely dent dentist deny denying depart departed departing departmental departments departs departure departures depend dependence dependencies dependency dependent dependents depending depends depict depicting depiction depicts depleted deploy deployed deploying deployment deployments deploys deport deportation deportations deported deports deposit deposited depositors deposits depots depravity depreciation depression deprivation deprived depth depths deputies der derailed derailment derby derived dermatologist derogatory descend descended descending descends descent describe described describes describing description deserted deserts deserve deserves design designated designating designation designed designer designers designing designs desirable desire desires despair despair' desperate despite dessert desserts destabilise destabilised destabilizing destination destinations destined destroy destroyed destroying destroys destruction destructive detached detail detailed detailing details detain detained detainee detainees detaining detains detect detected detecting detection detective detectives detector detectors detention detentions deter deteriorate deteriorated deteriorating deterioration determination determine determined determines determining deterred detour detox devastated devastates devastating devastating' devastation develop developed developer developers developing development developmental developments develops device devices devil devised devising devoid devolution devote devoted devotees devotion devotional di diabetes diagnosed diagnoses diagnosis diagnostic diagnostics dial dialect dialogue dialogue' dials dialysis diamond diaries diaspora dibuat dice dictate dictator dictators dictatorship did didn't die die' died dies diesel diesel-powered diet dietitian-approved differ difference differences different differently differing difficult difficulties difficulty dig digest digestive digging digital digitally dignified dignity digs dilapidated dilemma dilemmas dim dimension dimensions diminished diminishing dinars diners dining dinner dinners dinosaur dinosaurs diocese dioxide dip diploma diplomacy diplomat diplomatic diplomats dipped dipping dips dirancang dire direct directed directing direction directions directive directives directly director directorial directors directs dirhams diro dirt disability disabled disadvantage disadvantaged disagree disagreement disagreements disappear disappearance disappeared disappearing disappears disappointed disappointing disappointment disappointments disapproval disarm disarmament disarming disaster disasters disastrous disavowed disbursed disburses disc discarded discarding discharge discharged discharging disciplinary discipline disciplines disclose disclosed disclosing disclosure disclosures disconnect discontent discontinued discount discounted discounts discourage discourse discover discovered discoveries discovering discovery discrepancies discrimination discuss discussed discusses discussing discussion discussions disease diseases disenchantment disengagement disguise dish dishes dishonest disinflation disinformation disloyalty dismal dismantle dismantled dismantling dismay dismiss dismissal dismissals dismissed dismisses dismissing disorder disorders disowned disowns disparaging disparate disparities dispatched dispelled dispensed displaced displacement displaces displacing display displayed displaying displays disposable disposal disposed dispute disputed disputes disputing disqualification disregarded disrupt disrupted disrupting disruption disruptions disruptive disrupts dissatisfied dissent dissenters dissident dissidents dissuade distance distanced distances distant distinct distinction distinctive distinguido distinguish distinguished distract distraction distress distressed distribute distributed distributes distributing distribution distributor districts distrust disturbance disturbing ditahan ditch ditching diva dive diverge diverging divers diverse diversification diversify diversifying diversion diversions diversity divert diverted diverting dives divestment divide divided dividend divides dividing divine diving divisions divisive divorce divorced divorces diyaaradaha do do' dock docked doctor doctorate doctors document documentaries documentary documentary-maker documentation documented documenting documents docuseries dodge does doesn't dog dog-friendly dogs doing dollar dollars dollars' dolls dolphin domain-specific dome domed domestic domestically dominance dominant dominate dominated dominates dominating domination don't donate donated donates donating donation donations done doner donor donors door doorbell doorbells doors doorstep doping dormant dormitory dos dosa dose doses dot double double-digit double-edged doubled doubles doubling doubt doubts down down' downed downgrade downgraded downgrading download downplayed downpour downstreaming downtown downturn downward dozen dozens draft drafting drafts drag dragged dragging drags drain draining drama dramas dramatic dramatically draped drastic drastically draw drawing drawn draws dread dreadful dream dream' dream-pop dreamed dreaming dreams drenched drenches dress dressed dresses dressing drew dried drift drifted drifting drill drilling drills drink drinking drinks drive drive-by drive-through driven driver driverless drivers drivers' drives driveway driving drone drones drop drop-off dropped dropping drops drought droughts drove drowned drowning drug drug-related drugs drum drummer drunk dry dual dual-use dualisation dubbed duck due dues dug dull dumb dumb' dump dumped dumping dumplings dunes duo duplicate durability duration during dust dusted dusts dusty duties duty duty-free dwarf dwellers dwindles dwindling dying dynamic dynamics dynamite dynasties dynasty dysphoria d\xE9partements e-commerce e-rickshaw ea each eager eagerly eagle ear earlier early early-morning earmarked earn earned earners earnest earning earnings earns ears earthly earthquake earthquakes earths ease eased eases easier easiest easily easing easterlies easy eat eaten eateries eating eats ebook echo echoes echoing eclectic eclipse eclipses ecological ecology economi economic economically economies economist economists economy ecosystem ecosystems ecumenical edge edges edging edible edit edited editing edition editorial editors educate educated educating educational educator educators ee eerie ef effect effective effectively effectiveness effects efficiency efficient efficiently effluents effort efforts eggplant eggs egos eh eight eight-storey eight-team eighteenth-century eighth either ejected el-fasher elaborate elated elation elder elderly eldest elect elected electing election elections electorate electric electric-vehicle electrical electricity electrification electrify electrifying electrocution electrodes electromagnetic electronic electronics electrons electropop elegance elegant element elementary elements elephant elephants elevate elevated elevates elevating elevation elevations eleventh eligibility eligible eliminate eliminated eliminates eliminating elimination elite elites else elsewhere elusive em email emails embargo embark embarked embarking embarrassed embarrassment embassies embattled embedded embezzlement embodied embodies embodiment embolden embrace embraced embraces embracing embryos emerge emerged emergence emergencies emergency emerges emerging emigration emission emissions emit emo emotion emotional emotionally emotions empathy emphasis emphasised emphasize emphasized emphasizes emphasizing emphatic empire' employ employee employees employer employers employers' employment empower empowering empowerment empty empty-handed en enable enabled enables enabling enacted enacts enclave encompasses encounter encountered encounters encourage encouraged encourages encouraging encroachment encrypted encryption end end-of-life end-of-year endangered endangering endeavor ended endgame ending endless endorsed endorsement endorsements endorses ends endurance endure endured endures enduring enemies enemies' enemy energy energy-efficient enforce enforced enforcement enforces enforcing engage engaged engagement engagements engages engaging engine engineer engineered engineers engines engulfed enhance enhanced enhancing enigma enjoy enjoyable enjoyed enjoying enjoys enlargement enlisted enormous enough enough' enrage enrich enriching enrolled enrolment ensemble ensure ensured ensures ensuring ent entangled enter entered entering enterprise enterprises enters entertain entertained entertainer entertainers entertaining entertains enthroned enthusiasm enthusiast enthusiastic enthusiasts entire entirely entities entities' entitled entity entrada entrance entrances entrapment entrenched entrepreneur entrepreneurial entrepreneurs entries entrust entrusted entry envelope environment' environmental environmentalists environments envisioned envoy envy epic epicentre epidemic episode episodes equal equality equally equation equip equipment equipped equities equity equivalent er era eradicate eras erase erode eroded erodes eroding erosion error errors erstwhile erupt erupted erupting erupts es escalate escalated escalates escalating escalation escalation' escape escaped escapes escaping escort especially espionage esports essay essays essential essentially essentials establish established establishes establishing establishment establishments estate estates esteemed estimate estimated estimates estranged et eternal ethical ethics ethnic ethnographer ethos etiquette euro euro-denominated euros eurozone euthanasia evacuate evacuated evacuates evacuating evacuation evacuations evade evaluate evaluated evaluating evaluation evasion even evening event eventful events eventually ever evergreen every everybody everyday everyone everything everywhere eviction evictions evidence evidence-based evident evil evokes evolution evolve evolved evolving ex ex-depot ex-fbi ex-girlfriend ex-gratia ex-leader ex-minister ex-presidents ex-wife exact exactly exagamglogene exaggerated exam examination examinations examine examined examines examining example exams excavation exceed exceeded exceeding exceeds excellent except exception exceptional exceptionalism exceptionally exceptions excerpts excess excessive exchanged exchanges exchanges' excise excited excitement exciting exclave exclude excluded excludes excluding exclusion exclusive exclusively excursion excuse exec execute executed execution executions executive executives exemplary exempt exempting exemption exemptions exercise exercises exercising exert exerting exfiltrated exhausted exhaustion exhibit exhibition exhibitions exhibits exile exiled exiles exist existed existence existential existing exists exit exits exodus exoplanets exotic expand expanded expanding expands expanse expansion expat expats expect expectancy expectation expectations expected expecting expects expedite expedition expelled expels expenditure expense expenses expensive experience experienced experiences experiencing experiment experiment' experimental experiments expert expert-approved expertise experts expiration expire expired expires expiring expiry explain explained explainer explaining explains explanation explanations expletive-laden explicit explicitly exploded exploit exploitation exploited exploiting exploits exploration exploratory explore explored explores exploring explosion explosions explosive explosive-laden explosives export export-bound exporter exporters exporting exports expose exposed exposes exposing exposure exposures expressed expresses expressing expression expressions expressive expressways expulsion extend extended extending extends extension extensions extensive extensively extent external externally extinct extinction extinguish extinguished extortion extra extract extracted extracting extraction extractive extradition extraordinarily extraordinary extratropical extravagant extravaganza extreme extremely extremes eye eye-catching eyed eyeing eyes eyesight f'ghajnsielem fa'afiafiaga fabric fabricated fabulously facade face face' face-to-face faced faces facial facilitate facilitated facilitating facilitation facilities facility facing fact factions facto factor factories factors factory facts faculties fade faded fades fading fail failed failing fails failure failures failures' faint fair fairer fairly fairness fairs fairy faith faith-based faith-healing faithful fake faking fall fall-related fallen falling fallout falls false falsetto falsifying falters fame famed fami familiar familiarity families families' family family-friendly famine famous famously fan fan-favorite fancy fanned fans fans' far far-reaching far-right fare fared fares farewell farewells farm farmer farmers farmers' farmhouse farming farmland farms farther fascinated fascinating fashion fast fast-food fast-growing fast-track faster fastest fasting fatal fatalities fatality fatally fate fateful father father-in-law fathers fathom fatigue fatigued fault faults faulty fave faves favor favorable favored favorite favorites favour favourable favoured favourite favourites favours fear feared fearing fearless fearless' fears feasibility feasible feat feathers feature featured features featuring federally fee feed feedback feeding feeds feel feel-good feeling feelings feels fees feet felicitates fell felling fellow fellowship felony felt female females feminism fence fences fencing fentanyl feral ferries ferry ferrying fertile fertiliser fertility fertilizer fervent festivals festive festivities feta feud feuds fever feverish few fewer fi fianc\xE9 fiber fibers fibre fibremaxxing fiction fictional fictitious fide field fielding fields fierce fierce' fiercely fiery fifteen fifth fifty fight fightback fighter fighters fighting fights figure figured figures figuring file filed files filibuster filing filings fill filled fillets filling fills film film-maker film-making filmed filming filmmaker filmmakers filmmaking films filter filtered filthy final finale finalised finalising finalized finally finals financed finances financial financially financier financing find finding findings finds fine fined fines finest finger fingerprints fingers finish finished finishes finishing fins fintech fintechs fire firearm firearms firecracker firecracker-related firecrackers fired firefighter firefighters firepower fires fireside firewall firework fireworks firing firm firmer firmly firms firms' first first-class first-ever first-round first-time firsthand firsts fiscal fish fishermen fishers fishing fit fitness fits fitted fitting five five-day five-game five-minute five-point five-room five-test five-timer five-year five-year-old fix fixations fixed fixed-rate fixing fixture fixtures fizz fjords flag flagbearer flagged flagrant flags flagship flair flamingos flare flare-up flash flashes flashing flashpoint flat flatline flats flattens flavor flavors flavour flavourful flavours flaw flawed flaws fled flee fleeing fleet fleet' flew flexes flexibility flexible flexing flies flight flight-tracking flights flipped flips float floats flock flocked flocking flood flood-hit flooded flooding floods floodwater floor floored floors flops flour flourish flourished flow flowers flowing flown flows flu fluctuation fluctuations fluency fluent fluffy fluid flurry flux fly flydubai flyer flying fmri fo foam foamed focus focus' focused focuses focusing foes fog foibles folded folding folds folk folklore folks follow follow-up followed followers following follows food foot footage football football' footballer footballers footballs footfall foothills foothold footie footing footprint footprints footsteps footwear for force force' forced forces forcibly forcing forecast forecasted forecasters forecasting forecasts foreigners foremost forensic foreseeable foreshore forests forever forex forge forged forgery forget forget' forging forgiveness forgot forgotten forint form formal formalise formally format formation formations formats formed former formerly formidable forming forms formulas forth fortification fortnightly fortress fortune fortunes forums forward forwarding fossil fossils foster fostering fought foul foun found foundational foundations founded founder founders founding four four-bedroom four-day four-game four-legged four-part four-point four-room four-vehicle four-year four-year-old fourteen fourth fraction fracture fragile fragmentation fragmented fragments fragrance frame framed frames framework frameworks franchise franchises frantic fraternity fraud fraudsters fraudulent free free-float free-trade freed freedom freedom' freedoms freely frees freeze freezers freezes freezing freight frenzy frequency frequent frequently fresco fresh freshest freshly freshman freshness freshwater friction frictionless frictions fridge fridges fried friend friendly friends friendship friendships frighten frightened fringe frogs from front front-line front-row frontier frontline frontman frontrunner fronts frozen fruit fruits frustrated frustrating frustration frustrations frying fucking fuel fueled fueling fuelled fuelling fuels fugitive fugitives fukubukuro fulfil fulfill fulfilled fulfilling fulfillment full full-body full-scale full-time fully fun function functional functionality functioning functions fundamental fundamentally fundamentals funded funding fundraiser fundraising funds funeral fungus funny fur furious furniture further furthest fury fusion fuss future future' futures futuristic gadget gadgets gain gained gainers gaining gains galamsey galaxies galaxy-themed galleries gallery gallon galvanised gamble gambling gambling' game game' game-changing gameplay gamers gaming gang gangland gangs gangster gangsters gap gaps garage garda\xED gardening garlic garment garments garnered gas gas-fired gas-saving gases gasolina gasoline gasp gastroenteritis gastronomy gates gateways gather gathered gathering gatherings gathers gauntlet gave gay gaze gazetted gear geared gearing gears gel gem gems gender gender-based gene generalized generally generals generate generated generates generating generation generation' generational generations generative generator generators generic generics generosity generous generously genetic geneticist genius genocidal genocide genome genotype-driven genre genres gentle gently gentrified genuine genuinely geoeconomics geographical geography geological geologists geopolitical geopolitically geopolitics geothermal gepuk gesa gesture gestures get getaway getaways gets getting gewog ghost ghostly ghosts giant giants gift gifted gifts gig gigafactory gigs girl girlfriend girls give give' given gives giving glaciers glad glamorous glamour glance glaring glass glasses glimmer glimmers glimpse glimpses glitch glitches glitter glitz global globalisation globally gloom gloomy glorifying glorious glory gloves glow glowing gmail go go-ahead go-to goal goal-setting goalie goalkeeper goals goats goddess godsend goes going gold goldmine golf golfer golfing golfs gone gongs gonna good good' goodbye goodbyes goods goodwill gorge gorgeous gossip got gotten gov't govern governance governed governing government government-aided government-appointed government-funded governments governments' governors governorship governs govt gown grabbed grabbing grabs graced gradual gradually graduated graduates grain grainy grams granaries grandchildren granddaughter granddaughters grandfather grandmother grands grandson granny granola granted granting grants grape grapes grapple grappled grapples grappling grasp grass grassland grassroots grateful gratitude grave graveyard grazing greater greatest greatly greatness greats greed greener greenery greenhouse greenlights greet greeted greeting greetings greets grenade grenades grew grey grid grids grief grievance grieving grilled grim grind grinder grinding grinds grip gripped gripping grips gritted grizzly groceries grocery groom gross grossed grossers grosses ground ground-based groundbreaking grounded grounds groundwater groundwork group grouping groups groves grow growers growing grown grows growth gu guarantee guaranteed guarantees guardrails guerrilla guerrillas guess guest guests guests' guidance guide guided guideline guidelines guides guiding guilt guilty guitar guitarist gun gunfire gunman gunmen gunpoint guns gunshot gur guru gut guys gym gyms habit habitability habitable habitat habitats habits hack hacked hacker hackers hackers' hacking hacks hacktivism had hadallo hadlay hadn't hail hailed hailing hails hair hairdressers halaal half half-century halfway halls hallways halt halted halting halts halved halves hamlets hammer hammered hammers hamper hampered hampering hampers hampir hamstring hand handbag handbags handed handful handheld handing handle handled handles handling handmade handouts handover hands hands-on handsets handwritten handy hanging hangover hangover-busting hangs happen happened happening happenings happens happier happiest happiness happy' harassing harassment harbor hard hard-fought harder hardest hardline hardly hardship hardships hardware hari harm harmful harming harmonious harmonised harmony harness harsh harshest harvest harvesting has hasn't hassle-free hasslers hat hate hated haters hates hatred haul haunt haunted haunting have haven't havens having havoc hawkish hay hazard hazardous hazards haze he he'd he'll head head-on head-slapping head-to-head headache headaches headed heading headline headlined headlines heads headway headwinds heal healing healthcare healthier healthspan healthy hear heard hearing hearings hears heart heartache heartbreaking heartbroken heartfelt hearts heartwarming heat heated heating heats heatstroke heatwaves heaven heavenly heavens heavier heaviest heavily heavy hectares hedge heed heels hefty hegemony height heightened heir heirs heist held helicopter helicopters hell hell' hello helm help helped helper helpers helpful helping helpless helps hemispheric hemostasis hemp hepatitis her heralds herbal herbs herd here here' hereby heritage hero heroes heroics heroin heroine heroines herring herself hesitant hiatus hid hidden hide hideaway hideout hideouts hides hiding high high' high-altitude high-end high-flying high-level high-octane high-performance high-pitched high-profile high-quality high-resolution high-rise high-risk high-speed high-stakes high-tech high-value high-voltage higher highest highest-ranking highland highlight highlighted highlighting highlights highly highs hijab hijab-wearing hijacked hike hikes hiking hilarious hillside him him' himself hinge hinges hint hinted hints hip hip-hop hire hired hires hiring his historian historic historic' historical historically histories history hit hitman hits hitting hoax hobbies hobbyist hockey hogged hojicha hold holders holding holds hole holes holiday holiday-shortened holidaying holidaymakers holidays holistic hollow hom homage home home-and-home homegrown homeland homeless homelessness homemade homeowner homeowners homes hometown homicide homicides honest honesty honey honeymoon honor honored honoring honors honourable honoured honouring hook hooked hooks hookup hooning hop hope hope' hoped hopeful hopefully hopefuls hopes hoping horizon horizons horoscope horrific horrifying horror horror-comedy horrors horse horses hospitalised hospitality hospitalized hospitals host hostages hosted hostel hostile hostilities hostility hosting hosts hot hotel hotels hotpot hotspot hotspots hottest hour hours housebuilding household households houses housework housing how however howl howlgallo https hubs huddled hues hug huge hugely hugs human human-extinction human-made humane humanitarian humanity humanness humanoid humanoids humans humble humbled humidity humiliation humility humor hundred hundreds hungarianpolice hunger hungry hunt hunted hunter hunters hunting hurdle hurdles hurt hurting hurts husband hustle hustler hybrid hydrocarbon hydrocarbons hydrogel hygiene hype hyped hyper-local hyperscalers hypocrisies hypocrisy ia ice icebreaker icing icon iconic icy id idata idea ideal ideas identical identifiable identification identified identifies identify identifying identities identity ideological ideology idle idols if ignited ignorance ignore ignored ignored' ignores ignoring ill ill-fated illegal illegally illicit illiterate illness illnesses illuminate illuminated illusion illustrate illustrates illustration image imagery images imagination imagine imagined imaging imagining imbalance imbalances img immeasurable immediate immediately immediately' immense immersive immigrant immigrants immigration imminent imminent' immoral immortality immune immunotherapy impact impacted impacting impacts impaired impartiality impasse impeachment impending imperative imperialism imperialist imperil impersonal impersonation implant implanted implants implement implementation implemented implementing implements implicating implications import importance important importantly importation imported importer importers importing imports impose imposed imposes imposing impoverished impress impressed impression impressions impressive imprisoned imprisonment improbable improve improved improvement improvements improves improving improvised impunity in in-charge in-depth in-house in-person inability inaccessibility inaccessible inadequate inappropriate inappropriate' inaugural inaugurated inauguration inbound inbox incapable incarcerated incentives inception incessant inch inches incidence incident incident' incidents incite incitement inclement include included includes including inclusive income incomes incoming incomplete inconsistencies inconsistent inconvenience incorporate incorporated incorporates incorporating incorrect incorrectly increase increased increases increasing increasingly incredible incredibly incremental incumbent incumbents incurable incurred incursions ind indeed indefinite indefinitely independence independent independently indexes indicate indicated indicates indicating indication indications indicator indicators indices indicted indictment indie indirect indiscriminate indispensable individu individual individually individuals indoor indoors induced inducted indulgent industrial industrialisation industrialists industries industry inequalities inequality inevitable inevitably infamous infant infants infected infection infections infectious inferior inferno infertility infidelity infighting infiltrated inflame inflammation inflammatory inflation inflationary inflow inflows influence influenced influencer influencers influences influencing influential influenza influx info inform informal information information' informative informed informing infrastructure infrastructures ingenious ingratitude ingredient ingredients inhabit inhabitants inhabited inherently inherit inheritance inherited inheriting ini initial initially initiate initiated initiating initiative initiatives injected injunction injure injured injures injuries injuries' injuring injury injustice ink ink-stained inland inmate inmates inner innings innocence innocent innovation innovations innovative innovators input inputs inquest inquiries insatiable insects insecure insecurity inseparable inside insiders insightful insights insist insisted insistence insisting insists insomnia inspect inspected inspection inspections inspectors inspects inspiration inspire inspired inspires inspiring instability install installation installations installed installing installment installments installs instalment instance instant instantly instead instinct instincts institusi institution institutional institutions instructed instructions instructor instrumentalists instrumentals instruments insufficient insulin insulting insults insurance insurer insurers insurgency int int'l intact intake integral integrate integrating integration integriti integrity intellectual intellectuals intelligence intelligence-based intelligent intend intended intends intense intensified intensifies intensify intensifying intensity intensive intent intention intentions inter-city inter-korean interact interacting interaction interactions interbank intercepted interception interceptor intercepts interchanges intercommunal interconnected interconnection interest interest-rate interested interesting interests interface interfaces interfere interference interfering interim interiors internal internatio internationally internationals internet internships interpretation interpretations interpreted interpreter interpreting interrogate interrogation interrupted interruption interruptions intersection intertwined intervals intervene intervened intervention interventionist interventions interview interviewed interviewing interviews intimacy intimate intimidate intimidated intimidation into intolerance intraday intrepid intricate intrigue intriguing introduce introduced introduces introducing introduction intrusion intrusions intuition inundated inv invaded invaluable invasion invasions invasive invented invention inventor inventories inventory invest invested investigate investigated investigates investigating investigation investigations investigative investigator investigators investing investment investments investor investors investors' invests invisible invitation invite-only invited invites inviting invoking involve involved involvement involves involving ions ios iphone iphones ire iron ironic irregular irregularities irrelevance irrespective irresponsible irrigation irritation is isn't isolate isolated isolating isolation issuance issue issued issuer issues issuing it it' it'll itchy item items itinerary its itself itu iyadoo iyo jab jabs jackets jaguar jail jailed jailing jails jam jammed jeediyay jellyfish jet jet-powered jets jetski jewellery jewelry jewels jigsaw jihadist jihadists jinn jitters job jobs jobseekers jockey join joined joining joins joint jointly joke jokes jolly jolt jolts journalism journalist journalistic journalists journey journeys joy joyful joys judge judge' judgement judges judgeship judgment judicial judo judokas juga juggernaut juggle juggling juice juicy jump jumped jumping jumps juncture jungle junta jurisdictions juror jury just justice' justices justification justifications justified justify justifying juta juvenile juveniles ka kaas kaddib kanan kanji karaoke karo kata kebab kebabs keen keep keeping keeps keffiyeh kembali kepada kept kerajaan kereta kerja kernel keselamatan key keynote kg kick kick-start kick-started kicked kicking kickoff kicks kickstart kidnapped kidnapping kidney kids kids' kill killed killer killers killing killings kills kilograms kilometers kilometre kilometres kilos kilowatt-hour kimchi kin kind kindness kinds kingbird kingdoms kinodynamic kiss kit kitchen kitchens kitchenware kits km knack knee kneel kneepads knew knife knighted knighthood knights knish knit knits knitted knitting knives knock knocked knockout knot know know-how knowing knowledge known knows kontroversi kos kosher kowtowing kratom ku kuasa kurta kwacha kwh lab-grown label labelled labels laboratories laboratory laboratory-confirmed labors labourers labs lacagaha lack lacked lacking lacks ladder ladies laga lagged lagi lags lagu laid lain lakh lakhs lamb lamps land land-based landed landers landfill landing landline landlord landlords landmark landmarks landmines landowners lands landscape landscapes landslide landslides lanes language languages lanthanum lap lapses laptops large large-scale largely larger larger-than-life largest laser lasers lashing last last-ditch last-minute lasted lasting lasts late late-night late-year lately later lateral latest latitudes latter lauded lauds laugh laughed laughing laughter launch launched launcher launches launching laundering laundry laureate lavish law lawfare lawful lawlessness lawmaker lawmakers lawmaking lawns laws lawsuit lawsuits lawyer lawyers lay layanan layered layers laying layoff layoffs layout lays lazy lea lead lead-up leader leaderboard leaders leadership leading leads leaf league-leading leak leakages leaked leaks leaky lean leaned leaning leap leapt learn learned learners learning learns learnt lease leased leases leasing least leather leave leaves leaving lebih lecture lecturer led ledger left left' left-wing leftover leftovers leg legacies legacy legacy-defining legal legality legally legendary legends legislation legislative legislator legislators legitimate legitimised legs leisure lek lemon lender lenders lending length lengths lengthy lens lenses leoleo leopards lesbian less lessen lesser-known lesson lessons let lethal lets letter letters letting level levelled levels leverage leveraging levies liabilities liability liberal' liberalisation liberalism liberate liberated libraries licence licences license licensed licenses licensing lie lien lies lieutenant life life' life-changing life-cycle life-saving life-threatening lifeboat lifeline lifelong lifes lifestyle lifetime lift lifted lifting lifts light light-filled light-years lighter lighthearted lighthouse lighting lightly lightness lightning lights lightweight like liked likelihood likely likened likeness likes limbo liminal limit limitations limiting limitless limits line-up lineage linebacker lined lines lineup lineups linger lingering lingers lining linked linking links lip liquidation liquidator liquidity liquids liquor list listed listen listened listeners listening listens listing listings lists lit liter literacy literal literally literary literature liters lithium-ion litre litres little little-known liturgical live live' live-action live-service lived livelihood livelihoods lively livery lives livestock livestream livestreamed livestreams living lizard lo-fi load loaded loaded' loader loading loaf loan loans lobbied lobby lobby' lobbying lobola local localisation localising localities locality locally locals locate located location locations lock locked locked' lockout locks locomotives lodged lodges lodging log logger logging logic login logistical logistics logo logs lona loneliness long long-awaited long-delayed long-distance long-held long-lasting long-overdue long-range long-running long-standing long-term longer longest longevity longing longstanding longtime loo look looked looking looks loom loomed looming looms loop loophole loopholes loops loose lopsided lorries lorry lose loser losers loses losing loss losses lost lot lots loud louder loudly lounges love loved lovely lover lovers loves loving lovingly low low- low-cost low-earth low-effort low-emission low-income low-key low-pressure lower lowering lowest lows loyal loyalist loyalty luck lucky lucrative luggage lull lumber luminaries lump lunch lunchtime lung lungs lurch lured luring lurk luxurious luxury lying lyrical lyricist lyrics machine machinery machines macos macro macroeconomic mad made madness maelstrom mafia' magaalada magazine magical magnetic magnets magnificent magnitude maiden main mainland mainly mainstay mainstream maintain maintained maintaining maintains maintenance maize major majorities majority make make-ahead makeover maker makers makes makeshift makeup making maklumat malaayiin malaise malaria malaria-free male males malfeasance malfunction malicious malls malnutrition malt malware mammals mammoth mamnuucayo man manage managed management manager managerial managers managers' manages managing mandate mandates mandating mandatory manga mange mango mangoes mangrove mangsa manhunt maniac manicure manicures manifest manifesting manifesto manipulate manipulated manipulating manipulative manned manner manoeuvring manslaughter manual manufacture manufactured manufacturer manufactures manufacturing many map mapping maps marathon marathons marble marches marching margin marginalized marginally margins marijuana marital maritime markdowns marked marker markers market marketed marketing marketplace markets marking marks markup marquee marred marriage marriages married marry marrying marshal mart martial martyrdom martyred martyrs mask masked masks mason mass mass-produced massacre massacres massage masses massive massively master mastered mastermind masterminding masterpiece masterpieces masterplan masters mastery match matcha matchday matched matches matching matchup mate material materialise materials maternal maternity mates math mathematical mathematician mathematicians mathematics mats matter matters mattresses matua mature maturity maximalist maximise maximize maximum maxxed may maybe mayo mayoral mayors maze ma\xF1anera mban me me' meal meals mean meaning meaningful meaningless meanings means meant meantime measles measure measured measurement measures measuring meat mecca mechanic mechanical mechanics mechanism mechanisms medalists medallist medals media median median-priced mediate mediation medical medically medication medications medicinal medicines medieval meditation medium medium-sized mee mee' meet meeting meetings meets melalui melodies melody meltdown melting member members members' membership meme memes memo memoir memoirs memorabilia memorable memorandum memories memory memperbaharui men men' menace mencapai menegaskan menerusi mengekalkan mengenai mengira meninggalkan meningkat menstrual menswear mental menteri mention mentioned mentoring mentors menu menunjukkan menus merch merchandise merchant merchants merciless mereka merely merger mergers merging merit-based merits merriment merry-making mess message messages messaging messy mesti met metabolic metal metastatic metatarsal meteor meteorologist meteorologists meteors meter meters methane methanol method methodology methods methylation meticulous metres metric metros mewah mice microbes microchips microdrama microdramas microphone microplastics microscopic microscopy microwave mid-april mid-century mid-december midair midday middle-income midfield midfielder midfielders midnight midst midterm midterms midwinter midwives midyear might mighty migraine migrant migrants migration migratory milatari mild milder mile mileage milepost miles milestone milestones militant militants militarily military military-industrial militia militias milk milk' milked milking millennials millimeters milling million millionaire millions millionth milliseconds min-width mind mind' mindful minds mindset mine miner mineral miners mines mingled mini mini-grid mini-moon mini-stadiums miniature minibus minimal minimise minimum mining minister' ministerial ministers ministries minmax minor minorities minority minors minted minus minute minutes minutes' miracles mirrored mirrors mis misandry misappropriated misappropriation misbehaving misbehaving' miscalculation mischief misconceptions misconduct misdemeanor miserable misery misguided mishap misinformation misleading misled mismanagement misplaced misrepresentation missed misses missile missiles missing mission missionaries missionary missions missteps mistake mistaken mistakes mistook mistreatment mistress misunderstanding misunderstandings misunderstood misuse mitigate mix mixed mixes mixing mixture mln mm mo mob mobile mobilisation mobilised mobilises mobilising mobilize mobs mobster mock mocked mockery mocking mocks mod-cons mode model modeling modelling models moderate modern modernisation modernise modernising modernization modernize modes modest modified modify modular module mog mogul moisture moisturiser molecular molecule molecules molia mom moment momentarily moments momentum momo monarche monarchs monarchy money monitor monitored monitoring monitors monkey monkeys monopoly monoxide monsoon monster monsters month month-long month-on-month monthly months months' months-long monument monumental monuments mood moored moral moratorium more morning mornings mortality mortgage mortgages mosaic most most-read most-viewed most-watched mostly mother mother-and-child motherhood mothers motion motions motivate motivated motivation motivations motive motives motley motor motorbikes motorcades motorcycle motorcycles motorcycling motorcyclist motorist motorists motorsport motorway motto mould mountainous mountains mounted mounting mounts mourn mourned mourning mourns mouths move moved movement movements moves movie movie-making moviegoers movies moving mu mucaaradka much much' much-anticipated much-awaited much-discussed much-loved much-needed mud mudflows mudslide mudslides muffins mug mules mull mulled mulling mulls multi-day multi-instrumentalist multi-level multi-year multibagger multibillion-dollar multidisciplinary multilateral multilateralism multimedia multimillion-dollar multimodal multinational multipl multiple multipurpose multitudes multiverse multivitamin mum mums munaasabadda municipalities munitions murder murdered murderer murderers murdering murderous murders murky murmuring muscle muscles museums mushroom music musical musician musicians must must-see must-visit must-watch must-win muted mutual my myriad myself myself' mysteries mysterious mystery mystic myth mythic mythological mythology myths m\xE1s n' na na'o nabbed nail nailed nails naira naked name named names naming nanny narcotics narrates narrative narratives narrow narrowed narrowly narrows narwhals nasty nation nation-building nationalist nationally nationals nationwide native natural naturally nature nausea nautical naval navigate navigated navigating navigation naysayers ne near near-field near-record nearby nearer nearest nearing nearly nears neatly necessarily necessary necessary' necessities necessity neck need need-to-know needed needing needles needs needy negative negatively neglect neglected neglecting negligence negligent negotiate negotiated negotiating negotiation negotiations neighbor neighborhood neighborhoods neighboring neighbors neighbour neighbourhood neighbourhoods neighbouring neighbours neither nephew nepo nerve nervous nervously nesting net netizens nets nett networks neurodivergent neurological neurologists neurology neurons neuroscience neutral neutralise neutralised neutrality neutralize never never-ending nevertheless new-year newbies newborn newborns newcomer newcomers newest newfound newly newlywed newlyweds newsletter newspaper newsrooms next next-generation ng\xE0y ni niche nickel nicknamed niece night nightclub nightclubs nightlife nightly nightmare nights nighttime nine nine-millimetre nine-year nine-year-old nineteenth ninja ninth niobium nitrogen no no-confidence no-show noble nobody nod noir noise noisy nomads nominated nomination nominations nominee non non-alcoholic non-communicable non-compliance non-compliant non-cooperation non-exhaustive non-fossil non-governmental non-negotiable non-oil non-participation non-profit non-tariff none nonetheless nonfiction nonprofit nonprofits nonsense nonstick nonstop noodles noon nor norm normal normalisation normally norms northbound northeast northeastern northwestern nose nosebleeds noses nostalgia nostalgic not notable notably notch note notebooks noted notes noteworthy nothing notice noticeable noticed notices notification notifications notified notifies notify notifying noting notion notorious nourishing novel novelist novels now nowhere nuanced nubia nuclear nuclear-free nudity number numbered numbers numerous nurse nurseries nursery nurses nursing nurture nurturing nutrient nutrients nutrition nutritious nuts n\xE9t o'clock oak oath oatmeal obedience obese obesity object objection objections objective objectives objectivity objects obligation obligations oblivious obscure observance observation observations observe observed observers observes observing obsessions obsessive obsolete obstacle obstacles obstructing obtain obtained obtaining obvious obviously occasion occasional occasionally occasions occult occupancy occupation occupations occupied occupiers occupies occupy occupying occur occurred occurrence occurring occurs oceans odd oddest odds odour oe of off off' off-air off-duty off-season offence offences offender offenders offense offense-defense offenses offensive offensive' offer offered offering offers officer officers officers' offices official officially officials officiating offline offseason offset offsets offshore offspring often oil oil-rich oilfield oils okayed ol' old old-school older oldest oligarchy ol\xE9 ominous omission on on-field onboard once oncoming one one' one-day one-month one-off one-on-one one-pan one-quarter one-sided one-state one-third one-year ones ongoing onl online only onslaught onstage onto oo op op-ed opaque open open-source open-world opened opener opening openings openly openness opens opera operate operated operates operating operation operational operations operator operators opinion opinions opponent opponents opportunities opportunity oppose opposed opposes opposing opposite opposition ops opt opt-out opted optic optical optics optimism optimistic option options opts or oral orbit orbital orbiting orbits orchards ordeal order ordered ordering orderly orders ordinance ordinarily ordinary ore organ organic organisational organisations organise organised organiser organisers organism organizations organize organized organizers organizing organs orientation origin original originally originated origins ornaments orphaned orthopaedic osprey other others otherwise ou ought ounce our ourselves oust ousted ouster ousting out out' out-of-school outage outages outbound outbreak outbreaks outcome outcomes outcry outdated outdoor outdoors outer outfit outfits outflows outgoing outgunned outing outlast outlaw outlawed outlay outlet outlets outline outlined outlines outlining outlook outnumber outpace outpaced outpaces outpacing outperform outperformed outpost outpouring output outrage outraged outright outside outsider outsiders outsized outskirts outsource outspoken outstanding outweigh outweighed ov ove over overall overcame overcast overcome overcomes overcoming overcrowding overdue overestimate overflowing overhaul overhauled overhauling overhauls overhead overlapping overloaded overlook overlooked overlooking overnight overpass overreach override overrides overs oversaw oversee overseeing overseen oversees overshadowed oversight overstretched overtake overtaken overtaking overthrown overtime overtourism overturn overturned overturns overview overweight overwhelmed overwhelming overwhelmingly owe owed owes owing owl owls own owned owner owners ownership owning owns oxygen ozone paani pace paceman pack package packages packaging packed packets packs pact pacts pad pada padded paddle paddock pads paediatric page pageant pageants paid paid-up pail pain painful pains paint painted painting paintings paints pair paired pairing pairon pairs palaces palaeontologist palate palette palliative palms palpable pancake panchayat pancreatic panda pandas pandemic panel panels panic pans pantry pants papal paper paperless papers paperwork par parachute parades paradigm paradox paradoxes paragraph parallel parallels paramedics parameters paramilitaries paramilitary parcel parcels pardon pardoned pardons parent parental parenting parents parents' paring parishes parity park-and-ride parked parking parliamentarians parliamentary parlour parody parole parrot part part-time partake partial partially participant participants participate participated participating participation particle particles particular particularly parties parting partisan partly partner partnered partners partnership partnerships parts partygoers partying pass passage passed passenger passengers passengers' passerby passersby passes passing passion passport passports password-protected passwords past pasta pastoral pastors pastry pasture patali patch patches patching patent path paths pathway pathways patience patient patients patients' patriarch patriarchal patriotism patriots patrol patrols patronage patronised patrons pattern patterns patties pause paused pauses pave paved pavement pavements paves paving pay payday paying payment payments payout payouts payroll pays paywall paywalls pct pe pea peace peace' peaceful peacefully peacekeeper peacekeepers peacekeeping peacemaker peacock peak peaked peaking peaks peanuts peas peasants peculiar ped pedal-powered pede pedestrian pedestrians pediatric pedicures peek peel peer peers pegawai pegged pelbagai pellets penalties penalty pending pendulum penetration penganalisis penned pens pension pensioners pentathlon penultimate penyeludupan people people' people-centred pepper peppercorn peppers peptide peptides per perceived percent percentage perception perceptions perch perched perennial perfect perfected perfectly perform performance performances performative performed performer performers performing performs perhaps perihelion peril perilous perils perimeter period periodic periods perished peristiwa perlindungan permanence permanent permanently permission permissions permit permits permitted permitting pernicious perpetually persecution persist persisted persistent persists person persona personal personalised personalities personality personalized personally personnel persons perspective perspectives persuade pertahan pertinent pervasive peso pesos pessimism pessimistic pessimists pesticide pesticides pet petchem petition petitioned petitions petrol pets pharmacies pharmacy phase phased phases phenom phenomena phenomenal phenomenon philanthropic philanthropist philosophers philosophical philosophy phishing phone phoned phones photo photograph photographed photographer photographers photographs photography photojournalist photojournalists photons photos photoshoot phrase phrases physical physically physician physicists physics-based pi pianist piano pick pick-up picked picking pickleball picks pickup picky pics pictorial picture pictures picturesque piece pieces piercing pies pig pile piled piles pilgrims pill pillar pillow pills pilot piloting pilots pinch pine pinpoint pinpointed pint pioneer pioneering pioneers pipe pipeline pipelines pipes pistol pit pitch pitches pitching pits pivot pivotal pivoted pizza pla place placed placement places placing plan plane planes planet planetary planets planned planned' planning plans plans' plant plant-based planted planting plants plaque plaques plasma plastic plasticity plastics plate plates platform platforms plausible play played player players players' playful playground playgrounds playing playlist playoffs plays playtime plea plead pleaded pleading pleads pleas pleasant please pleased pleasing pleasure pleasures pledge pledged pledges pledging plenary plentiful plenty plenum plight plot plots plotting plug plug-in plumber plummet plummeted plunge plunged plunges plunging plus plying pm poaching pochodzi pocket pocket-sized pockets podcast podcasts podium podiums poem poems poet poetry poets poignant point point-to-point pointed pointing points poised poisoned poisoning poker pol polar polarization pole policeman policemen policies policing policy policyholders policymakers policymaking polio polished political politically politician politicians politics politics' poll pollen polling polls pollster pollsters polluted polluters pollution polystyrene poncho pond ponder pony pool pools poor poor' poorer poorest pop pop-culture pop-up popcorn popping popular popularity popularly populated population populations populist populous pork porn portal portals portfolio portfolios portion portrait portraits portraiture portray portrayal portrayed portrays ports pose posed poses posh posing position positioned positioning positions positive possess possessed possesses possessing possession possibilities possibility possible possible' possibly post post-beatles post-christmas post-mortem post-pandemic post-quantum postal posted poster posters postgraduate posthumously posting postings postpone postponed postponement postpones posts postseason posture postures pot potato potatoes potent potential potentially potentials potholes pots pottery pouch poultry pound pounding pounds pour poured pouring poverty powder powders power powered powerful powerhouse powering powers pr practical practically practice practiced practices practise practised practitioner practitioners pragmatic praise praised praises praising pray prayed prayer prayers praying pre-christmas pre-dawn pre-emptive pre-loved pre-operation pre-pandemic pre-recorded pre-retirement pre-season pre-shipment pre-teaser pre-war preacher precarious precaution precautionary precautions preceded precedent preceding precious precipitation precise precisely precision preclinical predators predawn predecessor predecessors predict predictable predicted predicting prediction predictions predictor predicts preemptive prefer preference preferences preferential preferred prefers pregnancy pregnant preindustrial preliminary prelude premature prematurely premiere premiered premiership premise premises premiums prep preparation preparations prepare prepared preparedness prepares preparing prepayment prepping preprint preschool prescribed prescription presence present presentation presented presenter presenters presenting presents preservation preserve preserved preserving presided president' presidential presidents presides pressed presses pressing pressure pressured pressures prestige prestigious presumed pretend pretends pretext pretty prevail prevailed prevailing prevails prevalence prevent preventable prevented preventing preventive prevents preview previews previous previously prey price priced priceless prices pricey pricier pricing pride priest priests primaries primarily primary primero principal principals principle principled principles print printed printing printmaking prints prior priorities prioritise prioritised prioritises prioritising prioritize prioritized prioritizing priority priority' prison prisoner prisoner-of-war prisoners prisoners' prisons privacy private private-sector privately privatisation privatization privatize privilege privileged privileges prizes pro-democracy pro-fidesz pro-housing pro-iranian pro-military pro-palestinian proactive probably probe probed probes probing problem problem' problematic problems procedural procedure procedures proceed proceeding proceedings proceeds process processed processes processing procession processions processor processors proclamation procure procurement prodigy produ produce produced producer producers produces producing product production productive productivity products profession professional professionals professor profile profit profitability profitable profiting profits profound profoundly program programmable programme programmed programmes programming programs progress progress' progresses progressing progression prohibited prohibiting prohibition prohibits project projected projectile projecting projections projects proliferation prolific prolonged promenade prominence prominent prominently promise promised promises promising promo promote promoted promoter promotes promoting promotion promotional prompt prompted prompting prompts promulgated promulgates pronounced pronouncements proof prop propaganda propel propeller proper properly properties property prophecies prophets proportion proposal proposals propose proposed proposes proposing proptech pros proscribe prosecute prosecuted prosecution prosecutors prosecutors' prospect prospective prospects prosperity prosperous prosthetic protagonist protagonists protect protected protecting protectionism protectionist protections protective protects protec\xE7\xE3o protein protest protester protesters protesting protests protocols prototype protracted proud proudly prove proved proven proves provide provided provider providers provides providing province provinces provincial proving provision provisional provisions provocation provocations provocative provoked prowess proximity proxy psychiatric psychiatrist psychological psychologist psychologists psychology psychosis psychotropic pu pub public public-private public-sector publication publications publicist publicly public\xF3 publish published publishes publishing pubs puck pud pudding puff puffers pull pulled pulling pulls pulpits pulse pulses pummel pummeled pummeling pump pumped pumping pumps punches pundit pundits punish punishment punk pupils puppets puppies puppy purchase purchased purchases purchasing pure puree purely purges purity purple purported purportedly purpose purposes purse pursuant pursue pursued pursues pursuing pursuit pursuits push pushback pushed pushes pushing put puts putting puzzle puzzles pyramids pyrotechnic pyrotechnics p\xE9termagyar qawwali qeybgalay quad quadcopter quadcopters quagmire quake qualification qualifications qualified qualifier qualifiers qualifies qualify qualifying qualities quality quantities quantity quantum quarantine quark quarrel quarter quarter-acre quarter-finals quarter-point quarterback quarterfinal quarterly quartet qubits queer queries query quest question questionable questioned questioning questions queue queued queues queuing quick quicker quickly quiet quieter quietly quintals quirk quirks quirky quit quite quits quiz quizzes quo quotas quotation quotations quote quoted quotes ra rabbi rabbit rabid raccoon race race-day raced racers races racial racially racing racism racist racket radars radiation radical radical-right radically radioactive radiotherapy raft rage raged rages raging raid raided raids rail rails rain rainbow rainfall rainforest rains rainwater rainy raise raised raises raising rakyat rallied rallies rally rallying ramen rammed ramp rampage rampant ramped ramping ran rand random rands rang range ranged ranges ranging rank ranked ranking rankings ranks ransom rant rap rape rapidly raping rapper rare rare-earth rarely rashes rasuah rate rate-setting rated rates rather ratification ratify rating ratings ratio rational rationale rationing rations rats rattle rattled rattling raucous ravaged ravages rave ravine raw razed re re-election re-entry reach reached reaches reaching react reacted reacting reaction reactions reactor reactors reacts reader readers readers' readies readiness reading reading' readings reads ready ready-made reaffirm reaffirmed reaffirming reaffirms reais real real' real-life real-world realisation realise realised realising realistic realities reality realize realized realizing really realm reaping reappear rearm rearrange rearrested reason reasonable reasoning reasons reassess reassurance reassure reassuring reauthorised rebates rebel rebellion rebels reboot rebound rebounded rebounds rebranding rebuild rebuilding rebuilds rebuilt rebuke recall recalled recalling recalls recap recaps recapture recasting receipts receive received receivership receives receiving recent recently reception receptions receptor recess recession recharge rechargeable recipe recipes recipient recipients reciprocal reckless recklessly reckon reckoning reckons reclaim reclaimed reclaiming reclamation recognise recognised recognises recognising recognition recognitions recognize recognized recognizes recognizing recommend recommendation recommendations recommended recommending recommends reconcile reconciliation reconnect reconnected reconsider reconsidered reconstructed reconstruction reconvert record record-breaking record-high record-low recorded recording recordings records recount recounts recover recovered recovering recovers recovery recreate recreating recreational recruit recruited recruiting recruitment recruits recurrence recurring recycled recycling redeem redemption redeployed redeploys redesign redesigned redevelopment redirect rediscover rediscovered redraw redrawing reds reduce reduced reduces reducing reduction reductions reefs reelection reels ref referee referees reference references referencing referendums referral referred referring refers refinance refinancing refine refined refinement refineries refining reflect reflected reflecting reflection reflections reflects reform reformed reforming reforms refrain refresh refreshed refresher refreshing refuge refugee refugees refund refunded refunds refurbished refurbishment refusal refuse refused refuses refusing reg regain regained regard regarded regarding regardless regards regenerate regeneration regenerative reggae regime regimes region regional regions register registered registering registers registration registrations regret regrets regular regularly regulars regulate regulated regulating regulation regulations regulator regulators regulatory rehabilitate rehabilitation rehearsed reign reigning reignite reignited reignites reigniting reigns reimagine reimagined reimagines reimagining reimburse reimbursed rein reincarnation reindeer reinforce reinforced reinforces reinforcing reining reins reinstatement reinsurance reinterpreted reinvent reinvented reinvention reinvigorated reiterate reiterated reiterates reiterating reject rejected rejecting rejection rejects rejoining rejuvenation rekindle rekindled related relates relating relation relations relationship relationships relative relatively relatives relativity relaunched relax relaxation relaxed relaxing release released releases releasing relegated relegation relentless relentlessly relevant reliability reliable reliably reliance reliant relic relied relief relies relieved religion religious relinquish relinquished relocate relocated relocation reluctance reluctant rely relying remain remainder remained remaining remains remake remand remanded remark remarkable remarkably remarks remember remembered remembering remembers remind reminded reminder reminders reminding reminds reminiscent remit remittance remittances remitting remote remotely removal remove removed removes removing renaming render rendered rendezvous rendition renew renewable renewables renewal renewals renewed renewing renews renovate renovated renovating renovation renovations renowned rent rental rented renters renting rents reopen reopened reopening reopenings reopens repair repairs reparatory repatriated repay repayment repeal repealing repeat repeated repeatedly repeating repeats repels repercussions repertoire repetitive replace replaced replacement replaces replacing replenish replicate replied reply replying report reported reportedly reporter reporters reporting reports repositioned represent representation represented representing represents repression reprieve reprise reproduce reproduced reproductive reptile republished repudiation reputation reputations request requested requesting requests require required requirement requirements requires requiring requisite res resale rescheduled rescheduling rescue rescued rescuer rescuers rescues rescuing research researcher researchers researching resellers resemblance resembles resentment reservation reservations reserved reserves reservists reservoir reservoirs reset resets resetting reshape reshaped reshapes reshaping reshuffle reshuffles reshuffling residence residences residency resident residential residents residents' resides resign resignation resigned resigns resilience resiliency resilient resist resistance resistance' resisted resisting resolution resolutions resolve resolved resolving resonate resonated resonates resort resorts resounding resource resources respect respected respectful respectful' respecting respective respectively respects respiratory respite respond responded respondents responder responders responding responds response response' responses responsibilities responsibility responsible responsibly responsive rest restart restaurant restaurants restful resting restive restless restoration restore restored restores restoring restrain restrained restraining restraint restrict restricted restricting restriction restrictions restrictive restricts restroom restructure restructuring rests result resulted resulting results resume resumed resumes resuming resumption resurface resurgence resurgent resurrecting retail retailer retailers retain retaining retains retake retaliate retaliated retaliation retaliatory retelling retendered retention rethink rethinking retire retired retirees retirement retires retiring retraction retracts retreat retreated retreating retreats retrial retrieve retrieved retro retrospect retrospective return returned returning returns reunification reunification' reunion reunions reunite reunited reuniting reusable reuse revaluation revamp revamped reveal revealed revealing reveals revelations revelatory revelers revellers revelry revenge revenue revenues revered reversal reverse reversed reversing review reviewed reviewing reviews revise revised revises revising revisit revisited revisits revival revive revived revives reviving revocation revoir revoked revokes revolt revolutions revolve reward rewarded rewards reworked rewrite rewriting rewritten rhetoric rhetorical rheumatoid rhymes rhythm rhythms rice rich richer richest rid riddled ride rider riders rides ridges ridiculous ridiculous' riding rifles rifling rift rifts rigatoni right right-wing rightly rights rightwing rigid rigorous riled ring ringgit ringing ringleader rings ringtone riot riots ripe ripped ripping ripple rise risen rises rising risk risk' risk-free risked risking risks risky rites ritual ritualists rituals rival rivalries rivalry rivals river-basin river-side road roadhouse roadmap roads roadside roadworks roaming roared roast roasted roasting robbed robberies robbers robbery robbing robe robot robotic robotics robots robust robust' rock rock-bottom rocked rocket rocks rocky rode rogue role role' roles roll roll-out rolled roller roller-coaster rollercoaster rolling rollout rolls rom-com romance romances romantic romcom romp roof roofs rooftop rooftops room rooms rooted roots rope ropes rose roster rosy rotating rough roughly round round-the-clock round-up roundabout rounded rounding rounds roundtable' roundup rout route routes routine routinely routines row rows royals royals' royalties royalty rub rubber rubbish rubble rugged ruin ruined ruining ruins rule ruled rulers rules ruling rulings rumbles rumored rumors rumour rumoured rumours run run-up runaway rundingan rundown runner runner-up runners running runoff runs runway rupee rupiah rupture rural rush rushed rushes rushing sa saameyn saaray sabotage sack sacks sacred sacrifice sacrifices sacrificing sadly sadness safari safe safe-haven safeguard safeguarded safeguarding safeguards safely safer safest safety saga sagas said sail sailing sailor sailors salad salaries salary sale sales salmon salt salvage same same-sex sample samples sanction sanctioned sanctions sanctions-busting sanctuaries sanctuary sand sandbox sandwiches sangas sanitary sanitation sanity sank sannadka sapphic sat satanism satellite satellite-based satellites satirical satisfaction satisfied satisfy satisfying saturated sauce sauces sausage sausages save saved savers saves saving savings savour savoury saw saxiixay say saying sayonara says scaffolding scalable scale scales scaling scalp scam scammer scammers scams scan scandal scandalous scandals scandium scanner scanning scans scarce scarcity scare scared scares scarf scarier scary scathing scattered scattering scenario scenarios scene scenery scenes scenic scent sceptical schedule scheduled schedules scheme schemes scholar scholars scholarship scholarships school school-based school-choice schoolchildren schooling schools sci-fi science-fiction scientific scientist scientists sclerosis scoop scooped scoops scope scorching score scorecard scorecards scored scores scoring scour scourge scramble scrambled scrambles scrambling scrap scrapped scraps scratch scratches scratching screen screened screening screenings screenplay screens screenshots screenwriter screenwriting screws script scroll scrolling scrutiny scuffle sculptural sculpture scum se seabed seafarers seafood seafront seal sealed seals seamless seams search search-and-rescue searched searches searching searing seas seaside season season-high seasonal seasoned seat seated seating seats seawater sebagai sec secession second second-half second-largest secondary secondhand seconds secrecy secret secretaries secretly secrets sectarianism sections sector sectoral sectors secular secure secured secures securing security sedan sediment see seed seeds seeing seek seekers seeking seeks seem seemed seemingly seems seen sees segment segments seismic seize seized seizing seizure seizures sektor seldom select selected selectees selection selections selective selectively selectors selects selepas self self-contained self-defeating self-defence self-defense self-determination self-driving self-indulgence self-interest self-praise self-proclaimed self-reflection self-reliance self-reliant self-respect self-ruled self-sufficiency self-sustaining selfies selfishness sell sell-off seller sellers selling selloff sells semester semiconductor semiconductors seminar semua senatorial send sending sends senior seniors sensation sense senses sensitive sensor sensors sensory sent sentence sentenced sentences sentencing sentiment sentiments sepanjang separate separated separately separates separating separation separations separatist sequel sequels sequence sequences sequinned sergeant serial series series-deciding serious seriously serta servant servants serve served server servers serves serviced servicemen services servicing serving serwisu session sessions set setback setbacks sets setting settle settled settlement settler settlers settles settling setup seven seven-day seven-month seven-seater seven-year sevens several severance severe severed severely severity sewage sewerage sex sexist sexual sexually sh shabu shacks shade shades shadow shadows shady shake shake-up shake-ups shakes shaking shaky shall shallow sham shambles shame shaming shampoo shape shaped shapes shaping shaqaalaha share shared shareholder shareholders shareholders' shares sharing shark sharp sharpened sharpening sharpens sharper sharply shattered shattering shaved shaving she she'd she'll shed shedding sheds sheer sheet sheets shelled shelling shells shelter sheltering shelters shelves shift shifted shifting shifts shine shines shining ship shipbuilders shipbuilding shipment shipments shipped shipping ships shipwreck shipyard shirt shirtless shit shock shocked shocking shockingly shocks shockwaves shoe shoemaking shoes shook shoot shooter shooting shootings shoots shop shop-bought shopkeeper shopkeepers shopper shoppers shopping shops shore shoreline shores short short-stay short-term shortage shortages shortcomings shortcuts shorten shortened shorter shortest shortfall shortfalls shortlist shortlisted shortly shot shotgun shots should shoulder shoulders shouldn't shouted shouting show showcase showcased showcases showcasing showdown showed shower showering showers showery showing shown shows shrimp shrine shrink shrinking shut shutdown shutdowns shuts shuttered shutters shutting shy si sibling siblings sick sickening sickle sickness side side-by-side sidelined sidelines sides sides' sideways siege sight sighted sighting sightings sights sign signal signaled signalling signals signature signatures signed significance significant significantly signing signs silence silent silhouette silhouettes silk similar similarly simmering simple simpler simplest simplified simplifies simplify simply simulate simulation simulations simultaneous simultaneously since sincere sindiket sing singer singer-songwriter singers singing single single-day singles sings sink sinkhole sinking sinks sinus sip sipping sirens sister sister-in-law sisters sit sit-at-home sit-in sitcom site sites sits sitting sittings situated situation siu six six-day six-figure six-hour six-month six-month-old six-page six-year six-year-old sixth sixty size sizes skate skating skeleton skeletons skeptical skepticism sketch skewers ski skidded skied skies skiing skill skilled skills skin skincare skinimalism skip skipped skipper skulls sky sky-high skydome skyline skyrocketed skyscraper slain slammed slamming slams slapped slaps slash slashed slate slated slavery slaw sleek sleep sleeping sleepless sleet sleeves slept slew slice slid slide slight slightly slip slipped slippery slips slogan slogans slop slope slopes slopestyle slot slow slowdown slowed slower slowest slowing slowly slows sluggish slump slumped slur small small-cap small-denomination small-town smaller smaller-scale smallest smart smarter smartphone smartphones smash smashed smashes smear smell smiling smog smoke smoke-free smoking smoky smooth smuggle smuggled smugglers smuggling snack snacks snag snake snakes snap snapped snaps sneak sneaks sniper snipers snooker snoring snow snow-bound snow-covered snow-white snowball snowboarding snowbound snowfall snowmelt snowy snub snubbed snubs snuff so so-called soaked soaking soap soar soared soaring soars soba sober sobering sobriety social socialisation socials societal societies society socio-economic socioeconomic sociologist soda sodium-ion sofa soft soften softer software softwood soggy soil soils solar solar-powered sold sold-out soldier soldiers sole solely solemn solicit solid solidarity solitary solo solution solutions solve solved solving som some somebody somehow someone something sometime sometimes somewhat somewhere somoni soms son son' song songs songwriter songwriters sonic sons soo soon sooner soothe soothing sophisticated sorcery sore sorry sort sorted sorting sorts sosial sought sought-after soul soul' soums sound sounded sounding sounds soundscape soundtrack soup souped-up sour source sources southeastern southwestern sovereign sovereignty sp spa space space-based spacecraft spaces spacetime spacewalk spacewalks spacious spaghetti spam span spanned spanning spans spare spared spark sparked sparking sparkle sparkling sparks sparse spas spat spate spatial speak speakers speaking speaks special specialised specialises specialising specialist specialists specially specials specialty species specific specifically specifications specified specify spectacle spectacular spectator spectators spectrum speculation speech speeches speed speedboat speeding speeds spell spells spend spenders spending spends spent spheres spice spices spicy spike spiked spiking spill spills spin spin-off spinner spinners spinning spinoff spins spiralling spirit spirits spiritual spirituality splinter split splits spoil spoiled spoils spoke spoken spokesman spokesperson spokeswoman sponge sponsor sponsored sponsoring sponsorship sponsorships spoons sporadic sporting sports spot spot-on spotlight spotlighting spotlights spots spotted spotting spouse spouses spox sprained sprawling spray sprayed spread spreading spreads spree spring sprouts spur spurred spurring spy spying spyware sqm squad squads squandered squandering squares squeeze squeezed squeezes squeezing squint' squishy sta stab stabbed stabbing stabbings stabilised stability stable stablecoin stack stacked stadiums staff staffer staffers staffing stage staged stages staggering staging stagnant stagnating stain staircase stake stakeholders stakes stalemate stalking stall stalled stalling stalls stalwart stampede stamps stance stand standards standby standing standings standoff standout stands standstill staple staples star star-filled star-studded stardom stargazing staring stark starlet starred starrer starring stars start start-up start-ups started starting startling starts startup startups starved stat state-controlled state-funded state-owned state-run stated statement statements statesmen statewide stating stationed stationery stations stats statue stature status statutory staunch stay stay-at-home stayed staying stayover stays steadfast steadfastly steadfastness steadily steady steal stealing steals stealth steamy steel steep steeped steepest stellar stem stemming stems step step-by-step stepped stepped-up stepping steps stepson stereotypes stern stew stick stickers sticking sticks sticky stiff stigma still stillbirths stills stimulant stings stint stipulate stipulated stir stirred stirring stock stock-market stocked stockpile stockpiled stockpiles stocks stoic stoke stoked stole stolen stomachs stomper stone stones stood stool stools stop stopover stopped stopping stops storage store stored storefront stores stories storm stormed storms story storyline storylines storytellers storytelling str straight straightforward strain strained straining strains stranded strange stranger strangers strangest strategic strategically strategies strategist strategists strategy strawberry stray streak streaks stream streamer streamers streaming streamline streams street' streets streetwear strength strengthen strengthened strengthening strengthens strengths stress stress-free stressed stresses stressful stressing stretch stretched stretches stretching stricken strict stricter strictly stride strides strike strike' striker strikes striking string stringent stripped stripping strips striving stroke stroll strong stronger strongest stronghold strongholds strongly struck structural structurally structure structured structures struggle struggle' struggled strugglers struggles struggling stubborn stuck student student-led students students' studied studio study studying stuff stuffed stumble stumbles stun stunned stunning stunt stunts stupid stupid' style styling stylish stylist su sub-saharan sub-zone subcommittee subdued subject subjected subjective subjects submarine submerged submission submissions submit submits submitted submitting subordination subpoenas subscribers subscribing subscription subscriptions subsea subsequent subsequently subsidiary subsidies subsidised subsidy subsistence substance substances substantial substantially substantive substitute subtitles subtle suburb suburban suburbs subway succeed succeeded succeeds success successes successful successfully succession successive successor succumbed such suck sudden suddenly sue sued sues suffer suffered suffering suffers sufficient sufficient' sufficiently sugan sugar suggest suggested suggesting suggestion suggestions suggests suicidal suicide suing suit suitable suitcase suite suites suits sulfur sum summaries summary summed summer summit summits summoned summons sums sun-soaked sunglasses sunken sunlight sunny sunrises sunset sunsets sunshine superb supercharge supercharges superconducting supergroup superhero superintendent superlatives supermarket supermarkets supermoon supermoons supernatural supernova superpower superpowers superquiz superstar superstardom superstars superstitions supervision superyachts supplement supplementary supplements supplied supplier suppliers supplies supply supplying support support' supported supporter supporters supporting supportive supports supposed suppress supremacy surcharge surcharges sure surety surf surface surfaced surfaces surfer surge surged surgeon surgeons surgeries surgery surges surgical surging surname surp surpass surpassed surpasses surpassing surplus surprise surprised surprises surprising surprisingly surreal surrender surrendered surrendering surrendering' surrenders surrogacy surround surrounded surrounding surroundings surveillance survey surveyed surveys survival survive survived survived' surviving survivor survivors sushi suspect suspected suspects suspend suspended suspending suspends suspense suspenseful suspension suspensions suspicion suspicions suspicious sustain sustainability sustainable sustained sustaining susulan swallowed swamp swamped swansong swap swapped swaps swarming swarms swaths sway swear swearing sweat sweating sweep sweeping sweeps sweet sweetness sweets swells sweltering swept swiftly swim swimmers swimming swims swing swings swipe swirls switch switched switches switchgear switching swoops swore sworn swung symbol symbolic symbolism symbols sympathy symphonic symposium symptom symptoms syndicate syndicates synthesizer synthetic syringes system systematically systemic systems tab table tabled tables tablet tablets tabs tackle tackled tackles tackling tactic tactical tactics tad taekwondo tael tag tagged tagline tahap tahun tailing tailoring tails take take-home takeaway takeaways taken takeoff takeover takeovers takes taking talc tale talent talented talents tales talk talked talking talks talks' tall tallest tallow tally tame tangible tank tanker tankers tanks tap tape taped tapestry tapioca tapir tapping taps target targeted targeting targets tariff tariffs tarnished tart tarte task tasked tasks taste tastes tasting tasty taught tausaga tax taxation taxes taxi taxiing taxis taxonomy taxpayer taxpayers tayo tea teach teacher teachers teaches teaching teachings team team-mate teamed teammate teammates teams teamwork tear tears teas teased teaser tech tech-savvy techlash technical technician technique techniques techno technological technologies technology techs tectonics tedious tee teen teenage teenager teenagers teens telecast telecommunications telecoms telehealth telephone telescopes televised television tell telling tells tellyexpress temperature temperatures template temporarily temporary temptation tempting ten tenants tend tended tendency tender tendering tenders tenfold tennis tenor tens tense tension tensions tent tentative tentatively tenth tents tenure tequila terhadap term termed terminals terminated termination terminology terms terrace terrain terrestrial terrible terribly terrified terrifying territorial territory terror terror-free terrorism terrorist terrorists terrorists' terrorized testament tested testified testify testifying testimonies testimony testing testosterone tests tetapi text textbooks textile texts texture textured th tha than thanaka thank thanked thankful thanking thanks thanksgiving that thatched thaw the theaters theatres theatrical thecontinue thefts their theirs them thematic theme themed themes themselves then theoretical theories theorist theory theory' therapeutic therapies therapist therapists therapy there there'll thereby therefore thermal these they they'd they'll they're they've thick thigh thin thing thing' things think thinkers thinking thinks third third-country third-largest third-party thirds thirst thirsty thirteen thirties thirty this thorny thorough thoroughly those though thought thought-provoking thoughtful thoughts thousand thousands thrashing thread threadbare threat threat' threaten threatened threatening threatens threats three three-act three-day three-dimensional three-game three-legged three-match three-month three-night three-part three-person three-to-six-month three-way three-wheelers three-year three-year-old threshold threw thrill thrilled thriller thrillers thrilling thrills thrive thrived thrives thriving thro thronged through throughout throw throw-in throwing thrown throws thugs thumb thunderstorms thundery thus thwart thwarted tick ticked ticket ticket-purchasing ticketing tickets ticking ticks tidak tide tidy tie tied tiers ties tight tight-knit tighten tightened tightening tightens tighter tightly tightness tiles till tillers timber time timed timeframe timekeeping timeless timeline timelines timely timetable timing tin tindakan tinfoil tinggi tints tiny tip tipped tipping tips tirade tiramisu tired tired' tirelessly tirsan tissue titah title titled titles to to' to'alua to'atasi to-do toaster toasts tobacco tocontinue today toddies toddler toddlers together togetherness toilet toilets tola told tolerance tolerate toll tolling tolls tomato tomorrow ton tone tones tongue tonight tonne tonnes tons too took tool toolkit tools toothpaste top top-down top-flight top-performing top-rated top-spending topic topical topics topped topping topple toppled toppling tops torched torches tore tormented tornado torque torrent torrential torture total totaled totaling totalling totally totals totem touch touchdown touchdowns touched touches touching tough tougher toughest tour touring tourism tourist tourists tourists' tournament tournaments tours tout touted touting touts toward towards towels towering towers townhouses towns toxic toxic' toxicity toy toys trace traced traces tracing track track' tracked tracker trackers tracking tracks trade trade-in traded trader traders trades trading tradition traditional traditionally traditions traffic trafficked trafficker trafficking tragedies tragedy tragic tragically trail trailblazer trailer trails train trained trainer training trains trait trajectories trajectory tram trampling tranche trans transaction transactions transatlantic transfer transferred transfers transform transformation transformational transformations transformative transformed transformers transforming transforms transfusion-dependent transgender transition transitional transitions transits translate translates translating translation transmission transmitted transnational transparency transparent transplant transplantation transport transportation transported transporting trap trapped trapping traps trash trauma traumatic traumatise travel traveled traveler travelers traveling travelled traveller travellers travelling travels trawlers treacherous treasure treasurer treasures treat treated treaties treating treatment treatments treats treaty tree trees trek trekked trekking treks tremendous tremor trend trending trends trial trials tribal tribes tribunal tribunals tribute tributes trick tricked tricks tricky tricolour tried tries trifecta trigger triggered triggering triggers trilateral triliun trillion trilogy trimmed trio trip tripartite triple triple-double triple-murder tripled triples triplets tripling trips triumph triumphal triumphs trolley trolleys trolls troop troops trope trophies tropical trouble troubled troubling trough trousers truce truces truck trucking trucks true truly trunks trust trusted trusting trusts truths try trying tsunami tub tuberculosis tubes tuck tucked tuition tulips tumble tumbled tumor tumors tumour tumultuous tune tuned tunes tunnel tunnels turbine turbo turbulence turbulent turmoil turn turnaround turned turning turnout turnover turns turquoise turtle turtles turut tweak twelve twice twice-weekly twin twinkling twins twist twisted twists two two-day two-episode two-goal two-minute two-month two-part two-step two-thirds two-time two-way two-week two-wheelers two-word two-year two-year-old ty tycoon tying type types typhoon typhoons typical typically typology tyranny tyres t\xE0i ubiquitous ufabet ugali ugu ultimate ultimately ultimatum ultrasound ultraviolet umbrella umbrellas unable unacceptable unafraid unanimous unanimously unanswered unapologetic unapproved unauthorised unauthorized unavailable unavoidable unaware unbeaten uncanny uncertain uncertainties uncertainty uncertainty' unchanged uncharted unchecked uncle unclear uncomfortable unconfirmed unconstitutional unconventional unconvinced uncover uncovered uncovering uncovers uncrowded undeclared under underage undercover undercuts underdog underestimate underestimated underestimating undergo undergoing undergone undergraduate underground underlined underlining underlying undermine undermined undermines undermining underneath underperforming underpinned underpinning underscore underscored underscores underscoring undersea underserved understand understandable understanding understands understated understood understory undertake undertaken undertakers undertaking underwater underway underwent underworld undisclosed undiscovered undo undocumented undone undulating unearned unearthed unearths unease uneasy unemployed unemployment uneven unexpected unexpectedly unexplored unfair unfairly unfamiliar unfazed unfinished unfold unfolded unfolding unfolds unforgettable unfortunate unfounded unhappy unhealthy unhindered unicorns unidentified unified unifies uniform uniforms unimpeded unintended uninterrupted unions unions' unique uniquely unite unites units unity universal universities unjustified unjustified' unknown unlawful unlawful' unleash unleashed unless unlicensed unlike unlikely unlimited unloaded unlock unlocked unlocking unmanned unmarked unmet unmissable unmistakable unmoving unnamed unnecessary unnoticed unofficial unopposed unpack unpaid unparalleled unpick unpleasant unpopular unprecedented unpredictable unprepared unprocessed unprotected unproven unprovoked unpublished unravelling unrealistic unrealized unregistered unregulated unrelated unreliable unresolved unrest unrestricted unsafe unseat unseen unsettling unsold unsolicited unsolved unspeakable unspecified unspent unstable unsuccessful unsure unsuspecting untangle untapped until untimely untitled untuk unused unusual unusually unveil unveiled unveiling unveils unverified unwanted unwavering unwell unwilling unwillingness unwind unwritten up up' upbeat upcoming updated updates updating upend upended upending upgrade upgraded upgrades upheaval upheld uphill uphold upholds uplifting upload uploads upon upright uprising uprisings uprooted ups upset upside uptick upward upwards uranium urban urge urged urgency urgent urgent' urgently urges urging urine us us' usage use used useful user users users' uses usher ushered ushering ushers usia using usual usually utility utmost uu vacancies vacant vacate vacation vacations vaccinated vaccination vaccine vaccines vacuum vacuums vague valid validating valuable valuables valuation valuations value value-added valued values valve vampire vandalism vandalized vanish vanished vantage variable variation variations varied varies varieties variety various varsity varying vast vastly vault veena veered veg vegan vegetable vegetables vegetarian vegetation vehicle vehicles veld vendor vendors vengeance vents venture ventures venue venues verbal verbally verdict verdicts verge verification verified verify verifying versatile verse version versions versus very vessel vessels vested vet veteran veterans veterinary veto vetoes vets via viable vibes vibrancy vibrant vice-presidential vicinity vicious victim victims victims' victories victorious victory video videos view viewed viewers viewership viewing views vigilance vigilant vigilante vigorous vile vile' village villager villagers villages villain villas vineyard vineyards vintage vinyl violate violated violates violating violation violations violence violence' violent violently violinist viral virtual virtually virus viruses vis visa visa-free visas visibility visible visibly vision visionary visions visit visited visiting visitor visitors visits visual visuals vital vitamin vivid vocabulary vocal vocalist vocation vocational voice voices voicing volatile volatility volcanic volcano voltage volume volumes voluntary volunteer volunteered volunteering volunteers von vote vote-rigging voted voter voters votes voting voucher vouchers vow vowed vowing vows voyage voyages vs vulnerabilities vulnerability vulnerable vultures vying wa wackiest waded wafts wage wages waging wait waited waiting waits waive wake waking walk walked walking walks wallet wallets walls wander waning want wanted wanting wants war war' war-damaged war-ravaged war-torn wardrobe wardrobes warehouses warfare warhead warlord warm warmer warmest warming warmly warmth warn warned warning warnings warns warplanes warrant warrants warring warrior wars wars' warship warships wartime wartorn wary was wash washcloth washed washes washout wasn't waste waste-to-energy wasted wasteful wastewater wasting wat watch watchdog watched watches watching watchlist watchmakers watchmaking watchnight water waterfall waterfront waterfronts waters watershed waterway waterways wave wave' waved waver waves waving waxaa way way' ways we we'd we'll we're we've we-cannot-do-it weak weak-willed weaken weakened weakening weakens weaker weakest weakness weaknesses wealth wealthier wealthiest wealthy wean weapon weapon' weaponise weaponize weaponized weapons wear wearable wearing wears weary weather weather-related weathered weathers weaves webcast webinar webpage website websites webtoon wedding weddings wee weed week week-long weekdays weekend weekends weekly weeks weigh weighed weighing weighs weight weight-loss weightlifting weights weird weirdest welcome welcomed welcomes welcoming welfare well well' well-being well-deserved well-known well-wishers well-worn wellbeing wellness wellpoint welome went were weren't werewolf westerly wet wetland wetlands whales what whatever wheat wheel wheelchair wheelchairs wheelie when whenever where whereabouts whether which whil while whimper whip whirlwind whisky whispers whistleblower whistleblowers whistled white-ball whitewash who who've whole wholesome wholly-owned whom whopping whose why wi wicket wickets wide widely widen widening widens wider widespread widow wield wife wild wildcats wilderness wildest wildfire wildfires wildlife wildly will willing willingly willingness win win-win wind windfall window winds windy wine wines wing winger wings winless winner winners winning wins winter winters wintry wiping wireless wires wiring wisdom wise wish wished wishes wishing wit witch with withdraw withdrawal withdrawing withdrawn withdrew withheld withholding within without withstand witness witnessed witnesses witnessing wizarding woes woke woman womanhood women women-led won won't wonder wondered wonderful wonderfully wondering wondrous wooden woods woodworking wool woollen woolly wor word worded wording words wore work work' worked worker workers workers' workforce working working-class workings workload workloads workout workouts workplace workplaces works workshop workshops workspace world-class world-famous worlds worldwide worn worried worries worry worrying worse worse' worsen worsened worsening worship worshippers worst worth worthwhile wou would wouldn't wound wounded wounds woven wrap wrapped wrapping wraps wreaking wreath wreckage wrestler wrestles wrestling wretched writ write writer writers writers' writes writing wrong wrong' wrongdoing wrongful wrongly wrote xaaladda xawaaladaha xenophobia xiray y-o-y yacht yachts yard yards yea year' year-end year-long year-on-year year-over-year year-round yearbook yearlong yearly years years-long yeast yeelan yellow yen yesterday yesteryear yet yield yielded yields yoga yoghurt you you' you'd you'll you're you've young younger youngest youngster youngsters your yours yourself youth youthful youths yuan yum zeitgeist zero zero-carbon zero-tolerance zeros zinc zloty zodiac zombie zones zoo \xFAr", both: "aerospace agency agriculture alien ambassador ambulance amendment amnesty arena armed army arts assisted associated atomic attorney authorization auto aviation awake awards banana bang basket battalion beach betrayal beverages bitcoin blind blue blunt board bone bounty box boxers boy boys' breaking bridge brigade broadcasting brothers bulletin bully ca cables cafe canal casino cathedral cave census center central centre chairman channel charger charity charter chatbots cheers chic church circuit city civil clan cliffs coast cohesion cold collector college communications communist consortium constellation constituency coordinating corridor cottage countering court creations cross crown customs database day day' defence defender defenders defense deputy desk dev diamonds district domain doomsday dots eastern editor education egg electoral embassy emirate empire engineering entertainment entrepreneurship environment equestrian exchange express fantastic fantasy fat federal finance fisheries flames flick flip floating foods foreign forest fund games garden gate general girls' globe gong gospel governor grab grade graduate grant gravity gray great green guard guards guy hallmark hang happy haven headquarters health heights highest-grossing highway highways hobby holder honorary honour hoon hospital hub hydrogen icons idol imperial impossible inclusion index inquiry insider instrument integrated international invite island jacket jackpot jazz journal judiciary junior jurisdiction labor labour lakes laptop layer le legend legislature levy liberty library limited line link liquefied lithium litigation magic mai mansion manufacturers marine mark martyr mayor medicine mega memorial metals metropolis minerals mint miracle mirror miss mitigation mobility monarch mountain mouse municipal municipality museum national nativity nerves network new news newspapers newsroom nice night' northern obsession ocean office organisation overseas pages pan parish parks party password pastor pensions peoples peoples' petroleum pharma pharmaceutical philosopher physics pink plain plateau playoff poles police premium presidency press prevention prize probation productions progressive protection publicity quarters radar railway ranch rapid read referendum refinery registry representative representatives revelation revision rivers riverside root roundtable rugby salon science sea seasons section senator senators service settlements seventh sheep shields silver situations smile soccer socialism socialist sorrow southern southwest sphere sport springs stamp standard state station steer studies styles sun sword te telescope temple terminal test textiles theater theft thieves tiger tower town transit translated troubles truth twenty ugly underwear unit universe update upper utilities van warehouse wells whale windows wonders wood world world' written year years' yes zone", maybe: "academy act administrator affairs airlines airport al alliance archbishop arsenal ashes assembly association authorisation authority bank basin battlefield bell bite black bowl budapest bull bureau cabinet caps cardinal carnival chamber championship championships checkpoint chiefs chow cliff co command commerce commission commissioner committee constable constitution corporation cotton council county dan dawn del democratic department desert division doctrine dragon earth east economics emir excellence feast fed federation festival formula forum foundation gardens golden gov grand graphic ha hall harbour hemisphere hill hills honours house indigenous insight interactive intercept interior islands jalan justice ke king kingdom la lab lad lake li liberal liberation lion lottery lotto lunar ma mall march metro middle millennium minister ministry monetary moon mosque mount nations navy ng north orange organization outreach palace parade paradise park parliament pen petrochemical pier po pope port premier president prime prix prosecutor publisher punch queen radio red reef reserve revolution revolutionary river royal sai secretary secretary-general shell shield south speaker square stadium states states' statistics steam street strip studios super swift territories theatre tigers times township tribe trophy turkey union university valley vice vice-president villa volleyball wall ward warriors west western white yang yule", rare: "aback abashed abbess abbey abbot abbreviated abbreviation abdomen abdominal abductions abnormal abolition abolitionist aboriginal abrupt abs absently absolutism absorbed absorption abstracts absurdly acacia accelerant accelerator accent accessibility accessory accompaniment accompany accordingly accordion accredited accusation ache achiever aching acid acidic acne acquaintance acquirer acquires acquits acre acrobat acronym actresses adamant adaptive adapts adc addict addicted additionally additions additive adept adherence adjective adjoining adjunct adjustable adjutant administer administratively admiralty admiration admiring adobe adolescence adolescent adopters adoptive adorned adrenaline adrift adultery adulting adventurer adversary advert advertises aerobic aerobics aerodrome aerodynamic aeronautical aeronautics aerosol affaires affective affiliates affinity affirmative affirms afflicting affluent aforementioned aft afterimages afterlife aggregate aggregation aggregator agile agitation agrarian agribusiness agric aground aho ahu aiding ailing airbase airfield airlift airplay airship akin albeit alcoholism alderman ale alec ales alexia algae algebra algebraic algorithmic aliyah allegro allergic alleviate alley allied alligator alloy alloys almighty almond alp alright als alteration altering alternate alternately alternating alternatively alters altitude alumni alumnus amalgamation amari amaryllis amazed amazement amazingly ambiguity ambiguous ambivalent amen amicably amino amla amnesia amour amp amplifier amplitude amulet amusement amusing anaconda anaemia anal analogous analogue analogy analytic analytical anarchist anarchy anatomical anatomy ancestor angel angelic angelica angled anglophone angrily angular animator annals annex announcer annoyance annoyed annuls anomaly ant antagonist antenna antennae anterior anthology anthrax anthropological anthropologist anthropology anti antibody antigen antiques antiquity antiseptic anxiously anytime apartheid apathy ape apec aperture apical apocalyptic apod apologetic apomorphine apostolic apostrophe appalled appalling apparatus apparel appellate appetizer applauds appraisal apprehension appropriated approximate approximation apron apsara aquarium aqueduct arancini arbitration arbitrator arbor arboretum arcade arch archaeology archaic archdeacon archduke arched archeological archery archival archway ardent arf argent argus argyle aria aristocracy aristocratic arithmetic ark armada armament armchair armenians armistice armor armored armory armour armoury aroma aromatic arose arousal aroused arranger array arrears arrogant arrondissement arrow arterial artery articulated artifact artifice asap asbestos ascended ascending ascension ashamed ass assassin assassinate assaulted assertion asshole assignment assigns assimilation assortment assuming assure assyrians asterisk asteroids asthma astonished astonishment astrological astrometry astronomers astronomical atheist athletic atrium atrophy attaboy attach attachment attain attire attribute atypical auctions audible auditorium auditory augmented auspicious authoritarian authoritative authorship autobiographical autopsy autosomal auxiliary ave avenge avian aviator awakening awesome awhile awkward awkwardness awoke axel axes axial axle axon aye azure baa babe baccalaureate backfiring backpack backside backstroke bacon bacterium badge badger badly bae baffling bafta baggage baiting bake bakers bakery balan balas ballast balthazar bam bandage banded bandi bandit bandleader bandwidth banjo banker banknote bankroll banquet bao baobab barbarian barbaric barbecue barbed barber bard bardish barefoot bares barge baritone bark barked barking barley barn baroness baronet baronetcy barony baroque barracks barracuda barre barreling barren barrio barrister barry bartender basal basalt baseman basilica basilisk bastard bastards bastion bathhouse batman bats batsman batted battlefields battlefront battleship bayou bayside bazaar beaching beak bean beard bearded bearer beatable beau beaux beaver beck bedrock bedside beech beek beers beetle beggar begged begging beginner begs behaved behavioural behemoth behold beige bela belatedly believer bella bellied belly belt belts bena bender bending benefactor benefitting benevolent benign benni benny berg berry berserk bertha beshear bestie bestseller bestselling beth betsy bewildered bey biased biathlon bibi bibliography biceps biennial bifurcation biker bikes bile bilingual billboard billing bind bing bingo bini biochemistry biographer biography bioluminescent biomedical biometric biotech biplane bipolar birch birders birdman bis bisexual bishopric bishops bison bitch biting bitten bitterly bittersweet biz blackberry blackbuck blackened blacker blackish blackmailing blackness blacksmith bladder bladed blah blair bland blank blankly blasphemous blasted blazers bleak bled bleed blended bless blew blinded blindness blinking bliss blond bloodbath blooded bloodied bloodline bloodshed blouse bluegrass bluff blurs blush blushes blushing boar boarded boardwalk boater bobbed bobwhite bodes bodied bodily bodyguard bog boiled boiler boldest boldly bolivar bollocks bolsters bolt bombardier bombards bombshell bonanza bonding bones bonito bonnet bony boo booby boogie booklet bookmark bookshelf booms boosters boot booth bootstrapping booze boozy bop bora bore bored borne borough bot botanic botanist botnet bottled bottleneck bouquet bourgeois bowman boyce boycotting braced bracelet bracket brad bragged braid braided braking bran branched branching brandy brant brat bravery bray breads breakaway breakdancing breaker breakfasts breasts breaststroke breathalyzer breathed breathless bred brenda brethren brew brewer brewery brewing brickbat brics bridal briefcase briefs brigadier brightens brightly brightness brim bristle brittle bro brood brooding brooks broom brothel brotherhood brow brownish brows bruise bruised brulee brunette brut brutally brute bubba bubbling bubbly buckle buckling bud budding budge buff buffet bug buildable builder bulb bulge bulging bulkhead bulldog bullock bullshit bum bump bun bundles bungalows bungled bungling bunk bunker bunny burgess burglar burglars burials burr bury busted buster busting busts butch butchering buttermilk button buzzed bye byte cab cabaret cabbage cabin cache cacti cactus cad cadaver cadence cadet cafeteria caffeine cages calcium calculate calculated calculating calculus caleb calf caliber caliph caliphate callers calming calmly calves camel cameo camouflage campo campuses canals canceling candidacy candlelight canel canine caning canning canoe canon canonical cantata cantor canyon capitalist carat caraway carbonate cardiac cardigan cardiologist careless caress caressing carmine carnegie carousel carp carpenter carpool carrot cart cartel carter cartilage carver casa cascade cashier casket casserole caste casually catalogue catalyst catalytic catcher catchment catechist cater catfish catharsis causal cautionary cavalier cavaliers cavalry caveat cavendish cavern ceases cedar celeriac cellar cello cellular censored censors censorship centenary centralise centralized centrally centric cepa cereal cerebral cerebrovascular ceremonial cern certify cervical chainsaw chairperson chalk chamberlain champ chancel changers chant chap chapel chaplain chapman chapped characteristic characterization characterize charcoal chargers chariot charisma charred charta chartered chass chateau chatter chatting chawl cheapened cheddar cheek cheerful cheerfully cheerleading cheeseboard chemist chess chestnut chevalier chevron chew chewy chicane chick chiefly childish childless chili chilled chimney chimps ching chipmunk chippie chloride chlorine choke cholesterol chop chopped chopper choral choreographer choreography chorizo chorus chrome chromosome chronicle chronology chuckle chunk churchyard churned chutzpah cinder cinematographer cinematography cinnamon cipher circa circling circumstance cis cisco citation cite civilize clad clade clandestine clap clapping claps clarence clarinet clary clasp classification classify classmate clat claw clawed cleaned cleans cleanses cleavage clement clench clenched clergyman cleric clerical climates climatic climax cling clipped clippers clit clitoral clockwise clone closeness closet closeup cloudy clover clown clubhouse clueless clumsy clung clustered clutching cmat coarse coated cobra cobweb coca cochlear cock cockfighting cockpit cocky coco cod coddle codebase coded codetermination codex codify coefficient cofounder cognition coil coinage coincidentally coined cola coldly coleen collar collarbone collared colleen collegiate collier colliery colloquially colognes colombians colon colonization colonoscopy coloration colored coloring coloured colts comb combo comedic comical commandant commando commemorations commemorative commends commodore commotion communes communion commutes comparative comparatively compartment compass compassionate compatibility compatible compels competent competitor compiler complaining complexion compliant complicating compliment complimented compose composing composting comprehend comprehension compressing compressor comptroller compulsion computation compute comrade concealed conception conceptual concerto concierge concourse concurrency concurrent concurrently concussion condensed condiment condo condole condolence condom condor cone coney confederacy confederate confederates confess confessed confessing confidentiality confines conflicting confluence conform conformity confounds confuse confusing congenital congregational congresses conical conjecture conjunction connector conquered conqueror conquest conquistador conscious consciously conscription consecrated consecration conservatoire conservatory conserved considerate consist consisted consisting consolation consonant consort conspicuous constituent constrained constraint constructing consulate consult consultative consulting contactless container contemplative contend contender contestation contiguous continual continuously continuum contradictory contrary contrasted contrasts conundrum convection convent convention converse conversely converted converter convex convict convicts coo cooley cools coons coop cooperative coordinates cord cordless cores corkscrew cornerback cornered cornerstone cornice coronation coronavirus corporal corpse corpus correction correctional correctly correlated correlation correspond corrosion corrugated corsair corvette cosmetic cosmopolitan cot cote cotta cougar coulter counselor counterattack countertop countess coupe coupled courageous courthouse courtroom courtship covariance cove coven coward cowardly coworking coy crab cracker craftsman cramped crane crank cranky crap crappy crate cravings crawl crawlers crazed craziest creams crease creature creed creep creeps crescent crest criminalise crisp crispiest crispr crispy criterion criticise crocodile crocodiles croft croissant cronyism crook crooked crossbow crossfire crotch crouch crowning crows crucifix cruiser cruising crumble crumbles crumpled crunch crunchy crusade crusader crusher crust crypt crystalline cube cuckoo cue cuff cuffy cultivated cults cum cunning cupboard cupped cupping curate curator cure cured curiously curl curlew curling curls curly curriculums curry cursed cushion customized cutler cutter cyanide cyberspace cyborg cyclic cyclist cylinder cylindrical cynical daddy dado dads daemon dagger dahl daisy dammit damn damned damning damp damper dams dancer dander danes dangling dap darker darkly darlings dart darts dash dashboard dat dauphin dax daze dazed deacon deafening deb debating debunking debunks debutant decelerate decency decentralisation deceptive decidedly deciduous decimal declutter decoding decolonization decomposition decongestion deconstruction decorate decreases decreasing decreed decrees deed deeds def defected defector defibrillator deficiency definite definitively deforest deformation defunct degrading dehumanization dehydrogenase deity delegates deliciously delight deliverance dell deluxe demeanor demi demographics demography demonic demons demos den denim denomination denote dens density dental dentistry deportable deporting deposition depressed depressing deranged derelict derivation derivative derive derrick descendant descriptive descriptor desertification deserved deserving designate designates desired desktop despairingly desperately desperation dess destabilize destruct detachment detrimental deviation deviled devout dew dewatering dex dexter dhan diabolical diagonal diagram diagrams dialed diameter diary dick dickens dictated dictatorial dictionaries dictionary diddy didn dietary dieter dietitian differential differentiate differentiation differs diffraction diffuse diffusion digestion digger digit diligent dilute dilution dime dimensional diminutive dimly din dined diner dino diocesan dioceses directional directory dirk dirtbag dis disagreed disarray disbelief disbursements disciple disciplined discomfort disconnected disconnection discouraged discrediting discreet discrete discretion discriminatory discs discus disdain diseased disgrace disgraced disgraceful disguised disgust disgusted disgusting disk dislike disloyal disordered dispersal disperse displeasure dispose disposition dispossession disproof disqualified disquiet disregard disrepair dissatisfaction dissecting dissection dissemination dissertation dissipated dissolution dissolve distal distillery distinctly distinguishing distorted distortion distracted distracting distraught distressing disturb disturbed disused ditches dithered div diver divergent divests divinity divisional dizzy doc dockyard doctoral docudrama dodges dodgy doesn dogged doggy doh doll domes dominion domino donkey donny dons doodle doomed doorway dop dopamine dorm dorsal dotted doubtful dough doused dove dowager downbeat downer downfall downhill downloadable downloaded downstairs downstream downtime dowry drafted drainage drake drank draper draught drawer dreaded dreamer dresser driest drinker drip dripped dripping droning drown drownings drowns drugged drugstore drummers drumming drums drunken drying dryly dryness dsat dubious duchess ducks duct dude duel duelling duet duff duly dumbed dummy dun dung dungeon duped dur durable dusk dwarfs dwarves dwayne dwell dwelling dwindle dye dyed dyer dyke dynamo dysfunction dystopian earliest eastbound eastward ebony eccentric ecclesiastical eco economical ecstasy eddy edged edict edwards eel eels eff efficacy effortlessly efta ego egusi eighteen eighteenth eighty elastic elbow eldercare elders elector electorally electrically electrified electro electrochemical electrode electron electronically elemental elevator eleven elf elk elliptic elliptical elm elongated elongation elves emancipation embankment embarrassing embody embroidered embroidery embryo emerald emeritus emery eminent emitted empirical employed emptiness emptive emu emulate emulating enactment enamel enchantment enclosed enclosure encompass encore encouragement encyclopedia endeavour endemic ender endogenous endowment energetic engraver engraving enhancement enigmatic enjoyment enlarged enlightenment enlist enraged enriched enrichment enroll enrollment ensign ensued ensuing enthusiastically entirety entourage entropy enumerator enveloped environmentally enzyme ephemeral epidemiologist epilogue episcopal epithet epitome epoch eponymous epsilon equaliser equator equilibrium equipping equivalence erased erasure erect erection erica ernie ernst erotic err errant erratic erroneous erroneously ers eruption escapism escorted escorting escorts espresso essence est esteem estimation estuary eta etc etched eternity ethanol ether ethnicity etymology eucalyptus eureka evalue evangelist evenly eventual evidently evoke evolutionary examiner exasperated excavations excelled excerpt exchequer excitedly exclusivity excoriating excused excuses exemplar exhaust existent exited exiting exoplanet expansive experimentation experimenting expletive explode explorative explorer explosively expo exponential exportable exposition expropriation exquisite extant exterior extermination extinguisher extort extracts extradite extremism eyeball eyebrow eyewear eyre fab fable fabled fabrication fabulous facelift faction factual fae faerie faintly falcon falsely falter faltering fanaticism fandom fanfare fanny fantasia fantastically farc fart fascination fascism fascist fasher fashionable fastback fatty fauna faux favorably favors fay fearful fearlessly feasts feather featherweight feats feces feckless federations feds feeble feeder feisty felicity feline felled fellowships felon femicide feminine feminist femme fen fender fermented fern ferocious fertilizers fetal fetch fetches fetus feudal feuding fey fiat fickle fiddle fiesta fife fifteenth fig figurative filly filmography filtering fin finalist finch finder finely finery fingered fingerprinting fingertips finite fir fireball fireplace firestorm firmness firstborn firstly firth fisherfolk fisherman fishery fishes fission fist fisted fitch fivefold fives fjord flaky flame flaming flamingo flank flap flared flashback flashlight flatly flaunt flavored flawless flea fledged fledgling fleece flees fleeting flesh fletcher flex flexed flicker flickering flinch flinders fling flipping flirt flirts flop flopped flopping floppy floral floria flotilla flourishing flowering fluffing flung fluorescent flush flushed flushes flute flutter fluttering flyaway flywheel focal foe foil fold folder foley foliage follower folly fomo fond fondue font foodie fool fooled foolish footed forbade forbid forbidden forbidding forceful forcefully forcible fore forearm forecaster forefront forehead foreigner foreman forerunner forested forestry foreword forgetting forgive forgiven fork formulation forte forthcoming fortified fortunate fortunately forty forwards foundry fourteenth fowler foyer fracking fractured fragment fragmenting fragrances frail framing frankfurter frankly frantically fray fraying frays freaking freckles freeing freelance freestyle freeway freighter frequented friar frigate fright frightening frills frocks frog frontal fronted frost frown frowning froze fry fuck fufu fuller fumble fumbles fumes funerary fungal fungi funk funky funnel funniest furiously furnace furnished furrowed furry furthermore fuscous fuse fused fuselage futile futsal fuzzy gabba gable gabled gaffe gaffes gag gaga gage gal gala galactic gale gall gallant gallantry galley gamer gamma gaping garbage gardener garner garrison garth gasket gastropod gateway gavel gazettes gearbox gee geek geese genealogical genealogy genera genetically genetics genie genital geniuses gentleman gentlemen gentry genus geoengineering geographically geologic geologist geometric geometry gerd gerontocracy ghat ghee ghetto gigantic giggle giggling gin ginger gingerly giro giveaway glacial glacier gladly glancing gland glare glaze glazed gleam gleaming glee glen glide glider gliding glint glistening glittering globalization gloriously gloss glossy glove glover glows glucose glue glued gluon gnarly gnocchi gnome gnu goalkeeping goaltender gobbler goblin gobsmacked goddamn godfather gods goer goin goldie goo gooding goodnight goody gooey goofy goons goose gora gore gorilla gory gotta gouging gourmet governmental governorate graceful gracefully grad gradient graduating graduation graffiti graft gram grammar grammatical gran grandma grandpa grandstand grange granite graph graphical graphics grasping grassy grata grater gravel gravely gravitational grease greasy greedy greeks greenfield greenish greens greenwood gregg grego greyhound greyish gridlock griffin grill grille grimace grimes grimly grin grinned grinning grisly grit groan groaning groin grooming groove grotesque grotto grouper grove growl growling grudging gruesome gruff grunt guarded guardians guarding guber gubernatorial gui guido guild guillotine guise gully gulp gum gunk gunner gunners gunnery gunning gunpowder gunslinger gunter gurney gust gusts gutless gwen gymnast gymnastics gypsy hackney haggard haired hairy hale halfa halftime hallway halve hamburger hammering handball handbook handel handgun handicap handicapped handkerchief handler handmaid handsome handwriting hangar hank happily harass harassed harasses hardball hardcover harden hardened hardness hardwood hardy hare harmless harmonic harmonica harmonies harms harper harpsichord harpy harrow harshly hassle hassles haste hastening hastily hasty hatch hatcheries hauls haunts haute hawk hawker hawkins hawks hazel hazy header headlining headmaster headphones headstone healer heap heartbeat heartbreak hearted hearth heartland heater heath heather heaved heaving heavyweight heck hectare hedging heeding heel heft heigh heighten heiress heirloom helium helix heller hellish hellman hellscape helmet helplessly hem hen hence henley heraldic herb herding hereditary hermit hermitage heroic heroism heron hers hesitantly hesitate hesitation het heterosexual hey hibiscus hideous hierarchical hierarchy highball highlands highness hijack hijacking hilltop hilly hilsa hilt hind hinds hippo hipster hiss hitch hitching hitter hmm hoarse hobbit hobble hobbled hock hog hogan holiness hollowing holly holster holt homebuilder homecoming homeownership homeschooling homestyle homeward homework homewrecker hominin homogeneous homophobic homosexual homosexuality homozygote honestly honorable hood hooded hooker hooligan hoop hooper hoor hooves hopeless hopped hopper hoppers hopping horde horizontal horizontally hormone horned hornet horny horrible horribly horrified horrifyingly horseback horsepower horseshoe horst horticultural hose hospice hospitalization hostage hostess hotly hotshot hotter hound hourly houseboat housed householder housekeeper howler howling hue huff hugged hugging huh hui hulk hum humanist humid humiliating hummed humming hummus humorous humour hums hurley hurling hurrah hurricane hurried hurriedly hurry hurst hush hushed husky hut hydrate hydraulic hydrazine hydro hydroelectric hydrofoil hydropower hydrous hymn hyper hypnotic hypothermia hypothesis hypothetical hysteria hysterical ibises iced icelanders ideally idiot ignition ignorant illegitimate illuminating illumination illustrated illustrations illustrator illustrious imaginary imaginative imitation immaculate immature immensely immersion immortal immovable immunity imp impactful impairment impatience impatient impatiently impeaching imperfect impetus implicated implication implicit implied imploring imply impresses imprint impromptu improper improvisation improvise impulse impulsive inaccurate inactivated inactive inadvertently incalculable incarnation incense incentive incinerator inclination incline inclined incompatible inconsiderate incorporation incursion indecent indecisive indicative indifference indifferent indignation indigo indirectly indiscriminately individualistic individuality induce inducing induction industrialise industrialist industrialization ineffective ineligible inertia inexpensive inexperienced infancy infantry infects inference infested infiltrate infinitely infinity infirmary inflames inflated inflection inflicted infographic informally informant infrared infringement inherent inhibit inhibition inhibitor inhuman initiates initiation injection injects inks inlet innards innate inning innovating innuendo inorganic inpatient inquisition insane insanity inscribed inscription insect insert inserted insertion insidious insignia insignificant insistent inspirational instigator instilled instinctively instruction instructional instructs instrumental instrumentalist instrumentation insubordination insulated insulation insult insulted insurrection integer intel intellect intending intensely intentional intentionally intently intercepting interchange intercollegiate intercontinental intercourse interdisciplinary interestingly intergenerational interlude intermittent intern internally internment internship interpret interred interrupt intersect intersects interstate interval intervening inti intifada intimately intimidating intolerable intrigued intrinsic intro introductory intruder intrudes intuitive inundation invade invalid invariably invariant inventing inverse inversion inverted invincible invisibility invitational invokes involuntary inward inwardly ion ironed ironically irony irrational irresistible irreversible irritated irritating ish islander iso isotope ist itching iteration ivy izzat jacquard jagged jagger jaggery jailbreak jake janitor jar jarring jars jasmine jasper javelin jaw jaywalker jealous jealousy jeans jebel jeep jeered jell jelly jenny jeopardized jeopardy jerk jerked jetting jibe jihad jingle jinks jobless jock joey jogged jogging joker joking jolted jubilation jubilee judging jug julia jumbo jumper junction jungles juniper junk jurisprudence jurist kaiser kana kangaroo kant kapp kappa karate karma kay kayo kea keel keeper kelvin kemp ken kern kerosene kettle keyboard keyboardist keystone khat kibble kicker kid kidding kidnap kilo kilometer kilts kinase kinda kinder kindergarten kindly kinetic kingpin kinship kisses kite kitten kittens kitty knees knelt knob knocks knots knotted koinonia kopitiam kora kore kra kraft kurti kyats labeled labeling labours labyrinth lac lace lacklustre lacrosse lacy laddu laden lag lagoon lair laird lakeside laksa lambda lambert lame laments lamp lan landau landfall landmine landowner landscaping lane langer languishing lantern lark larvae lash lashed lass lastly latch latency latitude latte lattice latvians lauderdale laughably laughs launder lav lava lavender lawless lawn lax leach leagues leaking leaped leary leash leatherback ledge lees leftist leftwing legged legion legitimise legitimising lemongrass lend lends lengthen lentil lentils leopard lesser lest lethality lettering letterman leukemia lev leveled lever leverages leviathan levin lex lexicographical liable liaison liar libel liberating libertarian librarian libretto lick licker licking lid lied liege lieu lifeboatman lifeless lifter ligament ligand lighted likens likewise liking limb lime limestone limitation limo limousine limp linear lineman linen liner linguist linguistic linguistics lips lipstick liquid listener lister listicle lite literate litigate litter liturgy liver loathe lobe lobster localized locating loch locker locking loco locomotive locus loft logged logical loka lollipop lonely longitude longitudinal lookout loosely loosen loot lordship lore loren lotus lough lowdown lowers lowland luce lucidity luckily lugs lullaby lulu luma luminous lunatic luncheon lunged lupin lure lures lurking lush lust luxe lymphatic lynch lyric mack macrophage madam madly madman mag maga magdalene mage magician maglev magma magnate magnesium magnet magnolia magnum maha mahal maharaja mahogany maid maidan majestic mal malacca malate malice maliki mam mammal mammalian mana manatee mandal mandated mandolin mane maneuver mani mania manifestation manifold manipulation mankind manly manning manny manor manpower mantle mantra manually manuscript mapped marcel marcos mare marge marginal marguerite marka markedly marmalade marquess marquis marrow marshes marten martini marvelous marxists mascara mascot masculine mash masjid masonry massif mast mastering mastodon mat mater maths mating matrices matriculant matrix mattress maud mauled maulers mausoleum maverick maxi maxim maximal maximalism mayhem mbaya mead meadow meadows meanwhile mechanically mechanized medalist medallion medial mediator medics medley meek meg melancholy melee mellon melodic melt melted membrane memorized memos menacing mend meningitis menorah mentally mentioning mercantile mercenary mercer mere merge merges meritorious mermaid mers merv mesh messenger messiah metabolism metadata metallic metalware metaphor metaphysical metastasis meth methyl metre mic mickey micro microbus microphones microscope mid middleweight midi midsummer midway midwife mightier migrate mil mildly milks mill millennia millers millstone milo mimic minded mindfulness minding minimally minimize miniseries mink mins miraculous misadventure misalignment miscellaneous mischievous mismatch misread missy mist mistakenly mister mistletoe misunderstand mitochondrial mixer mixtape mmm moan moat mobilization moc mod modeled modelled moderately moderates moderator moderators modernism modernist modification modulation moe moi moist moisturizers mojo mold molded mole mollusk molten momentary momma mommy moms monastic moniker monk monks mono monoclonal monogramming monograph monolithic monstrous montane monte moody moonlight moonshot moonstruck moose mop mor morale morality morally morass morello moreover mores morphological morphology morrow mort mortal mortally mortar morton mosquito moss mossy motel moth motif motionless motoring motorized mound mourners mouth mouthed mouthful moviegoing mucilage muffled mukhtar mule mulligan multibillion multicultural multimillion multiplayer multiplication multitude mummy mundane mural murmur murphy muscled muscular muse musica musically musings mustache mustang mustard muster mutant mutation mute mutilation mutiny mutter muttering mutually muzzle muzzled myasthenia myrtle mysteriously mystical mythical mzee nab nah naive namely namesake nan nancy nanda nano nap nape napkin narrate narration narrator narrower nasal nascar nastier natal nate nationalism nationality nato naturalist naturalized naughty nave navigable navigator nawab nay neat necklace necks nectar needle nefarious negotiable negotiator nelly neoclassical neocortex neon neonatal nepotism ness netball netting networking neural neurologist neuromuscular neuroscientist neutron newer newscast newsmaker newt nexus nic nicely nickelodeon nickname nigella nightfall nightingale nightstand nils nineteen ninety nipple nirvana nitrate nix nixed nixes nixing nobility nobleman nocturnal nodded nodding node noises nomad nomadic nomenclature nominal nominally nominate noncitizen noncommittal nonlinear nontraditional nope normalising normality northernmost northward northwest nosed notation notebook noticeably notoriety notwithstanding noun nouvelle novelization novella novelty novice nowadays nuclei nucleus nude null numb numerical nun nut nutmeg nutritional nyala nylon oaf obey obituary objected oblast obligatory oblique oblivion oboe obscene obscurity observatory obsessed obsidian obsolescence obstruction ocarina occupant occupational oceanic octagonal octave octopus oddball oddly ode odor offended offs offshoot oily oka okada okay olds olive ollie ombudsman omega omits omitted omnibus oncologist oneself onion onsen onset onward oocyte opa opec operatic operative opinionated opioid opium opportunism oppression oppressive optimal optimization optimize optional opus oracle orang oras orb orchestral orchid ordination ordnance org organist organizational organoid orgasm orient oriental oriented originate ornamental ornate orphan orphanage orthodoxy orthogonal oryx orzo ostensibly osteopath otter otters otto ottomans ottos ours outburst outclass outfielder outgrew outings outlandish outlying outrageous outs outselling outset outsmart outstretched outta outward oval ovation oven overblown overboard overcapacity overdose overgrown overheard overheated overland overlap overlooks overly overpayment overpopulation overpower overpowered overrun overshoots oversized overstate overstretch overtakes overthrow overture overusing overwater oxidation oxide oyster pac pacers paces packaged packet packing padre paediatrician pagan paho pained painfully painter paise paisley pajamas pal palatinate palazzo pale pamphlet panettone pang pangram panicked panna pantheon panther panties panting panto panzer papacy paperback pappy papyrus para paragon paralysis paralyzed parameter paranoia paranoid paranormal parapet parasite parasitic paratrooper parches parchment parentheses parkway parlor parochial parry partisanship partition partnering partridge pas pasha passageway passionate passions passive paste pastoralist pastures patchy paternal pathetic pathogen pathology pathophysiology patiently patio patriot patrolling patron patsy patted patterned patting patty pavilion paw pawn paws payload peacebuilding peanut pear peart peasant peat peck pedal peddled pedestal pee peeking peeper peerage peg peggy peltasts penal penchant pencil pendant penetrate penetrating penguin peninsula penis pennant penny pensioner penthouse pep perceive percussion perfection perfume perfumed perimenopause periodical periodically peripheral periphery perishes perms perovskite perpendicular perpetual perpetuating perseverance persistence persuasion pest pestered pesto petit petite petty phantom pharaoh phi philanthropy phillip philology phonetic phoney phonon phosphate phosphorus photographic photographing photon photovoltaic phylogenetic physicist physiological physiology pia pianos piazza pic piccolo pickaxe picket picnic piecing pierce pierced pierogi pigeon pigment pigs pike pilgrim pilgrimage pillars pilled piloted pilotless pin pinched pineapple ping pinnacle pinned pinning pinto pious pip piped piper piquillo piracy pirate pirates piss pissed pistols piston pitched pitcher pitchfork pitted pity pivoting pix pixel plague plagued plaid plainly plains plaintiff plank plankton planner planners plantations plaster plastered platinum platoon playa playable playback playbook playboy playfully playhouse playwright plaza pleasantly plex pliant plotted ploughing plover ploy plum plumage plumbing plume plummeting plump plumpers plural plurality plush pneumonia poacher pocked pod podiatrist poetic pointe pointedly pointer pointless poison poisonous poke polis polite politely politicised politico polka polled pollo pollock pollute polly poly polymer polynomial polypharmacy pondo pontifical ponytail poop poorly popped poppy pops populace populism porcelain porch pornographic pornography portable porter portico positively positivity posse possessions possessive postage postcode postcolonial postdoctoral posterior posthumous postman postmaster postmortem postwar potassium pothole potion potty pounder pours poussin pow powerfully powerless practicing pragmatism prairie prank prawn prawns prays preach preachers preaching precariousness precede precedence precinct precooked precursor predator predatory predominant predominantly prefabricated preface prefect prefecture preferring prefix prehistoric prejudice prelate premonition prenatal prentice preoccupied preparatory preps prequel prescient prescribing preseason presently presiding presumably pretended pretzels prevalent prick priestess priesthood primal primate primitive princely principality principally priory prism pristine privateer privatized prized prizewinning probability probable proctor profanity professionally professors professorship proficiency proficient profiled programmer progressed progressively prohibit projection projective prolapse prologue prom promotions promptly prone pronunciation propagation propane propelled prophecy proponent proportional proposition propped proprietary proprietor props propulsion prose prosecutorial prostate prostitute prostitution protector protectorate protectors protested protruding prouder provoke provokes provoking provost prudence prunes pry psalm pseudo pseudonym pseudoscientist psi psilocybin psoriasis psychedelic psychiatry psychic psycho psychotherapy psychotic puddle puffer puffy pullout pulmonary pulp pulpit pummels pumpkin pun puncture punt punter pup pupil puppet pupping purge purification purifier purist purl purposely pus pushover pussy puzzled pyramid python qua quadrant quails quantitative quarry quartermaster quartz quash quashes quay quayside qubit quickest quilt quintessential quintet quintillion quirkiest quitting quiver quivering quota quotient rabbis rabies raccoons racecourse racehorse racer racetrack raceway rack racked radial radiant radiated radius rafters rag ragged raider raiders railing railroad rainstorm rake ram rampages ramps randomized randomly randy rangebound rani rash rat ratchet rattler rattles ravaging raven ray rayon razer razor reacher reactivating reactive readily readying realism realization reaper rear reasonably reasoned reassert reawakening rebelled rebellious reborn rec recapped recapping receipt receiver receptionist recital reclassify recognisable recognizable recoil reconnaissance reconnecting recorder recounted recreation rectangular rector rectory recursively reddish redevelop redhead redirects redistribution redo reductive redundant redwood reel reeling reeve refer refereeing refit reflective reflex reflux reforestation reformation reformer refreshes refrigerator refueling refuelling refunding refurbish refute regal regatta regency regenerating regent reggaeton regift regiment regimental regiments registrar regression regretted rehab rehearsal rehearse reinforcement reinvigorate reissue reissued reissues rejoin rejuvenating relatable relate relational relaunches relaunching relay relays relevance relieve relleno reluctantly remade rematch remediation remedy remix remixed remixes remnant remodeled remodeling remorse renal rendering renegade rentals reorganisation reorganization reorganizing reparation repertory repetition replaceable replay replica replication reportable repository reposting repot repressed reprint reprinted reproduction reps repudiating reputational reputed requiem rerouting resemble reside residual residue resin resistant resonance respectable restarted restorer resultant resurrection retakes retribution retrieval reused rev revamping reverend reverted reviewer revolutionaries revolutionize revolver revue rewilding rewind rewrote rhapsody rhenium rhino rhyme rhyming rhythmic rib ribbon riches richly ridden riddle ridiculously ridley rife riff rifle rig rigged rigging righteous rightful rim rink rip rippers rips riskier rite roach roadie roadway roam roar roaring roars robber robes roc rocker rocking rod rodeo roe ronin rook roommate rooster roped rosary rosewood rot rotate rotation rotational rotor rotten rotting rouge rouse rowan rower rowing royalist rubbed rubbing rudd rudder rudderless rude rue rug ruler rum rumble rumbling rumor rune ruse rust rustic rusty ruthless rye ryu sabbath saber sable sabotaged sabre sac sacked sacrament sad saddle sado sagan sage sagged sahib sailed sake sakura sal salesman saline saliva sally salons saloon salsa salted salty salute salutes saluting samba sambal sammy samosa sampling samurai sandpaper sandstone sane sang sanitised sans sant sap sapphire saps sar sarcasm sarcastic sarcastically sargassum saros sash satin satire satisfactory satoshi saturating sault sauna saunders savanna savior savory sawmill saws sawyer sax saxophone saxophonist saya scabies scaled scalloped scalps scammy scanned scapegoat scar scarcely scarlet scart scented scheming schizophrenia schlocky scholarly scholastic schoolhouse schooner scissors scoffs scooping scooter scooters scoping scorer scorpion scotus scout scouting scowl scrape scraping scrappy scrawl scream screaming screams screenshot screw screwed scribe scribes scripture scrub scrubbed scrubbing scuba seafarer sealing seam seaman seasick secluded secondly secretive sect sectional securely sedimentary seditious seduce seduction seductive seeded seeker seeming sega segregated segregation seizes selector selfie selfish selfless seltzer semantic semantics semi semifinal seminal seminary semis sensible sensing sensitivity sensual sentimental sentinel separatism sequential sera serene serenity serge seriousness sermon serpent serum serums sesame seton settings seventeen seventeenth seventy severs sewer sewing sexuality sexualized sexy sez shack shadowy shaft shag shaggy shakedown shaken shakeup shale shaman shames shampoos shamrock shams sharpest shatter shave shavers shaves shay shea shear shearer sheath sheen sheik shelf shelly sheltered shelve shen shepherd sheriff shiatsu shifter shimmering shiny shire shirts shitty shiver shivering sho shoegaze shojo shone shoplifter shortcut shorts shortstop shouldered shout shove shovel showtime shrapnel shredded shriek shrill shrub shrug shrugged shrunk shudder shuddering shuffle shuffling shun shutter shuttle sic sicker sided sidekick sideline sidestepping sidewalk siding sienna sig sigh sightseeing sigma signage signaling signet silenced silently silicone silky silly silo silvery sim sima similarity simplicity simplifying simulated simulator simulcast sincerely sincerity singleton singling singular sinister sinner siphoned siphoning sipped sire siren sis sitter sixteen sixteenth sizable sized sizzle sizzles ska skater skeletal skelly sketched skid skids skier skimmed skimmer skims skinned skinner skinny skipping skirmish skirt skis skull skylight skyr slab slack slalom slammer slang slant slap slapping slater slaughter slaughtered slave slayer sleeper sleepwalking sleepy sleeve sleeveless sleigh slender sliced slick slides sliding slightest slim slimy sling slippers slipping slit sloop sloping sloppy sludge slug slugging slumbering slumps slums slung slurping sly smack smackdown smallpox smartwatch smarty smashing smeared smelled smells smiley smirk smoked smoothies smoothing smoothly smothered smudge smug smuggler snail snapping snarl snarls snatch snatchers snatching sneaker sneaking sneaky sneezed sniff sniffer sniffing sniping snitch snobbery snooze snort snout snowballing snowpack snowstorm snuck sob sobbed sobbing soc socially sociological sociology sock socket sodas sodium softball softly softness sola solace solemnly solicitor solitude soloist soluble solvent somber someday someplace sonar sonata songwriting sonnet sonny sop sophomore soprano sorcerer sorceress sordid sorority soulful soundstage southbound southernmost southland southward soviets sox soy soybean spaced spaceship spade spades spar sparring sparsely spawn spawning spawns spear spec specialization specialized specialties specification specimen specs specter spectra spectral spectroscopic spectroscopy speculative sped speechless speedway speedy spelling spellings spence spencer sperm spherical sphinx spiced spider spies spikes spinal spine spiral spiraled spire spirited spit spite spitfire spitting splash splendid splitting splurge spontaneous spontaneously spookiness spoon spoors sportsman sportsperson sprang springer springy sprint sprinter sprout spruce sprung spun sputter sputtering sql squadron squalor squander squared squash squat squeak squeaking squib squid squint squinting squire squirrel stabilization stabilize stacking staffed stagecoach stagnation stained stainless stair stairway stairwell stale stalk stalked stalker stalks stallion stan standardization standpoint stanza starboard stare starlings starry starter startled starvation starving statecraft statehood static stationary statistician statute steak stealer steamboat steamed steamer steaming steamship steelmen steering stein stemmed stench stepfather stepmother steppe stereo sterile sterling steward stewards sticker stiffed stiffly stillborn stiller stillness stimulate stimulating stimulation stimulator stimuli stimulus stink stirs stitch stitching stockbroking stoma stomach stony storey storks stormy stout stowaway straighten straightening straits strand stranding strangely strangled strangling strap strapped strata straw streamlined streetcar stretchy strewn strife stripe striped strive strives strode strolls strongman strongmen strout strudel strung stubble stubbornly stucco stud studded stuffing stumbling stump stung stunners stunningly stuns stuntwoman stupidity stupidly sturdy styled stylistic stylized styrofoam sub subconscious subcontinent subcutaneous subdistrict subdivision subfamily subgenus subgroup sublime submerging subordinate subservience subset subspecies substituted substitution substrate subterranean subtly subtropical subunit subzero succeeding successively sucker sufficiency suffix suffocated suffrage sugarcane suh suited sulfate sullen summerless summon sumo sunk suns superconductor superfamily superficial superhuman superiority superman superstorm superstructure supervise supervisor supervisory supper supplemental supplemented suppose supposedly sur surely surfed surfing surrogate surveying survivable survives susceptible suspiciously sustainably sustains sutra swallow swam swami swanky swans swapo swarm swat swaying swears sweater sweaters sweatshirt sweaty sweetheart sweetie sweetly swell swelled swelling swimmer swinging swiper swipes swirl swirling swivel swollen syllable symmetric symmetrical symmetry sympathetic sympathizers synagogue synagogues sync syndicated syndication syndrome syne synod synonym synonymous syntax synth synthesis synthesized syrup systematic tabloid taboo tack tacky taco tail tailed tailor tailored tailors tainted takedown tala talbot talon tamale tampering tandem tandems tangent tangerine tangle tangled tango tanked tanking tanned tanner tapped tar tarmac tarot tartan tarts taskmaster tassal tastebuds tasted tattoo tattooed tattoos tau taunting taunts taut tavern taxa taxed taxing taxman taxon taxonomic tch tearful tearing tease teases teasing techie technically ted teddy teeth telecommunication telenovela telethon teller temper temperament temperance temperate tempest temples tempo temporal tempore tenacity tenant tenderly tenderness tenge tensor terminate terminus terra terrific tertiary tessa textbook textual thalassemia thane thankfully thatch thatcher thee thence theologian theological theology theorem theoretically therapeutics thereafter thereof thermite thesis theta thicker thickness thief thinner thirstier thirteenth thistle thong thorn thorns thoroughbred thou thoughtfully thrash threaded thrift throat throbbed throbbing throne throng throttle throwback thru thrust thrusting thud thug thump thumping thwarting thwarts thy thyroid tidal tier tiered tiffany tightrope tigress tilapia tile tilt timer timings timothy tinder tingle tinned tinted tipsy tiptoes tire titi tits titular toad toast tod toe toes toffee token tolerant tolerating tolu tomatoes tomb tombs tome toned tongues tonic tonnage tooth toothbrush toothy topographic topography topological topology topples tor torch torchlit tori torment torn tornadoes toro torpedo torso tortured toss tosses toughened tourney tow towel townspeople toxin tract traction tractor trademark traditionalist tragical trailblazing trainee trainers trainings traitor tramway trance transcended transcendence transcendent transcript transcription transferring transfusion transient translator translucent transmit transmitter transmitting transplants transports transverse travers traverse tray treachery tread treadmill treason treatable treatise tremble trembling tremors trench trepidation triad triangle triangular tributary trickle trident trifle trillionaire trim trims trinity tripped triumphant trivial troll trombone trooper tropes trotters troupe troupes trout trudge trumpet trumpeter truncated trunk truss trustee tsar tuba tube tubular tucking tug tugged tugging tui tuitions tum tun tuna tunic tuning tur turf turnpike turret tusker tutor twain tweets twelfth twentieth twilight twinkle twinned twitch typecasting typing tyrant udon uji ultralight ultrarunner umm umpire unachievable unaffected unapologetically unarmed unattractive unbearable unbeatable unbelievable unbroken uncollected uncomfortably uncommon unconscious uncontrollable uncouple uncredited undaunted undead undecided undefeated undercooked undergoes underpin underrated undersecretary underside understatement undertaker undertook underwood undesirable undeveloped undiluted undisturbed undoubtedly undrafted unequivocally unesco unfit unfollow unfortunately unfriendly unharmed unicorn unification uniformed uniformly unifying unincorporated uninhabited unionist unionize unison unitary universally unjust unlawfully unmaking unmarried unmask unmasked unmitigated unnatural uno unofficially unpacking unpersuasive unpicking unplayable unprofessional unreachable unreasonable unreleased unrepentant unrewarding unsatisfactory unsettle unsigned unspoken unsuccessfully unsuitable unsurprising unto untouched unwrap upbringing upcountry upcycle upgrading uploaded upping upscale upstairs upstate upstream uptown urea usable useless uterine utilization utilize utopia utter utterly vacancy vacating vaguely vain valentine valet valiant validation validity valor valour vamp vandal vandalizes vane vanilla vanishes vape vapor vara variability variance variant variously vary vas vascular vase vassal vat vaudeville vaulted vector veil vein velocity velvet vending venerable vent venter ventilation ventral verb verifiable verity vernacular veronica vertebrae vertex vertical vertically vertices vertigo verve vest vetted viaduct vial vibe vibration vicar viceroy victimhood victimization viewer viewpoint vigor vigorously villar vin vindicate vindication vine vinegar viola violet violin viper virginity virtue viscount vise visitation visually vita vodka voiced voiceless void volcanoes volley vols voluntarily vomit vomiting voodoo vortex vowel vulgar vulture vulva wacky wadi wading waged wager wagon wainwright waist waistband waiter waitress waitresses waiver waives waiving wakes waldo wale walkover walkway walled wallow wallpaper walnut wand wanderer wandering wanes wanna warden ware warily warlock warmed warms warmup warp warped warrantless washing wast wastes watcher watering watery watt wavelength wavy wax weakly weaponry weasel weathering weaver weaving weber wedge weeds weekday weeknight weep weeping weir weirdly welded welterweight wendy wept werewolves westbound westward whaling wharf whatsoever wheelbase wheeled wheelers wheels whereas whereby wherein whereupon wherever whichever whilst whipped whipping whiskey whisper whistle whitehead whites whitey whither whitish whoa whoever wholesale wholly whore wicked wickedly wicks widowed widows width wielding wiener wig wight wilder wildwood willed willow willy wince windbag winding windmill windshield winery winged wingspan wink winkler wipe wired wiretapping witchcraft witches wither witty wives wizard wobbling woeful wok woken wolf wolverine wolves womb wonderland wonky wooded woody wordy workbench worm worshipped worshipping worthless wounding wow wrangler wrath wreaks wreck wrecked wrecking wrestle wrinkle wrinkled wrinkles wrist writhing wrought wry wryly wuthering wynn xenophobic yahoo yam yarn yeah yearning yell yelling yellowish yellowstone yells yeomanry yep yer yeshiva yielding yimby yourselves zambians zari zebra zebras zee zenith zeta zig zink zionists zip zipper zoning zookeeper zoological zoologist zoology", pairs: "a hong|a malaysian|a singaporean|abuakwa south|academy of sciences|accra sports|accra-kumasi expressway|action for aids|advisor best|aeon video|affairs canada|affairs minister|africa and rwanda|africa business|african democratic|african growth|african national|african political|african union|air space|airnav radar|airports authority|al arabiya|al dhafra|al jazeera|al khaimah|al merrikh|alias rukmini|alicia keys|alien skin|aliyev foundation|all blacks|all progressives|all umno|alpha hour|american airlines|angeles county|antigua and barbuda|apple watch|apprentice programme|aqua splash|arab league|arab states|argentina and colombia|argentine president|army navy|arrival card|arsenal dowman|art nouveau|art week|artsakh fund|asa tribe|asia-pacific economic|asset management|associated press|aston villa|athletics club|auckland airport|australia and new|australian open|author correction|authorisation system|aviation administration|awami league|azerbaijanis solidarity|azeri light|balewa square|ballerina farm|baltic times|bank of ethiopia|bank of korea|bank of malawi|bank of nigeria|bank of palestine|bank of valletta|bank uganda|bapodra chawl|bar association|barrier reef|base metals|bay area|beast games|belize central|belize city|belize news|benue state|bermuda weather|best actor|big apple|big bash|big island|big tech|big three|bigg boss|birmingham city|black box|black cap|black caps|black caps'|black coffee|black country|black lives|black sea|black sherif|black stars|blind south|blue mountains|blue nile|board of directors|board of peace|board of trustees|bombay high|border patrol|border roads|border-gavaskar trophy|bowen hills|boxing association|boxing day|brazil and mexico|breaking belize|british empire|bucharest stock|bulgaria and romania|bureau of statistics|burna boy|business awards|business summit|by breaking|by bryan|by william|cabinet secretary|caicos islands|calgary flames|california gov|california supreme|called stay|can tho|canary islands|cape town|capital planning|capital territory|capitol hill|caribbean airlines|caribbean community|caribbean overseas|carol oates|catholic church|cayman islands|cebu city|census bureau|central asia|central asian|central command|central committee|central market|central news|central prison|central statistical|chairman chung|chamber of commerce|chamber of horticulture|champions league|changi airport|charity sweepstakes|checkpoints authority|chemist warehouse|chiang rai|chief justice|child called|children fund|china and russia|china cultural|china media|china morning|china railway|chinar corps|chinese ambassador|chinese foreign|chinese new|chinese president|christmas and new|christmas day|christmas i|christmas island|city council|city hall|city magistrate|city of cape|city of sarajevo|city police|civil defense|civil protection|coaling island|coast guard|cold war|cold war-era|commerce secretary|commission of inquiry|commission statement|commissioner of police|commonwealth games|communist control|communist party|community hub|company limited|comprehensive strategic|congress of cuba|connected vehicle|constabulary force|constitutional court|control act|cook islands|cooperation council|coronation street|corporation of st|council of state|court of appeal|courtenay place|cows bay|crazy rich|cricket council|criminal code|criminal court|croatian national|crystal palace|cultural center|culture festival|cup of nations|cybercrimes act|da nang|daily gospel|daily lotto|dal lake|dangote petroleum|daraa and quneitra|date line|dear editor|december and january|defence force|defence forces|defence headquarters|defence minister|defense minister|defense ministry|del piero|del rey|delimitation commission|democratic congress|democratic party|democratic republic|democratic sen|department of education|department of energy|department of health|department of homeland|department of justice|deputy inspector|deputy president|derry city|details game|development agency|development authority|development bank|development corporation|digital arrival|digital government|dirty harry|disrupt startup|district court|doctor doom|dog show|donroe doctrine|drama awards|dry january|dulwich village|east africa|east african|east java|east palestine|east potomac|east timor|eastern cape|eastern europe|eastern region|economic and social|economic forum|economic union|economic zone|economy and finance|education and research|education minister|eight army|electoral commission|emergency situations|emily blunt|engineering group|england and wales|english radio|environment and natural|environmental protection|epic games|epstein new|equity bank|estonian world|eurasian economic|europe and south|european central|european commission|european investment|european parliament|european securities|european space|european travel|european union|evening news|every january|excel entertainment|exchange commission|executive committee|executive mansion|executive officer|expeditionary force|external affairs|extraordinary gazette|falkland islands|fast track|fears iran-us|federal aviation|federal capital|federal reserve|feinberg-mngomezulu and sarah|film creations|final fantasy|finance ministry|financial times|fine arts|finnish president|fire and emergency|first amendment|first lady|first nations|five-year plan|floating liquefied|food programme|foot and mouth|football association|football federation|football league|football playoff|foreign affairs|foreign relations|foreign trade|former abuakwa|former england|former ghana|former liberia|former trump|formula one|founder briefs|four seasons|fox news|fragrant nature|free education|freelance writer|friday jackpot|future cities|g g|g sheikh|galata bridge|game of thrones|gaza city|gaza strip|gen z|general assembly|general authority|general hospital|general of police|general secretary|general staff|george town|getty images|ghana limited|ginhawa loan|girmitiya games|global affairs|global south|globe advisor|globe soccer|golden globe|good food|government area|government of peru|government service|governor abigail|governor dapo|governor gavin|governor seyi|gozo channel|grand theft|graphic era|graphic showbiz|great britain|great british|great wall|greater accra|greater manchester|green bay|green paradise|group chairman|group co|growth and opportunity|guinness world|gulf cooperation|guyana police|ha noi|hajj and umrah|hajj ministry|ham nghi|handball championship|happy new|harambee stars|harbour bridge|hastinapur ke|hazare trophy|head of state|head start|health bureau|health canada|health centre|health department|health news|health organization|hero motocorp|high commission|high commissioner|high court|highest grossing|highest-grossing tamil|his majesty|ho chi|holy family|holy see|home affairs|home alone|home minister|homeland security|hope foundation|horn of africa|house and senate|house democrats|house of assembly|house of lords|house of representatives|how hong|how israel|how trump|hull city|human settlements|hurricane melissa|immigration and checkpoints|immigration department|imperial brands|in essen|independent national|india yes|indian army|indian ocean|information and authorisation|information center|inspector general|insurance corporation|intelligence service|interim force|interior ministry|international airport|international cricket|international date|international monetary|international olympic|international space|international stadium|international trade|investigation bureau|investment bank|ipswich town|iran and cuba|iran and ukraine|iran navy|iranian foreign|irish new|is blind|islamic development|islamic revolution|island for saturday|island traffic|islands development|islands government|isle of man|israel and iran|israel bonds|it new|ivory coast|jackpot prize|james bond|jammu and kashmir|january and november|january and october|jenner and timoth\xE9e|joe root|john ambulance|john legend|johnny ng|joint list|jonglei state|joyce carol|judicial council|jupiter and mars|justice department|justice john|justice sharma|kachin independence|kaduna state|kaieteur news|kailum graves|kano pillars|kansas city|kashmir chamber|kashmir police|ke veer|kehlata hai|kennedy space|key west|khan king|kim woo|king and queen|king charles|king frederik|king ham|king new|king square|kings slam|kingston hall|kingston west|kitts and nevis|kiwi crunch|klang valley|koffee with|korean air|korean central|korean peninsula|kowloon peak|kudumba unit|kyrgyzstan ministry|lagos state|lake balaton|lake chad|lana del|land company|land transport|lanka navy|las vegas|last of us|latvian public|latvian television|le creuset|le monde|le pen|leaders of britain|league of arab|league of ireland|legend of zelda|legislative council|li qiang|liberation front|liberia revenue|life insurance|lincoln memorial|line of control|lit hub|lithuanian prime|little pattie|lives matter|local government|london review|long beach|long wave|lotto result|lotto winning|love is|lunar new|lux express|madlanga commission|magistrate court|magistrates' courts|major general|major league|malaysia digital|man city|man united|man utd|management authority|manchester airport|manchester city|manila film|manufacturers association|maputo national|marine corps|marine le|mark carney|mark golding|mark leonard|mark strassmann|mark zuckerberg|markets authority|martin brown|mary bell|match details|mazzy star|media group|media outreach|medical centre|medicare for all|melbourne new|melbourne stars|member of parliament|members of parliament|menon and joshua|met office|meteorological department|meteorological institute|meteorological organization|meteorological service|metro manila|mexico city|michael laws|middle east|middle eastern|middle quarters|million dollar|minh city|minister abbas|minister andris|minister andy|minister anwar|minister badr|minister benjamin|minister dr|minister edi|minister gadi|minister gemma|minister hamid|minister john|minister kamla|minister lawrence|minister mindaugas|minister mohsin|minister muhammad|minister nikol|minister of education|minister of health|minister of industry|minister of state|minister office|minister omar|minister peter|minister p\xE9ter|minister sanae|minister shehbaz|minister sheikh|minister takaichi|minister tarique|ministry of commerce|ministry of culture|ministry of defence|ministry of education|ministry of energy|ministry of external|ministry of finance|ministry of foreign|ministry of hajj|ministry of health|ministry of housing|ministry of interior|ministry of internal|ministry of national|ministry of sustainable|ministry of tourism|ministry of transport|minority leader|miru systems|miss international|miss universe|mitchells plain|mon state|monetary fund|mongabay newscast|monroe doctrine|monrovia central|moresby general|morning post|morning smile|morning update|moscow and beijing|moscow and kyiv|mother jones|mount fuji|mount paektu|mouth disease|mozambican president|mrbeast beast|mudon township|murray river|musk and spacex|mwananchi movement|my new|nairobi senator|national alliance|national assembly|national bank|national capital|national centre|national civil|national cyber|national day|national defense|national democratic|national electoral|national geographic|national guard|national investment|national iranian|national lottery|national museum|national party|national petrochemical|national police|national primary|national radio|national st|national stadium|national statistics|national weather|nations interim|nations secretary-general|nations security|nature climate|nature film|nature medicine|nauru airlines|netflix the|neurologylive year|new african|new day|new delhi|new eastern|new england|new guinea|new hampshire|new jersey|new mexico|new orleans|new patriotic|new statesman|new year|new years|new years'|new york|new yorkers|new zealand|news staff|nghe an|nick park|nigeria democratic|nigeria economy|nigerian exchange|nitzan alon|north america|north american|north carolina|north east|north island|north korea|north korean|north macedonia|north sea|north west|northern ireland|northern metropolis|northern nigeria|nottingham forest|november and december|novi sad|numbers january|ocarina of time|oceania healthcare|of dawn|oil ministry|old trafford|old year|ole miss|olympic committee|olympic games|one nation|open world|opportunity act|orange order|orchard road|ordinary session|osun state|outreach newswire|overseas territories|oyo state|pacific ocean|pages of dawn|palestine action|palestinian-led joint|palm beach|papua new|parks canada|part three|part three'|partido popular|party general|past pages|pastor jimmy|patanjali foods|patriotic party|penitentiary service|penny wong|people liberation|peoples democratic|personnel management|petrochemical company|petroleum refinery|philippine charity|philosopher stone|physics world|pick network|poland and romania|police command|police commissioner|police department|police federation|police force|police office|police service|political leader|pope leo|popular mobilization|port harcourt|port louis|port melbourne|port moresby|port of havana|port zante|portraits of delusion|potomac park|potomac river|prabhas and triptii|prague ray|premier league|premier li|premium times|president abelardo|president alexander|president ali|president anura|president atiku|president bola|president daniel|president delcy|president diaz-canel|president donald|president emmanuel|president hassan|president ilham|president irfaan|president javier|president jewel|president john|president joseph|president keiko|president lai|president lee|president masoud|president michael|president miguel|president muizzu|president museveni|president paul|president peter|president prabowo|president recep|president rigathi|president ruto|president salva|president sheikh|president trump|president vance|president vladimir|president volodymyr|president william|president xi|president yoweri|president zardari|presidential secretariat|press of|press of pakistan|prime video|princess of wales|prize see|pro bowl|pro league|probation service|progressive party|progressive small-scale|prosecutor office|protect journalists|protected status|protection agency|protection authority|protection department|public media|public works|pushpa impossible|p\xE4rnu county|quarter moon|queen elizabeth|queen rania|quezon city|race massacre|railway no|ram charan|rapid support|ras al|ray of peace|real housewives|real madrid|recovery and resilience|red bull|red chillies|red cross|red devils|red scare'|red sea|red sheep|regional hospital|registration authority|relations committee|republic of congo|republic of moldova|republican party|reserve bank|reserve december|restore legitimacy|retired personnel|revenue authority|review of books|rich asians|ris drive|river culture|river thames|rivers united|riyadh metro|roads organisation|robert f|rockstar games|roman catholic|roman empire|romania insider|rose bowl|rose parade|royal malaysian|royal navy|rural land|russia and china|russia and ukraine|russia-ukraine new|russian president|s jaishankar|sai kung|saint lucia|saint lucian|saudi pro|savvy entertainment|scotland and wales|sea cows|sea lion|search and rescue|secretary and president|secretary general|secretary howard|secretary of state|secretary pete|secretary scott|secretary-general antonio|secretary-general ant\xF3nio|secretary-general dr|securities and exchange|securities and markets|security act|security agency|security council|security system|see candies|senate foreign|senator edwin|serie a|service singapore|services authority|set for life|several of england|shaheen programme|shandong province|shinsegae group|should i|silent hill|silicon valley|silver ferns|simon rich|singapore police|six kings|six million|sky today|sky tower|small island|smyril line|snap inc|snap power|soccer awards|socialist party|solidarity day|solomon islanders|solomon islands|soulja boy|south africa|south african|south africans|south america|south american|south asia|south asian|south asians|south china|south island|south korea|south korean|south koreans|south member|south ossetia|south pacific|south pars|south sudan|south-east asia|southeast asia|southeast asian|southern california|southern command|southern hemisphere|soviet union|space agency|space center|space intelligence|space station|sports complex|sports stadium|square new|star magic|star wars|startup battlefield|state bank|state border|state council|state department|state house|state marco|state police|statement brussels|states and china|states and cuba|states and russia|states of america|states president|statistical bureau|stay alive|stephen day|stock exchange|storm eric|strait of hormuz|student list|studio ghibli|sudan and ethiopia|sudanese armed|sultanate of oman|sun bowl|super bowl|super cup|super eagles|super league|support forces|supported employment|supreme court|sweepstakes office|sydney harbour|sydney test|tai po|tajikistan and afghanistan|tamil films|taraba state|taylor swift|team canada|temporary protected|texas intermediate|the associated|the bahamas|the baltic|the california|the chatbots|the dog|the economist|the gambia|the husband|the indonesian|the intercept|the invite|the ireland|the kallang|the kiwi|the legend|the magpies|the malta|the marvel|the mozambican|the navy|the nutcracker|the odyssey|the oscar-winning|the reykjav\xEDk|the take|the tiktok|the traitors|the victors|theft auto|then i|three kings|times square|to lam|tobago and guyana|tonga and new|tournament of roses|traffic authority|trans-tasman trophy|transport authority|transport malta|travel information|treasury secretary|trinidad and tobago|trump accounts|trump d|truth social|tucson international|tulsa race|turkish super|turks and caicos|uganda manufacturers|ukraine and russia|united kingdom|united nations|united states|united states'|university hospital|university of michigan|van orden|vatican news|vegas bowl|vehicle security|vice ganda|vice president|victoria harbour|victoria island|victoria keys|video watch|vietnam news|villa park|vinhomes green|virgin islands|virginia governor|vishal and mamitha|visit malaysia|volvo cars|waikato river|wake forest|wall of china|wall street|war i|warren park|washington and beijing|washington and havana|washington and tehran|washington post|weather service|weekly highlights|west africa|west bank|west bengal|west end|west indies|west melton|west midlands|west texas|western hemisphere|western tigers|while i|while kiwis|white christmas|white house|why china|why cuba|wigan casino|will grant|windsor and port|winning numbers|winter olympics|with karan|without borders|wolvaardt and luus|wonders of future|woo bin|woodlands checkpoint|world athletics|world azerbaijanis|world bank|world cup|world cup-winning|world economic|world food|world girmitiya|world health|world juniors|world meteorological|world news|world records|world war|written update|year and christmas|year day|year eve|year honour|year honours|year night|year rockin'|years honours|yes bank|yobe state|yonhap news|york city|york times|you've got|young apprentice|your ground|your morning|yule lads|zealand and australia|zealand and sydney|zimbabwe base|zorro ranch" };

// newsroom/src/case.ts
var set = (t, by = " ") => new Set(t.split(by));
var SMALL = set(case_default.small);
var BOTH = set(case_default.both);
var MAYBE2 = set(case_default.maybe);
var RARE2 = set(case_default.rare);
var PAIRS = set(case_default.pairs, "|");
for (const p of "united airlines|american airlines|delta air|air force|air india|air france|black sea|red sea|dead sea|north sea|south sea|big ben|wall street|world bank|world cup|world series|super bowl|high court|home office|oval office|capitol hill|silicon valley|death valley|great wall|great britain|great lakes|grand canyon|grand prix|grand slam|holy see|holy land|ivory coast|gold coast|cape town|cape verde|cape cod|green party|labour party|conservative party|liberal democrats|tea party|gen z|gen alpha|black friday|boxing day|good friday|independence day|labor day|labour day|mother's day|father's day|valentine's day|champions league|europa league|premier league|major league|little league|nobel prize|golden globe|golden globes|golden gate|star wars|star trek|stranger things|squid game|harry potter|wuthering heights|taylor swift|burna boy|al jazeera|human rights watch|red cross|red crescent|red bull|blue origin|best buy|whole foods|general motors|general electric|goldman sachs|bank of america|house of commons|house of lords|house of representatives|state of the union|strait of hormuz|gulf of mexico|gulf of aden|bay of bengal|cape of good|church of england|speaker of the".split("|")) PAIRS.add(p);
var LITTLE = set("a an the and or but nor of in on at to for from by with as into onto over after before under up down off out per via vs if is are was were be been it its his her their our my your he she they we who not no so than that this these those will can may has have had do does did how why what when where which while until amid among against between through during without about around behind beyond near all more most some any other just only new go us me him them am get got let say see put yet too also even ever never");
var ROLE = set("president minister premier chancellor king queen prince princess pope cardinal archbishop bishop judge justice senator governor mayor general colonel captain sergeant ambassador secretary chief professor sheikh sultan emir lord lady sir dame saint storm hurricane typhoon cyclone mount lake cape port fort river north south east west northern southern eastern western central upper lower greater united republic");
var FAMILY2 = set("rice stone stones banks woods wood brown black white green gray grey young king price hill hills field fields cook baker farmer bishop page rose swift bush ford hunt fox wolf lamb bell bells ball moon may march west north east south power powers love day best short long sharp strong small little good rich poor wise noble major bond cash penny frost snow winter winters summer summers fisher hunter carter mason miller parker potter porter turner walker cooper gardner carpenter butcher archer barber driver shepherd piper harper fuller glover dyer weaver sawyer spicer steward marshall marshal abbot dean knight earl duke prince sterling pound silver golden gold steel iron irons copper pearl ruby diamond rock cliff moore marsh brook brooks rivers lake lakes pond pool wells waters bridge bridges street lane gates house hall church temple castle castles towers mills mill meadows forest hedges flowers lily daisy heather ivy holly hazel olive berry cherry beans barley bird swan crow crane drake finch hawk jay martin robin sparrow wren bass pike bull hare buck deer badger beaver bear moss reed rush boy boys burns cross crisp case chance faith hope grace joy sky rain storm star stars angel valentine christian savage wild bright light lights hart head hand hands legs foot foots armstrong read reading mark bill will drew chase grant pat rob sue art dawn eve autumn sanders");
var HEAD = set("news sport radio tv television studios studio university awards cup championship championships league festival school college academy institute hospital church cathedral mosque temple airport station stadium museum theatre theater park zoo bridge street road avenue square island islands beach bay valley river lake mountain mountains province county district club fc united city bank airlines airways group foundation association society ministry department commission committee council authority agency bureau corporation company entertainment cruises times post herald tribune gazette journal magazine review");
var FIRST2 = set("sky hope grace joy dawn rose lily daisy ivy holly angel chance chase will mark bill grant drew frank rich art rob sue pat faith summer autumn amber ruby pearl olive hazel heather jade star brook river forest reed dean duke earl prince hunter carter mason miller parker porter turner walker cooper archer harper piper sage basil ginger penny patience prudence mercy charity victor max ray jack nick gene buddy guy norm buck colt clay cliff glen dale heath lane ford wade miles rusty sandy misty crystal destiny melody harmony precious blessing goodluck praise favour favor innocent sunday friday young lucky kitty");
var DUTY = set("health finance justice defence defense education agriculture energy interior foreign home internal external affairs labour labor transport transportation trade commerce environment culture tourism housing water mines science technology information communication communications youth sport sports women children homeland security veterans peace planning industry human rights public works social local government natural resources petroleum fisheries lands economy development infrastructure higher and");
var NAMES = set("turkey arsenal villa fed dan la li sai budapest swift ng po yang jalan ma del chow ke lotto al ha yule everton fulham");
var BEFORE2 = set("re pro anti non ex pre post mid co self semi multi half cross inter sub super ultra");
var isLoud = (t) => {
  const w = (t.match(new RegExp("\\p{L}[\\p{L}\\p{M}'\u2019-]*", "gu")) ?? []).filter((x) => x.length > 3 && !LITTLE.has(x.toLowerCase()));
  return w.length > 2 && w.every((x) => new RegExp("^\\p{Lu}", "u").test(x));
};
var plain = (w) => w.replace(/’/g, "'").replace(/'s$/i, "").toLowerCase();
var roots = (w) => [w, w.replace(/ies$/, "y"), w.replace(/(?:s|es)$/, ""), w.replace(/s$/, ""), w.replace(/(?:ed|ing|er|ers|est|ly)$/, ""), w.replace(/(?:ed|ing|er|ers|est)$/, "e"), w.replace(/(.)\1(?:ed|ing|er|ers)$/, "$1"), w.replace(/^(?:re|un|non|anti|pre|over|under|out)-?/, "")].filter((x) => x.length > 2);
var WORDY = /.{3}(?:tions?|isms?|ness|ous|ful|less|able|ible|ments?|[iy]s(?:es|ed|ing)|iz(?:es|ed|ing)|iest|ating|ated|ates|ical|ically|ilit(?:y|ies)|ology|fying|fied)$/;
var SLIPS = Object.assign(/* @__PURE__ */ Object.create(null), Object.fromEntries("aquisition:acquisition aquisitions:acquisitions aquire:acquire aquired:acquired goverment:government goverments:governments govermental:governmental recieve:receive recieved:received recieves:receives occured:occurred occuring:occurring occurence:occurrence seperate:separate seperated:separated seperately:separately seperatist:separatist untill:until begining:beginning commited:committed commitee:committee comittee:committee committment:commitment priviledge:privilege refered:referred refering:referring wich:which thier:their teh:the enviroment:environment enviromental:environmental parliment:parliament parlament:parliament parlimentary:parliamentary succesful:successful succesfully:successfully successfull:successful sucess:success sucessful:successful neccessary:necessary neccesary:necessary accomodate:accommodate accomodation:accommodation definately:definitely embarass:embarrass embarassing:embarrassing embarassment:embarrassment existance:existence independant:independent maintainance:maintenance maintenence:maintenance occassion:occasion occassions:occasions persistant:persistent posession:possession publically:publicly reccommend:recommend reccomend:recommend tommorow:tomorrow tommorrow:tomorrow truely:truly writting:writing agression:aggression agressive:aggressive arguement:argument collegue:colleague collegues:colleagues concensus:consensus foriegn:foreign garantee:guarantee harrass:harass harrassment:harassment immediatly:immediately knowlege:knowledge liason:liaison millenium:millennium miniscule:minuscule mischievious:mischievous noticable:noticeable occurrance:occurrence paralel:parallel proffesor:professor profesional:professional restaraunt:restaurant sieze:seize siezed:seized siezes:seizes strenght:strength supercede:supersede threshhold:threshold tarrif:tariff tarrifs:tariffs tarriff:tariff tarriffs:tariffs vaccum:vacuum volcanoe:volcano wether:whether withold:withhold losseds:losses assasinated:assassinated assasination:assassination assasin:assassin casulties:casualties casulaties:casualties negotation:negotiation negotations:negotiations negociations:negotiations anouncement:announcement annouce:announce annouced:announced announcment:announcement beleive:believe beleived:believed becuase:because beacuse:because calander:calendar catagory:category cemetary:cemetery challange:challenge challanges:challenges condem:condemn condems:condemns condemed:condemned critisism:criticism critisize:criticize critisized:criticized dissapear:disappear dissapeared:disappeared dissapoint:disappoint dissapointed:disappointed dissapointment:disappointment explotion:explosion familes:families fourty:forty happend:happened hundered:hundred influencial:influential intelligance:intelligence interupt:interrupt interupted:interrupted investigaton:investigation ministery:ministry natinal:national offical:official officals:officials offically:officially oppositon:opposition politican:politician politicans:politicians presidental:presidential presidant:president presure:pressure resteraunt:restaurant resistence:resistance responsability:responsibility shcool:school shoudl:should soliders:soldiers stregthen:strengthen strenghten:strengthen strenghtens:strengthens suprise:surprise suprised:surprised surveilance:surveillance suspision:suspicion temperture:temperature tempertures:temperatures terrorits:terrorist tournment:tournament tounament:tournament twelth:twelfth victum:victim victums:victims visting:visiting weild:wield wierd:weird".split(" ").map((x) => x.split(":")).filter(([a, b2]) => a !== b2)));
var SLIP = new RegExp(`(?<![\\p{L}'\u2019-])(?:${Object.keys(SLIPS).join("|")})(?![\\p{L}'\u2019-])`, "giu");
function calm(raw, text = "") {
  const title = raw.replace(/<!\[CDATA\[|\]\]>/g, "").trim();
  if (!isLoud(title)) return raw;
  const prose = text.replace(new RegExp(`(?:(?:\\p{Lu}[\\p{L}\\p{M}\\p{N}'\u2019&.-]*|\\d[\\d,.]*)[\\s,:;\u201C\u201D"\u2018\u2019]+(?:(?:a|an|the|of|in|on|at|to|for|from|by|with|as|and|or|is)\\s+){0,2}){6,}`, "gu"), ". "), own3 = /* @__PURE__ */ new Map();
  if (!isLoud(prose)) for (const m of prose.matchAll(new RegExp(`(^|\\p{Ll}\\s["\u201C\u2018]|[.!?:;"\u201C\u201D\u2018(\u2013\u2014|\u2026\\n\u2022]\\s*|\\s)(\\p{L}[\\p{L}\\p{M}\\p{N}'\u2019&-]*)`, "gu"))) {
    const k = plain(m[2]);
    if (new RegExp("^\\p{Ll}", "u").test(m[2])) own3.set(k, "small");
    else if (new RegExp('^\\s$|^\\p{Ll}\\s["\u201C\u2018]$', "u").test(m[1]) && !own3.has(k)) {
      const at = m.index + m[1].length, next = new RegExp("^\\s(\\p{Lu}[\\p{L}\\p{M}\u2019'-]*)", "u").exec(prose.slice(at + m[2].length))?.[1], last2 = new RegExp("(\\p{Lu}[\\p{L}\\p{M}\u2019'-]*)\\s$", "u").exec(prose.slice(0, at))?.[1];
      if ((next || last2) && (roots(k).some((x) => SMALL.has(x)) || BOTH.has(k)) && ![next && `${m[2]} ${next}`, last2 && `${last2} ${m[2]}`].some((x) => x && title.toLowerCase().includes(x.toLowerCase()))) continue;
      own3.set(k, "name");
    }
  }
  const parts = [...title.matchAll(new RegExp("\\p{L}[\\p{L}\\p{M}\\p{N}'\u2019&.-]*", "gu"))].map((m) => {
    const w = m[0].replace(/[.'’-]+$/, "");
    return { at: m.index, w, k: plain(w), cap: new RegExp("^\\p{Lu}", "u").test(w), its: /['’]s?$/.test(m[0]) };
  });
  const beside = (i) => i >= 0 && i + 1 < parts.length && /^\s$/.test(title.slice(parts[i].at + parts[i].w.length, parts[i + 1].at));
  const inProse = (t) => t === "new year" ? false : new RegExp(`(?:^|[^\\p{L}])${t.replace(/[^\p{L} -]/gu, ".")}(?!\\p{L})`, "u").test(prose);
  const pairs = /* @__PURE__ */ new Set();
  parts.forEach((p, i) => {
    if (!p.cap || !beside(i)) return;
    const q = parts[i + 1], r = parts[i + 2];
    if (q.cap && PAIRS.has(`${p.k} ${q.k}`) && !inProse(`${p.k} ${q.k}`)) {
      pairs.add(i);
      pairs.add(i + 1);
    }
    if (/^(?:ministry|department|minister|secretary)$/.test(p.k) && q.k === "of") for (let j = i + 2; j < parts.length && DUTY.has(parts[j].k); j++) {
      pairs.add(i);
      if (parts[j].cap) pairs.add(j);
    }
    if (r?.cap && beside(i + 1) && /^(?:of|and|for)$/.test(q.k) && PAIRS.has(`${p.k} ${q.k} ${r.k}`) && !inProse(`${p.k} ${q.k} ${r.k}`)) {
      pairs.add(i);
      pairs.add(i + 2);
    }
  });
  const first = parts.map(({ at }) => new RegExp(`(?:^["\u201C\u2018'(]*|(?:[:!?|]|(?<!\\b(?:\\p{Lu}|Jr|Sr|Dr|Mr|Mrs|Ms|St|Gen|Gov|Sen|Rep|Lt|Col|No|vs))\\.)["\u201D\u2019']?\\s*["\u201C\u2018']?|\\s[\u2013\u2014-]\\s*["\u201C\u2018']?)$`, "u").test(title.slice(0, at)));
  const quoted = (i) => {
    const open = /\s(["“‘'])$/.exec(title.slice(0, parts[i].at));
    if (!open || first[i]) return 0;
    const end = title.slice(parts[i].at).search(open[1] === "\u201C" ? /”/ : open[1] === '"' ? /"/ : new RegExp("['\u2019](?!\\p{L})", "u"));
    return end < 0 ? 0 : parts[i].at + end;
  };
  const kindOf = (k) => {
    if (own3.has(k)) return own3.get(k);
    if (NAMES.has(k)) return "name";
    if (LITTLE.has(k) || roots(k).some((x) => SMALL.has(x)) || BOTH.has(k)) return "small";
    return MAYBE2.has(k) ? "maybe" : roots(k).some((x) => RARE2.has(x)) || WORDY.test(k) ? "rare" : "name";
  };
  const kinds = parts.map(({ w, k, cap }, i) => {
    if (!cap || new RegExp("\\d|[^-]\\p{Lu}", "u").test(w) || w.includes(".")) return "keep";
    if (w.length < 2) return w !== "A" || /\b(?:hepatitis|vitamin|serie|group|plan|team|grade|class|type|section|level|influenza)\s$/i.test(title.slice(0, parts[i].at)) ? "keep" : "small";
    return pairs.has(i) ? "keep" : kindOf(k);
  });
  const isName = (i) => i >= 0 && parts[i].cap && !parts[i].its && (kinds[i] === "name" || kinds[i] === "keep" && new RegExp("^\\p{Lu}[\\p{Lu}\\p{Ll}]+$", "u").test(parts[i].w) || GIVEN.has(parts[i].k));
  const stays = (i) => {
    const { w, k, cap, its } = parts[i], kind = kinds[i], next = i + 1 < parts.length && beside(i) && parts[i + 1].cap, after = i > 0 && beside(i - 1) && isName(i - 1);
    if (!cap || kind === "keep" || kind === "name") return true;
    if (/^(?:may|march|august)$/.test(k) && (/^\s\d/.test(title.slice(parts[i].at + w.length)) || /\b(?:in|on|since|until|by|from|of|last|next|early|late|mid|before|after|this)\s$/i.test(title.slice(0, parts[i].at)))) return true;
    const does = /^(?:grant|chase|mark|will|bill|hope|drew|sue|rob|pat|ford|wade|norm)$/.test(k) && i > 0 && beside(i - 1) && !LITTLE.has(parts[i - 1].k);
    if (FIRST2.has(k) && !does && next && !its && own3.get(k) !== "small" && kinds[i + 1] === "name" && !placesIn(parts[i + 1].w).length) return true;
    if (LITTLE.has(k)) return false;
    if (ROLE.has(k) && next && !its && (kinds[i + 1] === "name" || GIVEN.has(parts[i + 1].k))) return true;
    if (own3.get(k) === "small") return false;
    if (after && (FAMILY2.has(k) || kind === "rare" && !WORDY.test(k) && !/(?:ed|ing)$/.test(k))) return true;
    if (after && HEAD.has(k) && (parts[i - 1].w === parts[i - 1].w.toUpperCase() || !placesIn(parts[i - 1].w).length && !GIVEN.has(parts[i - 1].k))) return true;
    if (/^(?:west|south|north|east)$/.test(k) && parts[i - 1]?.k === "the" && !new RegExp("^\\s\\p{Ll}", "u").test(title.slice(parts[i].at + w.length)) && !(next && kinds[i + 1] !== "keep")) return true;
    const both = (a, b2) => a >= 0 && b2 < parts.length && beside(a) && parts[a].cap && parts[b2].cap && !parts[a].its && kinds[a] === "maybe" && kinds[b2] === "maybe";
    return kind === "maybe" && (next && kinds[i + 1] === "name" && !its && w !== "Times" || both(i, i + 1) || both(i - 1, i));
  };
  let out = "", last = 0;
  parts.forEach(({ at, w }, i) => {
    out += title.slice(last, at);
    last = at + w.length;
    if (first[i] || !parts[i].cap) {
      out += first[i] && w.includes("-") && !pairs.has(i) ? w.split("-").map((b2, n) => n && b2.length > 1 && /^(?:small|rare)$/.test(kindOf(plain(b2))) && !new RegExp(".\\p{Lu}", "u").test(b2) ? b2.toLowerCase() : b2).join("-") : w;
      return;
    }
    const end = quoted(i), inside = end ? parts.filter((p, n) => n > i && p.at < end) : [];
    if (end && inside.some((p) => p.cap && stays(parts.indexOf(p)))) {
      out += w;
      return;
    }
    if (!stays(i)) {
      out += w.toLowerCase();
      return;
    }
    const bits = w.split("-"), low = bits.map((b2) => b2.length > 1 && !new RegExp(".\\p{Lu}", "u").test(b2) && /^(?:small|rare)$/.test(kindOf(plain(b2))));
    out += bits.length > 1 && kinds[i] === "name" && own3.get(parts[i].k) !== "name" ? bits.map((b2, n) => low[n] && (n || low[1]) || !n && BEFORE2.has(b2.toLowerCase()) ? b2.toLowerCase() : b2).join("-") : w;
  });
  return out + title.slice(last);
}

// newsroom/src/claude.ts
var StopWriting = class extends Error {
};
async function inParallel(items, atOnce, work) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await work(items[i], i);
    }
  }));
}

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
var SMALL2 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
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
    const set2 = new Set([+n.replace(/[^\d]/g, ""), +n.replace(/[,'\u00a0\u202f]/g, ""), +n.replace(/[.\u00a0\u202f']/g, "").replace(",", ".")].filter((x) => Number.isFinite(x)));
    const word = m[2] ?? "";
    const u = UNIT[word.toLowerCase()] ?? UNIT[word[0] ?? ""];
    out.push({ shown: m[1] + (u && UNIT[word.toLowerCase()] ? ` ${word}` : ""), values: u ? [...set2, ...[...set2].map((x) => x * u)] : [...set2] });
  }
  return out;
}
var near = (a, b2) => a === b2 || Math.abs(a) >= 100 && Math.abs(a - b2) <= Math.abs(b2) * 6e-3;
function strangeNumbers(text, reports2, dates) {
  const known = valuesIn(reports2).flatMap((x) => x.values);
  const w = reports2.toLowerCase();
  SMALL2.forEach((name, i) => {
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

// newsroom/src/pen.ts
var SYSTEM = `You write for a news app. People in every country read it, and many of them are still learning English. So you use short sentences and everyday words.

You get one short news text. Tell the same news in your own words.

headline: what happened, in 5 to 11 words, in the present tense. No full stop, no question and no colon. Write it like a normal sentence: only the first word and names begin with a capital letter.
summary: 2 to 4 short sentences, together about as long as the text. The first one says who did what, and where, and tells more than the headline.

Rules
1. Say what the text says and nothing else. Add no reason, no result, no feeling and nothing that you know or guess.
2. Names, numbers, dates and places stay exactly as they are. "At least 300" stays "at least 300", and "on or before 3 May" stays "on or before 3 May".
3. Keep the words that limit what is said, such as "nearly", "planned", "could", "not yet", "accused of", "alleged" or "imminent".
4. Keep who did it, whom it happened to, and who says so, for example "Cuba says" or "according to the police". A company and its owner are not the same.
5. Use other words and another order than the text. Never take more than five words in a row from it, except names.
6. Every sentence tells something new. A day stays with the thing that the text puts on it: when people searched on Friday after an avalanche, the avalanche was not on Friday. Never write "This happened on Friday".
7. Do not write "the text", "the report" or "the article".`;
var SCHEMA = { type: "object", properties: { headline: { type: "string", maxLength: 110 }, summary: { type: "string", maxLength: 520 } }, required: ["headline", "summary"], additionalProperties: false };
var EXAMPLE = [
  { role: "user", content: "Floods sweep through Almora, killing 12 as dam bursts\nFlood waters tore through the port city of Almora late on Tuesday, killing at least 12 people and forcing nearly 3,000 from their homes, officials said. Mayor Ines Duarte blamed a dam that had been due for repairs since 2019, an accusation that its owner rejects." },
  { role: "assistant", content: JSON.stringify({ headline: "At least 12 people die in a flood in Almora", summary: "Late on Tuesday a flood hit Almora, a city with a port. Officials say that at least 12 people died and that nearly 3,000 had to leave their homes. Mayor Ines Duarte says a dam is to blame, because its repairs were due in 2019. The owner of the dam says this is not true." }) }
];
var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var PROMO2 = /\b(?:News|correspondent|reporter|CNN|BBC|NBC|CBS|ABC|MSNBC|PBS|NPR|Sky|France 24|DW|Al Jazeera|Euronews)\b.{0,60}\b(?:has|have|with|reports?|brings?|explains?|takes? a (?:closer )?look|looks at|joins?)\b/;
var ask = (j) => `${j.headline}
${told(j.summary)}`;
async function talk(server, messages, more) {
  const res = await fetch(`${server}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(24e4), body: JSON.stringify({ messages, cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, ...more }) });
  if (!res.ok) throw new Error(`The model answers ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return await res.json();
}
var mend = (text, from) => text.replace(new RegExp("\\b(\\p{Lu}[\\p{L}-]{2,})['\u2019]s\\b", "gu"), (all, x) => new RegExp(`\\b${x}s\\b`).test(from) && !new RegExp(`\\b${x}\\b`).test(from) ? `${x}s` : all);
var uncut = (t) => /(?:…|\.\.\.)["”’)]*$/.test(t) ? sentences(t).slice(0, -1).join(" ") : t;
var FOOT = /\b(?:first )?appeared (?:first )?on\b|^(?:this (?:post|article)|read|click|watch|sign up|subscribe|get (?:the|more|your))\b/i;
var told = (t) => sentences(uncut(t)).filter((s, i) => !(i && (wordCount(s) < 17 && PROMO2.test(s) || FOOT.test(s)))).join(" ");
var dots = (t) => t.replace(/\b(U\.[SKN])(?![.\p{L}])/gu, "$1.").replace(new RegExp("(^|[\\s(])['\u2018](\\p{Lu}[^'\u2018\u2019\u201C\u201D]{2,60})['\u2019](?=[\\s.,;)]|$)", "gu"), "$1\u201C$2\u201D");
var asked = (t) => sentences(t).map((s) => /^(?:can|could|do|does|did|is|are|was|were|will|would|should|have|has|what|why|how|who|where) (?:you|we|i|it|they|he|she|the|this|these|there)\b/i.test(s) && !/,/.test(s) ? s.replace(/\.$/, "?") : s).join(" ");
function neat(w, j) {
  const from = `${j.headline} ${j.summary}`, summary = asked(mend(dots(tidy(w.summary)), from).replace(/([^.!?…"”’)])$/, "$1."));
  return { headline: mend(calm(dots(tidy(w.headline)).replace(/[.\s]+$/, ""), `${j.summary} ${summary}`), from), summary };
}
async function write(server, j, more = []) {
  const a = await talk(server, [{ role: "system", content: SYSTEM }, ...EXAMPLE, { role: "user", content: ask(j) }, ...more], { temperature: more.length ? 0.6 : 0.2, top_p: 0.9, max_tokens: 330, response_format: { type: "json_schema", json_schema: { name: "story", strict: true, schema: SCHEMA } } }), t = a.timings;
  return { ...neat(JSON.parse(a.choices[0].message.content), j), ...t ? { speed: { read: t.prompt_n, readSpeed: t.prompt_per_second, wrote: t.predicted_n, writeSpeed: t.predicted_per_second } } : {} };
}
var PLAIN = { type: "object", properties: { headline: { type: "string" }, summary: { type: "string" } }, required: ["headline", "summary"], additionalProperties: false };
async function writeWith(claude, j, more) {
  const turns = [...EXAMPLE, { role: "user", content: ask(j) }, ...more];
  return neat((await claude.ask({ system: `${SYSTEM}
8. The story about the flood in Almora is an invented example. Take nothing from it.`, schema: PLAIN, effort: "low", maxTokens: 2e3 }, turns)).data, j);
}
var own2 = (w) => ({ role: "assistant", content: JSON.stringify({ headline: w.headline, summary: w.summary }) });
var fold2 = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
var USUAL = new Set([...DAYS, ...MONTHS, "I", "God", "Internet", "English", ..."The A An It He She They We In On At By For From After Before But And Or As With This That These Those There Their His Her Its Some Many Most More Several Both All Every Each No Not Only Now Then When While If Since Under Over During About Around Between Against Until Also However Meanwhile Officials Police People Experts Scientists Researchers Leaders Workers".split(" ")].map(fold2));
var ALSO = [[/\b(?:US|U\.S\.|USA|America\w*|United States)\b/, "US United States America American Americans"], [/\b(?:UK|U\.K\.|Britain|British|United Kingdom|England)\b/, "UK United Kingdom Britain British"], [/\b(?:EU|European Union)\b/, "EU European Union"], [/\b(?:UN|U\.N\.|United Nations)\b/, "UN United Nations"], [/\b(?:UAE|Emirat\w*)\b/, "UAE United Arab Emirates"], [/\b(?:DRC|DR Congo)\b/, "Democratic Republic of Congo"]];
function strangeNames(text, given) {
  const all = fold2(`${given} ${ALSO.filter(([re]) => re.test(given)).map(([, x]) => x).join(" ")}`), words = new Set(all.match(/[\p{L}\p{N}]+/gu) ?? []), lands = Object.keys(COUNTRIES).map((c2) => fold2(countryName(c2)));
  const known = (w) => {
    const x = fold2(w);
    if (words.has(x) || USUAL.has(x) || x.length < 2) return true;
    if (new RegExp("^\\p{Lu}{2,6}$", "u").test(w) && new RegExp(`(?:^|[^\\p{L}])${[...w].map((c2) => `${c2}[\\p{L}-]+`).join("(?:\\s+(?:of|for|and|the|on|in))*\\s+")}`, "u").test(given)) return true;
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
var plain2 = (w) => w.toLowerCase().normalize("NFKC").replace(/['’]/g, "");
function taken(text, from, most) {
  const seen = plain2(from).match(/[\p{L}\p{N}]+/gu) ?? [], words = text.replace(new RegExp("(?<=\\p{L})['\u2019](?=\\p{L})", "gu"), ""), quoted = [...words.matchAll(/[“"][^”"]*[”"]/g)].map((m) => [m.index, m.index + m[0].length]), mine = [...words.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ w: m[0].toLowerCase(), counts: !/^[\p{Lu}\d]/u.test(m[0]) && !quoted.some(([a, b2]) => m.index > a && m.index < b2) }));
  for (let i = 0; i < mine.length; i++) for (let k = seen.indexOf(mine[i].w); k >= 0; k = seen.indexOf(mine[i].w, k + 1)) {
    let n = 0, c2 = 0;
    while (i + n < mine.length && mine[i + n].w === seen[k + n]) c2 += Number(mine[i + n++].counts);
    if (c2 >= most && n >= most + 2) return mine.slice(i, i + n).map((x) => x.w).join(" ");
  }
  return void 0;
}
var SMALL3 = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
var MORE = "at least|more than|over|above|upwards? of|no fewer than|a minimum of|in excess of|exceeding";
var LESS = "about|around|some|roughly|approximately|an estimated|nearly|almost|close to|up to|as many as|as much as|under|below|less than|fewer than";
var COUNTED = new RegExp(`(?:\\b(${MORE}|${LESS})\\s+)?(?:[A-Z]{0,3}[$\u20AC\xA3\u20B9])?(?<![\\d.,\\p{L}])(\\d[\\d,]*(?:\\.\\d+)?|${SMALL3.slice(2).join("|")})(?![\\d\\p{L}])`, "giu");
function limits(t) {
  const out = /* @__PURE__ */ new Map();
  for (const m of t.matchAll(COUNTED)) {
    const n = SMALL3.indexOf(m[2].toLowerCase()) > 0 ? SMALL3.indexOf(m[2].toLowerCase()) : Number(m[2].replace(/,/g, "")), q = m[1]?.toLowerCase() ?? "";
    const by = out.get(n) ?? /* @__PURE__ */ new Map();
    by.set(!q ? "" : new RegExp(`^(?:${MORE})$`, "i").test(q) ? "more" : "less", q);
    out.set(n, by);
  }
  return out;
}
var CAREFUL = [
  [/\b(?:alleg\w*|accus\w*|suspect(?:s|ed|edly)?|charged with)\b/i, /\b(?:alleg\w*|accus\w*|suspect\w*|possibl[ey]|charge[sd]?|claim\w*|believ\w*|blam\w*|says?|said|according to)\b/i],
  [/\b(?:feared|presumed|believed|thought) (?:to|dead|missing|killed|trapped|drowned|lost)\b/i, /\b(?:fear\w*|presum\w*|believ\w*|thought|think\w*|probably|likely|may|might|could)\b/i],
  [/\bimminent(?:ly)?\b/i, /\b(?:imminent(?:ly)?|immediate(?:ly)?|soon|right now|at the moment|for now|at this time|yet)\b/i],
  [/\bblamed on\b/i, /\b(?:blam\w*|accus\w*|alleg\w*|suspect\w*|believ\w*)\b/i],
  [/\bunconfirmed\b/i, /\b(?:unconfirmed|not (?:yet )?(?:been )?confirmed|may|might|could)\b/i],
  [/\bon or (?:after|before)\b/i, new RegExp("\\bon or (?:after|before)\\b|\\b(?:since|from) (?:\\d|\\p{Lu})|\\bor (?:later|earlier)\\b", "iu")]
];
var OFFICE = "CEO|chief executive|boss|chief|president|head|leader|owner|founder|coach|captain|minister|mayor|governor|ambassador|chair(?:man|woman|person)?|director|manager";
var TOP = "CEO|chief executive|boss|chief|president|head|leader|chair(?:man|woman|person)?|director";
function strangeOffices(text, from) {
  return [...text.matchAll(new RegExp(`\\b(\\p{Lu}[\\p{L}-]{2,})(?:['\u2019]s?)? (?:new |former |acting |deputy )?(${OFFICE})\\b`, "gu"))].filter(([, name, office]) => {
    if (placesIn(name).length || USUAL.has(fold2(name))) return false;
    const x = name.slice(0, 5), same2 = new RegExp(`^(?:${TOP})$`).test(office) ? TOP : office;
    return !new RegExp(`\\b${x}\\w*(?:['\u2019]s?)?,? (?:[\\w-]+ ){0,3}(?:${same2})\\b`, "i").test(from) && !new RegExp(`\\b(?:${same2})(?:,| of| for| at| in)?(?: officer)?(?:,| of| for| at| in)? (?:[\\w\u2019'-]+ ){0,3}${x}\\w*(?!\\w|['\u2019]s)`, "i").test(from);
  }).map((m) => m[0]);
}
var DAY2 = DAYS.join("|");
var TELLS2 = /\b(?:said|says|announced|told|reported|published|confirmed|stated|warned)\b/i;
function partsOf(s) {
  const out = [];
  let from = 0;
  for (const m of s.matchAll(new RegExp(`[,;:\u2013\u2014]\\s|\\b(?:after|before|when|as|while|because|since|until|that|which|who|whose|where|amid|following)\\s(?!(?:last |late |early |next )?(?:${DAY2})\\b)`, "gi"))) {
    if (m.index > from) out.push(s.slice(from, m.index));
    from = m.index;
  }
  out.push(s.slice(from));
  for (let i = 0; i < out.length - 1; i++) if (new RegExp(`^\\W*(?:late |early )?(?:on |last |this )?(?:${DAY2})\\W*$`, "i").test(out[i])) {
    out[i + 1] = out[i] + out[i + 1];
    out.splice(i--, 1);
  }
  return out;
}
function strayDays(text, from) {
  const stems2 = (x) => new Set((plain2(x).match(new RegExp("\\p{L}{4,}", "gu")) ?? []).filter((w) => !new RegExp(`^(?:${DAY2})$`, "i").test(w)).map((w) => w.slice(0, 5))), share2 = (a, b2) => [...a].filter((w) => b2.has(w)).length, theirs = sentences(from).flatMap(partsOf), out = [];
  for (const s of sentences(text)) for (const part of partsOf(s)) for (const m of part.matchAll(new RegExp(`\\b(${DAY2})\\b`, "g"))) {
    const mine = stems2(part), has = new RegExp(`\\b${m[1].slice(0, 3)}[a-z]*\\b`), on = theirs.filter((x) => has.test(x)), off = theirs.filter((x) => !has.test(x));
    if (!on.length) continue;
    const moved = !on.some((x) => share2(mine, stems2(x))) && off.some((x) => share2(mine, stems2(x)) > 1), empty = /^\W*(?:this|it|that) (?:happened|took place|was)\b/i.test(part) && on.every((x) => TELLS2.test(x));
    if (moved || empty) out.push(`The text does not say that this was on ${m[1]}: \u201C${s}\u201D`);
  }
  return [...new Set(out)];
}
var TOPS = /\b(highest|lowest|biggest|largest|worst|best|most|deadliest|strongest|longest|hottest|coldest|fastest)\b[^.]{0,60}?\b(?:this (?:decade|century|year|season)|in (?:an? |\w+ )?(?:decades?|years?|centur(?:y|ies))|on record|ever|since)\b/i;
var stems = (x) => [...new Set((x.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((y) => y.slice(0, 5)))];
var share = (a, b2) => {
  const x = stems(a), y = new Set(stems(b2));
  return x.length ? x.filter((w) => y.has(w)).length / x.length : 1;
};
function fresh(why, s) {
  const all = sentences(why), left = all.filter((x) => share(x, `${s.headline} ${s.summary}`) <= 0.6);
  return !left.length || left.length < all.length && (PRONOUN.test(left[0]) || wordCount(left.join(" ")) < 8) ? "" : left.join(" ");
}
var WHY = `You write two lines for a news app. "why" stands below the title "Why it matters", and "next" below "What to watch". People in every country read it, and many of them are still learning English. So you use everyday words.

You get a story and what is known around it. In "why", say what the news changes, for whom, or what is at stake: lives, money, rights, prices, peace, a record, a next step.
Rules:
1. Use only what the notes say. Add no cause, effect, number, name or opinion of your own.
2. "why" has one or two short sentences, 10 to 32 words in all.
3. The reader has just read the story. Do not tell it again.
4. Say it in your own words. Never write "this matters because", "the notes" or "we".
5. Keep who says something: a claim stays a claim, and "may" stays "may".
6. When the notes give no real reason, "why" is an empty text. That is right for many stories.
7. "next" is one sentence of 7 to 22 words about one thing that is still to come: a vote, a court day, a meeting, a deadline, a start, a return. The notes or the story have to say that it will come, and when or under which condition. Name the date as they do, never only a day of the week. Leave it empty when nothing like that is there, which is so for most stories. A fear or a hope is not enough.`;
var REASON2 = { type: "object", properties: { why: { type: "string" }, next: { type: "string" } }, required: ["why", "next"], additionalProperties: false };
function toCome(t, at) {
  if (!/\b(?:will|to be|is set|are set|set to|due|plans? to|expected|scheduled|until|deadline|must|starts?|begins?|returns?|ends?)\b/i.test(t) || /\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/.test(t) || /\b(?:could|may|might|hopes?|fears?)\b/i.test(t)) return false;
  const dates = [...t.matchAll(new RegExp(`\\b(${MONTHS.map((m) => m.slice(0, 3)).join("|")})[a-z]*\\.? (\\d{1,2})\\b(?:, (\\d{4}))?|\\b(\\d{1,2}) (${MONTHS.map((m) => m.slice(0, 3)).join("|")})[a-z]*\\b(?: (\\d{4}))?`, "g"))];
  return dates.every((m) => {
    const mo = MONTHS.findIndex((x) => x.startsWith(m[1] ?? m[5])), d = +(m[2] ?? m[4]), y = +(m[3] ?? m[6] ?? 0), now = new Date(at);
    let on = Date.UTC(y || now.getUTCFullYear(), mo, d, 23);
    if (!y && on < at - 200 * 864e5) on = Date.UTC(now.getUTCFullYear() + 1, mo, d, 23);
    return on >= at;
  });
}
var REASONS = 45;
async function reasons(stories, at, log, claude) {
  const file = join2(settings.cache, "reasons.json"), list = stories.filter((s) => !s.why).slice(0, REASONS), before = claude.usd, n = { set: 0, made: 0, none: 0, wrong: 0, next: 0 }, show = [];
  if (!list.length || claude.reasonStopped) return;
  let kept = {};
  try {
    kept = JSON.parse(readFileSync2(file, "utf8"));
  } catch {
  }
  const checker = await openChecker(log);
  if (!checker) return;
  const put2 = (s, why) => {
    s.known = { ...s.known, why: { text: why, by: "Keyline", url: s.sources[0]?.url ?? "" } };
    n.set++;
  };
  await inParallel(list, 5, async (s) => {
    const k = s.known ?? {}, notes = [...k.why ? [k.why.text] : [], ...s.points.map((p) => p.replace(/^[^:]{2,40}: /, "")), ...(k.context ?? []).map((x) => x.text), ...(k.facts ?? []).map((x) => x.text)].map((x) => told(x)).filter((x) => wordCount(x) > 5), key = hash(`3 ${s.headline}
${notes.join("\n")}`), old = kept[key];
    if (wordCount(notes.join(" ")) < 25) return;
    const soon = (t) => {
      if (t && !s.next && toCome(t, at)) {
        s.next = t;
        n.next++;
      }
    };
    if (old) {
      old.at = at;
      const why = old.why ? fresh(old.why, s) : "";
      if (why) put2(s, why);
      soon(old.next);
      return;
    }
    let next = "";
    const turns = [{ role: "user", content: `The story:
${s.headline}. ${s.summary}

The notes:
${notes.map((x) => `- ${x}`).join("\n")}` }];
    try {
      for (let i = 0; i < 2; i++) {
        const { data } = await claude.ask({ system: WHY, schema: REASON2, effort: "low", maxTokens: 1500 }, turns);
        const raw = asked(mend(dots(tidy(data.why)), notes.join(" "))).trim();
        let why = raw ? fresh(raw, s) : "", all = `${notes.join(" ")} ${s.headline}. ${s.summary}`, place = s.countries.filter(Boolean).map(countryName).join(" "), count = wordCount(why), parts = sentences(why);
        const bad = !raw ? "nothing to say" : !why ? "tells the story again" : count < 7 || count > 40 ? `${count} words` : strangeNumbers(why, `${all} ${place}`, [at]).length || strangeNames(why, `${all} ${place}`).length ? "a strange number or name" : share(why, `${s.headline} ${s.summary}`) > 0.7 ? "tells the story again" : (k.context ?? []).some((x) => share(why, x.text) > 0.85) ? "says what the context says" : /\b(?:we|our|notes?|this matters)\b/i.test(why) ? "speaks of itself" : taken(why, notes.join(" "), 9) ? "copied" : "";
        const to = next ? "" : asked(mend(dots(tidy(data.next)), notes.join(" "))).trim(), long = wordCount(to);
        if (to && long > 5 && long < 28 && sentences(to).length === 1 && toCome(to, at) && !strangeNumbers(to, `${all} ${place}`, [at]).length && !strangeNames(to, `${all} ${place}`).length && share(to, why) < 0.7 && Math.max(...await Promise.all([all, ...notes].map(async (t) => (await checker.ask(t, [to]))[0]))) >= SURE) next = to;
        let low = 1, wrong = [];
        if (!bad) {
          const sure = await Promise.all(parts.map(async (x) => Math.max(...await Promise.all([all, ...notes, `${s.headline}. ${s.summary}`].map(async (t) => (await checker.ask(t, [x]))[0])))));
          const good = parts.filter((_, j) => sure[j] >= SURE);
          wrong = parts.filter((_, j) => sure[j] < SURE);
          if (wrong.length && good.length && !PRONOUN.test(good[0]) && wordCount(good.join(" ")) >= 10) {
            why = good.join(" ");
            wrong = [];
          }
          low = Math.min(...sure.filter((x) => !(why.length && good.length && !wrong.length) || x >= SURE));
        }
        const ok = !bad && !wrong.length;
        if (!ok && raw && !i) {
          turns.push({ role: "assistant", content: JSON.stringify({ why: raw, next: to }) }, { role: "user", content: `${bad ? `This does not work: ${bad}.` : `The notes do not say exactly this: ${wrong.map((x) => `\u201C${x}\u201D`).join(" ")}`} Write it again, closer to what the notes really say. Draw no conclusions of your own. Answer with an empty text when nothing is left.` });
          continue;
        }
        kept[key] = { at, why: ok ? why : "", ...next ? { next } : {} };
        soon(next);
        if (ok) {
          put2(s, why);
          n.made++;
        } else if (!raw) n.none++;
        else n.wrong++;
        show.push(`${ok ? "GOES " : "STAYS"} | ${s.headline} | ${raw || "-"} | ${bad || low.toFixed(2)}${i ? " (second try)" : ""}${next ? `
NEXT  | ${next}` : ""}`);
        break;
      }
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`Why it matters: ${e.message}`);
    }
  });
  checker.stop();
  for (const [k, v] of Object.entries(kept)) if (at - v.at > 5 * 864e5) delete kept[k];
  writeFileSync(file, JSON.stringify(kept));
  log(`Why it matters: ${n.set} of ${list.length} stories in our own words, ${n.made} of them new. ${n.none} have no reason in their reports, ${n.wrong} were not good enough. ${n.next} say what comes next. $${(claude.usd - before).toFixed(4)}`);
  console.log(`::group::Why it matters
${show.join("\n")}
::endgroup::`);
}
var ASKS = `You make a short quiz for a news app. People in every country play it, and many of them are still learning English. So you use everyday words.

You get today's stories, each with a number. Make 7 questions, each about another story, easy to medium.
Rules:
1. Ask about the main thing of a story: who, where, what, how many. Somebody who read it knows the answer. Never ask about deaths, victims or crimes, and nothing that hurts people who lived through it.
2. "right" is the right answer, 1 to 5 words, taken from the story. "wrong" are two other answers of the same kind and length that sound possible and are clearly wrong. No jokes.
3. The question does not give the answer away, and it can be understood without the story: say which country or person it is about. 7 to 20 words, and it ends with a question mark. Do not write "today" or "the story".
4. "fact" is one full sentence of 8 to 20 words that holds the right answer. It says only what the story says.`;
var QUIZ = { type: "object", properties: { questions: { type: "array", items: { type: "object", properties: { story: { type: "integer" }, q: { type: "string" }, right: { type: "string" }, wrong: { type: "array", items: { type: "string" } }, fact: { type: "string" } }, required: ["story", "q", "right", "wrong", "fact"], additionalProperties: false } } }, required: ["questions"], additionalProperties: false };
async function quizOf(stories, at, log, claude) {
  const file = join2(settings.cache, "quiz.json"), part = `2 ${new Date(at).toISOString().slice(0, 10)} ${new Date(at).getUTCHours() < 12 ? "a" : "b"}`;
  let old;
  try {
    old = JSON.parse(readFileSync2(file, "utf8"));
  } catch {
  }
  const had = old && at - old.at < 30 * 36e5 && old.list.length ? old.list : void 0;
  if (old?.part === part || !claude || claude.reasonStopped) return had;
  const list = stories.filter((s) => s.ours && s.outlets > 2 && !GRAVE.test(`${s.headline} ${s.summary}`)).slice(0, 16);
  if (list.length < 7) return had;
  const checker = await openChecker(log);
  if (!checker) return had;
  const out = [], show = [];
  try {
    const { data } = await claude.ask({ system: ASKS, schema: QUIZ, effort: "low", maxTokens: 4e3 }, [{ role: "user", content: list.map((s, i) => `${i + 1}. ${s.headline}. ${s.summary}`).join("\n") }]);
    for (const x of data.questions) {
      const s = list[x.story - 1], [q, right, fact, ...wrong] = [x.q, x.right, x.fact, ...x.wrong.slice(0, 2)].map((t) => dots(tidy(t))), text = s && `${s.headline}. ${s.summary}`, all = s && `${text} ${s.countries.map(countryName).join(" ")}`, same2 = (a) => fold2(a).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      const bad = !s ? "no story" : out.some((o) => o.storyId === s.id) ? "twice" : wrong.length < 2 || new Set([right, ...wrong].map(same2)).size < 3 ? "the answers" : !/\?$/.test(q) || wordCount(q) > 24 || [right, ...wrong].some((t) => t.length > 42) ? "too long" : same2(q).includes(same2(right)) ? "gives it away" : !stems(right).every((w) => stems(fact).includes(w)) || !(right.match(/\d[\d.,]*/g) ?? []).every((d) => fact.includes(d)) ? "the fact has no answer" : wrong.some((w) => same2(all).includes(same2(w))) ? "a wrong answer stands in the story" : strangeNumbers(`${q} ${fact}`, all, [at]).length || strangeNames(`${q} ${fact}`, all).length ? "a strange number or name" : GRAVE.test(`${q} ${right} ${wrong.join(" ")}`) ? "sad" : "";
      const sure = bad ? 0 : (await checker.ask(text, [fact]))[0], ok = !bad && sure >= SURE;
      show.push(`${ok ? "GOES " : "STAYS"} | ${q} | ${right} | ${wrong.join(" / ")} | ${fact} | ${bad || sure.toFixed(2)}`);
      if (!ok || out.length > 4) continue;
      const place = parseInt(hash(`${part}${q}`).replace(/\D/g, "").slice(0, 6) || "1", 10) % 3, options = [...wrong];
      options.splice(place, 0, right);
      out.push({ q, options, answer: place, why: /[.!?]$/.test(fact) ? fact : `${fact}.`, storyId: s.id });
    }
  } catch (e) {
    if (!(e instanceof StopWriting)) log(`Quiz: ${e.message}`);
  } finally {
    checker.stop();
  }
  log(`Quiz: ${out.length} questions`);
  console.log(`::group::Quiz
${show.join("\n")}
::endgroup::`);
  if (out.length < 4) return had;
  writeFileSync(file, JSON.stringify({ part, at, list: out }));
  return out;
}
var GRAVE = /\b(?:kill\w*|dead|deadly|die[sd]?|death\w*|murder\w*|shot|shooting|wound\w*|injur\w*|victims?|abus\w*|rape\w*|massacre\w*|avalanche|attack\w*|strikes?|bomb\w*|missiles?|hostages?|assault\w*|suicid\w*|funeral\w*|mourn\w*)\b/i;
function again(t) {
  const big = (x) => [...new Set((x.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((y) => y.slice(0, 5)))], seen = [];
  for (const s of sentences(t)) {
    const mine = big(s);
    if (seen.length && mine.length > 2 && !(s.match(/\d[\d.,]*\d|\d/g) ?? []).some((x) => !t.slice(0, t.indexOf(s)).includes(x)) && mine.filter((x) => seen.includes(x)).length / mine.length >= 0.75) return s;
    seen.push(...mine);
  }
  return void 0;
}
function judge(w, j, last = false) {
  const news = told(j.summary), from = `${j.headline}. ${news}`, all = `${from}
${j.countries.filter(Boolean).map(countryName).join(" ")}`, text = `${w.headline}. ${w.summary}`, out = [], n = wordCount(w.summary), h = wordCount(w.headline), long = wordCount(news);
  if (h < 4 || h > 14 || w.headline.length > 100) out.push(`The headline has ${h} words. It needs 5 to 11.`);
  if (/[?:]/.test(w.headline)) out.push("The headline has a question mark or a colon.");
  if (n < Math.max(9, Math.min(24, long * 0.5))) out.push(`The summary is too short. It has ${n} words, and the text has ${long}.`);
  if (n > Math.max(34, (long + wordCount(j.headline)) * 1.3)) out.push(`The summary is too long. It has ${n} words, and the text has ${long}.`);
  const numbers2 = strangeNumbers(text, all, [j.at]);
  if (numbers2.length) out.push(`These numbers do not stand in the text: ${numbers2.join(", ")}.`);
  const names = strangeNames(text, all);
  if (names.length) out.push(`These names do not stand in the text: ${names.join(", ")}.`);
  const offices = strangeOffices(text, from);
  if (offices.length) out.push(`The text does not speak of a ${offices.join(" or a ")}.`);
  const days = [...new Set(text.match(new RegExp(`\\b(?:${[...DAYS, ...MONTHS.filter((m) => m !== "May" && m !== "March")].join("|")})\\b`, "g")) ?? [])].filter((d) => !new RegExp(`\\b${d.slice(0, 3)}`, "i").test(from));
  if (days.length) out.push(`The text does not speak of ${days.join(" or ")}.`);
  out.push(...strayDays(w.summary, news));
  for (const m of text.matchAll(/\bin ((?:19|20)\d\d)\b/g)) if (new RegExp(`\\b(?:on|from|than|with|to|over) ${m[1]}\\b`).test(from) && !new RegExp(`\\b(?!(?:on|from|than|with|to|over)\\b)[\\p{L}]+,? (?:\\d{1,2},? )?${m[1]}\\b`, "u").test(from)) out.push(`The text compares with ${m[1]}. It does not say that this was in ${m[1]}.`);
  const top = TOPS.exec(from);
  if (top && new RegExp(`\\b${top[1]}\\b`, "i").test(text) && !/\b(?:decades?|centur(?:y|ies)|years?|season|record|ever|since)\b/i.test(text)) out.push(`The text says "${top[0]}". Keep all of it.`);
  for (const m of text.matchAll(/\b(?:after|before|since|until|by|from)\s((?:19|20)\d\d)\b/gi)) if (!new RegExp(`\\b(?:after|before|since|until|by|from|in|of|early|late|mid)[ -]${m[1]}\\b`, "i").test(from) && new RegExp(`\\b(?:${MONTHS.map((x) => x.slice(0, 3)).join("|")})[a-z]*\\.?,? (?:\\d{1,2}(?:st|nd|rd|th)?,? )?${m[1]}\\b`, "i").test(from)) out.push(`Give the whole date with ${m[1]}.`);
  const mine = limits(w.summary);
  for (const [x, by] of limits(news)) if (!by.has("") && mine.has(x) && ![...by.keys()].some((k) => mine.get(x).has(k))) out.push(`The text says "${[...by.values()][0]} ${x}".`);
  for (const [theirs, ours] of CAREFUL) {
    const m = theirs.exec(news);
    if (m && !ours.test(w.summary)) out.push(`Keep the word "${m[0]}" from the text. Without it the news is another one.`);
  }
  const own3 = taken(w.summary, from, 8);
  if (own3) out.push(`This is copied from the text: "${own3}". Say it in other words.`);
  if (!last && h > 9 && plain2(w.headline) === plain2(j.headline)) out.push("The headline is the one of the text. Say it in other words.");
  const big = (x) => plain2(x).match(/[\p{L}\p{N}]{4,}/gu) ?? [], head = big(w.headline), first = big(sentences(w.summary)[0] ?? "");
  if (!last && first.length && first.every((x) => head.some((y) => y.slice(0, 5) === x.slice(0, 5)))) out.push("The first sentence only says the headline again. Tell more in it.");
  if (/\bthe (?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(w.summary) && !/\b(?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(from)) out.push("Do not speak of the text or the report.");
  if (/\bU\.[SKN](?![.\p{L}])/u.test(text)) out.push("Write U.S. with both dots.");
  if (/(?:^|[\s“])(?:[Ww]e|[Oo]ur|[Oo]urs|us)\b(?![^“]*”)/.test(w.summary)) out.push('Do not write "we", "our" or "us". Say who it is.');
  if (/\b(?:wrote|writes|reported|shared) this (?:news|story)\b|\b(?:list|guide|details?) .{0,40}\b(?:is|are) available\b|\bhere (?:is|are) (?:what|some|the)\b/i.test(w.summary)) out.push("Leave out the sentence that only speaks of the article or its list.");
  const twice = last ? void 0 : again(w.summary);
  if (twice) out.push(`This sentence says nothing new: "${twice}". Leave it out.`);
  if (/^(?:he|she|it|they|this|these|those|his|her|their)\b/i.test(w.summary)) out.push("The first sentence has to say who or what it is about.");
  return out;
}
var SURE = 0.72;
var PRONOUN = /^(?:he|she|it|they|this|these|those|that|his|her|their|its|both|such|there)\b/i;
async function tell(writer, j, check, note) {
  let more = [], why = "";
  if (wordCount(told(j.summary)) < 9) return { why: "The text was cut off." };
  for (let i = 0; i < 2; i++) {
    const w = typeof writer === "string" ? await write(writer, j, more) : await writeWith(writer, j, more), bad = judge(w, j, i > 0);
    let p = [];
    if (!bad.length) {
      const parts = sentences(w.summary);
      p = await check(`${j.headline}. ${told(j.summary)}`, [`${w.headline}.`, ...parts]);
      const ok = p.map((x) => x >= SURE);
      if (ok.every(Boolean)) {
        note?.(w, bad, p);
        return { w, low: Math.min(...p) };
      }
      const left = parts.filter((_, k) => ok[k + 1]), leans = parts.some((s, k) => k > 0 && ok[k + 1] && !ok[k] && PRONOUN.test(s)), short = { headline: w.headline, summary: left.join(" ") };
      if (ok[0] && ok[1] && !leans && left.length > 1 && !judge(short, j, i > 0).length) {
        note?.(w, bad, p);
        return { w: short, low: Math.min(...p.filter((_, k) => ok[k])) };
      }
      bad.push(...[w.headline, ...parts].filter((_, k) => !ok[k]).map((s) => `The text does not say exactly this: \u201C${s}\u201D`));
    }
    note?.(w, bad, p);
    why = bad.join(" ");
    more = [own2(w), { role: "user", content: `${why} Write both again and keep all rules.` }];
  }
  return { why };
}
var RULE = 2;
function keyOf(w) {
  const words = (x) => x.match(/[\p{L}\p{N}][\p{L}\p{N}.,’'-]*/gu) ?? [], stem2 = (x) => plain2(x).slice(0, 5), head = new Set(words(w.headline).map(stem2)), parts = sentences(w.summary), dull = new RegExp(`^(?:said|says|stated|told|this|that|these|with|from|have|been|will|were|they|their|also|about|after|when|happened|${[...DAYS, ...MONTHS].join("|")})$`, "i");
  const worth = parts.map((s, i) => {
    const seen = /* @__PURE__ */ new Set();
    const sum = words(s).reduce((n, x, k) => head.has(stem2(x)) || seen.has(stem2(x)) || dull.test(x) || x.length < 4 && !/\d/.test(x) ? n : (seen.add(stem2(x)), n + (/^\d/.test(x) ? 1.6 : k && new RegExp("^\\p{Lu}", "u").test(x) ? 0.4 : 1)), 0);
    return (sum + 0.4) / Math.sqrt(wordCount(s) + 4) * (1.06 - i * 0.06) * (/^(?:this|it|the (?:event|agreement|change|rule|new role)) (?:happen|took|takes|is about|start|began|begins|was for)/i.test(s) ? 0.5 : PRONOUN.test(s) ? 0.85 : 1);
  });
  return (parts[worth.indexOf(Math.max(...worth))] ?? "").replace(/[.!?…]+$/, "");
}
function put(s, w) {
  const was = s.headline.replace(/[.!]$/, ""), what = s.ws?.what;
  if (what && what.text.replace(/[.!]$/, "") === was) s.ws = { ...s.ws, what: { ...what, text: `${w.headline}.` } };
  s.headline = w.headline;
  s.summary = w.summary;
  s.ours = true;
  s.keyline = keyOf(w);
  s.words = hardWords([s.headline, s.summary, s.known?.why?.text, ...(s.known?.context ?? []).map((x) => x.text), ...(s.known?.facts ?? []).map((x) => x.text), ...s.points].filter(Boolean).join(" "));
}
async function ownWords(stories, at, log, claude, first) {
  const { writer: server, penMinutes: minutes } = settings, file = join2(settings.cache, "pen.json"), list = stories.filter((s) => !s.ours);
  if (!server && !claude || !list.length) return;
  const began = Date.now();
  let ready;
  const free = () => ready ??= (async () => {
    if (server) for (let i = 0; i < 45; i++) {
      const up = await fetch(`${server}/health`, { signal: AbortSignal.timeout(5e3) }).then((r) => r.ok, () => false);
      if (up) return true;
      await new Promise((go) => setTimeout(go, 2e3));
    }
    log("Own words: the free writer does not answer");
    return false;
  })();
  if (!claude && !await free()) return;
  const checker = await openChecker(log);
  if (!checker) return log("Own words: nobody can check them, so the stories keep the words of their papers");
  let kept = {};
  try {
    kept = JSON.parse(readFileSync2(file, "utf8"));
  } catch {
  }
  const show = [], n = { old: 0, made: 0, claude: 0, helped: 0, not: 0, late: 0, broken: 0 };
  let last = Promise.resolve();
  const turn = (work) => {
    const mine = last.then(work, work);
    last = mine.catch(() => {
    });
    return mine;
  };
  const one = async (s) => {
    const key = hash(`1 ${s.headline}
${s.summary}`), k = kept[key], j = { id: s.id, at, reports: [], headline: s.headline, summary: s.summary, countries: s.countries };
    const paid = () => claude && !claude.reasonStopped && (!first || first.has(s.id)) ? claude : void 0, better = paid() && k?.by !== "claude";
    if (k && !k.w && k.rule === RULE && !better) {
      k.at = at;
      n.not++;
      return;
    }
    const old = async () => {
      if (k?.w && !judge(k.w, j, true).length && (k.low ??= Math.min(...await checker.ask(`${j.headline}. ${told(j.summary)}`, [`${k.w.headline}.`, ...sentences(k.w.summary)]).catch(() => [0]))) >= SURE) {
        k.at = at;
        put(s, k.w);
        n.old++;
        return true;
      }
      return false;
    };
    if (!better && await old()) return;
    if (Date.now() - began > minutes * 6e4 || n.broken > 4) {
      if (!better || !await old()) n.late++;
      return;
    }
    try {
      let by = paid(), r;
      if (by) try {
        r = await tell(by, j, checker.ask);
      } catch (e) {
        if (!(e instanceof StopWriting)) throw e;
        by = void 0;
      }
      if (r && !r.w && server && k?.w === void 0 && !/cut off/.test(r.why ?? "") && Date.now() - began < minutes * 45e3 && await free()) {
        const more = await turn(() => tell(server, j, checker.ask));
        if (more.w) {
          r = more;
          n.helped++;
        }
      }
      if (!r) {
        if (await old()) return;
        if (!await free()) {
          n.late++;
          return;
        }
        r = await turn(() => tell(server, j, checker.ask));
      }
      const { w, low, why } = r;
      if (!w && by && await old()) {
        k.by = "claude";
        return;
      }
      kept[key] = { at, rule: RULE, ...by ? { by: "claude" } : {}, ...w ? { w, low } : {} };
      if (w && by) n.claude++;
      show.push(`PAPER | ${s.headline} | ${s.summary}
${w ? `OURS  | ${w.headline} | ${w.summary} | ${low?.toFixed(2)}` : `NOT   | ${why}`}`);
      if (w) {
        put(s, w);
        n.made++;
      } else n.not++;
    } catch (e) {
      n.broken++;
      if (!await old()) n.late++;
      if (n.broken < 4) log(`Own words: ${e.message}`);
    }
  };
  await inParallel(list, claude ? 5 : 1, one);
  checker.stop();
  for (const [k, v] of Object.entries(kept)) if (at - v.at > 5 * 864e5) delete kept[k];
  writeFileSync(file, JSON.stringify(kept));
  log(`Own words: ${n.old + n.made} of ${list.length} stories, ${n.made} of them new${claude ? ` and ${n.claude - n.helped} by Claude` : ""}, in ${Math.round((Date.now() - began) / 1e3)} seconds. ${n.not} could not be told well enough, and for ${n.late} there was no time`);
  console.log(`::group::Told in our own words
${show.join("\n\n")}
::endgroup::`);
}
function jobsFor(list, at) {
  return list.flatMap((s) => {
    const docs = reports.get(s.id) ?? [], lead = docs.find((d) => d.url === s.sources[0]?.url) ?? docs[0];
    if (!lead) return [];
    const own3 = new Set(tokens(`${lead.title} ${lead.summary}`)), seen = /* @__PURE__ */ new Set([lead.outlet]), text = (x) => shorten(tidyText(x), 80);
    const near2 = (d) => [...new Set(tokens(`${d.title} ${d.summary}`))].filter((w) => own3.has(w)).length;
    const more = docs.filter((d) => d !== lead).map((d) => ({ d, n: near2(d) + Math.min(60, wordCount(d.summary)) / 12 })).filter((x) => x.n >= 4).sort((a, b2) => b2.n - a.n).map((x) => x.d).filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 4);
    return [{ id: s.id, at, headline: s.headline, summary: s.summary, countries: s.countries, reports: [lead, ...more].map((d) => ({ outlet: d.outlet, country: d.country, title: tidyText(d.title), text: text(d.summary), on: d.published })) }];
  });
}
async function tryIt(server, from, many2) {
  const all = JSON.parse(readFileSync2(from, "utf8")), main = all.slice(0, 90), step = (l, n) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n);
  const list = [...main.slice(0, Math.ceil(many2 * 0.35)), ...step(main.slice(Math.ceil(many2 * 0.35)), Math.ceil(many2 * 0.25)), ...step(all.slice(90), Math.floor(many2 * 0.4))], checker = await openChecker(console.log);
  if (!checker) throw new Error("No checker");
  let fine = 0, tries = 0, asked2 = 0;
  const began = Date.now(), ask2 = async (a, b2) => {
    const t = Date.now(), r = await checker.ask(a, b2);
    asked2 += Date.now() - t;
    return r;
  };
  for (const j of list) {
    const say = [`
### ${j.headline} | ${j.summary}`];
    const r = await tell(server, j, ask2, (w, bad, p) => {
      tries++;
      say.push(`  OURS  | ${w.headline} | ${w.summary}`, ...p.length ? [`  SURE  | ${p.map((x) => x.toFixed(2)).join(" ")}`] : [], ...bad.length ? [`  WRONG | ${bad.join(" ")}`] : []);
    }).catch((e) => ({ w: void 0, why: e.message }));
    if (r.w) {
      fine++;
      say.push(`  GOES  | ${r.w.headline} | ${r.w.summary}`);
    } else say.push(`  STAYS | ${r.why}`);
    console.log(say.join("\n"));
  }
  checker.stop();
  console.log(`
== ${fine} of ${list.length} texts may go out, after ${tries} tries. ${((Date.now() - began) / 1e3 / Math.max(1, list.length)).toFixed(1)} seconds a story, ${(asked2 / 1e3 / Math.max(1, list.length)).toFixed(1)} of them for the checker.`);
}
if (process.argv[2] === "--try" && existsSync2(process.argv[4] ?? "")) tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12)).catch((e) => {
  console.error(`::error::${e.message}`);
  process.exit(1);
});
export {
  ask,
  fresh,
  jobsFor,
  judge,
  keyOf,
  mend,
  ownWords,
  quizOf,
  reasons,
  strangeNames,
  taken,
  tell,
  told,
  uncut,
  write
};
