/**
 * Who owns or pays for an outlet. Shown so that readers can weigh what they read. Left out when we are not sure.
 * The list follows what is publicly known, such as the State Media Monitor of the Media and Journalism Research Center.
 */
export type Owner = 'state' | 'government' | 'public' | 'nonprofit' | 'private';
/** `land` is the country of the owner. Some papers write for another country than the one that pays for them. */
export interface Ownership { kind: Owner; land?: string }

/** By address, because one outlet has many names: "Anadolu", "TRT World / Anadolu", "Anadolu Agency". */
const SITES: [Owner, string][] = [
  ['state', `
CN cgtn.com chinadaily.com.cn chinadailyhk.com chinanews.com.cn ecns.cn globaltimes.cn people.com.cn people.cn xinhuanet.com news.cn cctv.com cri.cn sixthtone.com thepaper.cn|CU granma.cu plenglish.com prensa-latina.cu acn.cu cubadebate.cu
TR aa.com.tr trtworld.com trt.net.tr|IR irna.ir shana.ir presstv.ir presstv.com iranpress.com mehrnews.com tehrantimes.com|RU rt.com russiatoday.ru tass.com tass.ru ria.ru sputnikglobe.com sputniknews.com rg.ru|BY belta.by sb.by
SA spa.gov.sa|AE wam.ae|KW kuna.net.kw|BH bna.bh|QA qna.org.qa|OM omannews.gov.om omanobserver.om|YE sabanew.net|SY sana.sy|IQ ina.iq|JO petra.gov.jo|LB nna-leb.gov.lb|PS wafa.ps|EG ahram.org.eg mena.org.eg sis.gov.eg|LY lana.gov.ly
AF bakhtarnews.af|PK app.com.pk radio.gov.pk|BD bssnews.net|LK dailynews.lk sundayobserver.lk news.lk|NP risingnepaldaily.com|BT bbs.bt kuenselonline.com|MV psmnews.mv|MM gnlm.com.mm|VN vietnamnews.vn vietnamplus.vn nhandan.vn baochinhphu.vn vov.vn vtv.vn
LA vientianetimes.org.la kpl.gov.la|KH akp.gov.kh|MY bernama.com rtm.gov.my|ID antaranews.com|PH pna.gov.ph ptvnews.ph|SG channelnewsasia.com|TL tatoli.tl|HK rthk.hk|KP kcna.kp|MN montsame.mn
KZ inform.kz qazinform.com|UZ uza.uz|KG kabar.kg|TJ khovar.tj|AZ azertag.az|AM armenpress.am|SB sibconline.com.sb|VU vbtc.vu|NU tvniue.com|FJ fbcnews.com.fj
DZ aps.dz|MA mapnews.ma|TN tap.info.tn|SD suna-sd.net|ET ena.et|ER shabait.com|KE kbc.co.ke kenyanews.go.ke|UG newvision.co.ug|TZ dailynews.co.tz habarileo.co.tz|MZ aimnews.org|AO angop.ao jornaldeangola.ao|CV inforpress.cv|CD acpcongo.com
GH gna.org.gh graphic.com.gh ghanaiantimes.com.gh gbcghanaonline.com|NG nannews.ng von.gov.ng|SN aps.sn|CI aip.ci fratmat.info|CM cameroon-tribune.cm crtv.cm|ZM daily-mail.co.zm times.co.zm znbc.co.zm|ZW herald.co.zw chronicle.co.zw|NA neweralive.na|BW dailynews.gov.bw|SC nation.sc seychellesnewsagency.com
PE andina.pe|BR agenciabrasil.ebc.com.br|BO abi.bo|VE telesurenglish.net telesurtv.net avn.info.ve|NI el19digital.com|SV diarioelsalvador.com|BB cbc.bb|GY guyanachronicle.com|JM jis.gov.jm|BS znsbahamas.com|TT ttt.live
AL ata.gov.al|BA fena.ba|HR hina.hr|SI sta.si|BG bta.bg|RO agerpres.ro|UA ukrinform.net|GR amna.gr|PL pap.pl|ES efe.com|VA vaticannews.va`],
  ['government', 'QA aljazeera.com aljazeera.net|KR yna.co.kr arirang.com|SG straitstimes.com businesstimes.com.sg|TW focustaiwan.tw rti.org.tw|US voanews.com rferl.org rfa.org svoboda.org sibreal.org glasamerike.net nasa.gov federalreserve.gov|PL belsat.eu'],
  ['public', `
GB bbc.com bbc.co.uk bbci.co.uk|US npr.org pbs.org opb.org|CA cbc.ca|AU abc.net.au sbs.com.au|NZ rnz.co.nz|IE rte.ie|FR france24.com rfi.fr francetvinfo.fr radiofrance.fr|DE dw.com tagesschau.de deutschlandfunk.de zdf.de|AT orf.at|CH swissinfo.ch srf.ch rts.ch
IT rainews.it|ES rtve.es|PT rtp.pt|BE vrt.be sporza.be rtbf.be|NL nos.nl omroepbrabant.nl omroepflevoland.nl nhnieuws.nl rtvnoord.nl|DK dr.dk|NO nrk.no|SE svt.se sverigesradio.se|FI yle.fi|IS ruv.is|EE err.ee|LV lsm.lv|LT lrt.lt|CZ radio.cz ceskatelevize.cz|SK stvr.sk
SI rtvslo.si|HR hrt.hr|RS rts.rs|ME rtcg.me|GR ertnews.gr|MD moldova1.md|UA suspilne.media|TH thaipbsworld.com|KR kbs.co.kr|JP nhk.or.jp|ZA sabcnews.com`],
];
const BY_SITE = new Map<string, Ownership>();
for (const [kind, list] of SITES) for (const part of list.trim().split(/[|\n]/)) { const [land, ...sites] = part.trim().split(' '); for (const s of sites) BY_SITE.set(s, { kind, land }); }

