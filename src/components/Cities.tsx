import React, { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { PREVIEW } from '../config';
import { tr } from '../lib/lang';
import { allPlaces, ideas, phoneZone, placeNote, search, searchOnline } from '../lib/places';
import { useStore } from '../store';
import { F, useTheme } from '../theme';
import type { Place } from '../types';
import { Icon, Line1, Option, Options, Press, Row, tick, Txt } from './ui';

/** All cities we know, and a few to start with: near the reader first. */
export function useSuggestions(on: boolean) {
  const [list, setList] = useState<Awaited<ReturnType<typeof allPlaces>> | null>(null);
  useEffect(() => { if (on && !list) allPlaces().then(setList, () => {}); }, [on]);
  const known = useStore((s) => s.edition?.weather);
  const start = useMemo(() => {
    if (!list) return [];
    if (!PREVIEW || !known) return ideas(list, phoneZone());
    // The preview offers the cities it knows the weather of: those near the reader first.
    const have = known.flatMap((k) => list.find((r) => r.place.name === k.name && Math.abs(r.place.lat - k.lat) < 0.1)?.place ?? []);
    return [...have.filter((p) => p.zone === phoneZone()), ...have.filter((p) => p.zone !== phoneZone())];
  }, [list, known]);
  return { list, start };
}

export const CityHead = ({ children }: { children: string }) => <Txt size={17} lh={23} font="bold" accessibilityRole="header" style={{ paddingTop: 20, paddingBottom: 9 }}>{children}</Txt>;

/** A search field for every city and town, and some large cities to tap. */
export function CityFinder({ on, has, onPick, note, children }: { on: boolean; has: (p: Place) => boolean; onPick: (p: Place) => void; note: string; children?: React.ReactNode }) {
  const { c, sz } = useTheme();
  const [q, setQ] = useState('');
  const [more, setMore] = useState<Place[] | 'busy' | 'none' | null>(null);
  useEffect(() => { if (!on) { setQ(''); setMore(null); } }, [on]);
  const { list, start } = useSuggestions(on);
  const word = q.trim();
  const hits = useMemo(() => (list && word.length > 1 ? search(list, word, phoneZone()) : []), [list, word]);
  const further = async () => { setMore('busy'); try { const l = await searchOnline(word); setMore(l.length ? l : 'none'); } catch { setMore('none'); } };
  const line = (p: Place) => (
    <View key={p.id}>
      <Press role="checkbox" selected={has(p)} label={`${p.name}, ${placeNote(p)}`} onPress={() => { tick(); onPick(p); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 }}>
        <View style={{ flex: 1 }}>
          <Txt size={18} lh={24} font={has(p) ? 'bold' : 'medium'}>{p.name}</Txt>
          <Txt size={14} lh={19} color={c.soft}>{placeNote(p)}</Txt>
        </View>
        <View style={{ width: 32, height: 32, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: has(p) ? c.pen : c.surface }}><Icon name={has(p) ? 'check' : 'plus'} size={18} weight={has(p) ? 3.2 : 2.2} color={has(p) ? c.bg : c.ink} /></View>
      </Press>
      <Line1 />
    </View>
  );
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14, height: 52 }}>
        <Icon name="search" size={20} color={c.soft} />
        <TextInput value={q} onChangeText={(t) => { setQ(t); setMore(null); }} placeholder={tr('Type a city or town')} placeholderTextColor={c.soft} autoCorrect={false} returnKeyType="search" accessibilityLabel={tr('Type a city or town')}
          style={{ flex: 1, minWidth: 0, height: 52, fontFamily: F.medium, fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as any} />
        {q ? <Press label="Clear" onPress={() => { setQ(''); setMore(null); }}><Icon name="x" size={20} color={c.soft} /></Press> : null}
      </View>
      {word.length > 1 ? (
        <View style={{ paddingTop: 6 }}>
          {hits.map(line)}
          {Array.isArray(more) ? more.filter((p) => !hits.some((h) => h.id === p.id)).map(line) : null}
          {!hits.length && !Array.isArray(more) ? <Txt size={16} lh={23} color={c.soft} style={{ paddingVertical: 14 }}>{more === 'none' ? `We could not find “${word}”. Try the nearest larger town.` : PREVIEW ? `“${word}” is not in the list of 14,000 larger cities. The phone app also finds small towns.` : `“${word}” is not among the larger cities.`}</Txt> : null}
          {!PREVIEW && !Array.isArray(more) && more !== 'none' ? <Row icon="search" title={more === 'busy' ? 'Looking' : 'Look for smaller towns'} onPress={() => void further()} /> : null}
        </View>
      ) : (
        <>
          <Txt size={16} lh={23} color={c.soft} style={{ paddingTop: 12 }}>{note}</Txt>
          {children}
          {start.length ? <><CityHead>Large cities</CityHead><Options>{start.filter((p) => !has(p)).map((p) => <Option key={p.id} on={false} onPress={() => onPick(p)}>{p.name}</Option>)}</Options></> : null}
        </>
      )}
    </>
  );
}
