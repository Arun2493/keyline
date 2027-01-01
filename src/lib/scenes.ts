import type { Scene, Topic } from '../types';

/**
 * Drawings for stories without a photo that fits. Each shows what the story is about.
 * A drawing is a list of shapes on a field of 400 by 220: a tone, a path, and a width when it is a line.
 * Tones: k is black, m the colour of the topic, p a paler version of it, w white.
 */
export type Tone = 'k' | 'm' | 'p' | 'w';
export type Shape = [Tone, string, number?];

const n1 = (x: number) => +x.toFixed(1);
const c = (x: number, y: number, r: number) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const b = (x: number, y: number, w: number, h: number, q = 0) => (q
  ? `M${n1(x + q)} ${y}h${n1(w - 2 * q)}a${q} ${q} 0 0 1 ${q} ${q}v${n1(h - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${q}h${n1(2 * q - w)}a${q} ${q} 0 0 1 ${-q} ${-q}v${n1(2 * q - h)}a${q} ${q} 0 0 1 ${q} ${-q}Z`
  : `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`);
const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const each = (n: number, f: (i: number) => Shape[]) => Array.from({ length: n }, (_, i) => f(i)).flat();
const land = (y: number) => b(-200, y, 800, 260 - y);
const wave = (y: number, a = 10) => `M-200 ${y}${many(20, () => `q10 ${-a} 20 0t20 0`)}`;
const water = (y: number, a = 10) => `${wave(y, a)}V260H-200Z`;
/** Points turned by some degrees and put in place. */
const turned = (points: [number, number][], deg: number, x: number, y: number) => {
  const s = Math.sin((deg * Math.PI) / 180), k = Math.cos((deg * Math.PI) / 180);
  return points.map(([a, d], i) => `${i ? 'L' : 'M'}${n1(x + a * k - d * s)} ${n1(y + a * s + d * k)}`).join('');
};
const around = (n: number, x: number, y: number, from: number, to: number, start = 0) => many(n, (i) => {
  const a = start + (i * 2 * Math.PI) / n;
  return `M${n1(x + from * Math.cos(a))} ${n1(y + from * Math.sin(a))}L${n1(x + to * Math.cos(a))} ${n1(y + to * Math.sin(a))}`;
});
const shape = (sides: number, x: number, y: number, r: number, start = -Math.PI / 2) => `${many(sides, (i) => `${i ? 'L' : 'M'}${n1(x + r * Math.cos(start + (i * 2 * Math.PI) / sides))} ${n1(y + r * Math.sin(start + (i * 2 * Math.PI) / sides))}`)}Z`;
/** Drawn with an edge in the colour of the field, so shapes that overlap stay apart. */
const cut = (d: string, tone: Tone = 'k', edge = 6): Shape[] => [['m', d, edge], [tone, d]];
const person = (x: number, y: number, r: number): Shape[] => [...cut(b(x - r * 1.5, y + r * 0.82, r * 3, 140, r * 1.1)), ...cut(c(x, y, r))];
const pine = (x: number, y: number, s: number) => `M${x} ${y}L${x + 22 * s} ${y + 34 * s}H${x + 12 * s}L${x + 30 * s} ${y + 64 * s}H${x + 17 * s}L${x + 38 * s} ${y + 98 * s}H${x + 6 * s}V${y + 116 * s}H${x - 6 * s}V${y + 98 * s}H${x - 38 * s}L${x - 17 * s} ${y + 64 * s}H${x - 30 * s}L${x - 12 * s} ${y + 34 * s}H${x - 22 * s}Z`;
const cloud = (x: number, y: number, s = 1) => c(x - 52 * s, y + 14 * s, 30 * s) + c(x - 14 * s, y - 10 * s, 40 * s) + c(x + 34 * s, y, 32 * s) + c(x + 64 * s, y + 20 * s, 24 * s) + b(x - 52 * s, y + 4 * s, 116 * s, 40 * s);
const SKYLINE = 'M-200 260V178H-150V150H-112V178H-70V132H-40V166H2V140H40V170H70V116H84V98H92V116H108V170H140V142H176V168H204V126H236V168H268V146H300V174H330V120H344V104H352V120H368V174H402V148H440V176H480V130H520V166H600V260Z';

