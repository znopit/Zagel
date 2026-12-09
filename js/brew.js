// Brews: plans that simmer at the bottom of the Cauldron until they're done, then get bottled.
import { db } from './db.js';
import { esc, fromKey, dayKey } from './ui.js';

// colours lifted from the lilac painting (two figures on the green mattress)
export const PAL = [
  ['#B298B7', 'lilac'], ['#6E9899', 'teal jumper'], ['#A3A46A', 'mattress'], ['#A2452B', 'red hair'],
  ['#464C7E', 'navy skirt'], ['#9F7A6C', 'taupe knit'], ['#D6C59D', 'cream'], ['#2E3192', 'cobalt shoe'],
];
const INK = '#10131C';

const SHAPES = [
  'M24 8H36V30C48 34 56 44 56 58C56 74 44 86 30 86C16 86 4 74 4 58C4 44 12 34 24 30Z',          // round flask
  'M24 8H36V30C42 33 46 38 46 46V86H14V46C14 38 18 33 24 30Z',                                     // tall
  'M25 12H35V40C50 44 57 54 57 66C57 78 47 86 30 86C13 86 3 78 3 66C3 54 10 44 25 40Z',            // squat
];
const TOP = [34, 36, 46];
const shapeOf = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % SHAPES.length; };

export function progress(b) {
  if (b.bottled) return 1;
  const n = (b.steps || []).length;
  return n ? b.steps.filter(s => s.done).length / n : 0;
}

let seq = 0;
export function bottle(b, size = 56) {
  const k = shapeOf(b.id), f = progress(b), id = `bt${++seq}`;
  const lvl = b.bottled ? 0.9 : 0.1 + f * 0.75;
  const y = 86 - lvl * (86 - TOP[k]);
  const neck = k === 2 ? 12 : 8;
  return `<svg class="bottle${b.bottled ? ' corked' : ''}" viewBox="0 -6 60 96" width="${size}" height="${Math.round(size * 1.6)}" aria-hidden="true">
    <defs><clipPath id="${id}"><path d="${SHAPES[k]}"/></clipPath></defs>
    <path d="${SHAPES[k]}" fill="rgba(255,255,255,.4)"/>
    <g clip-path="url(#${id})"><path class="liq" d="M-4 ${y.toFixed(1)} Q8 ${(y - 3).toFixed(1)} 15 ${y.toFixed(1)} T30 ${y.toFixed(1)} T45 ${y.toFixed(1)} T64 ${y.toFixed(1)} V92 H-4Z" fill="${b.color}"/></g>
    <path d="${SHAPES[k]}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M${k === 1 ? 19 : 12} ${k === 2 ? 62 : 54}c${k === 1 ? '0 -6 1 -9 3 -11' : '1 -7 4 -12 9 -15'}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
    ${b.bottled
      ? `<g class="cork"><rect x="21.5" y="${neck - 9}" width="17" height="12" rx="2.5" fill="#B4864E" stroke="${INK}" stroke-width="1.5"/><path d="M25 ${neck - 5}h3M31 ${neck - 2}h3" stroke="${INK}" stroke-width="1" stroke-linecap="round"/></g>`
      : `<rect x="21.5" y="${neck - 1.5}" width="17" height="3.5" rx="1.5" fill="none" stroke="${INK}" stroke-width="1.5"/>`}
    ${b.early ? `<path d="M30 ${(y + 22).toFixed(0)}l1.6 4.4 4.4 1.6-4.4 1.6L30 ${(y + 34).toFixed(0)}l-1.6-4.4-4.4-1.6 4.4-1.6Z" fill="#fff" opacity=".9"/>` : ''}
  </svg>`;
}

export function dueLabel(due) {
  if (!due) return '';
  const d = fromKey(due), now = new Date();
  return d.getFullYear() === now.getFullYear()
    ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}
export function daysTo(due) { return due ? Math.round((fromKey(due) - fromKey(dayKey())) / 86400000) : null; }
export function relDue(due) {
  const n = daysTo(due);
  if (n == null) return 'no date, no rush';
  if (n < 0) return 'past its date';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 14) return `in ${n} days`;
  if (n < 60) return `in ${Math.round(n / 7)} weeks`;
  const m = Math.round(n / 30.4);
  return `in ${m} month${m === 1 ? '' : 's'}`;
}
export const nextStep = b => (b.steps || []).find(s => !s.done);

export async function brewing() {
  const all = (await db.all('brews')).filter(b => !b.bottled);
  return all.sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : a.created - b.created);
}

// what the cauldron on the road might burp up instead of an old thought
export async function brewWhisper() {
  const soon = (await brewing()).filter(b => b.due && daysTo(b.due) >= 0 && daysTo(b.due) <= 240);
  if (!soon.length) return null;
  const b = soon[0], s = nextStep(b);
  return `${b.name}: ${s ? `next, ${s.text}` : 'still brewing'} · ${relDue(b.due)}`;
}
