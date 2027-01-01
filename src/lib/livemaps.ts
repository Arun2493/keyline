import type { EarthKind } from '../types';

/** Weather maps that move. Each one opens where the reader looks, on the site of those who make it. */
export interface LiveMap { name: string; note: string; url: (lat: number, lng: number) => string; /** Only for these events. */ kinds?: EarthKind[]; /** It covers only this country. */ only?: string }
const at = (n: number, digits = 2) => n.toFixed(digits);
export const LIVE_MAPS: LiveMap[] = [
  { name: 'USGS earthquake map', note: 'Strong earthquakes of the last week', kinds: ['quake'], url: (lat, lng) => `https://earthquake.usgs.gov/earthquakes/map/?extent=${at(Math.max(-85, lat - 12))},${at(lng - 20)}&extent=${at(Math.min(85, lat + 12))},${at(lng + 20)}&range=week&magnitude=4.5&list=false&map=true` },
  { name: 'NASA fire map', note: 'Fires that satellites saw in the last day', kinds: ['fire'], url: (lat, lng) => `https://firms.modaps.eosdis.nasa.gov/map/#d:24hrs;@${at(lng, 1)},${at(lat, 1)},7.0z` },
  { name: 'Windy', note: 'Wind, rain, clouds and waves', url: (lat, lng) => `https://www.windy.com/?${at(lat, 3)},${at(lng, 3)},7` },
  { name: 'Zoom Earth', note: 'Live satellite pictures and storms', url: (lat, lng) => `https://zoom.earth/maps/satellite/#view=${at(lat)},${at(lng)},6z` },
  { name: 'Ventusky', note: 'Heat, rain and snow of the next days', url: (lat, lng) => `https://www.ventusky.com/?p=${at(lat)};${at(lng)};6` },
  { name: 'RainViewer', note: 'Rain radar, minute by minute', url: (lat, lng) => `https://www.rainviewer.com/map.html?loc=${at(lat, 4)},${at(lng, 4)},7` },
  { name: 'Earth Nullschool', note: 'The winds of the whole planet', url: (lat, lng) => `https://earth.nullschool.net/#current/wind/surface/level/orthographic=${at(lng)},${at(lat)},1200` },
];
/** Rain radar does not help with an earthquake, and a fire map says nothing about a flood. */
const DRY: EarthKind[] = ['quake', 'volcano', 'drought'];
export const mapsFor = (kind?: EarthKind) => LIVE_MAPS.filter((m) => (m.kinds ? !!kind && m.kinds.includes(kind) : !(kind && DRY.includes(kind) && m.name === 'RainViewer'))).slice(0, kind ? 4 : 5);