export const DRAWINGS: Record<Scene, Shape[]> = {
  // ---- Nature and weather ----
  flood: [
    ['p', b(66, 80, 84, 100)], ['k', 'M52 84L108 38L164 84Z'], ['k', b(82, 98, 20, 24) + b(114, 98, 20, 24)],
    ['k', b(202, 92, 128, 100) + 'M184 96L266 36L348 96Z'], ['p', b(220, 110, 22, 24) + b(255, 110, 22, 24) + b(290, 110, 22, 24)],
    ['m', water(150)], ['k', water(160)], ['m', wave(184, 8), 4], ['m', wave(206, 8), 4],
  ],
  storm: [
    ['k', cloud(196, 66, 1.25)],
    ['k', 'M116 138l-16 40M150 138l-22 56M266 138l-16 40M300 138l-22 56', 9],
    ...cut('M212 92L164 158H194L174 214L246 136H214L240 92Z', 'p', 7),
  ],
  heat: [
    ['p', c(286, 74, 40)], ['p', around(12, 286, 74, 52, 72), 8],
    ['k', 'M-200 156Q200 134 600 156V260H-200Z'],
    ['m', 'M34 152l28 30l-12 40M62 182l54 6l28-40M116 188l12 40M196 144l-10 36l46 20l-6 40M232 200l60-10l20-42M292 190l22 40M362 146l-14 44l32 34', 4],
    ['k', 'M112 146V72M112 108L84 80L68 84M84 80L86 54M112 92L140 64L160 66M140 64L136 40M112 72L102 48', 7],
  ],
  fire: [
    ['k', pine(56, 96, 1) + pine(344, 96, 1) + pine(-24, 110, 0.9) + pine(424, 110, 0.9)],
    ...cut('M202 18C214 64 272 92 272 148C272 190 242 214 200 214C158 214 128 190 128 148C128 120 146 104 154 80C162 98 172 106 182 108C174 76 186 46 202 18Z', 'k', 8),
    ['m', 'M206 94C210 122 240 138 240 170C240 194 222 210 200 210C178 210 160 194 160 170C160 152 176 142 180 122C188 134 194 138 200 138C196 122 198 106 206 94Z'],
    ['p', 'M204 150C206 164 220 172 220 186C220 199 211 208 200 208C189 208 180 199 180 187C180 176 190 172 192 160C196 165 199 167 201 167C200 161 201 155 204 150Z'],
    ['k', land(208)],
  ],
  quake: [
    ['p', 'M92 178L70 62L150 46L174 178Z'], ['k', 'M90 80l20-4 4 22-20 4zM122 74l20-4 4 22-20 4zM98 118l20-4 4 22-20 4zM130 112l20-4 4 22-20 4z'],
    ['k', 'M216 178L238 30L330 46L312 178Z'], ['p', 'M256 54l20 3-3 22-20-3zM290 60l20 3-3 22-20-3zM250 96l20 3-3 22-20-3zM284 102l20 3-3 22-20-3z'],
    ['m', 'M292 38L276 84L294 98L268 132L282 150L270 180', 6],
    ['k', 'M-200 176H184L172 198L196 214L184 260H-200ZM204 176H600V260H200L214 214L190 198Z'],
    ['k', 'M178 158l12 8-6 10h-16zM330 164l14 2 4 10h-22z'],
  ],
  volcano: [
    ['p', c(150, 44, 24) + c(188, 22, 34) + c(232, 34, 30) + c(270, 16, 26) + c(306, 34, 18)],
    ['k', 'M-60 232L154 84H246L460 232V260H-60Z'],
    ['p', 'M154 84H246L266 98C250 100 252 132 238 134C224 136 228 108 214 108C202 108 210 172 194 172C178 172 188 118 174 116C162 114 164 130 152 128C140 126 146 104 134 98Z'],
    ['k', 'M200 74V56M168 74L156 54M232 74L244 54', 8],
  ],
  snow: [
    ['p', 'M-200 190Q60 150 240 182T600 176V260H-200Z'], ['p', c(70, 50, 9) + c(112, 120, 7) + c(330, 44, 8) + c(300, 128, 9) + c(42, 128, 6) + c(364, 104, 7)],
    ['k', many(6, (i) => { const a = (i * Math.PI) / 3 + Math.PI / 2, p = (r: number, t = 0) => `${n1(200 + r * Math.cos(a + t))} ${n1(98 + r * Math.sin(a + t))}`; return `M200 98L${p(82)}M${p(46)}L${p(68, 0.42)}M${p(46)}L${p(68, -0.42)}`; }), 10],
  ],
  weather: [
    ['p', c(262, 74, 40)], ['p', around(12, 262, 74, 52, 70), 8],
    ...cut(cloud(180, 124, 1.35), 'k', 10),
  ],
  // ---- War, power and law ----
  strike: [
    ['p', c(300, 168, 74)], ['k', SKYLINE],
    ['p', turned([[-62, -9], [-420, -40], [-420, 40], [-62, 9]], 36, 176, 62)],
    ['k', `${turned([[-58, -12], [34, -12], [52, -7], [66, 0], [52, 7], [34, 12], [-58, 12]], 36, 176, 62)}Z${turned([[-60, -10], [-76, -30], [-50, -30], [-28, -10]], 36, 176, 62)}Z${turned([[-60, 10], [-76, 30], [-50, 30], [-28, 10]], 36, 176, 62)}Z`],
    ['m', turned([[24, -13], [24, 13]], 36, 176, 62), 4],
  ],
  soldiers: each(3, (i) => {
    const x = [98, 302, 200][i], y = [104, 104, 84][i], s = [0.94, 0.94, 1.14][i];
    return [
      ...cut(`M${x - 66 * s} 260V${y + 104 * s}Q${x - 62 * s} ${y + 66 * s} ${x - 26 * s} ${y + 60 * s}H${x + 26 * s}Q${x + 62 * s} ${y + 66 * s} ${x + 66 * s} ${y + 104 * s}V260Z`, 'k', 7),
      ['p', `M${x - 27 * s} ${y + 8 * s}H${x + 27 * s}V${y + 30 * s}Q${x + 24 * s} ${y + 58 * s} ${x} ${y + 62 * s}Q${x - 24 * s} ${y + 58 * s} ${x - 27 * s} ${y + 30 * s}Z`] as Shape,
      ...cut(`M${x - 44 * s} ${y + 16 * s}C${x - 48 * s} ${y - 58 * s} ${x + 48 * s} ${y - 58 * s} ${x + 44 * s} ${y + 16 * s}L${x + 30 * s} ${y + 8 * s}H${x - 30 * s}Z`, 'k', 5),
      ['k', `M${x - 29 * s} ${y + 14 * s}Q${x - 24 * s} ${y + 56 * s} ${x} ${y + 58 * s}Q${x + 24 * s} ${y + 56 * s} ${x + 29 * s} ${y + 14 * s}`, 4 * s] as Shape,
    ];
  }),
  talks: [
    ['k', `${b(70, 26, 166, 100, 24)}M100 120L84 168L146 124Z`], ['m', c(114, 76, 10) + c(153, 76, 10) + c(192, 76, 10)],
    ...cut(`${b(186, 90, 150, 84, 22)}M300 168L324 206L258 172Z`, 'p', 9), ['k', `${b(210, 114, 102, 10, 5)}${b(210, 138, 66, 10, 5)}`],
  ],
  vote: [
    ['k', `${b(84, 116, 232, 110, 6)}${b(70, 104, 260, 26, 6)}`], ['m', b(128, 112, 144, 10, 5)], ['m', 'M70 134H330', 4],
    ['w', b(146, 14, 108, 103)], ['k', 'M170 62L192 84L232 38', 12],
    ['p', 'M200 150l8 18 20 2-15 13 5 19-18-10-18 10 5-19-15-13 20-2z'],
  ],
  government: [
    ['p', b(90, 112, 220, 66)], ['k', `${b(54, 194, 292, 14)}${b(74, 178, 252, 16)}${many(7, (i) => b(88 + i * 34.7, 112, 16, 66))}M66 112L200 62L334 112Z`],
    ['p', c(200, 92, 10)], ['k', 'M160 66A40 36 0 0 1 240 66Z'], ['k', 'M200 32V4', 5], ['p', 'M203 4H236V22H203Z'], ['k', land(208)],
  ],
  court: [
    ['k', 'M200 34V194', 11], ['k', `${b(138, 192, 124, 16, 8)}${c(200, 30, 14)}`], ['k', 'M88 62Q144 64 200 46Q256 64 312 62', 9],
    ['k', 'M88 62L50 136M88 62L126 136M312 62L274 136M312 62L350 136', 4], ['p', 'M38 134H138A50 42 0 0 1 38 134Z'], ['k', 'M262 134H362A50 42 0 0 1 262 134Z'],
  ],
  protest: [
    ['k', 'M92 60V190M206 50V190M318 66V190', 8],
    ['p', b(48, 34, 88, 54, 4)], ['k', b(156, 14, 100, 62, 4)], ['p', b(272, 40, 92, 54, 4)],
    ['k', 'M62 52H122M62 68H102', 7], ['m', 'M172 36H240M172 54H220', 7], ['k', 'M286 58H350M286 74H326', 7],
    ...each(9, (i) => person(-60 + i * 62, 146, 19)), ...each(9, (i) => person(-30 + i * 62, 182, 22)),
  ],
  police: [
    ['p', 'M176 112L-200 -30V160ZM224 112L600 -30V160Z'], ['k', 'M200 28V4M262 48L280 28M138 48L120 28', 9],
    ...cut('M140 172V110A60 60 0 0 1 260 110V172Z', 'k', 8), ['m', 'M164 158V112A38 38 0 0 1 196 74', 9], ['k', b(108, 168, 184, 30, 8)], ['k', land(196)],
  ],
  border: [
    ['p', 'M-200 150Q0 122 200 146T600 130V260H-200Z'], ['k', land(204)],
    ['k', 'M36 112L420 50V78L36 140Z'], ['p', many(6, (i) => { const x = 76 + i * 60, y = (q: number) => 112 - (q - 36) * 0.1615; return `M${x} ${n1(y(x))}L${x + 28} ${n1(y(x + 28))}L${x + 14} ${n1(y(x + 14) + 28)}L${x - 14} ${n1(y(x - 14) + 28)}Z`; })],
    ...cut(b(76, 82, 40, 130, 4), 'k', 6), ['m', c(96, 116, 8)], ['m', 'M96 146V190', 5],
  ],
  people: each(4, (i) => {
    const [x, y, s] = [[104, 72, 1.12], [174, 60, 1.22], [246, 104, 0.8], [306, 68, 1.14]][i];
    return [['k', c(x, y, 17 * s)], ['k', `M${x - 26 * s} ${y + 60 * s}Q${x - 26 * s} ${y + 24 * s} ${x} ${y + 24 * s}T${x + 26 * s} ${y + 60 * s}V${y + 78 * s}H${x + 16 * s}V${210}H${x + 3 * s}V${y + 92 * s}H${x - 3 * s}V${210}H${x - 16 * s}V${y + 78 * s}H${x - 26 * s}Z`], ...(i % 2 ? [] : [['p', b(x - 42 * s, y + 80 * s, 30 * s, 34 * s, 4)] as Shape])] as Shape[];
  }).concat([['k', land(208)]]),
  // ---- Travel and transport ----
  ship: [
    ...each(21, (i) => { const r = Math.floor(i / 7), k = i % 7; return r === 2 && (k < 1 || k > 5) ? [] : [[(k + r * 2) % 3 ? 'k' : 'p', b(62 + k * 33, 122 - r * 24, 31, 22)] as Shape]; }),
    ['k', `${b(302, 56, 44, 90)}M20 146H378L344 206H56Z`], ['p', b(310, 68, 28, 10)], ['k', 'M324 56V30', 5], ['p', water(192, 9)], ['k', wave(208, 8), 4],
  ],
  plane: [
    ['p', cloud(66, 48, 0.62) + cloud(352, 164, 0.74)],
    ['k', `${turned([[96, 0], [84, -11], [60, -13], [20, -13], [-32, -94], [-54, -94], [-26, -13], [-70, -11], [-94, -40], [-108, -40], [-98, 0], [-108, 40], [-94, 40], [-70, 11], [-26, 13], [-54, 94], [-32, 94], [20, 13], [60, 13], [84, 11]], -28, 200, 106)}Z`],
  ],
  train: [
    ['k', 'M150 200L112 260M250 200L288 260M132 224H268', 8], ['k', b(126, 16, 148, 176, 30)], ['p', b(144, 46, 112, 62, 12)], ['m', c(156, 142, 11) + c(244, 142, 11)], ['m', b(176, 26, 48, 9, 4.5)], ['m', b(176, 138, 48, 8, 4)], ['k', b(142, 186, 116, 18, 6)],
  ],
  car: [
    ['k', 'M52 168V132C52 116 64 110 82 108L112 66C118 58 126 54 138 54H226C238 54 246 58 254 66L290 104C326 108 350 114 350 138V168Z'],
    ['p', 'M132 74H174V104H108L126 78C128 75 130 74 132 74ZM188 74H224C230 74 234 75 238 79L262 104H188Z'],
    ...cut(c(116, 168, 28), 'k', 8), ...cut(c(286, 168, 28), 'k', 8), ['p', c(116, 168, 11) + c(286, 168, 11)], ['k', land(194)], ['m', many(8, (i) => b(-120 + i * 84, 206, 44, 5)),],
  ],
  bus: [
    ['k', b(58, 46, 284, 126, 18)], ['p', many(4, (i) => b(78 + i * 49, 66, 40, 38, 5)) + b(276, 66, 50, 62, 6)], ['m', b(58, 120, 206, 9)], ['m', b(330, 142, 12, 14, 3)],
    ...cut(c(118, 170, 26), 'k', 8), ...cut(c(282, 170, 26), 'k', 8), ['p', c(118, 170, 10) + c(282, 170, 10)], ['k', land(194)], ['m', many(8, (i) => b(-120 + i * 84, 206, 44, 5))],
  ],
  // ---- Money and work ----
  oil: [
    ['p', b(212, 74, 100, 132, 6)], ['k', 'M212 74H312M206 116H318M206 160H318M212 204H312', 8],
    ...cut(b(96, 46, 116, 160, 8), 'k', 8), ['m', 'M96 94H212M96 152H212', 5], ['m', 'M154 104C162 118 170 124 170 134A16 16 0 0 1 138 134C138 124 146 118 154 104Z'], ['k', land(204)],
  ],
  power: [
    ['k', 'M-200 40Q-20 92 146 60M146 60Q200 66 254 60M254 60Q420 92 600 40M-200 78Q-20 130 132 98M268 98Q420 130 600 78', 4],
    ['k', 'M200 14L162 206M200 14L238 206M146 60H254M132 98H268M184 98L232 172M216 98L168 172M190 60L212 98M210 60L188 98M168 172H232', 7], ['p', c(146, 60, 8) + c(254, 60, 8) + c(132, 98, 8) + c(268, 98, 8)], ['k', land(204)],
  ],
  wind: [
    ['p', 'M-200 176Q40 130 220 166T600 150V260H-200Z'],
    ...[[136, 78, 62, 0.3], [262, 54, 78, 0.9], [350, 104, 44, 0.1]].flatMap(([x, y, r, a]): Shape[] => [['k', `M${x} ${y}V230`, r / 9], ['k', many(3, (i) => { const t = a + (i * 2 * Math.PI) / 3, q = (d: number, o: number) => `${n1(x + d * Math.cos(t) - o * Math.sin(t))} ${n1(y + d * Math.sin(t) + o * Math.cos(t))}`; return `M${q(2, -2)}L${q(r * 0.3, -r * 0.1)}L${q(r, 0)}L${q(r * 0.3, r * 0.04)}Z`; }) + c(x, y, r / 11)]]),
  ],
  nuclear: [
    ['p', cloud(134, 34, 0.7) + cloud(268, 22, 0.8)], ['k', 'M70 208C92 152 96 118 88 70H182C174 118 178 152 200 208ZM212 208C232 152 236 118 228 82H314C306 118 310 152 332 208Z'], ['m', 'M90 78H180M230 90H312', 4], ['p', b(96, 176, 12, 32) + b(126, 176, 12, 32) + b(156, 176, 12, 32)], ['k', land(204)],
  ],
  factory: [
    ['p', c(126, 34, 16) + c(152, 18, 22) + c(190, 24, 16) + c(80, 44, 14) + c(56, 30, 20)], ['k', `${b(70, 62, 24, 120)}${b(116, 52, 24, 120)}M52 208V134L116 100V134L180 100V134L244 100V208ZM244 118H352V208H244Z`],
    ['p', many(4, (i) => b(72 + i * 42, 158, 26, 20)) + b(266, 138, 26, 20) + b(306, 138, 26, 20) + b(284, 172, 30, 36)], ['k', land(206)],
  ],
  mine: [
    ['p', 'M210 206L252 134L306 118L356 158L392 206Z'], ['k', 'M8 206L50 150L104 136L158 156L196 146L252 178L270 206Z'], ['m', 'M104 136L122 172L158 156M122 172L112 206M196 146L190 180L208 206', 4],
    ['k', 'M138 172L268 42', 13], ...cut('M196 20C250 20 296 60 300 118C288 82 256 48 196 20Z', 'k', 6), ['k', 'M196 20C250 20 296 60 300 118C284 84 256 50 196 20Z', 6], ['k', land(204)],
  ],
  money: [
    ['p', b(158, 22, 200, 104, 8)], ['k', c(258, 74, 30)], ['p', b(253, 54, 10, 40)], ['k', b(172, 34, 20, 9, 3) + b(324, 105, 20, 9, 3)],
    ...each(7, (i) => cut(b(56, 190 - i * 16, 92, 15, 7), i === 6 ? 'p' : 'k', 4)), ...each(4, (i) => cut(b(158, 190 - i * 16, 92, 15, 7), i === 3 ? 'p' : 'k', 4)), ...each(5, (i) => cut(b(260, 190 - i * 16, 92, 15, 7), i === 4 ? 'p' : 'k', 4)), ['k', land(206)],
  ],
  market: [
    ['p', b(58, 150, 42, 60) + b(118, 126, 42, 84) + b(178, 138, 42, 72) + b(238, 98, 42, 112) + b(298, 72, 42, 138)], ['k', 'M58 116L138 82L198 100L262 54L318 30', 11], ['k', 'M296 10L346 18L322 62Z'], ['k', land(206)],
  ],
  food: [
    ['k', c(200, 112, 88)], ['p', c(200, 112, 68)], ['k', c(200, 112, 42), 5],
    ['k', 'M58 18V62Q58 84 76 88Q94 84 94 62V18M76 18V88', 7], ['k', 'M76 88V202', 13], ['k', 'M318 18C342 40 344 92 330 118H318Z', 7], ['k', 'M318 18C342 40 344 92 330 118H318Z'], ['k', 'M323 118V202', 13],
  ],
  shop: [
    ['k', 'M58 36H96L136 158H300', 11], ['k', 'M104 60H342L312 134H128Z'], ['p', many(4, (i) => b(140 + i * 46, 74, 30, 18)) + many(3, (i) => b(152 + i * 48, 104, 30, 16))], ['k', c(156, 188, 17) + c(282, 188, 17)], ['m', c(156, 188, 6) + c(282, 188, 6)],
  ],
  farm: [
    ['p', c(200, 116, 62)], ['k', land(124)], ['m', many(13, (i) => `M${200 + (i - 6) * 12} 124L${200 + (i - 6) * 112} 260`), 4],
    ...[62, 338].flatMap((x): Shape[] => [['m', `M${x} 214V70`, 14], ['k', `M${x} 214V56`, 6], ...each(5, (i) => cut(`M${x} ${58 + i * 20}Q${x - 24} ${52 + i * 20} ${x - 22} ${30 + i * 20}Q${x - 2} ${36 + i * 20} ${x} ${58 + i * 20}ZM${x} ${58 + i * 20}Q${x + 24} ${52 + i * 20} ${x + 22} ${30 + i * 20}Q${x + 2} ${36 + i * 20} ${x} ${58 + i * 20}Z`, 'k', 3))]),
  ],
  // ---- Technology and science ----
  chip: [
    ['p', 'M-200 62H116V84H-200M600 142H284V164H600M-200 176H60V-20M600 40H340V260', 5], ['k', many(6, (i) => b(128 + i * 25.6, 18, 13, 184)) + many(6, (i) => b(108, 38 + i * 25.6, 184, 13))],
    ...cut(b(122, 32, 156, 156, 8), 'k', 6), ['p', b(156, 66, 88, 88, 4)], ['k', b(172, 82, 56, 56)], ['m', c(138, 48, 5)],
  ],
  phone: [
    ['k', b(138, 6, 124, 208, 20)], ['p', b(149, 30, 102, 154, 4)], ['m', b(182, 15, 36, 7, 3.5)], ['k', b(158, 42, 60, 34, 10)], ['m', b(182, 88, 60, 34, 10)], ['k', b(158, 134, 72, 34, 10)], ['m', c(200, 198, 7)],
    ['k', b(276, 34, 76, 48, 14) + 'M288 74L274 98L308 78Z'], ['p', b(48, 88, 76, 48, 14) + 'M112 128L126 152L92 132Z'], ['m', c(298, 58, 5) + c(314, 58, 5) + c(330, 58, 5)],
  ],
  robot: [
    ['k', 'M200 44V20', 7], ['k', c(200, 16, 10)], ['k', b(94, 86, 26, 54, 8) + b(280, 86, 26, 54, 8)], ...cut(b(112, 42, 176, 132, 26), 'k', 7), ['p', b(134, 66, 132, 58, 26)], ['k', c(170, 95, 14) + c(230, 95, 14)], ['m', b(164, 142, 72, 10, 5)], ['k', 'M150 174H250V190H292Q312 192 316 260H84Q88 192 108 190H150Z'],
  ],
  lock: [
    ['p', many(5, (r) => many(10, (i) => (i > 2 && i < 7 ? '' : (i * 7 + r * 5) % 3 ? b(12 + i * 40, 26 + r * 38, 7, 24, 3) : c(16 + i * 40, 38 + r * 38, 10))))],
    ['k', 'M152 104V70A48 48 0 0 1 248 70V104', 20], ['k', b(122, 96, 156, 112, 14)], ['m', `${c(200, 142, 16)}M192 148H208L215 186H185Z`],
  ],
  space: [
    ['p', c(322, 62, 34)], ['k', 'M276 82Q324 84 368 38', 7], ['p', c(56, 44, 5) + c(104, 96, 4) + c(74, 156, 6) + c(300, 150, 5) + c(352, 188, 6) + c(268, 28, 4) + c(28, 104, 4)],
    ['p', 'M178 164H222L200 222Z'], ['k', 'M200 8C234 38 242 78 238 116L232 160H168L162 116C158 78 166 38 200 8Z'], ['k', 'M164 104L130 152V182L170 154ZM236 104L270 152V182L230 154Z'], ['p', c(200, 78, 17)], ['m', 'M174 132H226', 5],
  ],
  lab: [
    ['k', b(166, 14, 68, 14, 5)], ['k', 'M176 24H224V84L290 184C298 198 290 212 274 212H126C110 212 102 198 110 184L176 84Z'], ['p', 'M154 140H246L272 180C278 190 274 198 264 198H136C126 198 122 190 128 180Z'], ['k', c(180, 172, 10) + c(212, 184, 7) + c(224, 160, 8)], ['p', c(204, 116, 6) + c(192, 96, 4)],
    ['k', b(318, 70, 30, 142, 14)], ['p', b(325, 134, 16, 70, 8)], ['k', b(312, 64, 42, 12, 5)], ['k', b(52, 104, 30, 108, 14)], ['m', b(59, 150, 16, 54, 8)], ['k', b(46, 98, 42, 12, 5)],
  ],
  virus: [
    ['k', around(12, 200, 110, 50, 84), 7], ['k', many(12, (i) => c(200 + 88 * Math.cos((i * Math.PI) / 6), 110 + 88 * Math.sin((i * Math.PI) / 6), 9))], ['k', c(200, 110, 60)], ['m', c(178, 92, 12) + c(222, 100, 9) + c(196, 134, 13) + c(232, 132, 6) + c(160, 122, 6)],
    ['p', c(52, 60, 16) + c(344, 176, 18) + c(346, 46, 10) + c(66, 172, 11)], ['p', around(8, 52, 60, 16, 28) + around(8, 344, 176, 18, 31) + around(8, 346, 46, 10, 18) + around(8, 66, 172, 11, 20), 4],
  ],
  health: [
    ['k', 'M200 204C120 150 84 112 84 72C84 38 110 18 140 18C168 18 188 32 200 56C212 32 232 18 260 18C290 18 316 38 316 72C316 112 280 150 200 204Z'], ['m', 'M-200 104H146L166 66L196 146L220 84L234 104H600', 10],
  ],
  hospital: [
    ['p', b(56, 104, 96, 108) + b(248, 104, 96, 108)], ['k', many(2, (r) => many(2, (i) => b(74 + i * 34, 122 + r * 36, 20, 20) + b(272 + i * 34, 122 + r * 36, 20, 20)))], ['k', b(128, 26, 144, 186)], ['m', 'M186 48H214V72H238V100H214V124H186V100H162V72H186Z'], ['m', b(178, 156, 44, 60)], ['k', land(208)],
  ],
  medicine: [
    ['k', `${turned([[0, -30], [62, -30]], -32, 190, 92)}A30 30 0 0 1 ${turned([[62, 30]], -32, 190, 92).slice(1)}${turned([[0, 30]], -32, 190, 92).replace('M', 'L')}Z`],
    ['p', `${turned([[0, -30], [-62, -30]], -32, 190, 92)}A30 30 0 0 0 ${turned([[-62, 30]], -32, 190, 92).slice(1)}${turned([[0, 30]], -32, 190, 92).replace('M', 'L')}Z`],
    ['k', c(306, 146, 34)], ['m', 'M282 146H330', 6], ['k', c(92, 172, 26)], ['m', 'M76 184L108 160', 6], ['p', c(318, 48, 24)], ['k', 'M302 48H334', 5], ['m', turned([[14, -17], [54, -17]], -32, 190, 92), 7],
  ],
  // ---- Nature ----
  animal: [
    ['k', 'M200 104C240 104 276 142 276 172C276 196 256 204 238 202C224 200 214 194 200 194C186 194 176 200 162 202C144 204 124 196 124 172C124 142 160 104 200 104Z'],
    ['k', 'M168 32A20 29 -8 1 1 167 90A20 29 -8 1 1 168 32ZM232 32A20 29 8 1 0 233 90A20 29 8 1 0 232 32ZM110 76A18 26 -24 1 1 128 128A18 26 -24 1 1 110 76ZM290 76A18 26 24 1 0 272 128A18 26 24 1 0 290 76Z'],
    ['p', c(48, 60, 8) + c(352, 60, 8) + c(36, 160, 6) + c(364, 160, 6)],
  ],
  forest: [
    ['p', many(9, (i) => pine(-80 + i * 72, 40 + (i % 2) * 16, 1.3))], ['k', many(8, (i) => pine(-36 + i * 72, 62 + (i % 3) * 14, 1.3))], ['k', land(204)],
  ],
  sea: [
    ['p', c(306, 56, 30)], ['k', 'M200 206C196 156 190 126 160 108C132 92 104 96 82 60C122 50 172 62 200 92C228 62 278 50 318 60C296 96 268 92 240 108C210 126 204 156 200 206Z'], ['k', 'M178 210C184 176 184 150 176 128H224C216 150 216 176 222 210Z'],
    ['m', water(162)], ['k', water(172)], ['m', wave(194, 8), 4], ['m', wave(214, 8), 4],
  ],
  // ---- Sport ----
  football: [
    ['k', c(200, 104, 88)], ['p', shape(5, 200, 104, 34)], ['p', around(5, 200, 104, 34, 62, -Math.PI / 2), 7],
    ['p', many(5, (i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5, q = (r: number, t: number) => `${n1(200 + r * Math.cos(a + t))} ${n1(104 + r * Math.sin(a + t))}`; return `M${q(62, 0)}L${q(80, 0.34)}A80 80 0 0 0 ${q(80, -0.34)}Z`; })], ['k', land(204)],
  ],
  cricket: [
    ['p', b(210, 60, 14, 150, 4) + b(244, 60, 14, 150, 4) + b(278, 60, 14, 150, 4)], ['k', b(206, 48, 44, 9, 4) + b(252, 48, 44, 9, 4)], ['k', land(204)],
    ['k', `${turned([[-19, -46], [19, -46], [21, 78], [14, 88], [-14, 88], [-21, 78]], 28, 128, 122)}Z`], ['k', turned([[0, -42], [0, -112]], 28, 128, 122), 13], ['m', turned([[0, -34], [0, 80]], 28, 128, 122), 4], ...cut(c(330, 170, 23), 'k', 5), ['m', 'M316 156Q332 170 318 186M328 152Q346 170 332 190', 4],
  ],
  race: [
    ['k', 'M88 8V230', 11], ['p', 'M94 22Q160 -4 226 26T352 24V154Q290 186 226 158T94 154Z'],
    ['k', many(4, (r) => many(8, (i) => { if ((i + r) % 2) return ''; const x = 94 + i * 32.25, h = 33, y = (q: number) => 22 + 20 * Math.sin(((q - 94) / 258) * 2 * Math.PI + Math.PI) * 0.7; return `M${n1(x)} ${n1(y(x) + r * h)}L${n1(x + 32.25)} ${n1(y(x + 32.25) + r * h)}V${n1(y(x + 32.25) + (r + 1) * h)}L${n1(x)} ${n1(y(x) + (r + 1) * h)}Z`; }))],
  ],
  trophy: [
    ['p', around(14, 200, 88, 104, 134), 8], ['k', 'M140 44H96C96 92 120 112 152 112M260 44H304C304 92 280 112 248 112', 11], ['k', 'M134 22H266C266 92 250 140 200 140C150 140 134 92 134 22Z'], ['k', b(188, 134, 24, 40)], ['k', b(152, 170, 96, 20, 5) + b(136, 190, 128, 20, 5)], ['m', 'M200 46l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z'],
  ],
  // ---- Life ----
  house: [
    ['p', `${b(34, 112, 92, 100)}M20 116L80 66L140 116Z${b(274, 112, 92, 100)}M260 116L320 66L380 116Z`], ['k', b(54, 134, 20, 24) + b(86, 134, 20, 24) + b(294, 134, 20, 24) + b(326, 134, 20, 24)],
    ...cut(`${b(138, 92, 124, 130)}M118 98L200 24L282 98Z${b(236, 34, 18, 40)}`, 'k', 8), ['p', b(156, 112, 32, 32) + b(212, 112, 32, 32)], ['m', b(184, 162, 32, 50)], ['k', land(208)],
  ],
  school: [
    ['k', 'M112 116V168C112 200 288 200 288 168V116Z'], ...cut('M200 26L364 92L200 158L36 92Z', 'k', 7), ['p', 'M200 92L330 104V160', 6], ['p', c(330, 170, 11)], ['p', c(200, 92, 8)],
  ],
  book: [
    ['k', 'M200 52C164 26 104 24 60 38V186C104 172 164 176 200 204C236 176 296 172 340 186V38C296 24 236 26 200 52Z'], ['p', 'M190 62C160 42 112 40 74 50V168C112 160 160 164 190 184ZM210 62C240 42 288 40 326 50V168C288 160 240 164 210 184Z'],
    ['k', 'M92 76Q136 70 172 86M92 102Q136 96 172 112M92 128Q136 122 172 138M308 76Q264 70 228 86M308 102Q264 96 228 112M308 128Q264 122 228 138', 6],
  ],
  paper: [
    ['p', b(108, 36, 220, 168, 4)], ['k', b(84, 18, 220, 188, 4)], ['p', b(102, 36, 184, 22)], ['p', b(102, 74, 88, 72)], ['p', many(5, (i) => b(204, 74 + i * 16, 82, 7)) + many(2, (i) => b(102, 160 + i * 16, 184, 7))], ['k', 'M106 142L132 106L150 126L164 112L186 142Z'],
  ],
  museum: [
    ['k', 'M148 34L200 4L252 34', 5], ['k', b(82, 32, 236, 160, 4)], ['p', b(100, 50, 200, 124)], ['m', c(252, 88, 18)], ['k', 'M100 174V146L150 98L186 134L214 112L300 174Z'], ['k', land(214)],
  ],
  faith: [
    ['p', c(200, 70, 62) + c(112, 98, 46) + c(288, 98, 46)], ['k', b(180, 108, 40, 98, 4) + b(94, 132, 36, 74, 4) + b(270, 132, 36, 74, 4)], ['k', 'M200 108V94M112 132V120M288 132V120', 5],
    ['k', 'M200 34C212 54 220 64 220 78A20 20 0 0 1 180 78C180 64 188 54 200 34ZM112 72C121 87 127 95 127 106A15 15 0 0 1 97 106C97 95 103 87 112 72ZM288 72C297 87 303 95 303 106A15 15 0 0 1 273 106C273 95 279 87 288 72Z'], ['k', land(204)],
  ],
  city: [
    ['p', c(292, 62, 36)], ['k', SKYLINE], ['p', many(3, (r) => many(2, (i) => b(77 + i * 14, 126 + r * 14, 6, 7) + b(211 + i * 12, 134 + r * 14, 6, 7) + b(337 + i * 14, 130 + r * 14, 6, 7)))], ['k', land(196)],
  ],
  world: [
    ['p', c(200, 108, 92)], ['k', c(200, 108, 92), 8], ['k', 'M108 108H292M122 62Q200 84 278 62M122 154Q200 132 278 154M200 16V200M200 16C152 46 152 170 200 200M200 16C248 46 248 170 200 200', 6],
  ],
};

