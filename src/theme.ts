import { useEffect, useState } from 'react';
import { Platform, useColorScheme, useWindowDimensions } from 'react-native';
import { useStore } from './store';
import type { Region, Topic } from './types';

/** Highlighter colours. Black text sits on all of them. */
export const MARKER: Record<Topic, string> = {
  world: '#FFE84D', politics: '#A9C6FF', business: '#FFC46B', tech: '#8BE6FF', science: '#CFC3FF',
  health: '#FFB5D5', climate: '#B6F07A', sport: '#FFAF9B', culture: '#F0B6FF',
  entertainment: '#86F2C6', lifestyle: '#EBD59B',
};

/** The good news has a colour that no topic has. */
export const GOOD = '#FFD9B8';

/** Every part of the world has its own colour as well. */
export const REGION_COLOR: Record<Region, string> = { africa: MARKER.business, asia: MARKER.sport, 'middle-east': MARKER.science, europe: MARKER.tech, 'north-america': MARKER.climate, 'south-america': MARKER.entertainment, oceania: MARKER.health };

/** White paper, black ink, highlighters, and a blue pen for notes. */
const light = {
  bg: '#FFFFFF', ink: '#000000', soft: '#595959', line: '#E2E2E2', surface: '#F1F1F1', tick: '#CFCFCF',
  pen: '#1B3BD6', field: '#1B3BD6', onField: '#FFFFFF', softField: '#D5DCFF', scrim: 'rgba(0,0,0,0.55)',
  /** The page of the editorials and what lies on it. */
  view: '#DFE8FF', onView: '#FFFFFF', softView: '#454C61',
  /** The line around every card and page. */
  edge: '#1B3BD6',
};
const dark: typeof light = {
  bg: '#17181C', ink: '#F4F4F1', soft: '#ABACB1', line: '#30323A', surface: '#24262D', tick: '#4A4D57',
  pen: '#A3B6FF', field: '#1C2F9F', onField: '#FFFFFF', softField: '#C7D0FF', scrim: 'rgba(0,0,0,0.7)',
  view: '#17181C', onView: '#24262D', softView: '#ABACB1', edge: '#F0353B',
};
export type Palette = typeof light;

/** A theme is a tint of the paper, a pen and a line around the cards, each by day and by night. The markers stay, because they say what a story is about. */
const tint = (day: [bg: string, surface: string, line: string, tick: string, soft: string, pen: string], night: [bg: string, surface: string, line: string, tick: string, soft: string, pen: string, edge: string]): [Palette, Palette] => [
  { ...light, bg: day[0], surface: day[1], line: day[2], tick: day[3], soft: day[4], pen: day[5], field: day[5], edge: day[5], view: day[1], onView: '#FFFFFF', softView: day[4] },
  { ...dark, bg: night[0], surface: night[1], line: night[2], tick: night[3], soft: night[4], pen: night[5], edge: night[6], field: night[1], view: night[0], onView: night[1], softView: night[4] },
];
export const LOOKS = {
  classic: [light, dark],
  ocean: tint(['#E6F6FB', '#CBE9F3', '#B4D9E6', '#9CC6D6', '#3F5560', '#005F82'], ['#0A1F2D', '#13324A', '#1E4259', '#3D667F', '#A9C3D1', '#72D5F5', '#12B3E3']),
  forest: tint(['#ECF7E6', '#D5EBCB', '#BEDBB2', '#A6C79A', '#46573F', '#1B6A2C'], ['#0E2116', '#1A3626', '#264834', '#47705A', '#AFC8B8', '#8BE39A', '#37C25B']),
  sunset: tint(['#FFEFE2', '#FFDABD', '#F3C6A4', '#DFAD89', '#66493A', '#A83600'], ['#2B1411', '#45231C', '#5B3128', '#85564A', '#D9B8AE', '#FFB28C', '#FF6A33']),
  berry: tint(['#FFEBF5', '#FBD2E6', '#EFBBD5', '#DCA0BF', '#654657', '#A0125E'], ['#28101F', '#431C34', '#592846', '#875070', '#DBB4CB', '#FF9FD2', '#F2459B']),
  lavender: tint(['#F2ECFF', '#DFD3FC', '#CDBFF0', '#B5A4E0', '#52496B', '#5727C2'], ['#1A1333', '#2C2251', '#3B2F69', '#63549A', '#C0B6DE', '#C7B3FF', '#9367FF']),
  sand: tint(['#FBF3DD', '#F0E2BC', '#E0D0A5', '#CBB888', '#5E5236', '#7B4B00'], ['#221C10', '#39301D', '#4B402A', '#776848', '#CFC2A3', '#F2C973', '#DDA63A']),
  mint: tint(['#E2FAF2', '#C2F0E1', '#A9DDCC', '#8FCAB7', '#3C5850', '#006652'], ['#08221D', '#113A32', '#1B4B41', '#3B7467', '#A8CBC1', '#6BE8C8', '#14C79F']),
  cherry: tint(['#FFEBEB', '#FFD1D1', '#F3BABA', '#DF9E9E', '#664646', '#AD0F1C'], ['#2A0F12', '#461A1F', '#5C262C', '#8A4C53', '#DDB6B9', '#FF9FA6', '#FF4453']),
} satisfies Record<string, [Palette, Palette]>;
export type LookName = keyof typeof LOOKS;
export const LOOK_NAME: Record<LookName, string> = { classic: 'Classic', ocean: 'Ocean', forest: 'Forest', sunset: 'Sunset', berry: 'Berry', lavender: 'Lavender', sand: 'Sand', mint: 'Mint', cherry: 'Cherry' };

export const F = {
  regular: 'SchibstedGrotesk_400Regular', medium: 'SchibstedGrotesk_500Medium', semi: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold', extra: 'SchibstedGrotesk_800ExtraBold',
  serif: 'Newsreader_400Regular', serifMedium: 'Newsreader_500Medium',
};
/** The same strengths for letters that these typefaces do not have. */
export const WEIGHT: Record<keyof typeof F, '400' | '500' | '600' | '700' | '800'> = { regular: '400', medium: '500', semi: '600', bold: '700', extra: '800', serif: '400', serifMedium: '500' };
export const TEXT_STEPS = [0.92, 1, 1.12, 1.26];
/** Text follows the phone's own text size up to this much. */
export const MAX_SCALE = 1.25;

/** On the web the page around the app can ask for light or dark too. */
function useOuterTheme(): 'light' | 'dark' | undefined {
  const read = (): 'light' | 'dark' | undefined => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const t = document.documentElement.dataset.theme;
    return t === 'dark' || t === 'light' ? t : undefined;
  };
  const [t, set] = useState<'light' | 'dark' | undefined>(read);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const o = new MutationObserver(() => set(read()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  return t;
}

export function useTheme() {
  const pick = useStore((s) => s.settings.theme);
  const look = useStore((s) => s.settings.look);
  const step = useStore((s) => s.settings.textSize);
  // A new language changes every text, so everything draws itself again.
  useStore((s) => s.tongue);
  const system = useColorScheme();
  const outer = useOuterTheme();
  const isDark = pick === 'system' ? (outer ?? system) === 'dark' : pick === 'dark';
  const k = TEXT_STEPS[step] ?? 1;
  // Phones can make all text larger too. `k` counts both, so cards know how much room their text needs.
  const phone = Math.min(useWindowDimensions().fontScale || 1, MAX_SCALE);
  return { c: (LOOKS[look ?? 'classic'] ?? LOOKS.classic)[isDark ? 1 : 0], dark: isDark, k: k * phone, sz: (n: number) => Math.round(n * k * 2) / 2 };
}
