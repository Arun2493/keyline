/** Words that even good readers meet rarely: what each one means, and how a newspaper would use it. One a day, in this order, and after the last one again from the start. */
const RAW = `
perspicacious|adjective|Quick to notice and understand what others miss.|A perspicacious reader saw the flaw in the report at once.
obfuscate|verb|To make something unclear on purpose.|The company tried to obfuscate the size of its losses.
intransigent|adjective|Refusing to change a position or to compromise.|Both sides stayed intransigent, and the talks collapsed.
ephemeral|adjective|Lasting only a very short time.|Fame on the internet is often ephemeral.
equivocate|verb|To speak in a vague way in order to avoid a clear answer.|Asked about the tax, the minister equivocated.
pernicious|adjective|Harmful in a slow way that is hard to notice.|Economists warned of the pernicious effects of rising debt.
sycophant|noun|A person who flatters the powerful to gain something.|The president was surrounded by sycophants who never disagreed.
recalcitrant|adjective|Stubbornly refusing to obey.|The party threatened its recalcitrant members with expulsion.
quixotic|adjective|Full of noble ideas that have no real chance.|His quixotic campaign won two percent of the vote.
mendacious|adjective|Not telling the truth; lying.|The court called the testimony mendacious.
inchoate|adjective|Just begun, and not yet fully formed.|The plan is still inchoate, with no budget and no date.
laconic|adjective|Using very few words.|His laconic reply was a single word: no.
truculent|adjective|Quick to argue or fight.|The envoy struck a truculent tone at the summit.
obsequious|adjective|Too eager to please or to obey.|The obsequious aide agreed with every remark.
sanguine|adjective|Cheerful and hopeful, even in a bad situation.|Investors remain sanguine despite the slowdown.
exacerbate|verb|To make a bad situation worse.|The drought exacerbated the food shortage.
vicissitude|noun|A change of fortune, often for the worse.|The family firm survived the vicissitudes of a century.
ameliorate|verb|To make something bad better.|New wells will ameliorate the water crisis.
capricious|adjective|Changing suddenly and without a good reason.|Farmers depend on a capricious climate.
circumspect|adjective|Careful to think of every risk before acting.|The bank was circumspect about the new currency.
ostensible|adjective|Seeming or claimed to be true, but perhaps not.|The ostensible reason for his visit was trade.
ubiquitous|adjective|Seeming to be everywhere at once.|Cameras have become ubiquitous in large cities.
deleterious|adjective|Causing harm or damage.|The study looked at the deleterious effects of noise.
magnanimous|adjective|Generous and forgiving, above all to a rival.|She was magnanimous in victory and praised her opponent.
nefarious|adjective|Wicked, and usually criminal.|The network was used for nefarious purposes.
opprobrium|noun|Harsh public criticism and shame.|The verdict brought opprobrium from around the world.
parsimonious|adjective|Extremely unwilling to spend money.|A parsimonious council left the roads unrepaired.
pragmatic|adjective|Guided by what works and not by ideas alone.|The two rivals reached a pragmatic deal on water.
querulous|adjective|Complaining in a weak, annoyed way.|The chairman answered in a querulous voice.
redoubtable|adjective|Strong and impressive, and worthy of respect or fear.|The champion faces a redoubtable opponent.
salient|adjective|Most noticeable or important.|The report sums up the salient facts on one page.
soporific|adjective|Making people sleepy.|The debate was so soporific that two members dozed off.
spurious|adjective|False, although it looks real.|The claim rests on spurious statistics.
tenuous|adjective|Very weak or thin.|The ceasefire is tenuous, and both armies are on alert.
trenchant|adjective|Sharp, clear and strong, as in criticism.|The author published a trenchant attack on the reform.
unconscionable|adjective|So wrong or unfair that it shocks.|The judge called the price increase unconscionable.
vociferous|adjective|Loud and forceful in giving an opinion.|The dam has vociferous critics in the valley.
zealot|noun|A person with extreme and uncompromising beliefs.|Moderates fear that zealots will take over the movement.
acrimonious|adjective|Full of anger and bitterness.|The merger ended in an acrimonious court case.
bellicose|adjective|Eager to start a fight or a war.|Neighbours were alarmed by the general's bellicose speech.
cogent|adjective|Clear, logical and convincing.|She made a cogent case for a later school start.
diatribe|noun|A long and bitter attack in words.|The interview turned into a diatribe against the press.
ebullient|adjective|Full of energy and cheer.|An ebullient crowd greeted the winning team.
facetious|adjective|Joking at a moment that calls for seriousness.|The remark was facetious, but nobody laughed.
garrulous|adjective|Talking too much, mostly about small things.|The garrulous guide never stopped for breath.
harbinger|noun|A sign of what is coming.|Falling orders are often a harbinger of recession.
iconoclast|noun|A person who attacks beliefs that others hold dear.|The architect was an iconoclast who hated symmetry.
juxtapose|verb|To place two things side by side to show a contrast.|The exhibition juxtaposes old maps with satellite images.
kowtow|verb|To obey somebody powerful in a humble way.|The mayor refused to kowtow to the developers.
lugubrious|adjective|Looking or sounding sad and gloomy.|A lugubrious silence followed the final whistle.
munificent|adjective|Very generous with money.|A munificent gift saved the library.
nadir|noun|The lowest point of something.|Relations between the two states reached their nadir.
obdurate|adjective|Stubborn, and not moved by pity or reason.|The regime stayed obdurate in the face of protests.
paucity|noun|A lack of something; too little of it.|Doctors complained about a paucity of data.
quiescent|adjective|Quiet and not active.|The volcano had been quiescent for two hundred years.
rancour|noun|Deep and lasting bitterness.|The brothers divided the company without rancour.
sagacious|adjective|Wise, with good judgement.|He was a sagacious adviser to three presidents.
taciturn|adjective|Saying little by nature.|The taciturn striker lets his goals speak.
umbrage|noun|Offence that is taken at a remark.|The embassy took umbrage at the cartoon.
venal|adjective|Ready to do wrong for money; corrupt.|Venal officials sold the permits.
wanton|adjective|Cruel or destructive without any reason.|The museum condemned the wanton destruction of the statues.
abrogate|verb|To end a law or an agreement officially.|Parliament voted to abrogate the treaty.
beleaguered|adjective|Under heavy pressure or attack.|The beleaguered prime minister refused to resign.
castigate|verb|To criticise somebody severely.|The auditors castigated the ministry for waste.
deference|noun|Polite respect for another person's wishes or judgement.|In deference to the family, no names were published.
egregious|adjective|Bad in a way that stands out.|It was the most egregious error of the trial.
fastidious|adjective|Caring a great deal about every small detail.|The curator is fastidious about light and dust.
gregarious|adjective|Fond of being with other people.|Elephants are gregarious animals.
hegemony|noun|The leading power of one state or group over others.|The alliance was formed to resist the hegemony of its neighbour.
impecunious|adjective|Having little or no money.|The prize supports impecunious young composers.
jingoism|noun|Loud and aggressive pride in one's own country.|The paper was accused of jingoism during the war.
lampoon|verb|To make fun of somebody in public, often in writing.|The magazine lampooned the bishop and the king alike.
malfeasance|noun|Wrongdoing by a person in an official position.|The governor was cleared of malfeasance.
nascent|adjective|Just coming into being.|The nascent space industry needs engineers.
officious|adjective|Too ready to give orders or unwanted help.|An officious guard sent the visitors back.
placate|verb|To calm an angry person by giving in a little.|The cut in fuel tax failed to placate the drivers.
quagmire|noun|A difficult situation that is hard to get out of.|Critics warned that the mission would become a quagmire.
repudiate|verb|To reject something firmly, or to refuse to accept it.|The party repudiated the remarks of its candidate.
surreptitious|adjective|Done secretly, so that nobody notices.|A surreptitious recording reached the press.
tantamount|adjective|Having the same effect as something else.|The judges said that the fee was tantamount to a tax.
untenable|adjective|Impossible to defend or to keep up.|After the vote, her position was untenable.
vindicate|verb|To show that somebody was right or not guilty.|New evidence vindicated the engineer.
abstruse|adjective|Hard to understand because it is deep or complicated.|The lecture turned an abstruse theory into a story.
bombastic|adjective|Using big words that say little.|Voters grew tired of bombastic promises.
conflagration|noun|A large and destructive fire, or a great conflict.|Mediators fear a wider conflagration in the region.
desultory|adjective|Without a plan or much interest.|The talks went on in a desultory way until midnight.
enervate|verb|To drain somebody of energy or strength.|The long heatwave enervated the whole city.
fortuitous|adjective|Happening by chance, often a lucky one.|The discovery was fortuitous: a farmer hit the wall with his plough.
gainsay|verb|To deny something or to speak against it.|Nobody can gainsay her record in office.
hubris|noun|Too much pride, which leads to a fall.|The collapse of the bank became a lesson in hubris.
ignominious|adjective|Bringing shame and disgrace in public.|The army made an ignominious retreat.
largesse|noun|Generous giving, mostly of money.|The festival lives on the largesse of one family.
meretricious|adjective|Attractive on the surface, but without real worth.|He dismissed the tower as meretricious.
nebulous|adjective|Vague and without clear limits.|The law uses a nebulous definition of danger.
obviate|verb|To remove a need or a difficulty.|The new bridge obviates the need for a ferry.
palliative|adjective|Easing the pain of a problem without curing its cause.|The loan is a palliative measure and no solution.
propitious|adjective|Giving a good chance of success.|The calm sea offered propitious conditions for the crossing.
rapacious|adjective|Wanting more money or goods than is fair.|The village stood up to a rapacious landlord.
sedulous|adjective|Working with steady care and effort.|Years of sedulous research led to the vaccine.
temerity|noun|Boldness that others find rude or foolish.|A junior clerk had the temerity to correct the director.
unequivocal|adjective|Completely clear, and leaving no doubt.|The answer from the court was unequivocal.
vacillate|verb|To keep changing one's mind.|The government vacillated while prices rose.
apocryphal|adjective|Well known, but probably not true.|The story of the apple is almost certainly apocryphal.
bifurcate|verb|To split into two branches.|The river bifurcates a mile above the town.
chicanery|noun|Clever tricks that are meant to deceive.|The election was won by chicanery.
dilatory|adjective|Slow on purpose, in order to gain time.|The lawyers used every dilatory tactic.
esoteric|adjective|Understood by only a few people with special knowledge.|The book makes an esoteric subject clear.
fulminate|verb|To protest loudly and angrily.|Columnists fulminated against the new parking rules.
iniquitous|adjective|Very unfair or wicked.|Campaigners called it an iniquitous tax on the poor.
loquacious|adjective|Fond of talking.|The loquacious taxi driver knew every scandal in town.
moribund|adjective|Close to its end, and without life or energy.|The port revived a moribund economy.
nonplussed|adjective|So surprised that one does not know what to do.|The question left the spokesman nonplussed.
ossify|verb|To become stiff and unable to change.|Without young members, the club will ossify.
penury|noun|Extreme poverty.|The painter died in penury, and his works now sell for millions.
quandary|noun|A state of not knowing which of two things to do.|The verdict puts the minister in a quandary.
reticent|adjective|Unwilling to say what one thinks or knows.|Witnesses were reticent about the night of the fire.
specious|adjective|Sounding right, but really wrong.|It was a specious argument that fooled many.
turpitude|noun|Very immoral behaviour.|He lost his licence for moral turpitude.
usurp|verb|To take power or a position without the right to it.|The generals usurped the powers of parliament.
verisimilitude|noun|The quality of seeming true or real.|Real letters give the novel its verisimilitude.
winnow|verb|To sort out the good from a large number.|The jury winnowed three hundred designs down to five.
abnegation|noun|Giving up something that one wants; self-denial.|His life was one of work and abnegation.
bulwark|noun|A strong defence against danger.|A free press is a bulwark against corruption.
contumacious|adjective|Openly refusing to obey a court or an authority.|The contumacious witness was fined.
denouement|noun|The last part of a story, in which everything becomes clear.|The long trial had a surprising denouement.
fractious|adjective|Easily upset and hard to control.|She leads a fractious coalition of five parties.
immutable|adjective|Unable to be changed.|Borders seemed immutable until that year.
machination|noun|A secret and clever plan to gain power.|The series follows the machinations at a royal court.
pusillanimous|adjective|Showing a lack of courage.|The opposition mocked the pusillanimous response.
sophistry|noun|Clever arguments that are false.|The judge had no patience with sophistry.
vituperative|adjective|Full of cruel and angry words.|The debate ended in vituperative personal attacks.
`;
export interface HardWord { term: string; kind: string; meaning: string; use: string }
export const WORDLIST: HardWord[] = RAW.trim().split('\n').map((l) => { const [term, kind, meaning, use] = l.split('|'); return { term, kind, meaning, use }; });
/** The word for a date such as "2027-01-02". Everybody in the world gets the same one on the same date. */
export const wordFor = (day: string): HardWord => WORDLIST[(((Math.floor(Date.parse(`${day}T12:00:00Z`) / 864e5) - 20820) % WORDLIST.length) + WORDLIST.length) % WORDLIST.length];
