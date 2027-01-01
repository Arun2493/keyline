import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { countryName, placesIn, regionOf } from '../lib/geo';
import { DRAWINGS, matchScene } from '../lib/scenes';
import { useStore } from '../store';
import { MARKER } from '../theme';
import type { Opinion, Scene } from '../types';
import { PlaceMap } from './DotMap';
import { Drawing } from './StoryArt';
import { focus, from, useAddress } from './StoryPicture';
import { Txt } from './ui';

/** What stands on top of a view without a photo: a drawing of its subject, or else the part of the world that it speaks of. */
export function coverOf(o: Pick<Opinion, 'scene' | 'headline' | 'summary' | 'kind'>): { scene: Scene } | { lands: string[] } {
  // Newsrooms with a writer name the drawing themselves. A globe fits everything, so it says nothing.
  if (o.scene && o.scene !== 'world' && DRAWINGS[o.scene]) return { scene: o.scene };
  const scene = matchScene(o.headline, o.summary);
  if (scene) return { scene };
  const title = placesIn(o.headline).filter((iso) => regionOf(iso)), lands = (title.length ? title : placesIn(o.headline, o.summary).filter((iso) => regionOf(iso))).slice(0, 2);
  return lands.length ? { lands } : { scene: o.kind === 'Magazine' ? 'book' : 'talks' };
}

export function ViewArt({ item, width, height, field, chalk }: { item: Opinion; width: number; height: number; field: string; /** White on a dark field. */ chalk?: boolean }) {
  const x = coverOf(item);
  if ('scene' in x) return <Drawing art={x.scene} marker={field} width={width} height={height} chalk={chalk} />;
  const ink = chalk ? '#FFE84D' : '#000000';
  return (
    <View style={{ width, height, backgroundColor: field, overflow: 'hidden' }}>
      {width > 9 && height > 9 ? <PlaceMap lit={x.lands} width={width} height={height} ink={ink} dim={chalk ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.3)'} far={chalk ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'} /> : null}
      {width > 130 ? <View style={{ position: 'absolute', left: 10, bottom: 8, backgroundColor: field, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 1 }}><Txt size={13} lh={18} font="bold" color={ink} maxFontSizeMultiplier={1.2}>{x.lands.map(countryName).join(', ')}</Txt></View> : null}
    </View>
  );
}
/** The same, small, for a list. */
export function ViewThumb({ item, width, height }: { item: Opinion; width: number; height: number }) {
  const mag = item.kind === 'Magazine', field = mag ? MARKER[item.topic] : '#1B3BD6', pictures = useStore((s) => s.settings.pictures), [uri, failed] = useAddress(pictures ? [item.picture?.url, item.picture?.back] : []);
  return uri ? <Image source={from(uri)} style={{ width, height }} contentFit="cover" contentPosition={focus(item.picture?.focusY)} transition={120} onError={failed} accessibilityLabel="" /> : <ViewArt item={item} width={width} height={height} field={field} chalk={!mag} />;
}
