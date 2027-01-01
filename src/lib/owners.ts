/** Who pays for an outlet. Shown so readers can weigh what they read. Left out when we are not sure. */
export type Owner = 'public' | 'government' | 'nonprofit' | 'private';
const TABLE: Record<Owner, string> = {
  public: 'BBC News|BBC Sport|NPR|PBS News|CBC News|DW|ABC News Australia|RNZ|RTE News|RTÉ News|NHK World|SBS News|OPB',
  government: 'Al Jazeera|France 24|CNA|Yonhap|Xinhua|China Daily|CGTN|Viet Nam News|Ghanaian Times|Anadolu|TRT World|Antara News|Ahram Online|NASA|UN News|WHO',
  nonprofit: 'Associated Press|VERA Files|The Conversation|Global Voices|KFF Health News|AAP|CSIS|Stimson Center|The Nature Conservancy|Mongabay|Balkan Insight|The Philadelphia Inquirer|Council on Foreign Relations|Rest of World|Smithsonian',
  private: 'The Guardian|CBS News|Fox News|CNN|Reuters|Bloomberg Government|The Times of Israel|The Hindu|The Indian Express|Dawn|The Express Tribune|South China Morning Post|CNBC|TechCrunch|ABC7|FOX 13 Seattle|Deccan Herald|Khaleej Times|Saudi Gazette|Arab News|The National|Gulf News|Politico Europe|The Economist|National Review|The Free Press|Al-Monitor|Daily Maverick|Premium Times|Nation|Rappler|Bangkok Post|The Daily Star|The Japan Times|The Korea Herald|Korea JoongAng Daily|Onmanorama|bdnews24|The Brussels Times|Philippine Daily Inquirer|The Philippine Star|ABS-CBN News|Los Angeles Times|Ars Technica|STAT|The Kyiv Independent|Middle East Eye|The Sunday Times|The Edge Malaysia|UPI|CTV News|Global News|TimesLIVE|Hürriyet Daily News|Axios|Newsweek|National Geographic|Fiji Sun|The Star|The Korea Times|IBTimes UK|Buenos Aires Times|La Tercera|Business Recorder|Kuwait Times|The Financial Express|Ynet News|MercoPress',
};
const BY_NAME = new Map<string, Owner>();
for (const [k, v] of Object.entries(TABLE)) for (const n of v.split('|')) BY_NAME.set(n, k as Owner);
export const ownerOf = (outlet: string) => BY_NAME.get(outlet);
export const OWNER_LABEL: Record<Owner, string> = {
  public: 'public broadcaster',
  government: 'government-funded',
  nonprofit: 'non-profit',
  private: 'privately owned',
};
