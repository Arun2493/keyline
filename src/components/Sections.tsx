import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { COUNTRIES, countryName, isCountry } from '../lib/geo';
import { tr } from '../lib/lang';
import { ALL_SECTIONS, flag, landIn, Section, sectionName, sectionsOf } from '../lib/sections';
import { homeOf, useStore } from '../store';
import { GOOD, MARKER, REGION_COLOR, useTheme } from '../theme';
import type { Region, Topic } from '../types';
import { Sheet } from './Sheet';
import { Icon, Line1, Press, tick, Txt, typing } from './ui';

const OWN: Record<string, string> = { good: GOOD, few: '#B9EBDD', local: '#BFD3FF', following: '#FFD27A', mine: '#CFE8D5' };
/** Every section has a colour of its own, the one its stories have. */
export const sectionColor = (t: Section): string => OWN[t] ?? MARKER[t as Topic] ?? (t.startsWith('at:') ? REGION_COLOR[t.slice(3) as Region] : '#E3DDF7');

/** The sections as tabs, one tap away. Search and the big news of the last days stand in front of them. */
export function Tabs({ onEdit, onSearch, onBell, onTime, onRest, news }: { onTime: () => void; onEdit: () => void; onSearch: () => void; onBell: () => void; /** Only while the reader takes a break from something. */ onRest?: () => void; news: boolean }) {
  const { c } = useTheme();
  const s = useStore(), home = homeOf(s), e = s.edition;
  // An edition without good news has no page for it.
  const list = sectionsOf(s).filter((t) => t !== 'good' || !e || e.part || e.good?.length);
  const now: Section | undefined = s.visit === undefined ? 'top' : s.visit.length === 1 ? s.visit[0] : undefined;
  // Something from the map or a search that is no section of the reader stands next to "Top" for as long as it is open.
  const all: Section[] = ['top', ...(now && now !== 'top' && !list.includes(now) ? [now] : []), ...list];
  const row = useRef<React.ComponentRef<typeof ScrollView>>(null), at = useRef<Record<string, number>>({}), start = useRef(96);
  useEffect(() => { if (now) row.current?.scrollTo({ x: now === 'top' ? 0 : Math.max(0, start.current + (at.current[now] ?? 0) - 70), animated: true }); }, [now]);
  const open = (t: Section) => {
    tick();
    if (t === 'local') s.set({ tab: 'world', world: 'near' });
    else s.set({ visit: t === 'top' ? undefined : [t], unread: false });
  };
  const small = { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, height: 42 }} contentContainerStyle={{ alignItems: 'flex-end', paddingLeft: 12, paddingRight: 14, gap: 4 }}>
      <Press label="Search" onPress={() => { tick(); onSearch(); }} hit={2} style={small}><Icon name="search" size={20} weight={2.4} /></Press>
      <Press label="Big news of the last days" onPress={() => { tick(); onBell(); }} hit={2} style={small}>
        <Icon name="bell" size={20} weight={2.2} />
        {news ? <View style={{ position: 'absolute', top: 7, right: 7, width: 9, height: 9, borderRadius: 5, backgroundColor: '#E5383B', borderWidth: 1.5, borderColor: c.bg }} /> : null}
      </Press>
      <Press label={s.minutes ? `${s.minutes} minutes of news. Change` : 'How much time do you have?'} onPress={() => { tick(); onTime(); }} hit={2} style={s.minutes ? { height: 30, marginBottom: 4, marginHorizontal: 3, paddingHorizontal: 9, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.pen } : small}>
        <Icon name="timer" size={s.minutes ? 16 : 20} weight={2.2} color={s.minutes ? c.bg : c.ink} />
        {s.minutes ? <Txt size={13.5} lh={18} font="bold" color={c.bg} maxFontSizeMultiplier={1.05}>{`${s.minutes} min`}</Txt> : null}
      </Press>
      {onRest ? <Press label="Your break from the news" onPress={() => { tick(); onRest(); }} hit={2} style={small}><Icon name="coffee" size={20} weight={2.2} color={c.pen} /></Press> : null}
      <View accessibilityRole="tablist" onLayout={(e) => { start.current = e.nativeEvent.layout.x; }} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
      {all.map((t) => {
        const on = t === now, top = t === 'top', iso = landIn(t);
        return (
          <View key={t} onLayout={(e) => { at.current[t] = e.nativeEvent.layout.x; }}>
            <Press role="tab" selected={on} label={sectionName(t, home)} onPress={() => open(t)} hit={0}
              style={{ height: on ? 39 : 34, paddingHorizontal: 13, borderTopLeftRadius: 9, borderTopRightRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: top ? c.ink : sectionColor(t), borderBottomWidth: on ? 4 : 0, borderBottomColor: top ? c.pen : '#000000' }}>
              {t === 'local' || t === 'good' || t === 'few' ? <Icon name={t === 'good' ? 'smile' : t === 'few' ? 'eye' : 'map-pin'} size={15} color="#000000" weight={2.6} /> : iso ? <Txt asIs size={15} lh={20} maxFontSizeMultiplier={1.05}>{flag(iso)}</Txt> : null}
              <Txt size={15} lh={20} font={on ? 'extra' : 'bold'} color={top ? c.bg : '#000000'} numberOfLines={1} maxFontSizeMultiplier={1.05}>{sectionName(t, home)}</Txt>
            </Press>
          </View>
        );
      })}
      </View>
      <Press label="Choose your sections" onPress={() => { tick(); onEdit(); }} hit={2} style={small}><Icon name="pencil" size={18} weight={2.2} /></Press>
    </ScrollView>
  );
}

