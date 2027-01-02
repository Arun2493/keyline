import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { storyOf } from '../lib/all';
import { GAME_URL, finished, gameText, markFor, nextStreak, over, Played, rightOnes, solved, TRIES, wayTo } from '../lib/game';
import { countryName, EVERYWHERE, landsOf, REGIONS, regionOf } from '../lib/geo';
import { tongue, tr } from '../lib/lang';
import { shareText } from '../lib/links';
import { themesOf } from '../lib/rest';
import { flag } from '../lib/sections';
import { usesFahrenheit } from '../lib/weather';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Game as Day, Region, Round } from '../types';
import { DotMap, MAP_SHAPE, QUIET, RegionMap } from './DotMap';
import { Party } from './Party';
import { MAX_WIDTH } from './Sheet';
import { Button, Icon, Press, tick, Txt } from './ui';

/** Every question has its own colour, so it feels like a new page. */
const FIELDS = [MARKER.world, MARKER.tech, MARKER.sport, MARKER.entertainment, MARKER.culture];
const TINT: Record<string, string> = { '🟩': '#23934A', '🟨': '#F0BE00', '🟧': '#EC7F1C', '🟥': '#CB3427' };
const Tile = ({ mark, size = 22 }: { mark?: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size * 0.24, backgroundColor: mark ? TINT[mark] : 'transparent', borderWidth: mark ? 0 : 2, borderColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}>
    {mark && size > 30 ? <Icon name={mark === '🟥' ? 'x' : 'check'} size={size * 0.56} weight={3.4} color={mark === '🟨' ? '#000000' : '#FFFFFF'} /> : null}
  </View>
);

/** The way into the game: on the page of the world, in the recap and after the last story. */
export function GameDoor({ style }: { style?: object }) {
  const { edition, played, streak, set } = useStore(), g = edition?.game;
  if (!g) return null;
  const done = finished(g, played), began = played?.day === g.day && played.tries.some((t) => t.length);
  return (
    <Press label={done ? `${rightOnes(g, played)} of ${g.rounds.length} right` : 'Play today’s game'} onPress={() => { tick(); set({ playing: true }); }}
      style={[{ backgroundColor: MARKER.culture, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }, style]}>
      <View style={{ flex: 1, gap: 7 }}>
        <Txt size={13} lh={17} font="bold" color="#000000">The daily map game</Txt>
        <Txt size={23} lh={26} font="extra" tight color="#000000">Where did it happen?</Txt>
        {began || done ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 2 }}>{g.rounds.map((r, i) => <Tile key={r.id} mark={over(r, played!.tries[i]) ? markFor(r, played!.tries[i]) : undefined} />)}{done && streak && streak.n > 1 ? <Txt size={14} lh={19} font="semi" color="#000000" style={{ marginLeft: 6 }}>{`${streak.n} days in a row`}</Txt> : null}</View>
          : <Txt size={15} lh={21} color="#000000">Play today’s game</Txt>}
      </View>
      <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={done ? 'chevron-right' : 'play'} size={22} weight={2.6} color="#FFFFFF" fill={done ? 'none' : '#FFFFFF'} />
      </View>
    </Press>
  );
}

export function Game() {
  const { playing, edition } = useStore(), g = edition?.game;
  return playing && g ? <Play key={g.day} game={g} /> : null;
}

/** On a phone that lies on its side the question, the map and the answers do not fit at once. Then they stand one below the other, and the page moves. */
function Tall({ children }: { children: React.ReactNode }) {
  return useWindowDimensions().height < 480 ? <ScrollView contentContainerStyle={{ height: 520 }}>{children}</ScrollView> : <>{children}</>;
}

