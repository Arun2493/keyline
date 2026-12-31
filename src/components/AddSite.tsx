import React, { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { findFeed, readMine } from '../lib/edition';
import { countryName } from '../lib/geo';
import { homeFor, tongue, tr } from '../lib/lang';
import { asSource, findSites, SiteInfo, siteList } from '../lib/mysites';
import { homeOf, MySource, phoneLand, useStore } from '../store';
import { F, useTheme } from '../theme';
import { Sheet } from './Sheet';
import { Button, Icon, Line1, Press, tick, Txt } from './ui';

export function keepSite(m: MySource) {
  const s = useStore.getState();
  if (s.mySources.some((x) => x.url === m.url && x.file === m.file)) return;
  // "My sites" becomes a section at the top of Today, also when the reader has put the sections in an own order.
  s.set({ mySources: [m, ...s.mySources].slice(0, 40), ...(s.sections && !s.sections.includes('mine') ? { sections: ['mine' as const, ...s.sections] } : {}) });
  s.say(`Added ${m.name}`);
  void readMine();
}
export function dropSite(m: MySource) {
  const s = useStore.getState(), rest = s.mySources.filter((x) => x !== m && !(x.url === m.url && x.file === m.file));
  s.set({ mySources: rest, ...(rest.length ? {} : { picks: s.picks.filter((p) => p !== 'mine') }) });
  void readMine();
}

/** Search all the sites that the newsroom reads, or type any address. */
export function AddSite({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, sz } = useTheme(), s = useStore();
  const [word, setWord] = useState(''), [all, setAll] = useState<SiteInfo[]>(), [busy, setBusy] = useState(false);
  useEffect(() => { if (open && !all) siteList().then(setAll, () => setAll([])); }, [open]);
  const code = tongue(), land = code === 'en' ? homeOf(s)?.country ?? phoneLand() : homeFor(code, phoneLand());
  const list = useMemo(() => findSites(all ?? [], word, land, code), [all, word, land, code]);
  const address = /^\S+\.[a-z]{2,}(\/\S*)?$/i.test(word.trim()) && !list.some((x) => x.host === word.trim().toLowerCase().replace(/^https?:\/\/(www\.)?|^www\./, '').replace(/\/.*$/, ''));
  const look = async () => {
    if (busy) return;
    setBusy(true);
    try { keepSite(await findFeed(word)); setWord(''); } catch { s.say('This site does not let us read it here. In the phone app it may work.'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Add a news site" tall>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 10, paddingHorizontal: 14, height: 52 }}>
        <Icon name="search" size={20} color={c.soft} />
        <TextInput value={word} onChangeText={setWord} onSubmitEditing={() => { if (address) void look(); }} placeholder={tr('Name or address of a site')} placeholderTextColor={c.soft} autoCapitalize="none" autoCorrect={false} accessibilityLabel={tr('Name or address of a site')}
          style={{ flex: 1, minWidth: 0, height: 52, fontFamily: F.medium, fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as object} />
        {word ? <Press label="Clear" onPress={() => setWord('')}><Icon name="x" size={20} color={c.soft} /></Press> : null}
      </View>
      {address ? <Button onPress={() => void look()} style={{ marginTop: 12 }}>{busy ? 'Looking' : `Add ${word.trim().replace(/^https?:\/\//i, '').slice(0, 40)}`}</Button> : null}
      <Txt size={15} lh={21} color={c.soft} style={{ paddingTop: 12, paddingBottom: 4 }}>{!all ? 'Looking' : word.trim() ? (list.length ? (list.length === 1 ? '1 site found' : list.length === 60 ? 'Many sites found' : `${list.length} sites found`) : address ? 'We do not read this one yet. Tap the button to try it.' : 'Nothing found. You can type the address of any site.') : `Search ${all.length.toLocaleString('en-US')} news sites from all over the world.`}</Txt>
      {list.map((x) => {
        const mine = s.mySources.find((m) => m.file === x.id);
        return (
          <View key={x.id}>
            <Press selected={!!mine} role="checkbox" label={x.outlet} onPress={() => { tick(); if (mine) dropSite(mine); else keepSite(asSource(x)); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 }}>
              <View style={{ flex: 1 }}>
                <Txt asIs size={17} lh={23} font="medium" numberOfLines={1}>{x.outlet}</Txt>
                <Txt size={14} lh={19} color={c.soft} numberOfLines={1}>{[x.country ? countryName(x.country) : '', x.host].filter(Boolean).join(', ')}</Txt>
              </View>
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: mine ? c.pen : c.surface }}><Icon name={mine ? 'check' : 'plus'} size={19} weight={2.8} color={mine ? c.bg : c.ink} /></View>
            </Press>
            <Line1 />
          </View>
        );
      })}
    </Sheet>
  );
}
