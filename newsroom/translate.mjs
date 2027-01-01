// newsroom/src/translate.ts
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { runInThisContext } from "node:vm";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { gunzipSync } from "node:zlib";

// src/data/geo.json
var geo_default = { countries: { AW: { name: "Aruba", region: "north-america", lat: 12.5, lng: -70, id: "533" }, AF: { name: "Afghanistan", region: "asia", lat: 33, lng: 65, id: "004" }, AO: { name: "Angola", region: "africa", lat: -12.5, lng: 18.5, id: "024" }, AI: { name: "Anguilla", region: "north-america", lat: 18.3, lng: -63.2, id: "660" }, AX: { name: "\xC5land Islands", region: "europe", lat: 60.1, lng: 19.9, id: "248" }, AL: { name: "Albania", region: "europe", lat: 41, lng: 20, id: "008" }, AD: { name: "Andorra", region: "europe", lat: 42.5, lng: 1.5, id: "020" }, AE: { name: "UAE", region: "middle-east", lat: 24, lng: 54, id: "784" }, AR: { name: "Argentina", region: "south-america", lat: -34, lng: -64, id: "032" }, AM: { name: "Armenia", region: "asia", lat: 40, lng: 45, id: "051" }, AS: { name: "American Samoa", region: "oceania", lat: -14.3, lng: -170, id: "016" }, AG: { name: "Antigua and Barbuda", region: "north-america", lat: 17.1, lng: -61.8, id: "028" }, AU: { name: "Australia", region: "oceania", lat: -27, lng: 133, id: "036" }, AT: { name: "Austria", region: "europe", lat: 47.3, lng: 13.3, id: "040" }, AZ: { name: "Azerbaijan", region: "asia", lat: 40.5, lng: 47.5, id: "031" }, BI: { name: "Burundi", region: "africa", lat: -3.5, lng: 30, id: "108" }, BE: { name: "Belgium", region: "europe", lat: 50.8, lng: 4, id: "056" }, BJ: { name: "Benin", region: "africa", lat: 9.5, lng: 2.3, id: "204" }, BF: { name: "Burkina Faso", region: "africa", lat: 13, lng: -2, id: "854" }, BD: { name: "Bangladesh", region: "asia", lat: 24, lng: 90, id: "050" }, BG: { name: "Bulgaria", region: "europe", lat: 43, lng: 25, id: "100" }, BH: { name: "Bahrain", region: "middle-east", lat: 26, lng: 50.6, id: "048" }, BS: { name: "Bahamas", region: "north-america", lat: 24.3, lng: -76, id: "044" }, BA: { name: "Bosnia", region: "europe", lat: 44, lng: 18, id: "070" }, BL: { name: "Saint Barth\xE9lemy", region: "north-america", lat: 18.5, lng: -63.4, id: "652" }, SH: { name: "Saint Helena, Ascension and Tristan da Cunha", region: "africa", lat: -15.9, lng: -5.7, id: "654" }, BY: { name: "Belarus", region: "europe", lat: 53, lng: 28, id: "112" }, BZ: { name: "Belize", region: "north-america", lat: 17.3, lng: -88.7, id: "084" }, BM: { name: "Bermuda", region: "north-america", lat: 32.3, lng: -64.7, id: "060" }, BO: { name: "Bolivia", region: "south-america", lat: -17, lng: -65, id: "068" }, BQ: { name: "Caribbean Netherlands", region: "north-america", lat: 12.2, lng: -68.2, id: "535" }, BR: { name: "Brazil", region: "south-america", lat: -10, lng: -55, id: "076" }, BB: { name: "Barbados", region: "north-america", lat: 13.2, lng: -59.5, id: "052" }, BN: { name: "Brunei", region: "asia", lat: 4.5, lng: 114.7, id: "096" }, BT: { name: "Bhutan", region: "asia", lat: 27.5, lng: 90.5, id: "064" }, BW: { name: "Botswana", region: "africa", lat: -22, lng: 24, id: "072" }, CF: { name: "Central African Republic", region: "africa", lat: 7, lng: 21, id: "140" }, CA: { name: "Canada", region: "north-america", lat: 60, lng: -95, id: "124" }, CC: { name: "Cocos (Keeling) Islands", region: "oceania", lat: -12.5, lng: 96.8, id: "166" }, CH: { name: "Switzerland", region: "europe", lat: 47, lng: 8, id: "756" }, CL: { name: "Chile", region: "south-america", lat: -30, lng: -71, id: "152" }, CN: { name: "China", region: "asia", lat: 35, lng: 105, id: "156" }, CI: { name: "Ivory Coast", region: "africa", lat: 8, lng: -5, id: "384" }, CM: { name: "Cameroon", region: "africa", lat: 6, lng: 12, id: "120" }, CD: { name: "DR Congo", region: "africa", lat: 0, lng: 25, id: "180" }, CG: { name: "Congo", region: "africa", lat: -1, lng: 15, id: "178" }, CK: { name: "Cook Islands", region: "oceania", lat: -21.2, lng: -159.8, id: "184" }, CO: { name: "Colombia", region: "south-america", lat: 4, lng: -72, id: "170" }, KM: { name: "Comoros", region: "africa", lat: -12.2, lng: 44.3, id: "174" }, CV: { name: "Cape Verde", region: "africa", lat: 16, lng: -24, id: "132" }, CR: { name: "Costa Rica", region: "north-america", lat: 10, lng: -84, id: "188" }, CU: { name: "Cuba", region: "north-america", lat: 21.5, lng: -80, id: "192" }, CW: { name: "Cura\xE7ao", region: "north-america", lat: 12.1, lng: -68.9, id: "531" }, CX: { name: "Christmas Island", region: "oceania", lat: -10.5, lng: 105.7, id: "162" }, KY: { name: "Cayman Islands", region: "north-america", lat: 19.5, lng: -80.5, id: "136" }, CY: { name: "Cyprus", region: "middle-east", lat: 35, lng: 33, id: "196" }, CZ: { name: "Czechia", region: "europe", lat: 49.8, lng: 15.5, id: "203" }, DE: { name: "Germany", region: "europe", lat: 51, lng: 9, id: "276" }, DJ: { name: "Djibouti", region: "africa", lat: 11.5, lng: 43, id: "262" }, DM: { name: "Dominica", region: "north-america", lat: 15.4, lng: -61.3, id: "212" }, DK: { name: "Denmark", region: "europe", lat: 56, lng: 10, id: "208" }, DO: { name: "Dominican Republic", region: "north-america", lat: 19, lng: -70.7, id: "214" }, DZ: { name: "Algeria", region: "africa", lat: 28, lng: 3, id: "012" }, EC: { name: "Ecuador", region: "south-america", lat: -2, lng: -77.5, id: "218" }, EG: { name: "Egypt", region: "africa", lat: 27, lng: 30, id: "818" }, ER: { name: "Eritrea", region: "africa", lat: 15, lng: 39, id: "232" }, EH: { name: "Western Sahara", region: "africa", lat: 24.5, lng: -13, id: "732" }, ES: { name: "Spain", region: "europe", lat: 40, lng: -4, id: "724" }, EE: { name: "Estonia", region: "europe", lat: 59, lng: 26, id: "233" }, ET: { name: "Ethiopia", region: "africa", lat: 8, lng: 38, id: "231" }, FI: { name: "Finland", region: "europe", lat: 64, lng: 26, id: "246" }, FJ: { name: "Fiji", region: "oceania", lat: -18, lng: 175, id: "242" }, FK: { name: "Falkland Islands", region: "south-america", lat: -51.7, lng: -59, id: "238" }, FR: { name: "France", region: "europe", lat: 46, lng: 2, id: "250" }, FO: { name: "Faroe Islands", region: "europe", lat: 62, lng: -7, id: "234" }, FM: { name: "Micronesia", region: "oceania", lat: 6.9, lng: 158.3, id: "583" }, GA: { name: "Gabon", region: "africa", lat: -1, lng: 11.8, id: "266" }, GB: { name: "United Kingdom", region: "europe", lat: 54, lng: -2, id: "826" }, GE: { name: "Georgia", region: "asia", lat: 42, lng: 43.5, id: "268" }, GG: { name: "Guernsey", region: "europe", lat: 49.5, lng: -2.6, id: "831" }, GH: { name: "Ghana", region: "africa", lat: 8, lng: -2, id: "288" }, GI: { name: "Gibraltar", region: "europe", lat: 36.1, lng: -5.3, id: "292" }, GN: { name: "Guinea", region: "africa", lat: 11, lng: -10, id: "324" }, GP: { name: "Guadeloupe", region: "north-america", lat: 16.3, lng: -61.6, id: "312" }, GM: { name: "Gambia", region: "africa", lat: 13.5, lng: -16.6, id: "270" }, GW: { name: "Guinea-Bissau", region: "africa", lat: 12, lng: -15, id: "624" }, GQ: { name: "Equatorial Guinea", region: "africa", lat: 2, lng: 10, id: "226" }, GR: { name: "Greece", region: "europe", lat: 39, lng: 22, id: "300" }, GD: { name: "Grenada", region: "north-america", lat: 12.1, lng: -61.7, id: "308" }, GL: { name: "Greenland", region: "north-america", lat: 72, lng: -40, id: "304" }, GT: { name: "Guatemala", region: "north-america", lat: 15.5, lng: -90.2, id: "320" }, GF: { name: "French Guiana", region: "south-america", lat: 4, lng: -53, id: "254" }, GU: { name: "Guam", region: "oceania", lat: 13.5, lng: 144.8, id: "316" }, GY: { name: "Guyana", region: "south-america", lat: 5, lng: -59, id: "328" }, HK: { name: "Hong Kong", region: "asia", lat: 22.3, lng: 114.2, id: "344" }, HN: { name: "Honduras", region: "north-america", lat: 15, lng: -86.5, id: "340" }, HR: { name: "Croatia", region: "europe", lat: 45.2, lng: 15.5, id: "191" }, HT: { name: "Haiti", region: "north-america", lat: 19, lng: -72.4, id: "332" }, HU: { name: "Hungary", region: "europe", lat: 47, lng: 20, id: "348" }, ID: { name: "Indonesia", region: "asia", lat: -5, lng: 120, id: "360" }, IM: { name: "Isle of Man", region: "europe", lat: 54.3, lng: -4.5, id: "833" }, IN: { name: "India", region: "asia", lat: 20, lng: 77, id: "356" }, IO: { name: "British Indian Ocean Territory", region: "africa", lat: -6, lng: 71.5, id: "086" }, IE: { name: "Ireland", region: "europe", lat: 53, lng: -8, id: "372" }, IR: { name: "Iran", region: "middle-east", lat: 32, lng: 53, id: "364" }, IQ: { name: "Iraq", region: "middle-east", lat: 33, lng: 44, id: "368" }, IS: { name: "Iceland", region: "europe", lat: 65, lng: -18, id: "352" }, IL: { name: "Israel", region: "middle-east", lat: 31.5, lng: 35.1, id: "376" }, IT: { name: "Italy", region: "europe", lat: 42.8, lng: 12.8, id: "380" }, JM: { name: "Jamaica", region: "north-america", lat: 18.3, lng: -77.5, id: "388" }, JE: { name: "Jersey", region: "europe", lat: 49.3, lng: -2.2, id: "832" }, JO: { name: "Jordan", region: "middle-east", lat: 31, lng: 36, id: "400" }, JP: { name: "Japan", region: "asia", lat: 36, lng: 138, id: "392" }, KZ: { name: "Kazakhstan", region: "asia", lat: 48, lng: 68, id: "398" }, KE: { name: "Kenya", region: "africa", lat: 1, lng: 38, id: "404" }, KG: { name: "Kyrgyzstan", region: "asia", lat: 41, lng: 75, id: "417" }, KH: { name: "Cambodia", region: "asia", lat: 13, lng: 105, id: "116" }, KI: { name: "Kiribati", region: "oceania", lat: 1.4, lng: 173, id: "296" }, KN: { name: "Saint Kitts and Nevis", region: "north-america", lat: 17.3, lng: -62.7, id: "659" }, KR: { name: "South Korea", region: "asia", lat: 37, lng: 127.5, id: "410" }, XK: { name: "Kosovo", region: "europe", lat: 42.7, lng: 21.2, id: "" }, KW: { name: "Kuwait", region: "middle-east", lat: 29.5, lng: 45.8, id: "414" }, LA: { name: "Laos", region: "asia", lat: 18, lng: 105, id: "418" }, LB: { name: "Lebanon", region: "middle-east", lat: 33.8, lng: 35.8, id: "422" }, LR: { name: "Liberia", region: "africa", lat: 6.5, lng: -9.5, id: "430" }, LY: { name: "Libya", region: "africa", lat: 25, lng: 17, id: "434" }, LC: { name: "Saint Lucia", region: "north-america", lat: 13.9, lng: -61, id: "662" }, LI: { name: "Liechtenstein", region: "europe", lat: 47.3, lng: 9.5, id: "438" }, LK: { name: "Sri Lanka", region: "asia", lat: 7, lng: 81, id: "144" }, LS: { name: "Lesotho", region: "africa", lat: -29.5, lng: 28.5, id: "426" }, LT: { name: "Lithuania", region: "europe", lat: 56, lng: 24, id: "440" }, LU: { name: "Luxembourg", region: "europe", lat: 49.8, lng: 6.2, id: "442" }, LV: { name: "Latvia", region: "europe", lat: 57, lng: 25, id: "428" }, MO: { name: "Macau", region: "asia", lat: 22.2, lng: 113.6, id: "446" }, MF: { name: "Saint Martin", region: "north-america", lat: 18.1, lng: -63.9, id: "663" }, MA: { name: "Morocco", region: "africa", lat: 32, lng: -5, id: "504" }, MC: { name: "Monaco", region: "europe", lat: 43.7, lng: 7.4, id: "492" }, MD: { name: "Moldova", region: "europe", lat: 47, lng: 29, id: "498" }, MG: { name: "Madagascar", region: "africa", lat: -20, lng: 47, id: "450" }, MV: { name: "Maldives", region: "asia", lat: 3.3, lng: 73, id: "462" }, MX: { name: "Mexico", region: "north-america", lat: 23, lng: -102, id: "484" }, MH: { name: "Marshall Islands", region: "oceania", lat: 9, lng: 168, id: "584" }, MK: { name: "North Macedonia", region: "europe", lat: 41.8, lng: 22, id: "807" }, ML: { name: "Mali", region: "africa", lat: 17, lng: -4, id: "466" }, MT: { name: "Malta", region: "europe", lat: 35.8, lng: 14.6, id: "470" }, MM: { name: "Myanmar", region: "asia", lat: 22, lng: 98, id: "104" }, ME: { name: "Montenegro", region: "europe", lat: 42.5, lng: 19.3, id: "499" }, MN: { name: "Mongolia", region: "asia", lat: 46, lng: 105, id: "496" }, MP: { name: "Northern Mariana Islands", region: "oceania", lat: 15.2, lng: 145.8, id: "580" }, MZ: { name: "Mozambique", region: "africa", lat: -18.2, lng: 35, id: "508" }, MR: { name: "Mauritania", region: "africa", lat: 20, lng: -12, id: "478" }, MS: { name: "Montserrat", region: "north-america", lat: 16.8, lng: -62.2, id: "500" }, MQ: { name: "Martinique", region: "north-america", lat: 14.7, lng: -61, id: "474" }, MU: { name: "Mauritius", region: "africa", lat: -20.3, lng: 57.6, id: "480" }, MW: { name: "Malawi", region: "africa", lat: -13.5, lng: 34, id: "454" }, MY: { name: "Malaysia", region: "asia", lat: 2.5, lng: 112.5, id: "458" }, YT: { name: "Mayotte", region: "africa", lat: -12.8, lng: 45.2, id: "175" }, NA: { name: "Namibia", region: "africa", lat: -22, lng: 17, id: "516" }, NC: { name: "New Caledonia", region: "oceania", lat: -21.5, lng: 165.5, id: "540" }, NE: { name: "Niger", region: "africa", lat: 16, lng: 8, id: "562" }, NF: { name: "Norfolk Island", region: "oceania", lat: -29, lng: 168, id: "574" }, NG: { name: "Nigeria", region: "africa", lat: 10, lng: 8, id: "566" }, NI: { name: "Nicaragua", region: "north-america", lat: 13, lng: -85, id: "558" }, NU: { name: "Niue", region: "oceania", lat: -19, lng: -169.9, id: "570" }, NL: { name: "Netherlands", region: "europe", lat: 52.5, lng: 5.8, id: "528" }, NO: { name: "Norway", region: "europe", lat: 62, lng: 10, id: "578" }, NP: { name: "Nepal", region: "asia", lat: 28, lng: 84, id: "524" }, NR: { name: "Nauru", region: "oceania", lat: -0.5, lng: 166.9, id: "520" }, NZ: { name: "New Zealand", region: "oceania", lat: -41, lng: 174, id: "554" }, OM: { name: "Oman", region: "middle-east", lat: 21, lng: 57, id: "512" }, PK: { name: "Pakistan", region: "asia", lat: 30, lng: 70, id: "586" }, PA: { name: "Panama", region: "north-america", lat: 9, lng: -80, id: "591" }, PN: { name: "Pitcairn Islands", region: "oceania", lat: -25.1, lng: -130.1, id: "612" }, PE: { name: "Peru", region: "south-america", lat: -10, lng: -76, id: "604" }, PH: { name: "Philippines", region: "asia", lat: 13, lng: 122, id: "608" }, PW: { name: "Palau", region: "oceania", lat: 7.5, lng: 134.5, id: "585" }, PG: { name: "Papua New Guinea", region: "oceania", lat: -6, lng: 147, id: "598" }, PL: { name: "Poland", region: "europe", lat: 52, lng: 20, id: "616" }, PR: { name: "Puerto Rico", region: "north-america", lat: 18.3, lng: -66.5, id: "630" }, KP: { name: "North Korea", region: "asia", lat: 40, lng: 127, id: "408" }, PT: { name: "Portugal", region: "europe", lat: 39.5, lng: -8, id: "620" }, PY: { name: "Paraguay", region: "south-america", lat: -23, lng: -58, id: "600" }, PS: { name: "Palestine", region: "middle-east", lat: 31.9, lng: 35.2, id: "275" }, PF: { name: "French Polynesia", region: "oceania", lat: -15, lng: -140, id: "258" }, QA: { name: "Qatar", region: "middle-east", lat: 25.5, lng: 51.3, id: "634" }, RE: { name: "R\xE9union", region: "africa", lat: -21.1, lng: 55.5, id: "638" }, RO: { name: "Romania", region: "europe", lat: 46, lng: 25, id: "642" }, RU: { name: "Russia", region: "europe", lat: 60, lng: 100, id: "643" }, RW: { name: "Rwanda", region: "africa", lat: -2, lng: 30, id: "646" }, SA: { name: "Saudi Arabia", region: "middle-east", lat: 25, lng: 45, id: "682" }, SD: { name: "Sudan", region: "africa", lat: 15, lng: 30, id: "729" }, SN: { name: "Senegal", region: "africa", lat: 14, lng: -14, id: "686" }, SG: { name: "Singapore", region: "asia", lat: 1.4, lng: 103.8, id: "702" }, SJ: { name: "Svalbard and Jan Mayen", region: "europe", lat: 78, lng: 20, id: "744" }, SB: { name: "Solomon Islands", region: "oceania", lat: -8, lng: 159, id: "090" }, SL: { name: "Sierra Leone", region: "africa", lat: 8.5, lng: -11.5, id: "694" }, SV: { name: "El Salvador", region: "north-america", lat: 13.8, lng: -88.9, id: "222" }, SM: { name: "San Marino", region: "europe", lat: 43.8, lng: 12.4, id: "674" }, SO: { name: "Somalia", region: "africa", lat: 10, lng: 49, id: "706" }, PM: { name: "Saint Pierre and Miquelon", region: "north-america", lat: 46.8, lng: -56.3, id: "666" }, RS: { name: "Serbia", region: "europe", lat: 44, lng: 21, id: "688" }, SS: { name: "South Sudan", region: "africa", lat: 7, lng: 30, id: "728" }, ST: { name: "S\xE3o Tom\xE9 and Pr\xEDncipe", region: "africa", lat: 1, lng: 7, id: "678" }, SR: { name: "Suriname", region: "south-america", lat: 4, lng: -56, id: "740" }, SK: { name: "Slovakia", region: "europe", lat: 48.7, lng: 19.5, id: "703" }, SI: { name: "Slovenia", region: "europe", lat: 46.1, lng: 14.8, id: "705" }, SE: { name: "Sweden", region: "europe", lat: 62, lng: 15, id: "752" }, SZ: { name: "Eswatini", region: "africa", lat: -26.5, lng: 31.5, id: "748" }, SX: { name: "Sint Maarten", region: "north-america", lat: 18, lng: -63, id: "534" }, SC: { name: "Seychelles", region: "africa", lat: -4.6, lng: 55.7, id: "690" }, SY: { name: "Syria", region: "middle-east", lat: 35, lng: 38, id: "760" }, TC: { name: "Turks and Caicos Islands", region: "north-america", lat: 21.8, lng: -71.6, id: "796" }, TD: { name: "Chad", region: "africa", lat: 15, lng: 19, id: "148" }, TG: { name: "Togo", region: "africa", lat: 8, lng: 1.2, id: "768" }, TH: { name: "Thailand", region: "asia", lat: 15, lng: 100, id: "764" }, TJ: { name: "Tajikistan", region: "asia", lat: 39, lng: 71, id: "762" }, TK: { name: "Tokelau", region: "oceania", lat: -9, lng: -172, id: "772" }, TM: { name: "Turkmenistan", region: "asia", lat: 40, lng: 60, id: "795" }, TL: { name: "Timor-Leste", region: "asia", lat: -8.8, lng: 125.9, id: "626" }, TO: { name: "Tonga", region: "oceania", lat: -20, lng: -175, id: "776" }, TT: { name: "Trinidad and Tobago", region: "north-america", lat: 11, lng: -61, id: "780" }, TN: { name: "Tunisia", region: "africa", lat: 34, lng: 9, id: "788" }, TR: { name: "T\xFCrkiye", region: "middle-east", lat: 39, lng: 35, id: "792" }, TV: { name: "Tuvalu", region: "oceania", lat: -8, lng: 178, id: "798" }, TW: { name: "Taiwan", region: "asia", lat: 23.5, lng: 121, id: "158" }, TZ: { name: "Tanzania", region: "africa", lat: -6, lng: 35, id: "834" }, UG: { name: "Uganda", region: "africa", lat: 1, lng: 32, id: "800" }, UA: { name: "Ukraine", region: "europe", lat: 49, lng: 32, id: "804" }, UM: { name: "United States Minor Outlying Islands", region: "oceania", lat: 19.3, lng: 166.6, id: "581" }, UY: { name: "Uruguay", region: "south-america", lat: -33, lng: -56, id: "858" }, US: { name: "United States", region: "north-america", lat: 38, lng: -97, id: "840" }, UZ: { name: "Uzbekistan", region: "asia", lat: 41, lng: 64, id: "860" }, VA: { name: "Vatican", region: "europe", lat: 41.9, lng: 12.5, id: "336" }, VC: { name: "Saint Vincent and the Grenadines", region: "north-america", lat: 13.3, lng: -61.2, id: "670" }, VE: { name: "Venezuela", region: "south-america", lat: 8, lng: -66, id: "862" }, VG: { name: "British Virgin Islands", region: "north-america", lat: 18.4, lng: -64.6, id: "092" }, VI: { name: "United States Virgin Islands", region: "north-america", lat: 18.4, lng: -64.9, id: "850" }, VN: { name: "Vietnam", region: "asia", lat: 16.2, lng: 107.8, id: "704" }, VU: { name: "Vanuatu", region: "oceania", lat: -16, lng: 167, id: "548" }, WF: { name: "Wallis and Futuna", region: "oceania", lat: -13.3, lng: -176.2, id: "876" }, WS: { name: "Samoa", region: "oceania", lat: -13.6, lng: -172.3, id: "882" }, YE: { name: "Yemen", region: "middle-east", lat: 15, lng: 48, id: "887" }, ZA: { name: "South Africa", region: "africa", lat: -29, lng: 24, id: "710" }, ZM: { name: "Zambia", region: "africa", lat: -15, lng: 30, id: "894" }, ZW: { name: "Zimbabwe", region: "africa", lat: -20, lng: 30, id: "716" } } };