/** "this country" stands out, because it is what the question is about. */
function Clue({ text, size }: { text: string; size: number }) {
  const at = tongue() === 'en' ? /this country(?:'s)?/i.exec(text) : null;
  if (!at) return <Txt size={size} lh={size * 1.2} font="extra" tight color="#000000" accessibilityRole="header">{text}</Txt>;
  return (
    <Txt asIs size={size} lh={size * 1.2} font="extra" tight color="#000000" accessibilityRole="header">
      {text.slice(0, at.index)}<Text style={{ backgroundColor: '#000000', color: '#FFFFFF' }}>{at[0]}</Text>{text.slice(at.index + at[0].length)}
    </Txt>
  );
}

function Play({ game }: { game: Day }) {
  const inset = useSafeAreaInsets(), { c } = useTheme(), { width, height } = useWindowDimensions();
  const { edition, played, streak, settings, set } = useStore();
  const W = Math.min(width, MAX_WIDTH), small = height < 640, tries = played?.day === game.day ? played.tries : [];
  // The game goes on where the player left it.
  const [at, setAt] = useState(() => { const i = game.rounds.findIndex((r, n) => !over(r, tries[n])); return i < 0 ? game.rounds.length : i; });
  const [part, setPart] = useState<Region>(), [pick, setPick] = useState<string>();
  const [room, setRoom] = useState(0);
  const r: Round | undefined = game.rounds[at], mine = tries[at] ?? [], done = !!r && over(r, mine), won = !!r && solved(r, mine);
  const shown = done ? regionOf(r.iso) : part, field = r ? FIELDS[at % FIELDS.length] : MARKER.climate;
  const close = () => { tick(); set({ playing: false }); };

  const guess = () => {
    if (!r || !pick) return;
    tick();
    const list = [...mine, pick], all: Played = { day: game.day, tries: game.rounds.map((_, i) => (i === at ? list : tries[i] ?? [])) };
    set({ played: all, ...(finished(game, all) ? { streak: nextStreak(game.day, streak) } : {}) });
    if (pick !== r.iso && regionOf(pick) !== regionOf(r.iso)) setPart(undefined);
    setPick(undefined);
  };
  const next = () => { tick(); setPart(undefined); setPick(undefined); setAt(at + 1); };
  const read = (x: Round) => { tick(); set({ playing: false, tab: 'today', visit: undefined, unread: false, jump: x.id }); };
  const miles = usesFahrenheit(settings.fahrenheit), far = (km: number) => (miles ? `${Math.round((km * 0.6214) / 10) * 10}`.replace(/\B(?=(\d{3})+$)/g, ',') + ' miles' : `${km}`.replace(/\B(?=(\d{3})+$)/g, ',') + ' km');
  const size = r ? (r.text.length > 95 ? (small ? 19 : 22) : small ? 21 : 25) : 25;
  const mapW = W, mapH = Math.min(mapW * 0.86, Math.max(mapW * MAP_SHAPE, room - 8));

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: field, paddingTop: inset.top }]} accessibilityViewIsModal role="dialog" aria-modal>
      <StatusBar style="dark" />
      <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 22, paddingRight: 10 }}>
        <Txt size={14} lh={19} font="bold" color="#000000" style={{ flex: 1 }}>{r ? `Round ${at + 1} of ${game.rounds.length}` : 'The daily map game'}</Txt>
        {r ? game.rounds.map((x, i) => <Tile key={x.id} size={14} mark={over(x, tries[i]) ? markFor(x, tries[i]) : undefined} />) : null}
        <Press label="Close" onPress={close} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}><Icon name="x" size={24} color="#000000" weight={2.4} /></Press>
      </View>
      {r ? (
        <Tall>
          <View style={{ paddingHorizontal: 22, gap: 8, paddingBottom: 6 }}>
            <Txt size={15} lh={20} font="semi" color="#000000">Where did it happen?</Txt>
            <Clue text={done ? r.headline : r.text} size={size} />
          </View>
          <View style={{ flex: 1, justifyContent: 'center' }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
            {shown ? <RegionMap region={shown} lit={done ? [r.iso] : pick ? [pick] : []} wrong={mine.filter((x) => x !== r.iso)} width={mapW} height={mapH} middle onCountry={done ? undefined : (iso) => { tick(); setPick(iso); }} />
              : <DotMap lit={EVERYWHERE.filter((x) => regionOf(x))} width={mapW} color="#000000" dim={QUIET} onCountry={(iso) => { tick(); setPart(regionOf(iso)); }} />}
          </View>
          <View style={{ backgroundColor: c.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 14, paddingBottom: Math.max(14, inset.bottom), gap: 12 }}>
            {mine.length && !won ? (
              <View style={{ paddingHorizontal: 20, gap: 6 }}>
                {mine.map((iso) => { const w = wayTo(iso, r.iso); return (
                  <View key={iso} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                    <Txt asIs size={18} lh={23}>{flag(iso)}</Txt>
                    <Txt size={16} lh={22} font="semi" numberOfLines={1} style={{ flex: 1 }}>{countryName(iso)}</Txt>
                    <Txt asIs size={15} lh={21} color={c.soft}>{far(w.km)}</Txt>
                    <View style={{ transform: [{ rotate: `${w.turn}deg` }] }}><Icon name="arrow-up" size={20} weight={2.8} /></View>
                  </View>
                ); })}
              </View>
            ) : null}
            {done ? (
              <View style={{ paddingHorizontal: 20, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Tile mark={markFor(r, mine)} size={34} />
                  <Txt size={21} lh={26} font="extra" tight style={{ flex: 1 }}>{won ? 'Right!' : `Not quite. It was ${countryName(r.iso)}.`}</Txt>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {storyOf(edition, r.id) ? <Button kind="quiet" onPress={() => read(r)} style={{ flex: 1, paddingHorizontal: 10 }}>Read the story</Button> : <Button kind="quiet" href={r.url} style={{ flex: 1, paddingHorizontal: 10 }}>Read the story</Button>}
                  <Button onPress={next} style={{ flex: 1, paddingHorizontal: 10 }}>{at + 1 < game.rounds.length ? 'Next round' : 'See how you did'}</Button>
                </View>
              </View>
            ) : (
              <>
                <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
                  {part ? <Press label="All continents" onPress={() => { tick(); setPart(undefined); setPick(undefined); }} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="globe" size={21} /></Press> : null}
                  {pick ? <Button icon="check" onPress={guess} style={{ flex: 1 }}>{countryName(pick)}</Button>
                    : <Txt size={16.5} lh={23} font="semi" style={{ flex: 1 }}>{part ? 'Tap the country on the map.' : 'Tap the continent first.'}</Txt>}
                  <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel={tr(`${TRIES - mine.length} to go.`)}>{Array.from({ length: TRIES }, (_, i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: i < TRIES - mine.length ? c.ink : c.tick }} />)}</View>
                </View>
                <ScrollView key={part ?? 'all'} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                  {part ? [...landsOf(part).countries].map((iso) => <Chip key={iso} on={pick === iso} gone={mine.includes(iso)} onPress={() => { tick(); setPick(iso); }}>{countryName(iso)}</Chip>)
                    : REGIONS.map((x) => <Chip key={x.key} onPress={() => { tick(); setPart(x.key); }}>{x.name}</Chip>)}
                </ScrollView>
              </>
            )}
          </View>
        </Tall>
      ) : <Done game={game} played={{ day: game.day, tries }} onRead={read} />}
    </View>
  );
}