/** For those whose address says nothing, and for a name without an address. */
const NAMES: Record<Owner, string> = {
  state: 'Xinhua|China Daily|CGTN|Global Times|Viet Nam News|Ghanaian Times|Anadolu|TRT World|TRT World / Anadolu|Antara News|Ahram Online|CNA|Prensa Latina|TASS',
  government: 'Al Jazeera|Yonhap|The Straits Times|The Business Times|NASA|UN News|WHO|Radio Free Europe/Radio Liberty',
  public: 'BBC News|BBC Sport|NPR|PBS News|CBC News|DW|ABC News Australia|RNZ|RTE News|RTÉ News|NHK World|SBS News|OPB|France 24|RFI',
  nonprofit: 'Associated Press|VERA Files|The Conversation|Global Voices|KFF Health News|AAP|CSIS|Stimson Center|The Nature Conservancy|Mongabay|Balkan Insight|The Philadelphia Inquirer|Council on Foreign Relations|Rest of World|Smithsonian|ProPublica',
  private: 'The Guardian|CBS News|Fox News|CNN|Reuters|Bloomberg Government|The Times of Israel|The Hindu|The Indian Express|Dawn|The Express Tribune|South China Morning Post|CNBC|TechCrunch|ABC7|FOX 13 Seattle|Deccan Herald|Politico Europe|The Economist|National Review|The Free Press|Daily Maverick|Premium Times|Nation|Rappler|Bangkok Post|The Daily Star|The Japan Times|The Korea Herald|Korea JoongAng Daily|Onmanorama|bdnews24|The Brussels Times|Philippine Daily Inquirer|The Philippine Star|ABS-CBN News|Los Angeles Times|Ars Technica|STAT|The Kyiv Independent|The Sunday Times|The Edge Malaysia|UPI|CTV News|Global News|TimesLIVE|Hürriyet Daily News|Axios|Newsweek|National Geographic|The Star|The Korea Times|IBTimes UK|Buenos Aires Times|La Tercera|Business Recorder|Kuwait Times|The Financial Express|Ynet News|MercoPress',
};
const BY_NAME = new Map<string, Ownership>();
for (const [kind, v] of Object.entries(NAMES)) for (const n of v.split('|')) BY_NAME.set(n, { kind: kind as Owner });

const hostOf = (url: string) => /^https?:\/\/(?:[^/@]*@)?([^/:?#]+)/i.exec(url)?.[1].toLowerCase() ?? '';
export function ownerOf(outlet: string, url?: string): Ownership | undefined {
  // "news.cgtn.com" belongs to "cgtn.com".
  for (let host = url ? hostOf(url) : ''; host.includes('.'); host = host.slice(host.indexOf('.') + 1)) { const x = BY_SITE.get(host); if (x) return x; }
  return BY_NAME.get(outlet);
}
export const OWNER_LABEL: Record<Owner, string> = {
  state: 'state-owned',
  government: 'government-funded',
  public: 'public broadcaster',
  nonprofit: 'non-profit',
  private: 'privately owned',
};
/** What a reader should know in any case: a government stands behind the paper. */
export const byState = (o?: Ownership) => o?.kind === 'state' || o?.kind === 'government';
