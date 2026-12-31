import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { PREVIEW } from '../config';
import { placeNote } from '../lib/places';
import { findMe } from '../lib/where';
import { homeOf, useStore } from '../store';
import { useTheme } from '../theme';
import type { Place } from '../types';
import { CityFinder } from './Cities';
import { Sheet } from './Sheet';
import { Button, Icon, Press, tick, Txt } from './ui';

/** Lets the phone find the reader's town. `state` says what to show while it looks, and when it could not. */
export function useFindMe(done?: (p: Place) => void) {
  const [state, setState] = useState<'idle' | 'busy' | 'no' | 'lost'>('idle');
  const find = async () => {
    tick();
    setState('busy');
    const p = await findMe();
    if (typeof p === 'string') return setState(p);
    useStore.getState().setHome(p, true);
    setState('idle');
    useStore.getState().say(`You are ${p.name.startsWith('Near ') ? p.name.replace('Near', 'near') : `in ${p.name}`}`);
    done?.(p);
  };
  const note = state === 'no' ? (PREVIEW ? 'This preview may not see where you are. The phone app asks you first. Type your city here.' : 'The phone did not share your place. You can allow it in the phone’s settings, or type your city.')
    : state === 'lost' ? 'The phone could not find your place. Type your city.' : undefined;
  return { state, find, note, label: state === 'busy' ? 'Looking for your town' : 'Use my location', reset: () => setState('idle') };
}

/** Where are you? The phone can find it, or the reader types a city. */
export function Where({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const s = useStore(), home = homeOf(s);
  const me = useFindMe(onClose);
  useEffect(() => { if (!open) me.reset(); }, [open]);
  const pick = (p: Place) => { if (p.id === home?.id) return s.setHome(); s.setHome(p); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title="Where are you?" tall>
      <View style={{ gap: 12, paddingBottom: 18 }}>
        {home ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 12, paddingLeft: 14, paddingRight: 8, paddingVertical: 10 }}>
            <Icon name="map-pin" size={24} />
            <View style={{ flex: 1 }}>
              <Txt size={18} lh={24} font="extra" tight>{home.name}</Txt>
              <Txt size={14.5} lh={20} color={c.soft}>{[placeNote(home), s.homeMoves ? 'moves with you' : ''].filter(Boolean).join(', ')}</Txt>
            </View>
            <Press label={`Forget ${home.name}`} onPress={() => { tick(); s.setHome(); }} style={{ minHeight: 42, paddingHorizontal: 10, justifyContent: 'center' }}><Txt size={15.5} lh={21} font="bold" color={c.pen}>Forget it</Txt></Press>
          </View>
        ) : null}
        <Button icon="locate-fixed" onPress={() => void me.find()}>{me.label}</Button>
        <Txt size={15} lh={22} color={me.note ? c.ink : c.soft} font={me.note ? 'semi' : 'regular'}>{me.note ?? 'The app only needs to know roughly where you are. It keeps the nearest town on this phone, and uses it for local news and weather.'}</Txt>
      </View>
      <CityFinder on={open} has={(p) => p.id === home?.id} onPick={pick} note="Or tap your city." />
    </Sheet>
  );
}
