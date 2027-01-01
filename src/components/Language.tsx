import React, { useState } from 'react';
import { View } from 'react-native';
import { openOwn } from '../lib/land';
import { TONGUES, tongueOf } from '../lib/lang';
import { speakUp, wanted } from '../lib/tongue';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Sheet } from './Sheet';
import { Icon, Press, Row, tick, Txt } from './ui';

/** English, and the languages that the newsroom has translated this edition into. */
export const useTongues = () => { const list = useStore((s) => s.edition?.tongues); return list?.length ? TONGUES.filter((t) => t.code === 'en' || list.includes(t.code)) : []; };

/** Every language by its own name, so everybody finds the own one. */
export function Language({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { settings, setSettings, say, set } = useStore();
  const [busy, setBusy] = useState<string>();
  const now = settings.lang ?? wanted(), list = useTongues();
  const choose = async (code: string) => {
    tick();
    setSettings({ lang: code });
    setBusy(code);
    const there = await speakUp();
    setBusy(undefined);
    // The important news from where the language is spoken comes first, so the reader starts there.
    if (there) { await openOwn(code); set({ tab: 'today', visit: undefined, unread: false }); onClose(); } else say('This language is not here yet. Check your internet, then try again.');
  };
  return (
    <Sheet open={open} onClose={onClose} title="Language">
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 14 }}>A computer translates the news from English, so mistakes are possible. What has no translation is left out. The list button on a story shows the original.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map((t) => {
          const on = t.code === now;
          return (
            <Press key={t.code} role="radio" selected={on} label={t.name === t.own ? t.own : `${t.own}, ${t.name}`} hit={3} onPress={() => void choose(t.code)}
              style={{ width: '48%', flexGrow: 1, maxWidth: '49.5%', minHeight: 58, borderRadius: 10, paddingLeft: 14, paddingRight: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.pen : c.surface }}>
              <View style={{ flex: 1 }}>
                <Txt asIs size={17} lh={23} font="bold" color={on ? c.bg : c.ink} numberOfLines={1} style={{ textAlign: 'left' }}>{t.own}</Txt>
                {t.name === t.own ? null : <Txt asIs size={13} lh={17} color={on ? c.bg : c.soft} numberOfLines={1}>{busy === t.code ? '…' : t.name}</Txt>}
              </View>
              {on ? <Icon name="check" size={18} weight={3} color={c.bg} /> : null}
            </Press>
          );
        })}
      </View>
    </Sheet>
  );
}

/** The same at the top of Today, so nobody has to look for it. */
export function LanguageButton() {
  const [open, setOpen] = useState(false), lang = useStore((s) => s.settings.lang), now = tongueOf(lang ?? wanted());
  if (!useTongues().length) return null;
  return (
    <>
      <Press label={`Language: ${now?.name ?? 'English'}`} onPress={() => { tick(); setOpen(true); }} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="languages" size={22} />
        <Txt asIs size={11} lh={13} font="bold" maxFontSizeMultiplier={1.05}>{(now?.code ?? 'en').toUpperCase()}</Txt>
      </Press>
      <Language open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The way to the languages. It names the one that is on in that language, so nobody gets lost. */
export function LanguageRow() {
  const [open, setOpen] = useState(false), lang = useStore((s) => s.settings.lang);
  if (!useTongues().length) return null;
  return (
    <>
      <Row icon="languages" title="Language" note={tongueOf(lang ?? wanted())?.own} onPress={() => setOpen(true)} />
      <Language open={open} onClose={() => setOpen(false)} />
    </>
  );
}