// src/data/gazetteer.json
var gazetteer_default = { american: "US", americans: "US", washington: "US", "white house": "US", pentagon: "US", trump: "US", "u.s.": "US", "u.s": "US", usa: "US", "united states of america": "US", nasa: "US", fbi: "US", senate: "US", "wall street": "US", "federal reserve": "US", "capitol hill": "US", "silicon valley": "US", "native american": "US", "african american": "US", "african-american": "US", "jim jordan": "US", alabama: "US", alaska: "US", arizona: "US", arkansas: "US", california: "US", colorado: "US", connecticut: "US", delaware: "US", florida: "US", hawaii: "US", idaho: "US", illinois: "US", indiana: "US", iowa: "US", kansas: "US", kentucky: "US", louisiana: "US", maine: "US", maryland: "US", massachusetts: "US", michigan: "US", minnesota: "US", mississippi: "US", missouri: "US", montana: "US", nebraska: "US", nevada: "US", "new hampshire": "US", "new jersey": "US", "new mexico": "US", "new york": "US", "north carolina": "US", "north dakota": "US", ohio: "US", oklahoma: "US", oregon: "US", pennsylvania: "US", "rhode island": "US", "south carolina": "US", "south dakota": "US", tennessee: "US", texas: "US", utah: "US", vermont: "US", virginia: "US", "west virginia": "US", wisconsin: "US", wyoming: "US", chicago: "US", "los angeles": "US", "san francisco": "US", "san diego": "US", boston: "US", philadelphia: "US", houston: "US", dallas: "US", atlanta: "US", miami: "US", seattle: "US", denver: "US", detroit: "US", "las vegas": "US", "new orleans": "US", "gulf of mexico": "US", british: "GB", britain: "GB", "great britain": "GB", uk: "GB", "u.k.": "GB", "u.k": "GB", london: "GB", england: "GB", scotland: "GB", wales: "GB", "northern ireland": "GB", scottish: "GB", welsh: "GB", "downing street": "GB", westminster: "GB", belfast: "GB", cardiff: "GB", edinburgh: "GB", glasgow: "GB", manchester: "GB", liverpool: "GB", epl: "GB", "premier league": "GB", russian: "RU", russians: "RU", moscow: "RU", kremlin: "RU", putin: "RU", "saint petersburg": "RU", "st petersburg": "RU", "st. petersburg": "RU", siberia: "RU", chechnya: "RU", dagestan: "RU", belgorod: "RU", kursk: "RU", vladivostok: "RU", ukrainian: "UA", ukrainians: "UA", kyiv: "UA", kiev: "UA", kharkiv: "UA", odesa: "UA", odessa: "UA", zelenskyy: "UA", zelensky: "UA", donetsk: "UA", donbas: "UA", luhansk: "UA", lviv: "UA", mariupol: "UA", zaporizhzhia: "UA", kherson: "UA", crimea: "UA", crimean: "UA", dnipro: "UA", chinese: "CN", beijing: "CN", shanghai: "CN", "xi jinping": "CN", shenzhen: "CN", guangzhou: "CN", guangdong: "CN", wuhan: "CN", chengdu: "CN", chongqing: "CN", hainan: "CN", tibet: "CN", tibetan: "CN", xinjiang: "CN", uyghur: "CN", uyghurs: "CN", "hong kong": "HK", macau: "MO", macao: "MO", taiwanese: "TW", taipei: "TW", japanese: "JP", tokyo: "JP", osaka: "JP", kyoto: "JP", hiroshima: "JP", nagasaki: "JP", fukushima: "JP", hokkaido: "JP", okinawa: "JP", yokohama: "JP", nagoya: "JP", "south korean": "KR", "south koreans": "KR", seoul: "KR", busan: "KR", incheon: "KR", "north korean": "KP", "north koreans": "KP", pyongyang: "KP", "kim jong un": "KP", indian: "IN", indians: "IN", "new delhi": "IN", delhi: "IN", mumbai: "IN", modi: "IN", kerala: "IN", bengaluru: "IN", bangalore: "IN", chennai: "IN", kolkata: "IN", hyderabad: "IN", pune: "IN", ahmedabad: "IN", jaipur: "IN", lucknow: "IN", kochi: "IN", thiruvananthapuram: "IN", gurugram: "IN", noida: "IN", maharashtra: "IN", "uttar pradesh": "IN", "madhya pradesh": "IN", "andhra pradesh": "IN", "himachal pradesh": "IN", bihar: "IN", gujarat: "IN", rajasthan: "IN", "tamil nadu": "IN", karnataka: "IN", telangana: "IN", "west bengal": "IN", assam: "IN", odisha: "IN", jharkhand: "IN", manipur: "IN", goa: "IN", ladakh: "IN", "lok sabha": "IN", bjp: "IN", "indian premier league": "IN", pakistani: "PK", pakistanis: "PK", islamabad: "PK", karachi: "PK", lahore: "PK", peshawar: "PK", rawalpindi: "PK", quetta: "PK", balochistan: "PK", sindh: "PK", "khyber pakhtunkhwa": "PK", bangladeshi: "BD", bangladeshis: "BD", dhaka: "BD", chattogram: "BD", chittagong: "BD", "cox's bazar": "BD", "sri lankan": "LK", colombo: "LK", nepali: "NP", nepalese: "NP", kathmandu: "NP", thimphu: "BT", maldives: "MV", afghan: "AF", afghans: "AF", kabul: "AF", taliban: "AF", kandahar: "AF", herat: "AF", israeli: "IL", israelis: "IL", jerusalem: "IL", "tel aviv": "IL", netanyahu: "IL", haifa: "IL", knesset: "IL", idf: "IL", palestine: "PS", palestinian: "PS", palestinians: "PS", gaza: "PS", "west bank": "PS", ramallah: "PS", hamas: "PS", rafah: "PS", "khan younis": "PS", jenin: "PS", nablus: "PS", hebron: "PS", "northern jordan valley": "PS", "occupied jordan valley": "PS", lebanese: "LB", beirut: "LB", hezbollah: "LB", baalbek: "LB", unifil: "LB", syrian: "SY", syrians: "SY", damascus: "SY", aleppo: "SY", homs: "SY", idlib: "SY", daraa: "SY", quneitra: "SY", latakia: "SY", golan: "SY", iraqi: "IQ", iraqis: "IQ", baghdad: "IQ", basra: "IQ", mosul: "IQ", erbil: "IQ", kirkuk: "IQ", iranian: "IR", iranians: "IR", tehran: "IR", hormuz: "IR", isfahan: "IR", tabriz: "IR", shiraz: "IR", mashhad: "IR", natanz: "IR", khamenei: "IR", irgc: "IR", saudi: "SA", saudis: "SA", riyadh: "SA", jeddah: "SA", mecca: "SA", jazan: "SA", aramco: "SA", uae: "AE", emirati: "AE", emiratis: "AE", dubai: "AE", "abu dhabi": "AE", sharjah: "AE", "united arab emirates": "AE", qatari: "QA", doha: "QA", yemeni: "YE", yemenis: "YE", sanaa: "YE", houthi: "YE", houthis: "YE", aden: "YE", hodeidah: "YE", taiz: "YE", marib: "YE", hadramout: "YE", turkiye: "TR", turkish: "TR", ankara: "TR", istanbul: "TR", erdogan: "TR", izmir: "TR", antalya: "TR", diyarbakir: "TR", jordanian: "JO", jordanians: "JO", amman: "JO", kuwaiti: "KW", kuwaitis: "KW", omani: "OM", muscat: "OM", manama: "BH", egyptian: "EG", egyptians: "EG", cairo: "EG", sinai: "EG", suez: "EG", "suez canal": "EG", luxor: "EG", giza: "EG", libyan: "LY", tripoli: "LY", benghazi: "LY", misrata: "LY", tunisian: "TN", tunis: "TN", algerian: "DZ", algiers: "DZ", moroccan: "MA", rabat: "MA", casablanca: "MA", marrakech: "MA", marrakesh: "MA", tangier: "MA", "western sahara": "EH", sahrawi: "EH", polisario: "EH", sudanese: "SD", khartoum: "SD", darfur: "SD", "el fasher": "SD", "port sudan": "SD", omdurman: "SD", kordofan: "SD", "south sudan": "SS", "south sudanese": "SS", juba: "SS", ethiopian: "ET", ethiopians: "ET", "addis ababa": "ET", tigray: "ET", amhara: "ET", oromia: "ET", asmara: "ER", somali: "SO", somalis: "SO", mogadishu: "SO", "al-shabaab": "SO", "al shabaab": "SO", somaliland: "SO", hargeisa: "SO", puntland: "SO", kenyan: "KE", kenyans: "KE", nairobi: "KE", mombasa: "KE", kisumu: "KE", ugandan: "UG", ugandans: "UG", kampala: "UG", entebbe: "UG", tanzanian: "TZ", "dar es salaam": "TZ", zanzibar: "TZ", dodoma: "TZ", arusha: "TZ", rwandan: "RW", kigali: "RW", bujumbura: "BI", gitega: "BI", "dr congo": "CD", drc: "CD", "d.r. congo": "CD", "d.r.c.": "CD", congo: "CD", congolese: "CD", "democratic republic of congo": "CD", "democratic republic of the congo": "CD", "congo-kinshasa": "CD", kinshasa: "CD", goma: "CD", kivu: "CD", "north kivu": "CD", "south kivu": "CD", ituri: "CD", lubumbashi: "CD", m23: "CD", "republic of congo": "CG", "republic of the congo": "CG", "congo republic": "CG", "congo-brazzaville": "CG", brazzaville: "CG", nigerian: "NG", nigerians: "NG", abuja: "NG", lagos: "NG", "boko haram": "NG", kano: "NG", kaduna: "NG", borno: "NG", "port harcourt": "NG", "niger delta": "NG", "niger state": "NG", ghanaian: "GH", ghanaians: "GH", accra: "GH", kumasi: "GH", "ivory coast": "CI", ivorian: "CI", abidjan: "CI", "cote d'ivoire": "CI", senegalese: "SN", dakar: "SN", malian: "ML", bamako: "ML", timbuktu: "ML", burkina: "BF", burkinabe: "BF", ouagadougou: "BF", nigerien: "NE", niamey: "NE", cameroonian: "CM", yaounde: "CM", douala: "CM", benin: "BJ", cotonou: "BJ", chadian: "TD", "n'djamena": "TD", ndjamena: "TD", "lake chad": "TD", libreville: "GA", malabo: "GQ", bangui: "CF", conakry: "GN", bissau: "GW", "bissau-guinean": "GW", freetown: "SL", monrovia: "LR", lome: "TG", gambia: "GM", banjul: "GM", nouakchott: "MR", "cape verde": "CV", "cabo verde": "CV", "sao tome": "ST", "sao tome and principe": "ST", "south africa": "ZA", "south african": "ZA", "south africans": "ZA", johannesburg: "ZA", pretoria: "ZA", "cape town": "ZA", durban: "ZA", soweto: "ZA", gauteng: "ZA", "kwazulu-natal": "ZA", "eastern cape": "ZA", "western cape": "ZA", zimbabwean: "ZW", harare: "ZW", bulawayo: "ZW", zambian: "ZM", lusaka: "ZM", mozambican: "MZ", maputo: "MZ", "cabo delgado": "MZ", lilongwe: "MW", blantyre: "MW", luanda: "AO", windhoek: "NA", gaborone: "BW", botswanan: "BW", batswana: "BW", maseru: "LS", basotho: "LS", swaziland: "SZ", mbabane: "SZ", malagasy: "MG", antananarivo: "MG", "port louis": "MU", seychelles: "SC", comorian: "KM", djibouti: "DJ", "reunion island": "RE", "la reunion": "RE", french: "FR", paris: "FR", macron: "FR", marseille: "FR", lyon: "FR", toulouse: "FR", bordeaux: "FR", calais: "FR", corsica: "FR", german: "DE", germans: "DE", merz: "DE", berlin: "DE", munich: "DE", frankfurt: "DE", hamburg: "DE", bavaria: "DE", dresden: "DE", leipzig: "DE", stuttgart: "DE", bundestag: "DE", italian: "IT", italians: "IT", rome: "IT", milan: "IT", meloni: "IT", sicily: "IT", naples: "IT", venice: "IT", turin: "IT", lampedusa: "IT", sardinia: "IT", vatican: "VA", "vatican city": "VA", "holy see": "VA", "pope leo": "VA", spanish: "ES", madrid: "ES", barcelona: "ES", catalan: "ES", catalonia: "ES", valencia: "ES", seville: "ES", "canary islands": "ES", mallorca: "ES", ibiza: "ES", portuguese: "PT", lisbon: "PT", porto: "PT", madeira: "PT", azores: "PT", "praia da": "PT", "praia do": "PT", "praia de": "PT", algarve: "PT", cascais: "PT", coimbra: "PT", braga: "PT", netherlands: "NL", holland: "NL", dutch: "NL", amsterdam: "NL", "the hague": "NL", rotterdam: "NL", belgian: "BE", belgians: "BE", antwerp: "BE", flanders: "BE", ghent: "BE", austrian: "AT", vienna: "AT", swiss: "CH", geneva: "CH", zurich: "CH", luxembourg: "LU", swedish: "SE", stockholm: "SE", gothenburg: "SE", malmo: "SE", norwegian: "NO", oslo: "NO", danish: "DK", copenhagen: "DK", greenland: "GL", greenlandic: "GL", greenlanders: "GL", nuuk: "GL", "faroe islands": "FO", faroes: "FO", faroe: "FO", finnish: "FI", helsinki: "FI", icelandic: "IS", reykjavik: "IS", polish: "PL", warsaw: "PL", krakow: "PL", gdansk: "PL", czech: "CZ", "czech republic": "CZ", prague: "CZ", slovak: "SK", bratislava: "SK", hungarian: "HU", budapest: "HU", orban: "HU", romanian: "RO", bucharest: "RO", bulgarian: "BG", sofia: "BG", greek: "GR", athens: "GR", crete: "GR", thessaloniki: "GR", serbian: "RS", belgrade: "RS", croatian: "HR", zagreb: "HR", slovenian: "SI", ljubljana: "SI", bosnia: "BA", "bosnia and herzegovina": "BA", "bosnia-herzegovina": "BA", bosnian: "BA", sarajevo: "BA", "republika srpska": "BA", macedonia: "MK", macedonian: "MK", skopje: "MK", albanian: "AL", tirana: "AL", kosovar: "XK", pristina: "XK", podgorica: "ME", irish: "IE", dublin: "IE", belarusian: "BY", minsk: "BY", lithuanian: "LT", vilnius: "LT", latvian: "LV", riga: "LV", estonian: "EE", tallinn: "EE", moldovan: "MD", chisinau: "MD", valletta: "MT", cypriot: "CY", nicosia: "CY", "saint helier": "JE", "st helier": "JE", "st. helier": "JE", "states of jersey": "JE", aland: "AX", georgian: "GE", georgians: "GE", tbilisi: "GE", abkhazia: "GE", "south ossetia": "GE", armenian: "AM", armenians: "AM", yerevan: "AM", azerbaijani: "AZ", baku: "AZ", "nagorno-karabakh": "AZ", karabakh: "AZ", "mark carney": "CA", rcmp: "CA", newfoundland: "CA", "new brunswick": "CA", "prince edward island": "CA", yukon: "CA", nunavut: "CA", saskatoon: "CA", canadian: "CA", canadians: "CA", ottawa: "CA", toronto: "CA", montreal: "CA", vancouver: "CA", ontario: "CA", quebec: "CA", alberta: "CA", "british columbia": "CA", "nova scotia": "CA", manitoba: "CA", saskatchewan: "CA", calgary: "CA", edmonton: "CA", winnipeg: "CA", mexican: "MX", mexicans: "MX", "mexico city": "MX", guadalajara: "MX", tijuana: "MX", sinaloa: "MX", jalisco: "MX", chiapas: "MX", oaxaca: "MX", guatemalan: "GT", "guatemala city": "GT", honduran: "HN", tegucigalpa: "HN", salvadoran: "SV", bukele: "SV", managua: "NI", "costa rica": "CR", panamanian: "PA", "panama canal": "PA", belmopan: "BZ", cuban: "CU", cubans: "CU", havana: "CU", haitian: "HT", haitians: "HT", "port-au-prince": "HT", dominican: "DO", "dominican republic": "DO", "santo domingo": "DO", jamaican: "JM", jamaicans: "JM", "puerto rico": "PR", trinidad: "TT", tobago: "TT", "port of spain": "TT", bridgetown: "BB", bajan: "BB", bahamas: "BS", antigua: "AG", barbuda: "AG", "saint kitts": "KN", "st kitts": "KN", "st. kitts": "KN", nevis: "KN", grenadines: "VC", castries: "LC", dominica: "DM", roseau: "DM", "turks and caicos": "TC", "us virgin islands": "VI", "u.s. virgin islands": "VI", "sint maarten": "SX", "st maarten": "SX", "st. maarten": "SX", "st barts": "BL", "saint barthelemy": "BL", bonaire: "BQ", "sint eustatius": "BQ", brazilian: "BR", brazilians: "BR", brasilia: "BR", "rio de janeiro": "BR", "sao paulo": "BR", lula: "BR", "amazon rainforest": "BR", bahia: "BR", amazonas: "BR", argentine: "AR", argentines: "AR", argentinian: "AR", "buenos aires": "AR", milei: "AR", chilean: "CL", santiago: "CL", valparaiso: "CL", peruvian: "PE", lima: "PE", cusco: "PE", "machu picchu": "PE", colombian: "CO", colombians: "CO", bogota: "CO", medellin: "CO", venezuelan: "VE", venezuelans: "VE", caracas: "VE", maduro: "VE", maracaibo: "VE", ecuadorian: "EC", quito: "EC", guayaquil: "EC", galapagos: "EC", bolivian: "BO", "la paz": "BO", asuncion: "PY", montevideo: "UY", guyana: "GY", essequibo: "GY", paramaribo: "SR", "french guiana": "GF", falklands: "FK", "falkland islands": "FK", malvinas: "FK", australian: "AU", australians: "AU", sydney: "AU", melbourne: "AU", canberra: "AU", brisbane: "AU", queensland: "AU", "new south wales": "AU", nsw: "AU", perth: "AU", adelaide: "AU", tasmania: "AU", hobart: "AU", bondi: "AU", "gold coast": "AU", "new zealander": "NZ", "new zealanders": "NZ", wellington: "NZ", auckland: "NZ", christchurch: "NZ", dunedin: "NZ", maori: "NZ", papua: "PG", "papua new guinea": "PG", "new guinea": "PG", "port moresby": "PG", fijian: "FJ", suva: "FJ", "solomon islands": "SB", honiara: "SB", "port vila": "VU", apia: "WS", "american samoa": "AS", "american samoan": "AS", tonga: "TO", "nuku'alofa": "TO", "french polynesia": "PF", tahiti: "PF", papeete: "PF", "new caledonia": "NC", noumea: "NC", "east timor": "TL", "timor-leste": "TL", "timor leste": "TL", dili: "TL", micronesia: "FM", "wake island": "UM", "midway atoll": "UM", indonesian: "ID", indonesians: "ID", jakarta: "ID", bali: "ID", "java island": "ID", "west java": "ID", "east java": "ID", "central java": "ID", sumatra: "ID", sulawesi: "ID", aceh: "ID", surabaya: "ID", lombok: "ID", "west papua": "ID", nusantara: "ID", malaysian: "MY", malaysians: "MY", "kuala lumpur": "MY", sabah: "MY", sarawak: "MY", penang: "MY", johor: "MY", singaporean: "SG", singaporeans: "SG", brunei: "BN", thai: "TH", thais: "TH", bangkok: "TH", phuket: "TH", "chiang mai": "TH", pattaya: "TH", "viet nam": "VN", vietnamese: "VN", hanoi: "VN", "ho chi minh city": "VN", "da nang": "VN", saigon: "VN", filipino: "PH", filipinos: "PH", philippine: "PH", philippines: "PH", manila: "PH", "marcos jr": "PH", "ferdinand marcos": "PH", "president marcos": "PH", "bongbong marcos": "PH", mindanao: "PH", cebu: "PH", davao: "PH", luzon: "PH", "quezon city": "PH", burma: "MM", burmese: "MM", myanmar: "MM", yangon: "MM", mandalay: "MM", naypyitaw: "MM", rohingya: "MM", rakhine: "MM", cambodian: "KH", cambodians: "KH", "phnom penh": "KH", laos: "LA", lao: "LA", laotian: "LA", vientiane: "LA", mongolian: "MN", ulaanbaatar: "MN", kazakh: "KZ", astana: "KZ", almaty: "KZ", uzbek: "UZ", tashkent: "UZ", samarkand: "UZ", kyrgyz: "KG", kyrgyzstan: "KG", bishkek: "KG", tajik: "TJ", tajikistan: "TJ", dushanbe: "TJ", turkmen: "TM", turkmenistan: "TM", ashgabat: "TM", chagos: "IO", "chagos islands": "IO", "diego garcia": "IO", "saint helena": "SH", "st helena": "SH", "st. helena": "SH", "ascension island": "SH", "tristan da cunha": "SH", svalbard: "SJ", "jan mayen": "SJ", "saint pierre and miquelon": "PM", "st pierre and miquelon": "PM", "cocos islands": "CC", "cocos keeling islands": "CC", pitcairn: "PN", "indian ocean": "-", "gulf of guinea": "-", "guinea pig": "-", "guinea pigs": "-", "guinea fowl": "-", "south georgia": "-", "south american": "-", "south americans": "-", "latin american": "-", "latin americans": "-", "latin america": "-", "north american": "-", "north americans": "-", "north america": "-", "central american": "-", "central americans": "-", "central america": "-", "south america": "-", "american continent": "-", "michael jordan": "-", "jordan bardella": "-", "jordan peterson": "-", "jordan henderson": "-", "jordan pickford": "-", "jordan spieth": "-", "jordan peele": "-", "jordan belfort": "-", "jordan chiles": "-", "jordan poole": "-", "paris hilton": "-", "paris jackson": "-", "rome odunze": "-", "london breed": "-", "brooklyn beckham": "-", "panama papers": "-", "panama hat": "-", "brazil nuts": "-", "new york times": "-", "washington post": "-", "washington examiner": "-", "washington times": "-", "wall street journal": "-", "los angeles times": "-", "chicago tribune": "-", "boston globe": "-", "times of india": "-", "hindustan times": "-", "indian express": "-", "economic times of india": "-", "south china morning post": "-", "china daily": "-", "japan times": "-", "korea herald": "-", "korea times": "-", "bangkok post": "-", "jakarta post": "-", "manila times": "-", "manila bulletin": "-", "sydney morning herald": "-", "australian financial review": "-", "new zealand herald": "-", "jerusalem post": "-", "times of israel": "-", "moscow times": "-", "kyiv independent": "-", "irish times": "-", "irish independent": "-", "gulf news": "-", "saudi gazette": "-", "middle east eye": "-", "cairo scene": "-", "south african broadcasting corporation": "-", "toronto star": "-", "montreal gazette": "-", russia: "RU", canada: "CA", china: "CN", "united states": "US", "washington d.c.": "US", brazil: "BR", australia: "AU", india: "IN", argentina: "AR", kazakhstan: "KZ", kazakhstani: "KZ", algeria: "DZ", "saudi arabia": "SA", "saudi arabian": "SA", mexico: "MX", indonesia: "ID", sudan: "SD", libya: "LY", iran: "IR", mongolia: "MN", "ulan bator": "MN", peru: "PE", niger: "NE", angola: "AO", angolan: "AO", mali: "ML", bloemfontein: "ZA", colombia: "CO", ethiopia: "ET", bolivia: "BO", mauritania: "MR", mauritanian: "MR", egypt: "EG", tanzania: "TZ", nigeria: "NG", venezuela: "VE", pakistan: "PK", namibia: "NA", namibian: "NA", mozambique: "MZ", chile: "CL", zambia: "ZM", naypyidaw: "MM", afghanistan: "AF", somalia: "SO", "central african republic": "CF", ukraine: "UA", madagascar: "MG", botswana: "BW", motswana: "BW", kenya: "KE", france: "FR", yemen: "YE", "sana'a": "YE", thailand: "TH", spain: "ES", cameroon: "CM", "papua new guinean": "PG", sweden: "SE", uzbekistan: "UZ", uzbekistani: "UZ", morocco: "MA", iraq: "IQ", paraguay: "PY", paraguayan: "PY", zimbabwe: "ZW", japan: "JP", germany: "DE", finland: "FI", vietnam: "VN", malaysia: "MY", norway: "NO", yamoussoukro: "CI", poland: "PL", oman: "OM", italy: "IT", ecuador: "EC", ecuadorean: "EC", "burkina faso": "BF", "new zealand": "NZ", gabon: "GA", gabonese: "GA", "el aaiun": "EH", guinean: "GN", "united kingdom": "GB", uganda: "UG", ghana: "GH", romania: "RO", guyanese: "GY", belarus: "BY", kirghiz: "KG", senegal: "SN", syria: "SY", cambodia: "KH", uruguay: "UY", uruguayan: "UY", suriname: "SR", surinamer: "SR", tunisia: "TN", bangladesh: "BD", nepal: "NP", tadzhik: "TJ", greece: "GR", nicaragua: "NI", nicaraguan: "NI", "north korea": "KP", malawi: "MW", malawian: "MW", eritrea: "ER", eritrean: "ER", beninese: "BJ", "porto-novo": "BJ", honduras: "HN", liberia: "LR", liberian: "LR", bulgaria: "BG", cuba: "CU", guatemala: "GT", iceland: "IS", icelander: "IS", "south korea": "KR", hungary: "HU", portugal: "PT", serbia: "RS", azerbaijan: "AZ", austria: "AT", guianan: "GF", czechia: "CZ", panama: "PA", "panama city": "PA", "sierra leone": "SL", "sierra leonean": "SL", ireland: "IE", "sri lanka": "LK", lithuania: "LT", latvia: "LV", togo: "TG", togolese: "TG", croatia: "HR", herzegovinian: "BA", "costa rican": "CR", slovakia: "SK", estonia: "EE", denmark: "DK", switzerland: "CH", bern: "CH", bhutan: "BT", bhutanese: "BT", taiwan: "TW", "guinea-bissau": "GW", "guinea-bissauan": "GW", moldova: "MD", belgium: "BE", lesotho: "LS", mosotho: "LS", armenia: "AM", "solomon islander": "SB", albania: "AL", "equatorial guinea": "GQ", "equatorial guinean": "GQ", burundi: "BI", burundian: "BI", haiti: "HT", rwanda: "RW", "north macedonia": "MK", belize: "BZ", belizean: "BZ", "el salvador": "SV", "san salvador": "SV", israel: "IL", slovenia: "SI", slovene: "SI", "new caledonian": "NC", fiji: "FJ", kuwait: "KW", "kuwait city": "KW", eswatini: "SZ", swazi: "SZ", lobamba: "SZ", "east timorese": "TL", bahamian: "BS", montenegro: "ME", montenegrin: "ME", vanuatu: "VU", "ni-vanuatu": "VU", "falkland islander": "FK", qatar: "QA", jamaica: "JM", kosovo: "XK", gambian: "GM", lebanon: "LB", cyprus: "CY", "puerto rican": "PR", "san juan": "PR", bruneian: "BN", "bandar seri begawan": "BN", "trinidad and tobago": "TT", trinidadian: "TT", "french polynesian": "PF", "cape verdian": "CV", praia: "CV", samoa: "WS", samoan: "WS", luxembourger: "LU", reunionese: "RE", "st-denis": "RE", "st.-denis": "RE", mauritius: "MU", mauritian: "MU", comoros: "KM", comoran: "KM", moroni: "KM", guadeloupe: "GP", guadeloupian: "GP", "basse-terre": "GP", "aland islands": "AX", alandish: "AX", mariehamn: "AX", faroese: "FO", torshavn: "FO", martinique: "MQ", martinican: "MQ", "fort-de-france": "MQ", "hong konger": "HK", "sao tomean": "ST", "turks and caicos islands": "TC", "turks and caicos islander": "TC", "cockburn town": "TC", kiribati: "KI", "i-kiribati": "KI", "south tarawa": "KI", bahrain: "BH", bahraini: "BH", tongan: "TO", singapore: "SG", micronesian: "FM", palikir: "FM", "saint lucia": "LC", "st lucia": "LC", "st. lucia": "LC", "saint lucian": "LC", "st lucian": "LC", "st. lucian": "LC", "isle of man": "IM", manx: "IM", guam: "GU", guamanian: "GU", hagatna: "GU", andorra: "AD", andorran: "AD", "andorra la vella": "AD", "northern mariana islands": "MP", saipan: "MP", palau: "PW", palauan: "PW", ngerulmud: "PW", seychellois: "SC", curacao: "CW", curacaoan: "CW", willemstad: "CW", "antigua and barbuda": "AG", antiguan: "AG", barbudan: "AG", "st john's": "AG", "st. john's": "AG", barbados: "BB", barbadian: "BB", "saint helena ascension and tristan da cunha": "SH", "st helena ascension and tristan da cunha": "SH", "st. helena ascension and tristan da cunha": "SH", "saint helenian": "SH", "st helenian": "SH", "st. helenian": "SH", "saint vincent and the grenadines": "VC", "st vincent and the grenadines": "VC", "st. vincent and the grenadines": "VC", "saint vincentian": "VC", "st vincentian": "VC", "st. vincentian": "VC", kingstown: "VC", mayotte: "YT", mahoran: "YT", mamoudzou: "YT", "united states virgin islands": "VI", "virgin islander": "VI", "charlotte amalie": "VI", grenada: "GD", grenadian: "GD", "caribbean netherlands": "BQ", kralendijk: "BQ", oranjestad: "BQ", malta: "MT", maltese: "MT", maldivan: "MV", "cayman islands": "KY", caymanian: "KY", "saint kitts and nevis": "KN", "st kitts and nevis": "KN", "st. kitts and nevis": "KN", kittitian: "KN", nevisian: "KN", basseterre: "KN", niue: "NU", niuean: "NU", alofi: "NU", "st. pierre and miquelon": "PM", "saint-pierrais": "PM", "st-pierrais": "PM", "st.-pierrais": "PM", miquelonnais: "PM", "st-pierre": "PM", "st.-pierre": "PM", "cook islands": "CK", "cook islander": "CK", avarua: "CK", "pago pago": "AS", "marshall islands": "MH", marshallese: "MH", majuro: "MH", aruba: "AW", aruban: "AW", liechtenstein: "LI", liechtensteiner: "LI", vaduz: "LI", "british virgin islands": "VG", "road town": "VG", "wallis and futuna": "WF", "wallis and futuna islander": "WF", "mata-utu": "WF", "christmas island": "CX", "christmas islander": "CX", "flying fish cove": "CX", montserrat: "MS", montserratian: "MS", anguilla: "AI", anguillian: "AI", guernsey: "GG", "st. peter port": "GG", "san marino": "SM", sammarinese: "SM", "city of san marino": "SM", "british indian ocean territory": "IO", bermuda: "BM", bermudian: "BM", "saint martin": "MF", "st martin": "MF", "st. martin": "MF", "saint martin islander": "MF", "st martin islander": "MF", "st. martin islander": "MF", marigot: "MF", "pitcairn islands": "PN", "pitcairn islander": "PN", adamstown: "PN", "norfolk island": "NF", "norfolk islander": "NF", "united states minor outlying islands": "UM", "st. maartener": "SX", philipsburg: "SX", macanese: "MO", tuvalu: "TV", tuvaluan: "TV", funafuti: "TV", "st barthelemy": "BL", "st. barthelemy": "BL", "saint barthelemy islander": "BL", "st barthelemy islander": "BL", "st. barthelemy islander": "BL", gustavia: "BL", nauru: "NR", nauruan: "NR", yaren: "NR", "cocos islander": "CC", tokelau: "TK", tokelauan: "TK", fakaofo: "TK", gibraltar: "GI", monaco: "MC", monegasque: "MC", "svalbard and jan mayen": "SJ", longyearbyen: "SJ" };

