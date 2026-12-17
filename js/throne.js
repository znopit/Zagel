// The throne on Days: each month the creature that turned up most is crowned, the cape on the throne,
// and the dragon behind it reacts to which side won (MAKE, PLAY or LIVE). The last two kings stand on
// pedestals. Drawn once into a picture (colored pencil: ink lines, flat colour, paper showing through).
import { DEFS, TAGS } from './art.js';

const INK = '#2E2C29';
const P = { B: '#8E9FE0', B2: '#6F82D4', BL: '#B9C6F0', T: '#8FCBD3', T2: '#68AEB8', O: '#F2A66B', O2: '#DC8546', R: '#E8806A', R2: '#CF624D',
  Y: '#F2C84B', C: '#F4EBDA', TL: '#B9E0E2', D: '#5FB0BD', D2: '#3F8E9A', SP: '#F2A66B', M1: '#E8806A', M2: '#F2A66B', W: '#B9E0E2', WR: '#DC8546', CH: '#E8806A' };
const RUG = ['#E8806A', '#8E9FE0', '#F2A66B', '#8FCBD3', '#8E9FE0'];

// where a crown sits on each creature (in its own -40…40 drawing), and its tilt
const CROWN = { draw: [3, -39, -8], lines: [0, -21, 0], ai: [16, -26, 14], read: [0, -38, 0], sushi: [0, -16, 0], show: [0, -20, 0],
  game: [0, -15, 0], travel: [0, -21, 0], penpal: [0, -23, 0], outfit: [0, -22, 0], friends: [-10, -15, -8], lazy: [-17, -9, -8], shop: [0, -30, 0] };
const GROUP = Object.fromEntries(TAGS.map(t => [t.id, t.group]));
const NAME = { draw: 'the little witch', lines: 'Lines', ai: 'the genie', read: 'the spellbook', sushi: 'the sushi', show: 'the TV', game: 'the game controller',
  travel: 'the suitcase', penpal: 'Penn', outfit: 'the dress', friends: 'the friends', lazy: 'two cats', shop: 'the shopping bag' };
