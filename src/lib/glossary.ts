import type { Word } from '../types';

/** Hard news words in one easy sentence each. The first word is the name shown; the rest also match. */
const RAW = `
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
El Niño = A warm phase in the Pacific that shifts weather around the world.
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

type Entry = { term: string; meaning: string; re: RegExp[] };
const ENTRIES: Entry[] = RAW.trim().split('\n').map((line) => {
  const [names, meaning] = line.split(' = ');
  const all = names.split('|');
  const esc = all.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
  const short = (n: string) => /^[A-Z0-9]{2,}$/.test(n);
  const find = (list: string[], flags: string) => (list.length ? [new RegExp(`(^|[^\\p{L}\\p{N}])(${list.join('|')})(?=$|[^\\p{L}\\p{N}])`, flags)] : []);
  // Short forms count in capital letters only: WHO is the health agency, "who" is not.
  return { term: all[0], meaning, re: [...find(esc.filter(short), 'u'), ...find(esc.filter((n) => !short(n)), short(all[0]) ? 'u' : 'iu')] };
});

/** Two bodies share three letters, and the rest of the text says which one is meant. */
const CRICKET = /\b(?:cricket\w*|T20\w*|ODIs?|wickets?|batters?|bowlers?)\b/i;
/** Up to `max` hard words found in the text, with their easy meaning. */
export function hardWords(text: string, max = 3): Word[] {
  const out: (Word & { at: number })[] = [], cricket = CRICKET.test(text) && !/\bCriminal Court\b/.test(text);
  for (const e of ENTRIES) {
    if (e.term === (cricket ? 'International Criminal Court' : 'International Cricket Council')) continue;
    const m = e.re.map((re) => re.exec(text)).filter((x) => !!x).sort((a, b) => a.index - b.index)[0];
    if (m) out.push({ term: m[2].length > 2 ? m[2].replace(/^./, (c) => c.toUpperCase()) : m[2], meaning: e.meaning, at: m.index });
  }
  return out.sort((a, b) => a.at - b.at).slice(0, max).map(({ term, meaning }) => ({ term, meaning }));
}