// src/lib/geo.ts
var table = (x) => Object.assign(/* @__PURE__ */ Object.create(null), x);
var COUNTRIES = table(geo_default.countries);
var inCountry = (iso) => {
  const n = countryName(iso);
  return /^(United|Netherlands|Philippines|Maldives|Bahamas|Gambia|UAE|UK|US|Dominican|Central African|Comoros|Seychelles|DR Congo|Vatican)|( Islands| Republic| Territories)$/.test(n) ? `the ${n}` : n;
};
var countryName = (iso) => iso === "UN" ? "United Nations" : COUNTRIES[iso]?.name ?? iso;
var PLACES = new Set("AW AI AX AS BL SH BM BQ CC CK CW CX KY EH FK FO GG GI GP GL GF GU HK IM IO JE XK MO MF MP MS MQ YT NC NF NU PN PR PF RE SJ PM SX TC TK TW UM VG VI WF".split(" "));
var EVERYWHERE = Object.keys(COUNTRIES);
var WORDS = table({ ...gazetteer_default, korea: "KR" });
var LONGEST = /* @__PURE__ */ new Map();
for (const w of Object.keys(WORDS)) {
  const parts = w.split(" ");
  LONGEST.set(parts[0], Math.max(LONGEST.get(parts[0]) ?? 0, parts.length));
}
var FAMILY = new Set("lyon london berlin houston washington holland ireland england france cuban cuba german lima dallas israel paris milan santiago valencia cordoba medina french english irish brazil perth malta".split(" "));
var GIVEN = new Set("aaron adam adriana alan albert alessandra alex alexander amanda amy anatole andrea andrew angela anna anthony ashley barbara ben benjamin bill billy bob booker brandon brenda brian bruce carl carol charles chris christian christina christopher cynthia daniel david dawn deborah denis dennis denzel diane domingo donald donna douglas edward elizabeth emily emma eric ethan eugene evelyn frank fred gary george gerald gina greg gregory harold harry heather helen henry irving isaiah jack jacob james janet jason jeff jennifer jeremy jerry jessica jim joan joe john johnny jon jonathan jose joseph joshua joyce judith julie justin kamasi karen katherine kathleen kathy keith kelly kenneth kerry kevin kimberly kyle larry laura lauren lawrence linda lisa luke maria mark martha mary matt matthew megan melissa michael michelle mike nathan nicholas nicole olivia pamela patricia patrick paul peter philip phil rachel ralph randy raymond rebecca richard robert rod roger ronald roy ryan sam samantha samuel sandra sarah scott sean sharon shirley simon stephanie stephen steve steven susan theo thomas tim timothy todd tom tyler vincent walter whitney william zachary".split(" "));
var FIRST = Object.assign(/* @__PURE__ */ Object.create(null), { israel: /^(Adesanya|Folau|Keyes|Broussard)\b/, sydney: /^(Sweeney|McLaughlin|Pollack|Chandler|Lemmon)/, santiago: /^(Gim[eé]nez|Abascal|Pe[ñn]a|Caputo|Solari|Ca[ñn]izares|Lange|Espinal)\b/, milan: /^(Kundera|Lucic|Momcilovic|[ŠS]kriniar|Baro[sš])\b/, india: /^(Walton|Arie|Royale|Willoughby)\b/, kenya: /^(Moore|Barris)\b/, cairo: /^Santos\b/, ireland: /^Baldwin\b/, dallas: /^(Goedert|Turner|Jenkins)\b/, austin: /^Butler\b/, vienna: /^Teng\b/ });
var LARGE = new Set("US GB CA AU NZ IE IN PK BD CN HK TW JP KR SG MY ID PH TH VN DE FR IT ES PT NL BE CH AT SE NO DK FI PL CZ GR TR RU UA IL IR SA AE QA EG ZA NG KE GH ET MA BR MX AR CO CL VA".split(" "));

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
  // Kathmandu, December 31 US President ...
  `^\\p{Lu}[\\p{L}.'\u2019 -]{2,28}, ${DAY}\\s+(?=\\p{Lu})`,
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
  // Staff and Reuters Since Cuba's ... and BBC Google said ...
  `^(?:Staff(?: (?:and|&) (?:Reuters|AFP|AP|[Aa]gencies))?|Staff [Ww]riters?|Agencies)\\s+(?=\\p{Lu}\\p{Ll}*\\s)`,
  `^BBC\\s+(?!(?:News|Sport|World|Radio|Verify|Scotland|Wales|Africa|Persian|Arabic|One|Two|Three|Four|iPlayer|Breakfast|Newsnight|Studios)\\b)(?=\\p{Lu}[\\p{L}\u2019'-]+ (?:said|says|has|have|is|was|were|will)\\b)`,
  // (Photo: Social media) At least 65 ...
  `^\\((?:[Pp]hoto|[Ii]mage|[Pp]icture|[Ff]ile|[Cc]redit|[Cc]ourtesy|[Ss]ource|[Vv]ideo)[^)]{0,60}\\)\\s*`
].map((x) => `(?:${x})`).join("|") + "", "u");
var TOWNS = "Pretoria|Johannesburg|Cape Town|Durban|Luanda|Monrovia|Nairobi|Kampala|Kigali|Lusaka|Harare|Maputo|Accra|Lagos|Abuja|Dakar|Bamako|Cairo|Tunis|Algiers|Rabat|Tripoli|Khartoum|Juba|Addis Ababa|Mogadishu|Dodoma|Dar es Salaam|Windhoek|Gaborone|Maseru|Mbabane|Antananarivo|Port Louis|Freetown|Conakry|Bissau|Banjul|Nouakchott|Niamey|N['\u2019]Djamena|Yaound[e\xE9]|Libreville|Kinshasa|Brazzaville|Bujumbura|Asmara|Brussels|London|Paris|Berlin|Rome|Madrid|Lisbon|Vienna|Geneva|Zurich|Bern|Amsterdam|The Hague|Copenhagen|Stockholm|Oslo|Helsinki|Reykjavik|Dublin|Edinburgh|Warsaw|Prague|Budapest|Bucharest|Sofia|Athens|Belgrade|Zagreb|Sarajevo|Skopje|Tirana|Pristina|Podgorica|Ljubljana|Bratislava|Kyiv|Minsk|Moscow|Vilnius|Riga|Tallinn|Chisinau|Tbilisi|Yerevan|Baku|Ankara|Istanbul|Nicosia|Valletta|Beirut|Damascus|Amman|Jerusalem|Tel Aviv|Gaza City|Ramallah|Baghdad|Tehran|Riyadh|Jeddah|Doha|Dubai|Abu Dhabi|Muscat|Manama|Sanaa|Aden|Kuwait City|Kabul|Islamabad|Karachi|Lahore|New Delhi|Mumbai|Dhaka|Colombo|Kathmandu|Thimphu|Yangon|Bangkok|Hanoi|Phnom Penh|Vientiane|Kuala Lumpur|Singapore|Jakarta|Manila|Beijing|Shanghai|Hong Kong|Taipei|Seoul|Pyongyang|Tokyo|Ulaanbaatar|Astana|Almaty|Tashkent|Bishkek|Dushanbe|Ashgabat|Sydney|Melbourne|Canberra|Wellington|Auckland|Suva|Port Moresby|Honiara|Washington|New York|Ottawa|Toronto|Mexico City|Guatemala City|San Salvador|Tegucigalpa|Managua|San Jos[e\xE9]|Panama City|Havana|Kingston|Port-au-Prince|Santo Domingo|San Juan|Port of Spain|Bridgetown|Georgetown|Paramaribo|Caracas|Bogot[a\xE1]|Quito|Lima|La Paz|Santiago|Buenos Aires|Montevideo|Asunci[o\xF3]n|Bras[i\xED]lia|S[a\xE3]o Paulo|Rio de Janeiro";
var TOWN_FIRST = new RegExp(`^(?:${TOWNS}) ?[\u2013-] (?=\\p{Lu})(?!(?:${TOWNS})\\b)`, "u");
var NAME = "\\p{Lu}[\\p{L}'\u2019-]+(?: (?:\\p{Lu}\\.|de|da|bin|al|el|van|von))?(?: \\p{Lu}[\\p{L}'\u2019-]+)";
var LATE_NAME = new RegExp("^.{8,120}?\\bBy (?:\\p{Lu}[\\p{L}.'\u2019-]+ ){2,3}(?=\\p{Lu}|\\d)", "u");
var BYLINE = new RegExp(`^(?:[Bb]y |BY )(?:our |a |the )?(?:[\\p{L}]+ ){0,3}?${NAME}(?:, ${NAME})*(?:,? (?:and|&) ${NAME})?[,:]?\\s+(?=(?:An?|The|In|On|At|As|After|Before|When|While|It|He|She|They|We|For|From|With|Two|Three|More|Some|Police|Government|President|Prime|Businessman|\\d|\\p{Lu}[\\p{L}'\u2019-]+(?:'s|\u2019s)?\\s+[\\p{Ll}\\d]))`, "u");
var WRITERS = new RegExp(`^(?:${NAME}, )+(?:and )?${NAME} (?:\\p{Lu}[\\p{L}]+ ){1,4}(?=(?:An?|The|In|On|At|As|After|When) )|^[Bb]y ${NAME}[^:.!?]{0,40}, [A-Z][A-Z ]{3,20}, [^:!?]{3,40}20\\d\\d: `, "u");
var MORE_HEAD = new RegExp(`^(?:\u2026|\\.\\.\\.)[^.!?]{8,200}? [Bb]y ${NAME} (?=\\p{Lu})`, "u");
var LABEL = "(?:opinion|editorial|comment|commentary|analysis|op-?ed|column|voices|viewpoint|letters?(?: to the editor)?|guest (?:essay|column|post))";
var LABEL_FIRST = new RegExp(`^(?:${LABEL}|contributor|leader|perspective)\\s*:\\s*(?=\\S)`, "i");
var SHORT_NAMES = new Set("NATO UNICEF UNESCO OPEC ASEAN NASA BRICS COVID AUKUS CIA FBI IMF WHO ICC UAE USA USSR GDP NHS BBC CNN HIV AIDS LGBT NGO NGOS FIFA UEFA AIPAC ECOWAS SAARC IDF IRGC MAGA DOGE ICE AI UN US UK EU".split(" "));
var PERSON = "\\p{Lu}[\\p{L}.'\u2019-]+(?: (?:de|da|di|van|von|bin|al|el|del|la|le|\\p{Lu}[\\p{L}.'\u2019-]*)){1,4}";
var LABELS = new RegExp(`^${LABEL}\\s*[|:\u2013\u2014-]\\s+|\\s*[|\u2013\u2014-]\\s*${LABEL}\\.?$`, "giu");
var WRITER = new RegExp(`(?:\\s*\\|\\s*|,\\s+by:?\\s+)(${PERSON}(?:(?:,| and| &) ${PERSON})*)$`, "u");
var WRITER_BY = new RegExp(`,\\s+By:?\\s+(${PERSON})$`, "u");
function hash(s) {
  let a = 2166136261, b = 16777619;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ c, 1540483477);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

