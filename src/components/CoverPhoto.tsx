import React, { useEffect, useId } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from '../lib/move';
import type { Picture } from '../types';
import { useStore } from '../store';
import { focus, from } from './StoryPicture';
import { Press } from './ui';

/** What lies below the words on a photo. */
const NIGHT = '#101114';
/**
 * A large photo that goes over into black, where the headline stands. While somebody looks at it, it comes a little closer.
 * The photo does not fill the whole field when that would cut off too much of its sides.
 */
export function CoverPhoto({ picture: p, uri, onError, width, height, words, active, label, children }: { picture: Picture; uri: string; onError: () => void; width: number; height: number; /** How tall the words on it are. */ words: number; active: boolean; label: string; children: React.ReactNode }) {
  const still = useReducedMotion(), near = useSharedValue(1), id = `cover${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const tall = Math.round(Math.min(height, Math.max(width * 0.92, height - words + 90)));
  useEffect(() => {
    if (still) return;
    if (active) near.value = withTiming(1.07, { duration: 9000, easing: Easing.out(Easing.quad) });
    else { cancelAnimation(near); near.value = 1; }
  }, [active, still]);
  const look = useAnimatedStyle(() => ({ transform: [{ scale: near.value }] }));
  // The black begins above the words and is dense where they begin, so white letters can be read on any photo.
  const a = Math.max(0, (height - words - 70) / tall), b = Math.min(0.97, Math.max(a + 0.01, (height - words + 4) / tall));
  return (
    <View style={{ width, height, backgroundColor: NIGHT, overflow: 'hidden' }}>
      <View style={{ width, height: tall, overflow: 'hidden' }}>
        <Animated.View style={[{ width, height: tall }, look]}>
          <Image source={from(uri)} style={{ flex: 1 }} contentFit="cover" contentPosition={focus(p.focusY)} transition={220} onError={onError} accessibilityLabel={label} />
        </Animated.View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Svg width={width} height={tall + 1}>
            <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset={a} stopColor={NIGHT} stopOpacity={0} /><Stop offset={b} stopColor={NIGHT} stopOpacity={0.68} /><Stop offset={b + (1 - b) * 0.5} stopColor={NIGHT} stopOpacity={0.9} /><Stop offset={1} stopColor={NIGHT} stopOpacity={1} /></LinearGradient></Defs>
            <Rect width={width} height={tall + 1} fill={`url(#${id})`} />
          </Svg>
        </View>
      </View>
      <Press label="See the whole photo" hit={0} onPress={() => useStore.getState().set({ photo: { ...p, url: uri } })} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(40, height - words) }}>{null}</Press>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, bottom: 12 }}>{children}</View>
    </View>
  );
}
