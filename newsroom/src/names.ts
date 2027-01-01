/** Papers as their readers know them. Lists of feeds have the owner instead ("Groupe Le Monde"), or only the address of the site. */
const NAMES: Record<string, string> = Object.assign(Object.create(null), {
  'Business Recorder Group': 'Business Recorder', 'Australian Broadcasting Corporation': 'ABC News Australia', 'Caribbean Broadcasting Corporation': 'CBC Barbados', 'Al-Masry Al-Youm': 'Egypt Independent',
  'RTE News': 'RTÉ News', 'IRNA English': 'IRNA', 'OnlineKhabar English News': 'Onlinekhabar', 'News in English': 'NewsinEnglish.no', 'SoraNews24 —Japan News—': 'SoraNews24', 'Kachin News Group (KNG)': 'Kachin News Group',
  'DailyGuide Network': 'Daily Guide', 'Adomonline.com': 'Adom Online', 'Algemeiner.com': 'The Algemeiner', 'Autosport.com': 'Autosport', 'Awate.com': 'Awate', 'Ebuzztt.com': 'E-Buzz TT', 'AfricaBusiness.com': 'Africa Business',
  'Meskerem.net': 'Meskerem', 'VIBE.com': 'VIBE', 'aimnews.org': 'AIM News', 'amabhungane.org': 'amaBhungane', 'caribbeannews.net': 'Caribbean News', 'commission.europa.eu': 'European Commission',
  'manchestereveningnews.co.uk': 'Manchester Evening News', 'spectator.sme.sk': 'The Slovak Spectator', 'techbuzzireland.com': 'Techbuzz Ireland', 'theindependent.sg': 'The Independent Singapore', 'WINNFM 98.9': 'WINN FM', mint: 'Mint',
  darkreading: 'Dark Reading', 'from Kiplinger': 'Kiplinger', 'i (newspaper)': 'The i Paper', kigalitimes: 'Kigali Times', 'MACAU DAILY TIMES 澳門每日時報': 'Macau Daily Times', 'Associated Press of Pakistan (APP)': 'APP', FINCHANNEL: 'The Financial',
});
const HOSTS: Record<string, string> = Object.assign(Object.create(null), {
  'lemonde.fr': 'Le Monde', 'nouvelobs.com': 'Le Nouvel Obs', 'smh.com.au': 'The Sydney Morning Herald', 'theage.com.au': 'The Age', 'brisbanetimes.com.au': 'Brisbane Times', 'watoday.com.au': 'WAtoday', 'courrierinternational.com': 'Courrier international', 'telerama.fr': 'Télérama', 'huffingtonpost.fr': 'Le HuffPost', 'pitchfork.com': 'Pitchfork', 'n1info.ba': 'N1 Bosnia', 'n1info.rs': 'N1 Serbia', 'n1info.hr': 'N1 Croatia', 'independent.co.uk': 'The Independent', 'independent.ie': 'Irish Independent', 'independent.com.mt': 'The Malta Independent',
});
const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** The name under a story. One owner can have several papers, so the address decides first. */
export const paperName = (outlet: string, url: string) => (/^(Groupe Le Monde|Nine Publishing|News|N1|independent)$/.test(outlet) ? HOSTS[hostOf(url)] : undefined) ?? NAMES[outlet] ?? outlet;
