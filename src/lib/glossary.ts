import type { Word } from '../types';

/** Hard news words in one easy sentence each. Everyday words such as "vaccine" or "drone" are not here. The first word is the name shown; the rest also match. */
const RAW = `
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
détente = A time when tension between rivals eases.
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
El Niño = A warm phase in the Pacific that shifts weather around the world.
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