export const SCENES = Object.keys(DRAWINGS) as Scene[];

/** What the words of a story point to, for editions that carry no scene. The first rule that fits the headline wins. */
const RULES: [Scene, RegExp][] = [
  ['volcano', /\b(volcan\w*|eruptions?|erupts?|lava)\b/i],
  ['quake', /\b(earthquakes?|quakes?|aftershocks?|tsunamis?)\b/i],
  ['flood', /\b(floods?|flood(ing|ed)|landslides?|mudslides?|monsoons?)\b/i],
  ['fire', /\b(wildfires?|bushfires?|blazes?|firefighters?|fires? (kill|in|at|on|destroy|rip|break|sweep|tear)\w*)\b/i],
  ['snow', /\b(snow\w*|blizzards?|cold snap|ice storm|avalanches?|freezing)\b/i],
  ['nuclear', /\b(nuclear (power|plant|reactor|energy)|reactors?|uranium|chernobyl|fukushima)\b/i],
  ['strike', /\b(air ?strikes?|missiles?|drones?|bomb(s|ed|ing|ings|er)?|warplanes?|shelling|rockets? (hit|fire|attack)\w*|explosions?|blasts?|strikes (on|in|hit|kill)|bombard\w*|air raids?)\b/i],
  ['vote', /\b(elections?|votes?|voters?|voting|ballots?|polling|polls|referendums?|run-?offs?)\b/i],
  ['protest', /\b(protest\w*|demonstrat(ors?|ions?)|marches|rall(y|ies)|riots?|unrest|walkouts?|on strike|general strike|strikers|unions?)\b/i],
  ['virus', /\b(virus\w*|outbreaks?|epidemics?|pandemics?|ebola|measles|cholera|covid\w*|flu|mpox|malaria|dengue|bird flu)\b/i],
  ['medicine', /\b(drugs? (trial|approv|maker|price|for)\w*|vaccin\w*|medicines?|pills?|treatments?|antibiotics?|obesity|insulin)\b/i],
  ['hospital', /\b(hospitals?|surgeons?|surger(y|ies)|patients?|clinics?|nurses?|doctors?)\b/i],
  ['space', /\b(space\w*|nasa|rockets?|satellites?|astronauts?|moon|mars|telescopes?|galax(y|ies)|asteroids?|orbit|planets?)\b/i],
  ['soldiers', /\b(soldiers?|troops|army|armies|military|war|wars|warfare|weapons?|arsenals?|invasions?|invade\w*|interventions?|arms (?:race|control|deals?)|deterrence|ceasefire|truce|militants?|rebels?|fighters|offensive|nato|peacekeep\w*|jihadist\w*|junta|boko haram|prisoners of war)\b/i],
  ['court', /\b(courts?|on trial|trials?|judges?|verdicts?|sentenced?|lawsuits?|sues?|sued|prosecut\w*|convict\w*|jail\w*|prisons?|guilty|appeals?|charged)\b/i],
  ['police', /\b(police|policing|repression|informers?|informants?|snitch\w*|surveillance|entrapment|secret services?|security services?|arrest\w*|murder\w*|shootings?|gunm[ae]n|robber\w*|smuggl\w*|cartels?|crimes?|gangs?|kidnap\w*|fraud|cocaine)\b/i],
  ['border', /\b(borders?|migrants?|migration|refugees?|asylum|deport\w*|visas?|immigration|customs)\b/i],
  ['cricket', /\b(cricket\w*|wickets?|innings|t20|test match|ipl)\b/i],
  ['football', /\b(football\w*|soccer|premier league|la liga|bundesliga|champions league|world cup|goalkeeper|striker|fifa|uefa|afcon)\b/i],
  ['race', /\b(formula 1|f1|grand prix|motogp|races?|cycling|tour de france|marathons?|sprint\w*)\b/i],
  ['lock', /\b(hack\w*|cyber\w*|data (leak|breach|theft)|passwords?|privacy|malware|ransomware|spy ?ware)\b/i],
  ['robot', /\b(artificial intelligence|ai|chatbots?|robots?|openai|chatgpt|anthropic|deepfakes?)\b/i],
  ['chip', /\b(chips?|semiconductors?|nvidia|tsmc|processors?|comput(ers?|ing)|quantum)\b/i],
  ['phone', /\b(smartphones?|phones?|iphones?|apps?|social media|tiktok|instagram|facebook|whatsapp|youtube|internet|telecom\w*)\b/i],
  ['wind', /\b(wind (farm|power|turbine)s?|solar|renewables?|green energy|clean energy)\b/i],
  ['oil', /\b(oil|crude|opec|petrol|fuel|gasoline|gas (field|pipeline|price)s?|pipelines?|lng)\b/i],
  ['power', /\b(electricity|power (cut|grid|plant|line)s?|blackouts?|energy)\b/i],
  ['plane', /\b(planes?|aircraft|airlines?|airports?|flights?|boeing|airbus|jets?|helicopters?|pilots?)\b/i],
  ['train', /\b(trains?|rail\w*|metro|subway|tram\w*|station)\b/i],
  ['bus', /\b((?:mini|tour |school )?bus(es)?|coach (carrying|crash\w*|trip))\b/i],
  ['car', /\b(cars?|autos|automotive|automakers?|carmakers?|vehicles?|electric vehicles?|evs?|tesla|toyota|road|highway|driverless|robotaxis?)\b/i],
  ['ship', /\b(ships?|shipping|vessels?|tankers?|ports?|ferr(y|ies)|boats?|navy|naval|cargo|strait|canal|trade|tariffs?|exports?|imports?)\b/i],
  ['mine', /\b(min(es?|ers?|ing)|gold|copper|lithium|cobalt|coal|rare earths?|diamonds?)\b/i],
  ['farm', /\b(farm\w*|cattle|cows?|soils?|fertili[sz]ers?|crops?|harvests?|wheat|rice|grain|cocoa|coffee|livestock|agricultur\w*)\b/i],
  ['food', /\b(food|hunger|famine|restaurants?|meals?|cuisine|chefs?|eat(ing)?|diet)\b/i],
  ['shop', /\b(shops?|shopping|retail\w*|supermarkets?|consumers?|stores?|cost of living|prices)\b/i],
  ['house', /\b(hous(e|es|ing)|homes?|rents?|property|tenants?|mortgages?|residence)\b/i],
  ['money', /\b(banks?|banking|money|currenc(y|ies)|dollars?|loans?|debt|tax(es|ing|ation|payers?)?|subsid(y|ies)|budget|bitcoin|crypto\w*|wages?|pensions?|remittances?)\b/i],
  ['market', /\b(stocks?|shares|markets?|inflation|interest rates?|economy|economic|gdp|growth|profits?|earnings|investors?)\b/i],
  ['factory', /\b(factor(y|ies)|manufactur\w*|industr(y|ial)|jobs?|workers?|layoffs?|plant)\b/i],
  ['forest', /\b(forests?|deforestation|trees?|amazon rainforest|rainforests?|logging)\b/i],
  ['sea', /\b(oceans?|seas?|whales?|sharks?|fish(ing|ery|eries)?|coral|reefs?|marine|coast\w*|islands?)\b/i],
  ['animal', /\b(animals?|species|wildlife|birds?|dogs?|cats?|elephants?|tigers?|lions?|bears?|wolves|zoos?|kingfishers?|pandas?)\b/i],
  ['heat', /\b(heatwaves?|heat|droughts?|hottest|dry spell|water shortages?|desert)\b/i],
  ['storm', /\b(storms?|cyclones?|hurricanes?|typhoons?|tornado(es)?|heavy rain|winds)\b/i],
  ['weather', /\b(weather|forecasts?|rain(fall|y)?|showers|temperatures?|fog)\b/i],
  ['school', /\b(schools?|students?|universit(y|ies)|teachers?|pupils?|education|exams?|college)\b/i],
  ['faith', /\b(church(es)?|mosques?|temples?|pope|bishops?|imams?|monks?|buddhis\w*|hindu\w*|islam\w*|christian\w*|christmas|ramadan|easter|pilgrim\w*|religio\w*|spiritual)\b/i],
  ['museum', /\b(museums?|paint(ings?|ers?)|art|artworks?|artists?|galler(y|ies)|exhibitions?|sculptures?|heritage|archaeolog\w*|ancient)\b/i],
  ['book', /\b(books?|novels?|harry potter|philosoph\w*|essays?|authors?|writers?|poets?|poems?|librar(y|ies)|literature|language)\b/i],
  ['paper', /\b(journalists?|journalism|newspapers?|newsrooms?|(?:biggest|fake|breaking) news|headlines|media|press freedom|broadcasters?|reporters?|censorship)\b/i],
  ['trophy', /\b(champions?|championships?|medals?|olympic\w*|titles?|tournaments?|finals?|tennis|rugby|nba|nfl|golf|boxing|athletics|chess|records?)\b/i],
  ['lab', /\b(scientists?|researchers?|stud(y|ies)|experiments?|laborator(y|ies)|physics|chemistry|biology|dna|genes?|genetic)\b/i],
  ['health', /\b(health|healthcare|disease|cancer|heart|mental|depression|anxiety|loneliness|exercises?|fitness|workouts?|sleep|smok(ing|ers?)|tobacco|medicaid|medicare|doctors?|births?|deaths?)\b/i],
  ['talks', /\b(talks|summits?|treat(y|ies)|deals?|agreements?|negotiat\w*|diploma\w*|ambassadors?|visits?|pact|meet(s|ing)?|security council|united nations|un)\b/i],
  ['government', /\b(presidents?|presidency|prime ministers?|ministers?|parliament\w*|senat(e|ors?)|congress|governments?|cabinet|laws?|bills?|coup|kings?|queens?|chancellor|leaders?|part(y|ies)|resign\w*)\b/i],
  ['people', /\b(famil(y|ies)|children|women|men|population|communit(y|ies)|villagers?|residents|workers|people)\b/i],
  ['city', /\b(fireworks|skyline|cit(y|ies)|towns?|capital|mayors?|streets?|buildings?|towers?|bridges?)\b/i],
];
const FALLBACK: Record<Topic, Scene> = { world: 'world', politics: 'government', lifestyle: 'food', business: 'market', tech: 'chip', science: 'lab', health: 'health', climate: 'weather', sport: 'trophy', culture: 'museum', entertainment: 'city' };

/** A trade war has no soldiers, and a war of words has no rockets. */
const literal = (s: string) => s.replace(/\b(trade|tariff|price|bidding|culture|turf|talent|ratings) wars?\b/gi, '$1').replace(/\b(?:war of words|tug[- ]of[- ]war|star wars|war chest|cold war)\b/gi, ' ');
/** The drawing that these words ask for. Nothing when none of them fits well. */
export function matchScene(headline: string, text: string): Scene | undefined {
  const title = literal(headline), body = literal(text);
  const inTitle = RULES.find(([, re]) => re.test(title));
  if (inTitle) return inTitle[0];
  let best: Scene | undefined, most = 1;
  for (const [s, re] of RULES) {
    const hits = body.match(new RegExp(re.source, 'gi'))?.length ?? 0;
    if (hits > most) { most = hits; best = s; }
  }
  return best;
}
export const guessScene = (headline: string, text: string, topic: Topic): Scene => matchScene(headline, text) ?? FALLBACK[topic];