/** Which sections there are, and in which order. Any country can be one. */
export function EditSections({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, sz } = useTheme();
  const s = useStore(), home = homeOf(s), mine = sectionsOf(s), rest = ALL_SECTIONS.filter((t) => !mine.includes(t));
  const [q, setQ] = useState('');
  const save = (list: Section[]) => { tick(); s.set({ sections: list.filter((t) => t !== 'top') }); };
  const move = (i: number, by: number) => { const l = [...mine], [x] = l.splice(i, 1); l.splice(i + by, 0, x); save(l); };
  const word = q.trim().toLowerCase();
  const lands = word.length > 1 ? Object.keys(COUNTRIES).filter((iso) => !mine.includes(`in:${iso}`) && (countryName(iso).toLowerCase().includes(word) || tr(countryName(iso)).toLowerCase().includes(word) || iso.toLowerCase() === word)).sort((a, b) => Number(isCountry(b)) - Number(isCountry(a)) || countryName(a).localeCompare(countryName(b))).slice(0, 6) : [];
  const dot = (t: Section) => { const iso = landIn(t); return <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: sectionColor(t), alignItems: 'center', justifyContent: 'center' }}>{t === 'local' || t === 'good' || t === 'few' ? <Icon name={t === 'good' ? 'smile' : t === 'few' ? 'eye' : 'map-pin'} size={16} color="#000000" weight={2.4} /> : iso ? <Txt asIs size={17} lh={22}>{flag(iso)}</Txt> : null}</View>; };
  const full = (t: Section) => { const iso = landIn(t); return iso ? countryName(iso) : sectionName(t, home); };
  const arrow = { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <Sheet open={open} onClose={() => { setQ(''); onClose(); }} title="Your sections" tall>
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 8 }}>Tap one to take it away. The arrows change the order. “Top” always comes first.</Txt>
      {mine.map((t, i) => (
        <View key={t}>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>
            <Press role="checkbox" selected label={full(t)} onPress={() => save(mine.filter((x) => x !== t))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 }}>
              <Icon name="check" size={20} weight={3} color={c.pen} />{dot(t)}
              <Txt size={17} lh={23} font="bold" numberOfLines={1} style={{ flex: 1 }}>{full(t)}</Txt>
            </Press>
            <Press label={`Move ${full(t)} up`} disabled={!i} onPress={() => move(i, -1)} style={[arrow, !i && { opacity: 0.25 }]}><Icon name="arrow-up" size={20} /></Press>
            <Press label={`Move ${full(t)} down`} disabled={i === mine.length - 1} onPress={() => move(i, 1)} style={[arrow, { transform: [{ rotate: '180deg' }] }, i === mine.length - 1 && { opacity: 0.25 }]}><Icon name="arrow-up" size={20} /></Press>
          </View>
          <Line1 />
        </View>
      ))}
      <Txt size={19} lh={24} font="extra" tight accessibilityRole="header" style={{ paddingTop: 24, paddingBottom: 8 }}>Add a country</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14 }}>
        <Icon name="search" size={19} color={c.soft} />
        <TextInput value={q} onChangeText={setQ} placeholder={tr('For example: India')} placeholderTextColor={c.soft} autoCorrect={false} returnKeyType="search" accessibilityLabel={tr('Add a country')} style={{ flex: 1, minWidth: 0, height: 48, ...typing(), fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as object} />
      </View>
      {lands.map((iso) => <Add key={iso} name={countryName(iso)} dot={dot(`in:${iso}`)} onPress={() => { save([...mine.slice(0, 1), `in:${iso}`, ...mine.slice(1)]); setQ(''); }} />)}
      {rest.length ? <Txt size={19} lh={24} font="extra" tight accessibilityRole="header" style={{ paddingTop: 24, paddingBottom: 4 }}>More sections</Txt> : null}
      {rest.map((t) => <Add key={t} name={full(t)} dot={dot(t)} onPress={() => save([...mine, t])} />)}
      {s.sections ? <Press label="As it was at the start" onPress={() => { tick(); s.set({ sections: undefined }); }} style={{ minHeight: 48, justifyContent: 'center', marginTop: 14 }}><Txt size={16} lh={22} font="bold" color={c.pen}>As it was at the start</Txt></Press> : null}
    </Sheet>
  );
}
const Add = ({ name, dot, onPress }: { name: string; dot: React.ReactNode; onPress: () => void }) => {
  const { c } = useTheme();
  return (
    <Press role="checkbox" selected={false} label={name} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 }}>
      <Icon name="plus" size={20} weight={2.6} color={c.soft} />{dot}<Txt size={17} lh={23} font="medium" numberOfLines={1} style={{ flex: 1 }}>{name}</Txt>
    </Press>
  );
};
