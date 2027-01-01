import words from './case.json';
import { GIVEN, placesIn } from '../../src/lib/geo';

/**
 * A quarter of the papers write their headlines In Title Case, and the others do not. Side by side that looks careless, and the translators
 * take every word with a capital for a name. Here they all get one style: capitals for names only.
 * What is a name was learned from 16,000 articles. `small`: words that stand small in the middle of sentences. `both`: mostly small. `maybe`: mostly
 * with a capital, as in "the South". `rare`: from a dictionary, and in none of the articles. `pairs`: "White House", "Ministry of Health".
 */
const set = (t: string, by = ' ') => new Set(t.split(by)), SMALL = set(words.small), BOTH = set(words.both), MAYBE = set(words.maybe), RARE = set(words.rare), PAIRS = set(words.pairs, '|');
for (const p of 'united airlines|american airlines|delta air|air force|air india|air france|black sea|red sea|dead sea|north sea|south sea|big ben|wall street|world bank|world cup|world series|super bowl|high court|home office|oval office|capitol hill|silicon valley|death valley|great wall|great britain|great lakes|grand canyon|grand prix|grand slam|holy see|holy land|ivory coast|gold coast|cape town|cape verde|cape cod|green party|labour party|conservative party|liberal democrats|tea party|gen z|gen alpha|black friday|boxing day|good friday|independence day|labor day|labour day|mother\'s day|father\'s day|valentine\'s day|champions league|europa league|premier league|major league|little league|nobel prize|golden globe|golden globes|golden gate|star wars|star trek|stranger things|squid game|harry potter|wuthering heights|taylor swift|burna boy|al jazeera|human rights watch|red cross|red crescent|red bull|blue origin|best buy|whole foods|general motors|general electric|goldman sachs|bank of america|house of commons|house of lords|house of representatives|state of the union|strait of hormuz|gulf of mexico|gulf of aden|bay of bengal|cape of good|church of england|speaker of the'.split('|')) PAIRS.add(p);
const LITTLE = set('a an the and or but nor of in on at to for from by with as into onto over after before under up down off out per via vs if is are was were be been it its his her their our my your he she they we who not no so than that this these those will can may has have had do does did how why what when where which while until amid among against between through during without about around behind beyond near all more most some any other just only new go us me him them am get got let say see put yet too also even ever never');
/** In front of a name these belong to it: "President Xi", "Judge Jackson". */
const ROLE = set('president minister premier chancellor king queen prince princess pope cardinal archbishop bishop judge justice senator governor mayor general colonel captain sergeant ambassador secretary chief professor sheikh sultan emir lord lady sir dame saint storm hurricane typhoon cyclone mount lake cape port fort river north south east west northern southern eastern western central upper lower greater united republic');
/** Family names that are also words. After a first name they stay as they are: "Declan Rice", "Burna Boy". */
const FAMILY = set('rice stone stones banks woods wood brown black white green gray grey young king price hill hills field fields cook baker farmer bishop page rose swift bush ford hunt fox wolf lamb bell bells ball moon may march west north east south power powers love day best short long sharp strong small little good rich poor wise noble major bond cash penny frost snow winter winters summer summers fisher hunter carter mason miller parker potter porter turner walker cooper gardner carpenter butcher archer barber driver shepherd piper harper fuller glover dyer weaver sawyer spicer steward marshall marshal abbot dean knight earl duke prince sterling pound silver golden gold steel iron irons copper pearl ruby diamond rock cliff moore marsh brook brooks rivers lake lakes pond pool wells waters bridge bridges street lane gates house hall church temple castle castles towers mills mill meadows forest hedges flowers lily daisy heather ivy holly hazel olive berry cherry beans barley bird swan crow crane drake finch hawk jay martin robin sparrow wren bass pike bull hare buck deer badger beaver bear moss reed rush boy boys burns cross crisp case chance faith hope grace joy sky rain storm star stars angel valentine christian savage wild bright light lights hart head hand hands legs foot foots armstrong read reading mark bill will drew chase grant pat rob sue art dawn eve autumn sanders');
/** What the last word of a name often is: "CBS News", "George Khosa Secondary School". */
const HEAD = set('news sport radio tv television studios studio university awards cup championship championships league festival school college academy institute hospital church cathedral mosque temple airport station stadium museum theatre theater park zoo bridge street road avenue square island islands beach bay valley river lake mountain mountains province county district club fc united city bank airlines airways group foundation association society ministry department commission committee council authority agency bureau corporation company entertainment cruises times post herald tribune gazette journal magazine review');
/** First names that are also words. In front of a family name they stay as they are: "Sky Ferreira", "Praise Godlove". */
const FIRST = set('sky hope grace joy dawn rose lily daisy ivy holly angel chance chase will mark bill grant drew frank rich art rob sue pat faith summer autumn amber ruby pearl olive hazel heather jade star brook river forest reed dean duke earl prince hunter carter mason miller parker porter turner walker cooper archer harper piper sage basil ginger penny patience prudence mercy charity victor max ray jack nick gene buddy guy norm buck colt clay cliff glen dale heath lane ford wade miles rusty sandy misty crystal destiny melody harmony precious blessing goodluck praise favour favor innocent sunday friday young lucky kitty');
/** What a ministry is for: "Ministry of Human Rights". */
const DUTY = set('health finance justice defence defense education agriculture energy interior foreign home internal external affairs labour labor transport transportation trade commerce environment culture tourism housing water mines science technology information communication communications youth sport sports women children homeland security veterans peace planning industry human rights public works social local government natural resources petroleum fisheries lands economy development infrastructure higher and');
/** Names, whatever else they mean. */
const NAMES = set('turkey arsenal villa fed dan la li sai budapest swift ng po yang jalan ma del chow ke lotto al ha yule everton fulham');
const BEFORE = set('re pro anti non ex pre post mid co self semi multi half cross inter sub super ultra');
/** Title Case, As Many Papers Write It. One longer word that is written small, and is no "with" or "from", and it is none. */
export const isLoud = (t: string): boolean => {
  const w = (t.match(/\p{L}[\p{L}\p{M}'’-]*/gu) ?? []).filter((x) => x.length > 3 && !LITTLE.has(x.toLowerCase()));
  return w.length > 2 && w.every((x) => /^\p{Lu}/u.test(x));
};
const plain = (w: string) => w.replace(/’/g, "'").replace(/'s$/i, '').toLowerCase();
/** "Showcases" stands nowhere, but "showcase" does. */
const roots = (w: string) => [w, w.replace(/ies$/, 'y'), w.replace(/(?:s|es)$/, ''), w.replace(/s$/, ''), w.replace(/(?:ed|ing|er|ers|est|ly)$/, ''), w.replace(/(?:ed|ing|er|ers|est)$/, 'e'), w.replace(/(.)\1(?:ed|ing|er|ers)$/, '$1'), w.replace(/^(?:re|un|non|anti|pre|over|under|out)-?/, '')].filter((x) => x.length > 2);
/** No family is called like this. */
const WORDY = /.{3}(?:tions?|isms?|ness|ous|ful|less|able|ible|ments?|[iy]s(?:es|ed|ing)|iz(?:es|ed|ing)|iest|ating|ated|ates|ical|ically|ilit(?:y|ies)|ology|fying|fied)$/;
type Kind = 'keep' | 'name' | 'small' | 'rare' | 'maybe';

/** Short forms that only people of the trade know. A reader in Kenya or in Brazil does not. */
const SHORT: [RegExp, string][] = [[/\bspox\b/gi, 'spokesperson'], [/\bgov['’]?t\b\.?(?! \.)/g, 'government'], [/\bGov['’]?t\b\.?/g, 'Government'], [/\bGOVT\b\.?/g, 'GOVERNMENT'], [/\bN\.? ?Korea(?=n?\b)/g, 'North Korea'], [/\bS\.? Korea(?=n?\b)/g, 'South Korea'], [/\bS\.? Africa(?=n?\b)/g, 'South Africa'], [/\bDems\b/g, 'Democrats'], [/\bintl\b\.?/gi, 'international'], [/\byrs\b\.?/g, 'years'], [/\bsecy\.? gen\b\.?/gi, 'secretary general'], [/\bsecy\b\.?/g, 'secretary'], [/\bhosp\b\.?/g, 'hospital'], [/\bcops\b/g, 'police'], [/\bw\/(?= )/g, 'with'], [/\bSCOTUS\b/g, 'Supreme Court'], [/\bPOTUS\b/g, 'US president']];
export const spelled = (t: string) => SHORT.reduce((x, [re, to]) => x.replace(re, to), t);
/** Slips of the pen that papers make now and then. None of these is a word of its own. */
const SLIPS: Record<string, string> = Object.assign(Object.create(null), Object.fromEntries('aquisition:acquisition aquisitions:acquisitions aquire:acquire aquired:acquired goverment:government goverments:governments govermental:governmental recieve:receive recieved:received recieves:receives occured:occurred occuring:occurring occurence:occurrence seperate:separate seperated:separated seperately:separately seperatist:separatist untill:until begining:beginning commited:committed commitee:committee comittee:committee committment:commitment priviledge:privilege refered:referred refering:referring wich:which thier:their teh:the enviroment:environment enviromental:environmental parliment:parliament parlament:parliament parlimentary:parliamentary succesful:successful succesfully:successfully successfull:successful sucess:success sucessful:successful neccessary:necessary neccesary:necessary accomodate:accommodate accomodation:accommodation definately:definitely embarass:embarrass embarassing:embarrassing embarassment:embarrassment existance:existence independant:independent maintainance:maintenance maintenence:maintenance occassion:occasion occassions:occasions persistant:persistent posession:possession publically:publicly reccommend:recommend reccomend:recommend tommorow:tomorrow tommorrow:tomorrow truely:truly writting:writing agression:aggression agressive:aggressive arguement:argument collegue:colleague collegues:colleagues concensus:consensus foriegn:foreign garantee:guarantee harrass:harass harrassment:harassment immediatly:immediately knowlege:knowledge liason:liaison millenium:millennium miniscule:minuscule mischievious:mischievous noticable:noticeable occurrance:occurrence paralel:parallel proffesor:professor profesional:professional restaraunt:restaurant sieze:seize siezed:seized siezes:seizes strenght:strength supercede:supersede threshhold:threshold tarrif:tariff tarrifs:tariffs tarriff:tariff tarriffs:tariffs vaccum:vacuum volcanoe:volcano wether:whether withold:withhold losseds:losses assasinated:assassinated assasination:assassination assasin:assassin casulties:casualties casulaties:casualties negotation:negotiation negotations:negotiations negociations:negotiations anouncement:announcement annouce:announce annouced:announced announcment:announcement beleive:believe beleived:believed becuase:because beacuse:because calander:calendar catagory:category cemetary:cemetery challange:challenge challanges:challenges condem:condemn condems:condemns condemed:condemned critisism:criticism critisize:criticize critisized:criticized dissapear:disappear dissapeared:disappeared dissapoint:disappoint dissapointed:disappointed dissapointment:disappointment explotion:explosion familes:families fourty:forty happend:happened hundered:hundred influencial:influential intelligance:intelligence interupt:interrupt interupted:interrupted investigaton:investigation ministery:ministry natinal:national offical:official officals:officials offically:officially oppositon:opposition politican:politician politicans:politicians presidental:presidential presidant:president presure:pressure resteraunt:restaurant resistence:resistance responsability:responsibility shcool:school shoudl:should soliders:soldiers stregthen:strengthen strenghten:strengthen strenghtens:strengthens suprise:surprise suprised:surprised surveilance:surveillance suspision:suspicion temperture:temperature tempertures:temperatures terrorits:terrorist tournment:tournament tounament:tournament twelth:twelfth victum:victim victums:victims visting:visiting weild:wield wierd:weird'.split(' ').map((x) => x.split(':') as [string, string]).filter(([a, b]) => a !== b)));
const SLIP = new RegExp(`(?<![\\p{L}'’-])(?:${Object.keys(SLIPS).join('|')})(?![\\p{L}'’-])`, 'giu');
export const rightly = (t: string) => t.replace(SLIP, (w) => { const x = SLIPS[w.toLowerCase()]; return w === w.toUpperCase() ? x.toUpperCase() : /^\p{Lu}/u.test(w) ? x[0].toUpperCase() + x.slice(1) : x; }).replace(/\b([Ss])tationary (?=(?:retailer|shop|store|brand|supplies|maker|chain)s?\b)/g, '$1tationery ');

/** A headline with capitals for names only. `text` is the article itself: it shows how a word is written in the middle of a sentence. */
export function calm(raw: string, text = ''): string {
  const title = raw.replace(/<!\[CDATA\[|\]\]>/g, '').trim();
  if (!isLoud(title)) return raw;
  // Some texts begin with their headline once more, and some hold another one.
  const prose = text.replace(/(?:(?:\p{Lu}[\p{L}\p{M}\p{N}'’&.-]*|\d[\d,.]*)[\s,:;“”"‘’]+(?:(?:a|an|the|of|in|on|at|to|for|from|by|with|as|and|or|is)\s+){0,2}){6,}/gu, '. '), own = new Map<string, 'small' | 'name'>();
  if (!isLoud(prose)) for (const m of prose.matchAll(/(^|\p{Ll}\s["“‘]|[.!?:;"“”‘(–—|…\n•]\s*|\s)(\p{L}[\p{L}\p{M}\p{N}'’&-]*)/gu)) {
    const k = plain(m[2]);
    if (/^\p{Ll}/u.test(m[2])) own.set(k, 'small');
    // In the middle of a sentence, or as the name of a work: her new album "Stove".
    else if (/^\s$|^\p{Ll}\s["“‘]$/u.test(m[1]) && !own.has(k)) {
      // "The New York Times reports": that says nothing about new strikes.
      const at = m.index + m[1].length, next = /^\s(\p{Lu}[\p{L}\p{M}’'-]*)/u.exec(prose.slice(at + m[2].length))?.[1], last = /(\p{Lu}[\p{L}\p{M}’'-]*)\s$/u.exec(prose.slice(0, at))?.[1];
      if ((next || last) && (roots(k).some((x) => SMALL.has(x)) || BOTH.has(k)) && ![next && `${m[2]} ${next}`, last && `${last} ${m[2]}`].some((x) => x && title.toLowerCase().includes(x.toLowerCase()))) continue;
      own.set(k, 'name');
    }
  }
  const parts = [...title.matchAll(/\p{L}[\p{L}\p{M}\p{N}'’&.-]*/gu)].map((m) => { const w = m[0].replace(/[.'’-]+$/, ''); return { at: m.index, w, k: plain(w), cap: /^\p{Lu}/u.test(w), its: /['’]s?$/.test(m[0]) }; });
  /** Nothing but a space between this word and the next. */
  const beside = (i: number) => i >= 0 && i + 1 < parts.length && /^\s$/.test(title.slice(parts[i].at + parts[i].w.length, parts[i + 1].at));
  const inProse = (t: string) => (t === 'new year' ? false : new RegExp(`(?:^|[^\\p{L}])${t.replace(/[^\p{L} -]/gu, '.')}(?!\\p{L})`, 'u').test(prose));
  const pairs = new Set<number>();
  parts.forEach((p, i) => {
    if (!p.cap || !beside(i)) return;
    const q = parts[i + 1], r = parts[i + 2];
    if (q.cap && PAIRS.has(`${p.k} ${q.k}`) && !inProse(`${p.k} ${q.k}`)) { pairs.add(i); pairs.add(i + 1); }
    if (/^(?:ministry|department|minister|secretary)$/.test(p.k) && q.k === 'of') for (let j = i + 2; j < parts.length && DUTY.has(parts[j].k); j++) { pairs.add(i); if (parts[j].cap) pairs.add(j); }
    if (r?.cap && beside(i + 1) && /^(?:of|and|for)$/.test(q.k) && PAIRS.has(`${p.k} ${q.k} ${r.k}`) && !inProse(`${p.k} ${q.k} ${r.k}`)) { pairs.add(i); pairs.add(i + 2); }
  });
  const first = parts.map(({ at }) => /(?:^["“‘'(]*|(?:[:!?|]|(?<!\b(?:\p{Lu}|Jr|Sr|Dr|Mr|Mrs|Ms|St|Gen|Gov|Sen|Rep|Lt|Col|No|vs))\.)["”’']?\s*["“‘']?|\s[–—-]\s*["“‘']?)$/u.test(title.slice(0, at)));
  /** The end of the quotation that begins in front of this word, in the middle of a sentence. */
  const quoted = (i: number) => { const open = /\s(["“‘'])$/.exec(title.slice(0, parts[i].at)); if (!open || first[i]) return 0; const end = title.slice(parts[i].at).search(open[1] === '“' ? /”/ : open[1] === '"' ? /"/ : /['’](?!\p{L})/u); return end < 0 ? 0 : parts[i].at + end; };
  const kindOf = (k: string): Kind => {
    if (own.has(k)) return own.get(k)!;
    if (NAMES.has(k)) return 'name';
    if (LITTLE.has(k) || roots(k).some((x) => SMALL.has(x)) || BOTH.has(k)) return 'small';
    return MAYBE.has(k) ? 'maybe' : roots(k).some((x) => RARE.has(x)) || WORDY.test(k) ? 'rare' : 'name';
  };
  const kinds = parts.map(({ w, k, cap }, i): Kind => {
    if (!cap || /\d|[^-]\p{Lu}/u.test(w) || w.includes('.')) return 'keep';
    // "a New Look", but "Hepatitis A" and "Serie A"
    if (w.length < 2) return w !== 'A' || /\b(?:hepatitis|vitamin|serie|group|plan|team|grade|class|type|section|level|influenza)\s$/i.test(title.slice(0, parts[i].at)) ? 'keep' : 'small';
    return pairs.has(i) ? 'keep' : kindOf(k);
  });
  const isName = (i: number) => i >= 0 && parts[i].cap && !parts[i].its && (kinds[i] === 'name' || (kinds[i] === 'keep' && /^\p{Lu}[\p{Lu}\p{Ll}]+$/u.test(parts[i].w)) || GIVEN.has(parts[i].k));
  const stays = (i: number): boolean => {
    const { w, k, cap, its } = parts[i], kind = kinds[i], next = i + 1 < parts.length && beside(i) && parts[i + 1].cap, after = i > 0 && beside(i - 1) && isName(i - 1);
    if (!cap || kind === 'keep' || kind === 'name') return true;
    // "in May 2027", "since March"
    if (/^(?:may|march|august)$/.test(k) && (/^\s\d/.test(title.slice(parts[i].at + w.length)) || /\b(?:in|on|since|until|by|from|of|last|next|early|late|mid|before|after|this)\s$/i.test(title.slice(0, parts[i].at)))) return true;
    // "with Will Smith", but "Police Grant Burna Boy Bail"
    const does = /^(?:grant|chase|mark|will|bill|hope|drew|sue|rob|pat|ford|wade|norm)$/.test(k) && i > 0 && beside(i - 1) && !LITTLE.has(parts[i - 1].k);
    if (FIRST.has(k) && !does && next && !its && own.get(k) !== 'small' && kinds[i + 1] === 'name' && !placesIn(parts[i + 1].w).length) return true;
    if (LITTLE.has(k)) return false;
    // "President Xi", but "the president says"
    if (ROLE.has(k) && next && !its && (kinds[i + 1] === 'name' || GIVEN.has(parts[i + 1].k))) return true;
    if (own.get(k) === 'small') return false;
    if (after && (FAMILY.has(k) || (kind === 'rare' && !WORDY.test(k) && !/(?:ed|ing)$/.test(k)))) return true;
    // "Lagos Business School", but "Nigerian schools" and "Trump's Bank"
    if (after && HEAD.has(k) && (parts[i - 1].w === parts[i - 1].w.toUpperCase() || (!placesIn(parts[i - 1].w).length && !GIVEN.has(parts[i - 1].k)))) return true;
    // "Russia's conflict with the West"
    if (/^(?:west|south|north|east)$/.test(k) && parts[i - 1]?.k === 'the' && !/^\s\p{Ll}/u.test(title.slice(parts[i].at + w.length)) && !(next && kinds[i + 1] !== 'keep')) return true;
    // "United Airlines", "Black Sea"
    const both = (a: number, b: number) => a >= 0 && b < parts.length && beside(a) && parts[a].cap && parts[b].cap && !parts[a].its && kinds[a] === 'maybe' && kinds[b] === 'maybe';
    return kind === 'maybe' && ((next && kinds[i + 1] === 'name' && !its && w !== 'Times') || both(i, i + 1) || both(i - 1, i));
  };
  let out = '', last = 0;
  parts.forEach(({ at, w }, i) => {
    out += title.slice(last, at);
    last = at + w.length;
    if (first[i] || !parts[i].cap) { out += first[i] && w.includes('-') && !pairs.has(i) ? w.split('-').map((b, n) => (n && b.length > 1 && /^(?:small|rare)$/.test(kindOf(plain(b))) && !/.\p{Lu}/u.test(b) ? b.toLowerCase() : b)).join('-') : w; return; }
    // ruling 'in due course', but 'A Child Called Stay'
    const end = quoted(i), inside = end ? parts.filter((p, n) => n > i && p.at < end) : [];
    if (end && inside.some((p) => p.cap && stays(parts.indexOf(p)))) { out += w; return; }
    if (!stays(i)) { out += w.toLowerCase(); return; }
    // "Human-Centric" and "Star-Rated", but "Al-Tayeb" and "Asia-Pacific"
    const bits = w.split('-'), low = bits.map((b) => b.length > 1 && !/.\p{Lu}/u.test(b) && /^(?:small|rare)$/.test(kindOf(plain(b))));
    out += bits.length > 1 && kinds[i] === 'name' && own.get(parts[i].k) !== 'name' ? bits.map((b, n) => (low[n] && (n || low[1]) || (!n && BEFORE.has(b.toLowerCase())) ? b.toLowerCase() : b)).join('-') : w;
  });
  return out + title.slice(last);
}

/** A word and no name, as far as we know. */
export const isWord = (w: string): boolean => { const k = plain(w); return LITTLE.has(k) || roots(k).some((x) => SMALL.has(x) || RARE.has(x)) || BOTH.has(k) || MAYBE.has(k); };
