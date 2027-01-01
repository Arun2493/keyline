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
};
const dark: typeof light = {
  bg: '#17181C', ink: '#F4F4F1', soft: '#ABACB1', line: '#30323A', surface: '#24262D', tick: '#4A4D57',
  pen: '#A3B6FF', field: '#1C2F9F', onField: '#FFFFFF', softField: '#C7D0FF', scrim: 'rgba(0,0,0,0.7)',
  view: '#17181C', onView: '#24262D', softView: '#ABACB1',
};
export type Palette = typeof light;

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
  const step = useStore((s) => s.settings.textSize);
  // A new language changes every text, so everything draws itself again.
  useStore((s) => s.tongue);
  const system = useColorScheme();
  const outer = useOuterTheme();
  const isDark = pick === 'system' ? (outer ?? system) === 'dark' : pick === 'dark';
  const k = TEXT_STEPS[step] ?? 1;
  // Phones can make all text larger too. `k` counts both, so cards know how much room their text needs.
  const phone = Math.min(useWindowDimensions().fontScale || 1, MAX_SCALE);
  return { c: isDark ? dark : light, dark: isDark, k: k * phone, sz: (n: number) => Math.round(n * k * 2) / 2 };
}
