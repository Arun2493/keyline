import React, { useEffect, useState } from 'react';
import { tr } from '../lib/lang';
import { Platform, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { APP_NAME, SITE_URL } from '../config';
import { useStore } from '../store';
import { MARKER } from '../theme';
import type { Picture, Story } from '../types';
import { StoryArt } from './StoryArt';
import { Press, Txt } from './ui';

export const focus = (y = 0.4) => ({ left: '50%', top: `${Math.round(y * 100)}%` } as const);
/** Wikimedia asks every app to say who it is. */
const HELLO = { 'User-Agent': `${APP_NAME}/1.0 (+${SITE_URL}/support.html)` };
export const from = (uri: string) => (Platform.OS !== 'web' && /wikimedia\.org/.test(uri) ? { uri, headers: HELLO } : { uri });

/** The address to load now. When one fails, the next is tried, and after the last one there is a drawing. */
export function useAddress(list: (string | undefined)[]): [string | undefined, () => void] {
  const all = list.filter((x): x is string => !!x), key = all.join(' ');
  const [tried, setTried] = useState(0);
  useEffect(() => setTried(0), [key]);
  return [all[tried], () => setTried((n) => n + 1)];
}

/** Only the picture, for places that have their own words. When the photo cannot be loaded, there is a drawing. */
export function Photo({ story: s, width, height, small }: { story: Story; width: number; height: number; small?: boolean }) {
  const pictures = useStore((x) => x.settings.pictures), p = pictures ? s.picture : undefined;
  const [uri, failed] = useAddress([small ? p?.small ?? p?.url : p?.url, p?.back]);
  return uri ? <Image source={from(uri)} style={{ width, height }} contentFit="cover" contentPosition={focus(p?.focusY)} transition={160} onError={failed} accessibilityLabel="" />
    : <View style={{ width, height }}><StoryArt story={s} width={width} height={height} /></View>;
}

/** The same picture, small, for a row in a list. */
export function StoryThumb({ story: s, width = 92, height = 74, faded }: { story: Story; width?: number; height?: number; faded?: boolean }) {
  const pictures = useStore((x) => x.settings.pictures);
  const p = s.picture;
  const [uri, failed] = useAddress([p?.small ?? p?.url, p?.back]);
  if (!pictures) return null;
  return (
    <View style={{ width, height, borderRadius: 8, overflow: 'hidden', backgroundColor: MARKER[s.topic], opacity: faded ? 0.6 : 1 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={from(uri)} style={{ flex: 1 }} contentFit="cover" contentPosition={focus(p?.focusY)} transition={120} onError={failed} accessibilityLabel="" /> : <StoryArt story={s} width={width} height={height} />}
    </View>
  );
}

/** The picture of a story: a photo of what it is about with a line that says what it shows, or a drawing. */
export function StoryPicture({ story: s, width, height, side = 20, credits = true }: { story: Story; width: number; height: number; side?: number; credits?: boolean }) {
  const pictures = useStore((x) => x.settings.pictures);
  const p = pictures ? s.picture : undefined;
  const [uri, failed] = useAddress([p?.url, p?.back]);
  if (width < 10 || height < 10) return null;
  if (!p || !uri) return <StoryArt story={s} width={width} height={height} />;
  return <Framed picture={p} uri={uri} onError={failed} width={width} height={height} side={side} credits={credits} label={tr(p.caption ?? (s.place ? `Picture: ${s.place}` : 'Picture'))} />;
}

/** A photo with what it shows and where it comes from. */
export function Framed({ picture: p, uri, onError, width, height, side = 20, credits = true, label }: { picture: Picture; uri: string; onError: () => void; width: number; height: number; side?: number; credits?: boolean; label: string }) {
  const credit = [p.credit, p.license].filter(Boolean).join(', '), shade = Math.min(height, p.caption ? 84 : 52);
  return (
    <View style={{ width, height }}>
      <Image source={from(uri)} style={{ flex: 1 }} contentFit="cover" contentPosition={focus(p.focusY)} transition={180} onError={onError} accessibilityLabel={label} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Svg width={width} height={shade}>
          <Defs><LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={0} /><Stop offset="0.55" stopColor="#000000" stopOpacity={0.55} /><Stop offset="1" stopColor="#000000" stopOpacity={0.82} /></LinearGradient></Defs>
          <Rect width={width} height={shade} fill="url(#shade)" />
        </Svg>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: side, right: side, bottom: 7 }}>
        {p.caption && height > 110 ? <Txt size={13.5} lh={18} font="medium" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.25}>{p.caption}</Txt> : null}
        {credits && p.link ? <Press href={p.link} label={`Photo: ${credit}. Opens its page.`} hit={10} style={{ alignSelf: 'flex-start', maxWidth: '100%' }}><Credit>{credit}</Credit></Press> : <Credit>{credit}</Credit>}
      </View>
    </View>
  );
}
const Credit = ({ children }: { children: string }) => <Txt size={11.5} lh={15} color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ opacity: 0.85 }}>{children}</Txt>;
