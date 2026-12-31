import geo from '../data/geo.json';
import gazetteer from '../data/gazetteer.json';
import type { Region } from '../types';

type Country = { name: string; region: Region; lat: number; lng: number; id: string; at?: number[] };
export const COUNTRIES = geo.countries as unknown as Record<string, Country>;
export const REGIONS: { key: Region; name: string }[] = [
  { key: 'africa', name: 'Africa' },
  { key: 'asia', name: 'Asia' },
  { key: 'middle-east', name: 'Middle East' },
  { key: 'europe', name: 'Europe' },
  { key: 'north-america', name: 'North America' },
  { key: 'south-america', name: 'South America' },
  { key: 'oceania', name: 'Australia and the Pacific' },
];
export const regionName = (r: Region) => REGIONS.find((x) => x.key === r)?.name ?? '';
/** "the United States", for the middle of a sentence. */
export const inCountry = (iso: string) => { const n = countryName(iso); return /^(United|Netherlands|Philippines|Maldives|Bahamas|Gambia|UAE|UK|US|Dominican|Central African|Comoros|Seychelles|DR Congo|Vatican)|( Islands| Republic| Territories)$/.test(n) ? `the ${n}` : n; };
export const countryName = (iso: string) => (iso === 'UN' ? 'United Nations' : COUNTRIES[iso]?.name ?? iso);
export const regionOf = (iso: string): Region | undefined => COUNTRIES[iso]?.region;
export const regionsOf = (isos: string[]): Region[] => [...new Set(isos.map(regionOf).filter(Boolean) as Region[])];

const WORDS = gazetteer as Record<string, string>;
/** Countries a text talks about, most mentioned first. */
export function placesIn(title: string, body = ''): string[] {
  const score = new Map<string, number>();
  const scan = (s: string, weight: number) => {
    const w = s.toLowerCase().replace(/['’]s\b/g, '').match(/[\p{L}.'-]+/gu) ?? [];
    for (let i = 0; i < w.length; i++) {
      for (const n of [3, 2, 1]) {
        const key = w.slice(i, i + n).join(' ').replace(/[.,'-]+$/, (m) => (/^[a-z]\.[a-z]\.?$/.test(w[i]) ? m : ''));
        const iso = WORDS[key];
        if (iso) {
          score.set(iso, (score.get(iso) ?? 0) + weight / (1 + i / 30));
          i += n - 1;
          break;
        }
      }
    }
  };
  scan(title, 3);
  scan(body, 1);
  return [...score].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 4);
}
