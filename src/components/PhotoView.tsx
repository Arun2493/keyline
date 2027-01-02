import React, { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { from } from './StoryPicture';
import { Icon, Press, tick, Txt } from './ui';

/** A photo with nothing cut off, on black. A tap makes it larger, and then the finger moves it around. */
export function PhotoView() {
  const p = useStore((s) => s.photo), [near, setNear] = useState(false), { width, height } = useWindowDimensions(), inset = useSafeAreaInsets();
  useEffect(() => setNear(false), [p?.url]);
  if (!p) return null;
  const close = () => { tick(); useStore.getState().set({ photo: undefined }); }, credit = [p.credit, p.license].filter(Boolean).join(', ');
  const image = (w: number, h: number) => <Press label={near ? 'Make it smaller' : 'Make it larger'} hit={0} onPress={() => { tick(); setNear(!near); }} style={{ width: w, height: h }}><Image source={from(p.url)} style={{ width: w, height: h }} contentFit={near ? 'cover' : 'contain'} transition={120} accessibilityLabel={p.caption ?? ''} /></Press>;
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000000' }}>
      {near ? <ScrollView horizontal contentOffset={{ x: width * 0.5, y: 0 }} style={{ flex: 1 }}><View>{image(Math.max(width * 2, height * 1.4), height)}</View></ScrollView> : image(width, height)}
      <Press label="Close the photo" onPress={close} style={{ position: 'absolute', top: inset.top + 10, right: 12, width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={25} color="#FFFFFF" weight={2.6} /></Press>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, bottom: inset.bottom + 18, gap: 3 }}>
        {p.caption ? <Txt size={16} lh={22} font="medium" color="#FFFFFF">{p.caption}</Txt> : null}
        {credit ? <Press href={p.link} label={`Photo: ${credit}. Opens its page.`} hit={10} style={{ alignSelf: 'flex-start' }}><Txt asIs size={13.5} lh={19} color="#D0D0D0">{credit}</Txt></Press> : null}
      </View>
    </View>
  );
}
