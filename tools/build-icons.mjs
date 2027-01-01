// Copies the few Lucide icons the app uses (ISC licence) into src/data/icons.json
import { readFileSync, writeFileSync } from 'node:fs';
const names = 'maximize-2 headphones bookmark share-2 check circle chevron-down chevron-right chevron-left x search newspaper feather history user play pause skip-forward type image bell globe plus trash-2 external-link info list rotate-ccw mail arrow-up book-open smile refresh-cw sun moon cloud-sun cloud-moon cloud cloud-fog cloud-drizzle cloud-rain cloud-rain-wind cloud-snow cloud-hail cloud-lightning wind thermometer flame waves mountain activity snowflake triangle-alert map-pin locate-fixed pencil circle-user languages lock trophy trending-up trending-down calendar lightbulb chart-line quote coffee skip-back radio timer'.split(' ');
const out = {};
for (const n of names) {
  const svg = readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8');
  out[n] = [...svg.matchAll(/<(path|circle|line|rect|polyline|polygon)\s([^>]*?)\/>/g)].map(([, tag, attrs]) => {
    const a = Object.fromEntries([...attrs.matchAll(/([a-z0-9]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    return [tag, a];
  });
}
writeFileSync('src/data/icons.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'icons', JSON.stringify(out).length, 'bytes');