const PLURAL = { friends: 1, lazy: 1 };
const TREATY = {
  MAKE: ['The dragon took up drawing. It is not good yet.', 'The dragon asked to be in the picture. It was told to hold still.', 'The dragon now makes things too. Mostly smoke.'],
  PLAY: ['The dragon came to the party, brought nothing, ate everything.', 'The dragon lost at every game and demanded a rematch.', 'The dragon went out and has not come back. It sends postcards.'],
  LIVE: ['The dragon fell asleep mid-treaty. Terms: naps for everyone.', 'The dragon was talked into a blanket and a cup of tea.', 'The dragon agreed to everything, as long as it could stay in.'],
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---------- who rules ----------
export function reign(days, y, m) {
  const key = `${y}-${String(m + 1).padStart(2, '0')}-`;
  const count = {}, groups = { MAKE: 0, PLAY: 0, LIVE: 0 };
  for (const d of days) if (d.id.startsWith(key)) for (const t of d.tags || []) { count[t] = (count[t] || 0) + 1; if (GROUP[t]) groups[GROUP[t]]++; }
  const ranked = Object.entries(count).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return { y, m, kings: [], n: 0, groups, mood: null };
  const top = ranked[0][1];
  const kings = ranked.filter(r => r[1] === top).slice(0, 2).map(r => r[0]);
  const g = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  const mood = g[0][1] === g[1][1] ? (GROUP[kings[0]] || g[0][0]) : g[0][0];
  return { y, m, kings, n: top, groups, mood, runner: ranked.find(r => !kings.includes(r[0])) };
}
const seed = (y, m) => (y * 12 + m) * 2654435761 >>> 0;
export const treaty = r => r.mood ? TREATY[r.mood][seed(r.y, r.m) % 3] : '';
const kingName = r => r.kings.length > 1 ? `${NAME[r.kings[0]]} and ${NAME[r.kings[1]]}` : NAME[r.kings[0]];
const holds = (r, now) => now ? (r.kings.length > 1 || PLURAL[r.kings[0]] ? 'hold' : 'holds') : 'held';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// under the throne: just who holds it, and who's close behind. The treaty is the dragon's to tell (tap it).
export function caption(r) {
  if (!r.kings.length) return 'The throne is empty. Feed the bagel and someone will take it.';
  const days = n => `${n} day${n === 1 ? '' : 's'}`;
  const who = r.kings.length > 1 ? `<i>${cap(NAME[r.kings[0]])}</i> and <i>${NAME[r.kings[1]]}</i> share` : `<i>${cap(NAME[r.kings[0]])}</i> ${holds(r, true)}`;
  return `${who} the throne · ${days(r.n)}${r.runner ? `<span class="behind">close behind: ${NAME[r.runner[0]]} · ${r.runner[1]}</span>` : ''}`;
}
// a past month, on its pedestal
export function story(r) {
  const when = `<i>${MONTHS[r.m]}</i>, ${r.y}.`;
  if (!r.kings.length) return `${when} Nobody held the throne. The dragon had the month to itself.`;
  return `${when} ${cap(kingName(r))} held the throne for ${r.n} day${r.n === 1 ? '' : 's'}.<br><i>${r.mood} wins.</i> ${treaty(r)}`;
}
// ---------- the picture ----------
function S() {
  const f = [];
  return {
    f,
    shape(d, fill, w = 1.5, line = true) {
      if (fill) f.push(`<path d="${d}" fill="${fill}"/>`);
      if (line) f.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`);
    },
    line(d, w = 1.1, col = INK) { f.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`); },
    hatch(d, col, w = 1.3) { f.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity=".5"/>`); },
    raw(x) { f.push(x); },
  };
}
const n1 = v => v.toFixed(1);
function hatches(x0, y0, x1, y1, n, dx, dy) {
  let s = ''; for (let i = 0; i <= n; i++) s += `M${n1(x0 + (x1 - x0) * i / n)} ${n1(y0 + (y1 - y0) * i / n)} l${dx} ${dy} `; return s;
}
function scene(mood) {
  const s = S();
  // rug, striped like the floor in the painting
  s.shape('M10 300 C40 276 320 276 350 300 C330 322 30 322 10 300Z', P.C, 1.5, false);
  RUG.forEach((c, i) => { const yy = [286, 293, 300, 307, 313][i]; s.raw(`<path d="M${24 + i * 2} ${yy} C90 ${yy - 8} 270 ${yy - 8} ${336 - i * 2} ${yy}" fill="none" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/>`); });
  s.line('M10 300 C40 276 320 276 350 300 C330 322 30 322 10 300Z', 1.5);
  // the sun behind the throne
  s.shape('M180 18 a50 50 0 1 1 -.1 0Z', P.O);
  s.hatch(hatches(150, 40, 210, 40, 10, -14, 26), P.O2);
  for (let a = 210; a < 340; a += 30) {
    const r = Math.PI / 180 * a; s.line(`M${n1(180 + 54 * Math.cos(r))} ${n1(68 + 54 * Math.sin(r))} L${n1(180 + 64 * Math.cos(r))} ${n1(68 + 64 * Math.sin(r))}`, 1.6, P.O2);
  }
  // the dragon's wing, behind
  s.shape('M124 112 C100 70 70 52 54 62 C62 70 64 78 60 86 C72 86 78 94 74 104 C86 102 94 110 92 120 C104 116 114 120 120 128Z', P.W);
  s.line('M124 112 L54 62 M120 120 L60 86 M118 126 L74 104', 1.6, P.WR);
  s.shape('M54 62 C70 52 100 70 124 112', null, 2.4);
  // its neck, coiled behind the throne, spikes down its back
  for (let k = 0; k < 7; k++) { const y = 104 + k * 25, x = 314 + Math.sin(k * .5) * 5 - (k > 3 ? k * 1.2 : 0); s.shape(`M${n1(x)} ${n1(y)} l13 5 l-11 9z`, P.SP, 1.2); }
  s.shape('M282 100 C296 130 300 162 292 200 C286 230 270 250 240 262 L246 284 C286 272 316 242 318 200 C320 160 312 124 306 94Z', P.D);
  s.hatch(hatches(300, 120, 306, 240, 9, 8, 6), P.D2);
  s.shape('M282 102 C294 132 298 164 290 200 C284 228 268 248 242 260 L244 268 C272 256 292 232 298 200 C306 164 302 130 292 100Z', P.C, 1.2);
  for (let k = 0; k < 7; k++) s.line(`M${n1(284 + k * 1.6)} ${118 + k * 20} l${n1(9 - k * .4)} -1`, 1, P.O2);
  // the throne
  s.shape('M114 272 V128 C114 80 146 46 180 36 C214 46 246 80 246 128 V272Z', P.B);
  s.hatch(hatches(118, 140, 118, 260, 8, 10, -12), P.B2);
  s.shape('M132 228 V132 C132 98 154 74 180 66 C206 74 228 98 228 132 V228Z', P.T);
  s.hatch(hatches(138, 150, 138, 220, 6, 8, -10), P.T2);
  for (let k = 0; k < 13; k++) { const a = Math.PI * (1 - k / 12), x = 180 + 66 * Math.cos(a) * .98, y = 128 - 82 * Math.sin(a) * .98; s.shape(`M${n1(x - 5)} ${n1(y)} a5 5 0 1 1 10 0 a5 5 0 1 1 -10 0Z`, P.O, 1.1); }
  for (const [x, y] of [[122, 150], [238, 150], [122, 200], [238, 200]]) s.shape(`M${x} ${y - 5} l4 5 l-4 5 l-4 -5z`, P.R, 1.1);
  s.shape('M180 22 l5 10 l11 1 l-8 7 l3 11 l-11 -6 l-11 6 l3 -11 l-8 -7 l11 -1z', P.Y);
  // the king's cape, hung over the throne and falling onto the rug
  s.shape('M146 120 C138 160 132 200 124 236 C120 256 104 272 88 286 C110 292 136 286 150 270 L210 270 C224 286 250 292 272 286 C256 272 240 256 236 236 C228 200 222 160 214 120 C200 128 160 128 146 120Z', P.R);
  s.hatch(hatches(150, 140, 140, 260, 10, 10, -14), P.R2);
  s.line('M160 134 C156 180 150 220 140 262 M180 136 C180 190 180 230 180 268 M200 134 C204 180 210 220 220 262', 1.1);
  s.shape('M150 270 C160 280 200 280 210 270 L210 262 C200 270 160 270 150 262Z', P.O, 1.2);
  s.shape('M88 286 C110 292 136 286 150 270 L148 264 C134 280 110 284 92 280Z', P.C, 1.2);
  s.shape('M272 286 C250 292 224 286 210 270 L212 264 C226 280 250 284 268 280Z', P.C, 1.2);
  s.shape('M140 124 c-6 -8 2 -14 8 -10 c2 -6 10 -6 12 -1 c3 -5 11 -5 13 0 c3 -5 11 -5 13 0 c3 -5 11 -5 13 1 c6 -4 14 2 8 10 c4 6 -2 12 -8 10 c-3 5 -10 5 -13 1 c-3 4 -10 4 -13 0 c-3 4 -10 4 -13 0 c-3 4 -10 4 -13 -1 c-6 2 -12 -4 -8 -10Z', P.C, 1.3);
  for (const [x, y] of [[154, 124], [176, 127], [198, 124], [110, 280], [250, 280]]) s.raw(`<path d="M${x} ${y} c0 -3.4 2.4 -3.4 2.4 0 l-1.2 3.4z" fill="${INK}"/>`);
  // seat
  s.shape('M106 262 C106 248 254 248 254 262 V278 C254 288 106 288 106 278Z', P.B2);
  s.shape('M112 256 C130 246 230 246 248 256 C230 262 130 262 112 256Z', P.O, 1.2);
  s.line('M120 270 h120', 1.1, P.TL);
  for (const x of [110, 250]) s.shape(`M${x - 9} 254 a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0Z`, P.Y, 1.3);
  s.line('M116 286 v14 M244 286 v14', 4);
  // the dragon's head over the throne's shoulder
  s.shape('M246 74 C240 52 262 40 284 44 C306 48 318 64 314 84 C310 102 292 108 276 104 C268 104 262 100 256 98 C244 98 232 96 230 86 C228 78 236 74 246 74Z', P.D);
  s.hatch('M290 52 l10 14 M298 54 l8 12 M286 56 l8 14', P.D2);
  s.shape('M290 46 C292 30 306 22 318 24 C308 30 302 38 302 48Z', P.SP, 1.3);
  s.shape('M276 44 C272 30 278 20 290 16 C284 24 284 34 288 42Z', P.SP, 1.3);
  [P.M1, P.M2, P.M1].forEach((c, k) => s.shape(`M${312 + k * 2} ${56 + k * 12} C${328 + k * 2} ${54 + k * 12} 334 ${66 + k * 14} 340 ${78 + k * 16} C328 ${74 + k * 14} 322 ${70 + k * 12} ${312 + k * 2} ${68 + k * 12}Z`, c, 1.1));
  s.raw(`<ellipse cx="288" cy="90" rx="6" ry="3.6" fill="${P.CH}" opacity=".6"/><circle cx="238" cy="83" r="1.8" fill="${INK}"/><circle cx="245" cy="81" r="1.8" fill="${INK}"/>`);
  s.line('M232 92 C238 96 246 98 254 97', 1.1);
  if (mood === 'MAKE') {
    s.shape('M268 50 C264 34 300 28 312 44 C304 52 280 54 268 50Z', '#26283E', 1.3); s.line('M290 32 l2 -6', 2.6);
    s.raw(`<ellipse cx="282" cy="68" rx="6" ry="6.6" fill="${P.Y}"/><ellipse cx="280.4" cy="68.5" rx="2.2" ry="5" fill="${INK}"/><circle cx="283" cy="65.5" r="1.2" fill="#fff"/>`);
    s.line('M282 68 m-6 0 a6 6.6 0 1 0 12 0 a6 6.6 0 1 0 -12 0', 1.2);
    s.line('M252 92 q8 4 16 1', 1.4);
    s.line('M262 94 L222 118', 3.6, '#B98A5A'); s.shape('M222 118 l-10 7 l3 -10z', P.B, 1.1);
  } else if (mood === 'PLAY') {
    s.shape('M270 52 L290 8 L306 50Z', P.R, 1.3); s.line('M276 38 L300 34 M282 24 L296 21', 2.8, P.C); s.shape('M286 7 a4 4 0 1 1 8 0 a4 4 0 1 1 -8 0Z', P.Y, 1.1);
    s.line('M275 70 q7 -9 14 0', 2.2);
    s.shape('M248 88 q12 18 28 2Z', '#7A1E2A', 1.3); s.line('M255 96 q6 4 12 1', 2.6, '#F09AA8');
    for (const [x, y, c, r] of [[318, 20, P.T, 30], [334, 48, P.O, -20], [252, 22, P.Y, 50], [326, 6, P.R, 0], [244, 40, P.B, -40], [340, 28, P.TL, 15]])
      s.raw(`<rect x="${x}" y="${y}" width="6" height="3.4" fill="${c}" stroke="${INK}" stroke-width=".7" transform="rotate(${r} ${x} ${y})"/>`);
  } else if (mood === 'LIVE') {
    s.shape('M266 52 C266 24 304 20 318 44 C324 58 330 70 332 82 C322 68 310 56 298 52Z', P.B, 1.3);
    s.shape('M264 52 C278 44 302 44 318 52 C306 58 278 58 264 52Z', P.C, 1.2); s.shape('M328 84 a5.4 5.4 0 1 1 10.8 0 a5.4 5.4 0 1 1 -10.8 0Z', P.C, 1.1);
    s.line('M275 67 q7 7 14 0', 2); s.line('M252 92 q7 2 14 0', 1.4);
    s.raw(`<text x="314" y="30" font-size="16" font-style="italic" fill="${P.B2}" font-family="Inter,sans-serif">z</text><text x="328" y="14" font-size="12" font-style="italic" fill="${P.B2}" font-family="Inter,sans-serif">z</text>`);
  } else {
    // no one yet: the dragon just watches
    s.raw(`<ellipse cx="282" cy="68" rx="6" ry="6.6" fill="${P.Y}"/><ellipse cx="280.4" cy="68.5" rx="2.2" ry="5" fill="${INK}"/>`);
    s.line('M282 68 m-6 0 a6 6.6 0 1 0 12 0 a6 6.6 0 1 0 -12 0', 1.2); s.line('M252 94 h14', 1.4);
  }
  for (const x of [14, 276]) {
    s.shape(`M${x} 296 h70 v-42 h-70z`, P.C, 1.4); s.shape(`M${x - 4} 254 h78 v-9 h-78z`, P.BL, 1.4);
    s.line(`M${x + 6} 266 h58 M${x + 6} 284 h58`, 1.1, P.B);
  }
  return s.f.join('');
}
const crownSVG = id => { const [x, y, r] = CROWN[id] || [0, -24, 0];
  return `<g transform="translate(${x} ${y}) rotate(${r})" stroke="${INK}" stroke-width="1" stroke-linejoin="round"><path d="M-8 0 l1.5 -9 l4.2 5 l2.3 -8 l2.3 8 l4.2 -5 l1.5 9z" fill="${P.Y}"/><circle cx="0" cy="-12" r="1.5" fill="${P.R}"/></g>`; };
const sprite = (id, x, y, s, crown = false) => id ? `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="-40 -42 80 80" overflow="visible"><use href="#c-${id}" xlink:href="#c-${id}"/>${crown ? crownSVG(id) : ''}</svg>` : '';

function markup(now, prev1, prev2) {
  const k = now.kings;
  const kings = k.length > 1
    ? sprite(k[0], 120, 126, 74, true) + sprite(k[1], 168, 126, 74, false)
    : sprite(k[0], 132, 112, 96, true);
  return `<filter id="thp" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.1 .5" numOctaves="1" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 .95  0 0 0 0 .94  0 0 0 0 .91  -6 0 0 0 2.4" result="sp"/><feComposite in="sp" in2="d" operator="in" result="sp2"/><feMerge><feMergeNode in="d"/><feMergeNode in="sp2"/></feMerge></filter>
  <g filter="url(#thp)">${scene(now.mood)}</g>
  ${kings}
  ${sprite(prev1.kings[0], 11, 178, 76)}${sprite(prev2.kings[0], 273, 178, 76)}
  <text x="49" y="279" text-anchor="middle" font-size="11" font-style="italic" fill="${P.B2}" font-family="Inter,sans-serif">${SHORT[prev1.m]}</text>
  <text x="311" y="279" text-anchor="middle" font-size="11" font-style="italic" fill="${P.B2}" font-family="Inter,sans-serif">${SHORT[prev2.m]}</text>`;
}

const cache = new Map();
export function picture(now, prev1, prev2) {
  const key = [now.kings, now.mood, prev1.kings[0], prev2.kings[0], prev1.m, prev2.m].join('|');
  if (cache.has(key)) return cache.get(key);
  const inner = DEFS.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const W = 720, H = 660;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 360 330" width="${W}" height="${H}">${inner}${markup(now, prev1, prev2)}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const p = new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d').drawImage(img, 0, 0, W, H);
        c.toBlob(b => res(b ? URL.createObjectURL(b) : url), 'image/png');
      } catch (e) { res(url); }
    };
    img.onerror = () => res(url);
    img.src = url;
  });
  cache.set(key, p);
  return p;
}