function Chip({ children, on, gone, onPress }: { children: string; on?: boolean; gone?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press selected={on} disabled={gone} onPress={onPress} label={children} style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? c.ink : c.surface, opacity: gone ? 0.4 : 1 }}>
      <Txt size={15} lh={20} font="semi" color={on ? c.bg : c.ink}>{children}</Txt>
    </Press>
  );
}

/** The game that had its confetti already. */
let cheered = '';
/** How it went, for the player and for the friends. */
function Done({ game, played, onRead }: { game: Day; played: Played; onRead: (r: Round) => void }) {
  const inset = useSafeAreaInsets(), { edition, streak } = useStore(), n = rightOnes(game, played), win = useWindowDimensions(), [cheer] = useState(() => n * 2 > game.rounds.length && cheered !== game.day && !game.rounds.some((r) => themesOf({ headline: r.headline }).has('bad')));
  useEffect(() => { cheered = game.day; }, [game.day]);
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: Math.max(26, inset.bottom + 10), gap: 18 }}>
      <Txt size={44} lh={47} font="extra" tight color="#000000" accessibilityRole="header">{`${n} of ${game.rounds.length} right`}</Txt>
      <View style={{ flexDirection: 'row', gap: 9 }}>{game.rounds.map((r, i) => <Tile key={r.id} size={48} mark={markFor(r, played.tries[i])} />)}</View>
      {streak && streak.n > 1 ? <Txt size={19} lh={26} font="bold" color="#000000">{`${streak.n} days in a row`}</Txt> : null}
      <Button kind="ink" icon="share-2" onPress={() => void shareText(gameText(game, played), GAME_URL)}>Share my result</Button>
      <Txt size={16} lh={22} color="#000000">Come back tomorrow for the next one.</Txt>
      <View style={{ gap: 9 }}>
        {game.rounds.map((r, i) => {
          const here = !!storyOf(edition, r.id);
          return (
            <Press key={r.id} label={`${countryName(r.iso)}: ${r.headline}`} onPress={here ? () => onRead(r) : undefined} href={here ? undefined : r.url} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.72)', borderRadius: 12, padding: 13 }}>
              <Tile mark={markFor(r, played.tries[i])} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={13} lh={17} font="bold" color="#000000">{countryName(r.iso)}</Txt>
                <Txt size={15.5} lh={21} font="medium" color="#000000">{r.headline}</Txt>
              </View>
              <Icon name="chevron-right" size={18} color="#000000" />
            </Press>
          );
        })}
      </View>
    </ScrollView>
    <Party on={cheer} width={Math.min(win.width, MAX_WIDTH)} height={win.height} />
    </View>
  );
}