// src/lib/lang.ts
var TONGUES = [
  { code: "en", own: "English", name: "English" },
  { code: "zh", own: "\u4E2D\u6587", name: "Chinese" },
  { code: "hi", own: "\u0939\u093F\u0928\u094D\u0926\u0940", name: "Hindi" },
  { code: "es", own: "Espa\xF1ol", name: "Spanish" },
  { code: "ar", own: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", name: "Arabic" },
  { code: "fr", own: "Fran\xE7ais", name: "French" },
  { code: "bn", own: "\u09AC\u09BE\u0982\u09B2\u09BE", name: "Bengali" },
  { code: "pt", own: "Portugu\xEAs", name: "Portuguese" },
  { code: "ru", own: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439", name: "Russian" },
  { code: "id", own: "Bahasa Indonesia", name: "Indonesian" },
  { code: "de", own: "Deutsch", name: "German" },
  { code: "ja", own: "\u65E5\u672C\u8A9E", name: "Japanese" },
  { code: "te", own: "\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41", name: "Telugu" },
  { code: "ta", own: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD", name: "Tamil" },
  { code: "ml", own: "\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02", name: "Malayalam" }
];
var HOMES = {
  hi: ["IN"],
  te: ["IN"],
  ta: ["IN", "LK"],
  ml: ["IN"],
  bn: ["BD", "IN"],
  id: ["ID"],
  ja: ["JP"],
  zh: ["CN", "TW", "HK", "SG"],
  es: ["MX", "ES", "CO", "AR", "PE", "VE", "CL", "EC", "GT", "CU", "DO", "BO", "HN", "SV", "NI", "CR", "PY", "PA", "UY", "PR"],
  pt: ["BR", "PT", "AO", "MZ", "CV"],
  fr: ["FR", "CD", "CI", "CM", "SN", "BE", "CH", "ML", "BF", "MG", "TN"],
  de: ["DE", "AT", "CH"],
  ru: ["RU", "KZ", "BY", "KG"],
  ar: ["EG", "SA", "IQ", "MA", "DZ", "SD", "YE", "SY", "AE", "JO", "TN", "LY", "LB", "PS", "OM", "KW", "QA", "BH"]
};

// src/lib/topics.ts
var isSoft = (t) => t === "entertainment" || t === "lifestyle";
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

// newsroom/src/translate.ts
var HOME = process.env.TONGUES_DIR || `${process.env.HOME}/keyline-tongues`;
var SITE = process.env.SITE_DIR || "site";
var CACHE = process.env.CACHE_DIR || "newsroom/.cache";
var log = (t) => console.log(t.replace(/\s+/g, " ").replace(/##\[/g, "# [").replace(/^\s*::/, ": :"));
async function get(url) {
  for (let go = 0; ; go++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(18e4) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (go > 1) throw e;
      await new Promise((r) => setTimeout(r, 2e3 * (go + 1)));
    }
  }
}
async function fromNpm({ npm, version, sum }, dir) {
  const data = await get(`https://registry.npmjs.org/${npm}/-/${npm.split("/")[1]}-${version}.tgz`);
  if (`sha512-${createHash("sha512").update(data).digest("base64")}` !== sum) throw new Error(`${npm} is not the file we know`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.tgz"), data);
  const r = spawnSync("tar", ["xzf", "package.tgz", "--strip-components=1", "--no-same-owner"], { cwd: dir });
  if (r.status !== 0) throw new Error(`${npm}: ${String(r.stderr).slice(0, 200)}`);
  rmSync(join(dir, "package.tgz"));
}
async function fromMozilla({ mozilla, files }, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const list = {};
  for (const [role, f] of Object.entries(files)) {
    const data = await get(`${mozilla}/${f.name}.gz`), sum = (x) => createHash("sha256").update(x).digest("hex");
    const packed = data[0] === 31 && data[1] === 139, plain = packed ? gunzipSync(data) : data;
    if (sum(data) !== f.sha256 && !(f.plain && sum(plain) === f.plain)) throw new Error(`${f.name} is not the file we know: ${sum(data)} ${data.length}, unpacked ${sum(plain)} ${plain.length}`);
    writeFileSync(join(dir, f.name), plain);
    list[role] = { parts: [{ path: f.name }] };
  }
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ gemmPrecision: "int8shiftAlphaAll", files: list }));
}
var GEMM = { int8_prepare_a: "int8PrepareAFallback", int8_prepare_b: "int8PrepareBFallback", int8_prepare_b_from_transposed: "int8PrepareBFromTransposedFallback", int8_prepare_b_from_quantized_transposed: "int8PrepareBFromQuantizedTransposedFallback", int8_prepare_bias: "int8PrepareBiasFallback", int8_multiply_and_add_bias: "int8MultiplyAndAddBiasFallback", int8_select_columns_of_b: "int8SelectColumnsOfBFallback" };
function engine() {
  const dir = join(HOME, "engine", "worker"), g = globalThis;
  return new Promise((resolve, reject) => {
    const m = {
      wasmBinary: readFileSync(join(dir, "bergamot-translator-worker.wasm")),
      print: () => {
      },
      printErr: () => {
      },
      instantiateWasm(info, accept) {
        WebAssembly.instantiate(m.wasmBinary, { ...info, wasm_gemm: Object.fromEntries(Object.entries(GEMM).map(([k, n]) => [k, (...a) => m.asm[n](...a)])) }).then((x) => accept(x.instance)).catch(reject);
        return {};
      },
      onRuntimeInitialized: () => resolve(m)
    };
    g.Module = m;
    g.self = g;
    g.location = { href: "file:///engine.js" };
    g.importScripts = () => {
    };
    runInThisContext(readFileSync(join(dir, "bergamot-translator-worker.js"), "utf8"), { filename: "engine.js" });
  });
}
function load(m, dir) {
  const x = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")), read = (k) => Buffer.concat(x.files[k].parts.map((p) => readFileSync(join(dir, p.path))));
  const memory = (data, align) => {
    const a = new m.AlignedMemory(data.byteLength, align);
    a.getByteArrayView().set(data);
    return a;
  };
  const words = new m.AlignedMemoryList();
  for (const k of x.files.vocab ? ["vocab"] : ["srcvocab", "trgvocab"]) words.push_back(memory(read(k), 64));
  const how = ["ssplit-mode: sentence", "beam-size: 1", "normalize: 1.0", "word-penalty: 0", "max-length-break: 128", "mini-batch-words: 1024", "workspace: 128", "max-length-factor: 2.0", "skip-cost: true", "cpu-threads: 0", "quiet: true", "quiet-translation: true", `gemm-precision: ${x.gemmPrecision}`, "alignment: soft", ""].join("\n");
  return new m.TranslationModel(how, memory(read("model"), 256), memory(read("lex"), 64), words, null);
}
async function work() {
  const m = await engine(), service = new m.BlockingService({ cacheSize: 0 });
  let code = "", model;
  parentPort.on("message", (job) => {
    try {
      if (job.code !== code) {
        model?.delete();
        model = load(m, join(HOME, job.code));
        code = job.code;
      }
      const input = new m.VectorString(), options = new m.VectorResponseOptions();
      for (const t of job.texts) {
        input.push_back(t);
        options.push_back({ alignment: false, html: false, qualityScores: false });
      }
      const r = service.translate(model, input, options), out = job.texts.map((_, i) => r.get(i).getTranslatedText());
      input.delete();
      options.delete();
      r.delete();
      parentPort.postMessage({ out });
    } catch (e) {
      parentPort.postMessage({ error: String(e?.message ?? e).slice(0, 200) });
    }
  });
  parentPort.postMessage({ ready: true });
}
function linesOf(e, more = []) {
  const out = /* @__PURE__ */ new Set(), add = (...texts) => {
    for (const t of texts) if (t && /[A-Za-z]{2}/.test(t) && t.length < 900) {
      for (const s of [t, ...sentences(t)]) if (s === t ? sentences(t).length < 2 : true) out.add(s.trim());
    }
  };
  const lead = (s) => add(s.headline, s.summary);
  const rest = (s) => {
    const k = s.known, ws = s.ws ?? {};
    add(ws.what?.text, ws.who?.text, ws.where?.text, ws.why?.text, ws.how?.text, ...(s.whys ?? []).flatMap((w) => [w.ask, w.text]), s.why, s.hook, s.background, s.next, s.shift?.before, s.shift?.now, s.number?.label, k?.why?.text, ...(k?.context ?? []).map((x) => x.text), ...(k?.facts ?? []).map((x) => x.text), ...(s.who ?? []).flatMap((w) => [w.name, w.text]), ...s.points.map((p) => p.split(": ").slice(1).join(": ") || p), ...s.words.flatMap((w) => [w.term, w.meaning]), s.aid?.title, ...(s.aid?.items ?? []).flatMap((x) => "text" in x ? [x.text] : [x.label]));
  };
  const behind = (o) => add(o.means?.text, ...o.points, ...o.words.flatMap((w) => [w.term, w.meaning]), o.other?.text, ...(o.known?.context ?? []).map((x) => x.text), ...(o.reads ?? []).flatMap((r) => [r.title, r.text]));
  for (const b of e.big ?? []) add(b.headline, b.text);
  for (const r of e.game?.rounds ?? []) add(r.text, r.headline);
  for (const d of e.daily ?? []) add(d.word?.meaning, d.fact?.text, ...d.then.map((t) => t.text));
  e.stories.forEach(lead);
  if (e.day) add(e.day.lead, ...e.day.lines.map((l) => l.text), ...e.day.numbers.map((n) => n.label));
  e.stories.forEach(rest);
  for (const o of e.opinions) {
    add(o.takeaway);
    lead(o);
  }
  for (const f of e.facts ?? []) add(f.claim, f.truth);
  if (e.week) add(e.week.lead, ...e.week.threads.flatMap((t) => [t.title, ...t.steps.map((x) => x.text)]), ...e.week.more.map((m) => m.text), ...e.week.numbers.map((n) => n.label));
  for (const c of e.coming ?? []) add(c.text, c.when);
  (e.lands ?? []).forEach(lead);
  e.opinions.forEach(behind);
  (e.lands ?? []).forEach(rest);
  more.forEach(lead);
  return [...out];
}
var whole = (t) => {
  const s = t.replace(/\bU\.S\.(A\.)?/g, "US").replace(/\bU\.N\./g, "UN").replace(/\bU\.K\./g, "UK").replace(/\bE\.U\./g, "EU").replace(/\b(Dr|Mr|Mrs|Ms|St|Gen|Sen|Gov|Rep|Lt|Col|Prof)\. (?=[A-Z])/g, "$1 ").replace(/^([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*), ([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*) (?=[a-z])/, "$1 and $2 ");
  return /[.?!…]["”’')\]]*$/.test(s) ? s : `${s}.`;
};
var DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9\u0966\u0967\u0968\u0969\u096A\u096B\u096C\u096D\u096E\u096F\u09E6\u09E7\u09E8\u09E9\u09EA\u09EB\u09EC\u09ED\u09EE\u09EF\u0BE6\u0BE7\u0BE8\u0BE9\u0BEA\u0BEB\u0BEC\u0BED\u0BEE\u0BEF\u0C66\u0C67\u0C68\u0C69\u0C6A\u0C6B\u0C6C\u0C6D\u0C6E\u0C6F\u0D66\u0D67\u0D68\u0D69\u0D6A\u0D6B\u0D6C\u0D6D\u0D6E\u0D6F";
var latin = (t) => t.replace(/[^\x00-\x7f]/g, (c) => {
  const i = DIGITS.indexOf(c);
  return i < 0 ? c : String(i % 10);
});
var numbers = (t) => (latin(t).match(/\d+(?:[.,'’\u00a0\u202f ]\d{2,3}(?!\d))*(?:[.,:]\d+)?/g) ?? []).map((n) => n.replace(/\D/g, ""));
var inWords = (t) => t.replace(/\((?:about |around |nearly |roughly )?[\d.,]+ ?(?:miles?|km|kilomet(?:er|re)s?|feet|ft|inches|acres|hectares|pounds|lbs?|kg|°?[CF])\)|\bG(?:7|8|20|77)\b|\b\d{1,2}(?::00)? ?[ap]\.?m\b/gi, " ").replace(/\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:1[89]|20)\d0[’']?s\b|\b\d{2}[’']?s\b|\b\d{1,2}-(?=(?:year|month|week|day|hour|minute|member|man|woman|nation|point)\b)/g, " ");
var THOUSAND = new RegExp("\\b(?:mil|mille|tausend|seribu|\u0442\u044B\u0441\u044F\u0447\\p{L}*)\\b|\u0623\u0644\u0641|\u0939\u091C\u093E\u0930|\u0939\u091C\u093C\u093E\u0930|\u09B9\u09BE\u099C\u09BE\u09B0|\u0C35\u0C46\u0C2F\u0C4D\u0C2F\u0C3F|\u0C35\u0C47\u0C32|\u0B86\u0BAF\u0BBF\u0BB0|\u0D06\u0D2F\u0D3F\u0D30", "iu");
var shorter = (x) => /^\d+0{6}$/.test(x) ? [x.slice(0, -6), x.slice(0, -3)] : /^\d+000$/.test(x) ? [x.slice(0, -3)] : [];
var SCRIPT = { zh: /[\u4e00-\u9fff]/g, ja: /[\u3040-\u30ff\u4e00-\u9fff]/g, hi: /[\u0900-\u097f]/g, ar: /[\u0600-\u06ff]/g, bn: /[\u0980-\u09ff]/g, ru: /[\u0400-\u04ff]/g, te: /[\u0c00-\u0c7f]/g, ta: /[\u0b80-\u0bff]/g, ml: /[\u0d00-\u0d7f]/g };
function sound(from, to, code) {
  const t = to.trim(), letters = (t.match(new RegExp("\\p{L}", "gu")) ?? []).length, n = from.split(/\s+/).length;
  if (!t || t === from && n > 3 && !from.split(/\s+/).every((w) => new RegExp("^\\p{Lu}", "u").test(w) || /^(?:da|de|do|dos|das|del|la|von|van|bin|al|el|of|the|and)$/.test(w)) || /(\S+)( \1){3}/.test(t)) return false;
  const own = SCRIPT[code] ? (t.match(SCRIPT[code]) ?? []).length : letters;
  if (letters && own < letters * (n < 4 ? 0.2 : 0.45)) return false;
  const size = code === "zh" || code === "ja" ? (t.length - (letters - own) * 0.8) / 1.7 : t.split(/\s+/).length;
  if (n > 5 && (size < n * 0.36 || size > n * 2.8)) return false;
  const have = numbers(t).join(" "), some = new Set(numbers(t));
  return numbers(inWords(from)).every((x) => have.includes(x) || shorter(x).some((y) => some.has(y)) || x === "1000" && THOUSAND.test(t) || (code === "zh" || code === "ja") && x.length > 3 && x !== "" && !/^(19|20)\d\d$/.test(x) || x.length === 1 && n > 3);
}
var WIDE = { ",": "\uFF0C", ":": "\uFF1A", ";": "\uFF1B", "?": "\uFF1F", "!": "\uFF01" };
var dress = (t, code) => code === "zh" ? t.replace(/(?<=[\u4e00-\u9fff”’》）])\s*([,:;?!])\s*|\s*([,:;?!])\s*(?=[\u4e00-\u9fff“‘《（])/g, (m, a, b) => WIDE[a ?? b] ?? m) : t;
var undot = (from, to) => /[.?!…]["”’')\]]*$/.test(from) ? to : to.replace(/\s*[.。।]$/, "");
function namesFor(code) {
  const out = {}, land = new Intl.DisplayNames([code], { type: "region" });
  for (const iso of Object.keys(COUNTRIES)) {
    let name;
    try {
      name = land.of(iso);
    } catch {
      continue;
    }
    if (!name || name === iso) continue;
    out[countryName(iso)] = name;
    out[inCountry(iso)] = name;
  }
  const at = (m, d) => new Date(Date.UTC(2026, m, d, 12)), day = (o, t) => new Intl.DateTimeFormat(code === "ar" ? "ar-EG-u-nu-latn" : `${code}-u-nu-latn`, { timeZone: "UTC", ...o }).format(t);
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  MONTHS.forEach((m, i) => {
    out[m] = day({ month: "long" }, at(i, 9));
    out[m.slice(0, 3)] ??= day({ month: "short" }, at(i, 9));
    const long = day({ day: "numeric", month: "long" }, at(i, 9));
    out[`{#} ${m}`] = long.replace(/(^|\D)9(?!\d)/, "$1{1}");
  });
  DAYS.forEach((d, i) => {
    const t = at(0, 4 + i);
    out[d] = day({ weekday: "long" }, t);
    out[d.slice(0, 3)] ??= day({ weekday: "short" }, t);
    out[`${d.slice(0, 3)} {#}`] = `${day({ weekday: "short" }, t)} {1}`;
    out[`${d.slice(0, 3)}, {}`] = `${day({ weekday: "short" }, t)}${code === "zh" || code === "ja" ? " " : ", "}{1}`;
    out[`${d}, {}`] = `${out[d]}${code === "zh" || code === "ja" ? " " : ", "}{1}`;
  });
  return out;
}
var RULE = 2;
var startOf = ({ version, generatedAt, mode, counts, tongues, stories }) => ({ version, generatedAt, mode, counts, tongues, part: true, stories: stories.filter((s) => !isSoft(s.topic)).slice(0, 12), opinions: [] });
async function translate(minutes) {
  const started = Date.now(), until = started + minutes * 6e4, out = SITE, keep = join(CACHE, "lang");
  const e = JSON.parse(readFileSync(join(out, "edition.json"), "utf8")), hour = Math.floor(Date.now() / 36e5);
  const { engine: base, tongues } = JSON.parse(readFileSync("newsroom/lang/models.json", "utf8"));
  const keys = JSON.parse(readFileSync("newsroom/lang/keys.json", "utf8")), only = process.env.TONGUES?.split(",");
  mkdirSync(keep, { recursive: true });
  mkdirSync(join(out, "lang"), { recursive: true });
  if (!existsSync(join(HOME, "engine", "worker"))) await fromNpm(base, join(HOME, "engine"));
  const landOf = (iso) => {
    try {
      return JSON.parse(readFileSync(join(out, "land", `${iso}.json`), "utf8")).stories;
    } catch {
      return [];
    }
  };
  const queue = TONGUES.map((t) => t.code).filter((c) => tongues[c] && (!only || only.includes(c))), done = [], notes = [];
  const one = async (code, ask) => {
    const dir = join(HOME, code), t0 = Date.now();
    if (!existsSync(join(dir, "manifest.json"))) {
      const m = tongues[code];
      await ("npm" in m ? fromNpm(m, dir) : fromMozilla(m, dir));
    }
    const file = join(keep, `${code}.json`), kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    const own = JSON.parse(readFileSync(`newsroom/lang/${code}.json`, "utf8")), ui = { ...namesFor(code), ...own };
    const lines = linesOf(e, (HOMES[code] ?? []).slice(0, 5).flatMap(landOf)), app = keys.filter((k) => !ui[k] && !/\{#?\}/.test(k)).flatMap((k) => sentences(k));
    const all2 = [.../* @__PURE__ */ new Set([...app, ...lines])], need = all2.filter((t) => {
      const k = kept[hash(t)];
      return !k || !k[0] && k[2] !== RULE;
    });
    let made = 0, bad = 0;
    const left = [];
    for (let i = 0; i < need.length && Date.now() < until; i += 48) {
      const part = need.slice(i, i + 48), got = await ask({ code, texts: part.map(whole) });
      part.forEach((t, n) => {
        const x = dress(undot(t, got[n]?.replace(/\s+/g, " ").trim() ?? ""), code), ok = sound(t, x, code);
        kept[hash(t)] = ok ? [x, hour] : ["", hour, RULE];
        if (ok) made++;
        else {
          bad++;
          if (left.length < 400) left.push(`${t} => ${x || "(nothing)"}`);
        }
      });
    }
    const table2 = {};
    for (const t of all2) {
      const k = kept[hash(t)];
      if (k) {
        k[1] = hour;
        if (k[0]) table2[hash(t)] = k[0];
      }
    }
    for (const [k, [, at]] of Object.entries(kept)) if (hour - at > 24 * 10) delete kept[k];
    writeFileSync(file, JSON.stringify(kept));
    const first = e.stories[0], has = lines.filter((t) => table2[hash(t)]).length;
    notes.push(`${code}: ${has} of ${lines.length} sentences, ${made} new and ${bad} left in English, in ${Math.round((Date.now() - t0) / 1e3)} seconds. ${first ? table2[hash(first.headline)] ?? "(first headline in English)" : ""}`);
    if (process.env.SHOW_LEFT) left.forEach((x) => notes.push(`${code} left: ${x}`));
    if (has < lines.length * 0.5) return;
    writeFileSync(join(out, "lang", `${code}.json`), JSON.stringify({ code, at: e.generatedAt, ui, lines: table2 }));
    writeFileSync(join(out, "lang", `${code}-start.json`), JSON.stringify({ code, at: e.generatedAt, part: true, ui, lines: Object.fromEntries([...app, ...linesOf(startOf(e))].flatMap((t) => {
      const h = hash(t);
      return table2[h] ? [[h, table2[h]]] : [];
    })) }));
    done.push(code);
  };
  await Promise.all(Array.from({ length: Math.min(cpus().length, queue.length) }, async () => {
    const w = new Worker(new URL(import.meta.url));
    const next = () => new Promise((ok, no) => {
      w.once("message", ok);
      w.once("error", no);
    });
    try {
      await next();
      for (let code = queue.shift(); code; code = queue.shift()) {
        try {
          await one(code, async (job) => {
            const answer = next();
            w.postMessage(job);
            const x = await answer;
            w.removeAllListeners("error");
            if (!x.out) throw new Error(x.error ?? "no answer");
            return x.out;
          });
        } catch (err) {
          notes.push(`${code}: ${err.message}`);
        }
      }
    } catch (err) {
      notes.push(`A translator stopped: ${err.message}`);
    }
    await w.terminate();
  }));
  const all = { ...e, tongues: TONGUES.map((t) => t.code).filter((c) => done.includes(c)) };
  writeFileSync(join(out, "edition.json"), JSON.stringify(all));
  writeFileSync(join(out, "start.json"), JSON.stringify(startOf(all)));
  notes.sort().forEach(log);
  log(`${done.length} languages in ${Math.round((Date.now() - started) / 1e3)} seconds, ${readdirSync(join(out, "lang")).length} files`);
}
if (!isMainThread) void work();
else if (/translate\.mjs$/.test(process.argv[1] ?? "")) translate(Number(process.argv[2] ?? 12)).then(() => process.exit(0), (e) => {
  log(`Languages: ${e.message}`);
  process.exit(1);
});
export {
  dress,
  linesOf,
  namesFor,
  sound,
  startOf,
  translate,
  whole
};
