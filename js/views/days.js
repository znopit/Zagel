import { db } from '../db.js';
import { DEFS, TAGS, OLD_TAGS, tagSVG } from '../art.js';
import { $, $$, esc, toast, openSheet, closeSheet, onSheetClose, sheetHead, dayKey, niceDate, pageTop, pageTitle } from '../ui.js';
import { reign, caption, story, treaty, picture } from '../throne.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LABEL = Object.fromEntries([...TAGS, ...OLD_TAGS].map(t => [t.id, t.label]));

// Each tag creature is drawn once into a small picture, so a full year of creatures stays fast.
const sprites = {};
function spriteURL(id) {
  if (sprites[id]) return sprites[id];
  const inner = DEFS.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-40 -42 80 80" width="160" height="160">${inner}<use href="#c-${id}" xlink:href="#c-${id}"/></svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  sprites[id] = new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 160; c.height = 160;
        c.getContext('2d').drawImage(img, 0, 0, 160, 160);
        c.toBlob(b => res(b ? URL.createObjectURL(b) : url), 'image/png');
      } catch (e) { res(url); }
    };
    img.onerror = () => res(url);
    img.src = url;
  });
  return sprites[id];
}

function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

const START_YEAR = 2026;
const roman = n => [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
// carved along the foot of the stone, as in every old record: a knight charging a snail.
// Ours: Penn, the pen pal, lance a quill, charging snail mail.
const CHISEL = `<filter id="chis" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="6" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d"/><feOffset in="d" dy="1" result="lo"/><feFlood flood-color="#fff" flood-opacity=".55"/><feComposite in2="lo" operator="in" result="hi"/><feMerge><feMergeNode in="hi"/><feMergeNode in="d"/></feMerge></filter>`;
// cracks and a chipped corner, so it reads as old stone
const CRACKS = `<svg class="cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:1px">
  <path d="M93 13 l-2 2 l1 2 l-2 3 l1 2" vector-effect="non-scaling-stroke"/><path d="M92 15 l-1.6 .4" vector-effect="non-scaling-stroke"/>
  <path d="M3.4 62 l2 1.4 l-.6 2.4 l1.8 1.6" vector-effect="non-scaling-stroke"/><path d="M96.4 95 l-2.4 -.6 l-1.2 1.8" vector-effect="non-scaling-stroke"/></g></svg>`;
const FRIEZE = `<svg viewBox="0 0 320 58" aria-hidden="true">${CHISEL}<g filter="url(#chis)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 50 H314"/>
  <g class="penn">
   <path d="M58 10 l-4 -7 M74 10 l4 -7"/><circle cx="53.5" cy="2.5" r="2.2"/><circle cx="78.5" cy="2.5" r="2.2"/>
   <path d="M50 22 c0 -9 7 -14 16 -14 c9 0 16 5 16 14 c0 8 -7 12 -16 12 c-9 0 -16 -4 -16 -12z"/>
   <circle cx="60" cy="21" r="4"/><circle cx="72" cy="21" r="4"/><circle cx="61.4" cy="21.6" r="1.3" fill="currentColor"/><circle cx="73.4" cy="21.6" r="1.3" fill="currentColor"/>
   <path d="M55 34 h22 v8 h-22z M66 34 l-3 4 h6z"/><path d="M60 42 l-3 8 M72 42 l3 8"/>
   <path d="M50 26 c-5 2 -7 6 -6 10"/>
   <path d="M78 30 L150 22"/><path d="M150 22 c10 -6 22 -6 30 -2 c-8 2 -18 6 -30 2z"/><path d="M158 21 l14 -2"/>
  </g>
  <g class="snail"><path d="M196 50 c-2 -26 40 -32 46 -6 c3 14 -14 20 -22 11 c-6 -8 3 -16 9 -10"/><path d="M196 50 h56 c8 0 10 -6 10 -14 v-8 M262 28 l-5 -10 M262 28 l5 -10"/><circle cx="256.4" cy="17.4" r="1.4" fill="currentColor"/><circle cx="267.6" cy="17.4" r="1.4" fill="currentColor"/>
   <path d="M204 22 h22 v14 h-22z M204 22 l11 8 l11 -8"/></g>
  <path d="M286 50 c0 -6 4 -10 9 -10 M300 50 c0 -5 3 -8 7 -8" opacity=".6"/>
</g></svg>`;
let editing = dayKey();
let year = new Date().getFullYear();

export async function render() {
  editing = dayKey(); year = new Date().getFullYear();
  await draw();
  // arriving from a boxed look in Looks: open the day it was worn
  let want = null; try { want = sessionStorage.getItem('zagel-day'); sessionStorage.removeItem('zagel-day'); } catch (_) {}
  if (want) { const d = await db.get('days', want); setTimeout(() => d ? showDay(d) : editDay(want), 250); }
}

async function draw() {
  const all = await db.all('days');
  const byKey = Object.fromEntries(all.map(d => [d.id, d]));
  const yk = dayKey(new Date(Date.now() - 86400000));
  const y = byKey[yk];

  $('#view').innerHTML = `<div class="wrap wide page">
    ${pageTop()}
    ${pageTitle('Days', '01', 'The bagel', 'A seed a day. Whoever turns up most takes the throne, and the dragon has to deal with them.')}
    <div class="throne" id="throne"><img alt="This month’s throne" id="thimg"><button class="ped l" aria-label="Last month’s king"></button><button class="ped r" aria-label="The king before"></button><button class="seat" aria-label="This month"></button><button class="drag" aria-label="The dragon"></button><p class="dsay" id="dsay"></p><button class="court" id="feed" aria-label="Today’s seed"></button></div>
    <p class="thcap" id="thcap"></p>
    <div class="row throw"><button class="linkish" id="other">Another day</button></div>

    <section class="stele">${CRACKS}
      <p class="inscr">The annals of the bagel</p>
      <div class="yearnav"><button class="round" id="py" aria-label="Previous year" style="${year <= START_YEAR ? 'visibility:hidden' : ''}">←</button><b title="${year}">${roman(year)}</b><button class="round" id="ny" aria-label="Next year" style="${year >= new Date().getFullYear() ? 'visibility:hidden' : ''}">→</button></div>
      <p class="inscr sm">as carved by the ancients, one creature a day</p>
      <div class="mural" id="mural">${MONTHS.map((m, i) => `<div class="month" data-m="${i}"><span class="ml"><b>${roman(i + 1)}</b>${m} · <span class="cnt">0</span></span></div>`).join('')}</div>
      <div class="frieze">${FRIEZE}</div>
    </section>
    <p class="note">Tap a creature for its day, a month for its calendar.</p>
  </div>`;

  $('#feed').onclick = () => editDay(dayKey());
  // today's creatures stand on the rug before the throne; until then, an empty place waits there
  const today = byKey[dayKey()];
  $('#feed').innerHTML = today && today.tags.length
    ? `${today.tags.map(t => `<img data-t="${t}" alt="${esc(LABEL[t] || '')}">`).join('')}<span>Today</span>`
    : `<i class="seed">+</i><span>Feed today</span>`;
  $$('#feed img').forEach(i => spriteURL(i.dataset.t).then(u => { i.src = u; }));
  $('#other').onclick = () => { const n = new Date(); openMonth(n.getFullYear(), n.getMonth()); };
  $('#py').onclick = () => { if (year > START_YEAR) { year--; draw(); } };
  $('#ny').onclick = () => { if (year < new Date().getFullYear()) { year++; draw(); } };
  mural(byKey);
  throne(all);
  const sn = $('.frieze .snail'); if (sn) sn.onclick = () => toast('Penn versus snail mail. Penn is winning.');
}

// the month's king on the throne, the last two on their pedestals
function throne(all) {
  const n = new Date(), at = k => { const d = new Date(n.getFullYear(), n.getMonth() - k, 1); return reign(all, d.getFullYear(), d.getMonth()); };
  const now = at(0), p1 = at(1), p2 = at(2);
  $('#thcap').innerHTML = caption(now);
  picture(now, p1, p2).then(u => { const i = $('#thimg'); if (i) { i.src = u; i.classList.add('in'); } });
  const past = r => openSheet(`${sheetHead('A past king')}<p class="intro">${story(r)}</p>`);
  // the dragon tells you this month's treaty
  let t = null;
  $('#throne .drag').onclick = () => {
    const b = $('#dsay'); if (!now.mood) { b.textContent = 'Nothing to negotiate yet.'; } else b.innerHTML = `<b>${now.mood} wins.</b> ${treaty(now)}`;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(t); t = setTimeout(() => b.classList.remove('on'), 4200);
  };
  $('#throne .ped.l').onclick = () => past(p1);
  $('#throne .ped.r').onclick = () => past(p2);
  $('#throne .seat').onclick = () => openMonth(n.getFullYear(), n.getMonth());
}

async function mural(byKey) {
  const days = Object.values(byKey).filter(d => d && d.id.startsWith(year + '-'));
  for (let m = 0; m < 12; m++) {
    const cell = $(`.month[data-m="${m}"]`);
    if (!cell) return;
    cell.onclick = () => openMonth(year, m);
    $$('img', cell).forEach(i => i.remove());
    const list = days.filter(d => +d.id.slice(5, 7) === m + 1).sort((a, b) => a.id < b.id ? -1 : 1);
    const items = [];
    list.forEach(d => d.tags.forEach(t => items.push({ d, t })));
    $('.cnt', cell).textContent = items.length;
    const pts = [];
    // the busier the month, the smaller each creature, so a full month is dense but never overflows
    const shrink = Math.max(0.52, Math.min(1, Math.sqrt(14 / Math.max(items.length, 1))));
    const sx = 0.16 - (1 - shrink) * 0.12, sy = 0.3 - (1 - shrink) * 0.12;
    for (const it of items) {
      const r = rng(hash(it.d.id + it.t));
      let best = null, bd = -1;
      for (let c = 0; c < 12; c++) {
        const p = [sx + r() * (1 - sx * 2), sy + r() * (0.86 + (1 - shrink) * 0.08 - sy)];
        let dist = 9;
        pts.forEach(q => { dist = Math.min(dist, Math.hypot(p[0] - q[0], p[1] - q[1])); });
        if (dist > bd) { bd = dist; best = p; }
      }
      pts.push(best);
      const img = document.createElement('img');
      const size = (24 + r() * 8) * shrink;
      img.style.width = img.style.height = `${size}%`;
      img.style.left = `calc(${(best[0] * 100).toFixed(1)}% - ${size / 2}%)`;
      img.style.top = `calc(${(best[1] * 100).toFixed(1)}% - ${size / 2}%)`;
      img.style.transform = `rotate(${((r() - .5) * 24).toFixed(1)}deg)`;
      img.alt = `${LABEL[it.t]}, ${niceDate(it.d.id)}`;
      spriteURL(it.t).then(u => { img.src = u; });
      img.onclick = e => { e.stopPropagation(); showDay(it.d); };
      cell.appendChild(img);
    }
  }
}

function showDay(d) {
  openSheet(`${sheetHead(niceDate(d.id, true))}
    <div class="row" style="gap:4px">${d.tags.map(t => `<div style="text-align:center;font-size:12px" class="muted">${tagSVG(t, 64)}<div>${esc(LABEL[t])}</div></div>`).join('')}</div>
    ${d.note ? `<p class="intro" style="margin-top:14px">${esc(d.note)}</p>` : ''}
    ${(d.looks || []).length ? `<div class="kicker" style="margin-top:18px">What she wore</div><div class="daylooks" id="daylooks"></div>` : ''}
    <div class="row" style="margin-top:20px"><button class="btn ghost" id="edit-day">Edit this day</button></div>`, async el => {
    $('#edit-day', el).onclick = () => editDay(d.id);
    const box = $('#daylooks', el);
    if (box) {
      const [{ boxFor }, { DOLL_DEFS }] = await Promise.all([import('./looks.js'), import('../dolls.js')]);
      const html = await Promise.all(d.looks.map(async id => { const b = await boxFor(id); return b ? `<button class="lmini" data-id="${id}">${b}</button>` : ''; }));
      box.innerHTML = (document.getElementById('lk-cr') ? '' : DOLL_DEFS) + html.join('');
      $$('.lmini', box).forEach(b => b.onclick = () => { try { sessionStorage.setItem('zagel-box', b.dataset.id); } catch (_) {} closeSheet(); location.hash = '#/looks'; });
    }
  });
}

// Feeding a day happens in a sheet, so the page itself is just the year on display.
async function editDay(key) {
  editing = key;
  const cur = (await db.get('days', key)) || { id: key, tags: [], note: '' };
  const groups = ['MAKE', 'PLAY', 'LIVE'];
  openSheet(`${sheetHead(key === dayKey() ? 'Today' : niceDate(key, true))}
    ${groups.map(g => `<div class="taggrp"><div class="kicker">${g}</div><div class="tagrow">
      ${TAGS.filter(t => t.group === g).map(t => `<button class="tagbtn ${cur.tags.includes(t.id) ? 'on' : ''}" data-t="${t.id}">${tagSVG(t.id, 58)}<span>${esc(t.label)}</span></button>`).join('')}
    </div></div>`).join('')}
    <div class="wearbox" id="wearbox"></div>
    <input class="field" id="note" maxlength="140" placeholder="A few words for the bagel" value="${esc(cur.note || '')}" style="margin-top:18px">
    <div class="row" style="margin-top:20px"><button class="btn" data-close>Done</button></div>`, el => {
    const keep = (cur.tags || []).filter(t => !TAGS.some(x => x.id === t)); // retired tags stay on old days
    const save = async () => {
      const tags = [...keep, ...$$('.tagbtn.on', el).map(b => b.dataset.t)];
      const note = $('#note', el).value.trim();
      if (!tags.length && !note) await db.del('days', key);
      else await db.put('days', Object.assign((await db.get('days', key)) || { id: key }, { tags, note }));
    };
    // Good outfit opens the shelf of boxed looks: tap the one you wore
    const wear = async () => {
      const box = $('#wearbox', el), on = $('.tagbtn[data-t="outfit"]', el).classList.contains('on');
      if (!on) { box.innerHTML = ''; return; }
      if (box.innerHTML) return;
      const [{ allBoxes, linkLook }, { DOLL_DEFS }] = await Promise.all([import('./looks.js'), import('../dolls.js')]);
      const boxes = await allBoxes();
      const d = (await db.get('days', key)) || {}, mine = new Set(d.looks || []);
      box.innerHTML = `<div class="kicker" style="margin-top:16px">What she wore</div>${(document.getElementById('lk-cr') ? '' : DOLL_DEFS)}
        ${boxes.length ? `<div class="wearpick">${boxes.map(b => `<button class="lmini${mine.has(b.id) ? ' on' : ''}" data-id="${b.id}">${b.html}</button>`).join('')}</div>`
          : '<p class="hhint" style="text-align:left">No boxed looks yet. Box one in Looks and it shows up here.</p>'}`;
      $$('.wearpick .lmini', box).forEach(b => b.onclick = async () => {
        await save();
        const on2 = !b.classList.contains('on'); b.classList.toggle('on', on2);
        await linkLook(b.dataset.id, key, on2);
      });
    };
    wear();
    $$('.tagbtn', el).forEach(b => b.onclick = async () => {
      const on = b.classList.toggle('on');
      if (b.dataset.t === 'outfit' && !on) {
        // no good outfit after all: the looks let go of this day too
        const d = await db.get('days', key);
        if (d && (d.looks || []).length) { const { linkLook } = await import('./looks.js'); for (const id of d.looks) await linkLook(id, key, false); }
      }
      await save(); if (b.dataset.t === 'outfit') wear();
    });
    $('#note', el).addEventListener('input', save);
    onSheetClose(async () => { await save(); year = +key.slice(0, 4); draw(); });
  });
}

// A month as a calendar: which days were fed, which went hungry.
async function openMonth(y, m) {
  const now = new Date(), today = dayKey();
  const all = Object.fromEntries((await db.all('days')).map(d => [d.id, d]));
  const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // weeks start on Monday
  const canBack = y > START_YEAR || m > 0, canFwd = y < now.getFullYear() || m < now.getMonth();
  let fed = 0, cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="cd blank"></span>';
  for (let d = 1; d <= n; d++) {
    const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const rec = all[key], future = key > today;
    if (rec && rec.tags.length) fed++;
    cells += `<button class="cd${rec ? ' fed' : ''}${key === today ? ' today' : ''}" data-k="${key}" ${future ? 'disabled' : ''}>
      <span class="dn">${d}</span>${rec ? `<span class="ci">${rec.tags.slice(0, 4).map(t => `<img data-t="${t}" alt="">`).join('')}</span>${rec.tags.length > 4 ? `<span class="more">+${rec.tags.length - 4}</span>` : ''}` : ''}
    </button>`;
  }
  openSheet(`${sheetHead(`${MONTHS[m]} ${y}`)}
    <div class="calnav"><button class="round" id="cm-p" aria-label="Previous month" ${canBack ? '' : 'style="visibility:hidden"'}>←</button><span class="kicker">${fed} of ${n} days fed</span><button class="round" id="cm-n" aria-label="Next month" ${canFwd ? '' : 'style="visibility:hidden"'}>→</button></div>
    <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(w => `<span class="wd">${w}</span>`).join('')}${cells}</div>`, el => {
    $$('img[data-t]', el).forEach(i => spriteURL(i.dataset.t).then(u => { i.src = u; }));
    $$('.cd[data-k]', el).forEach(b => b.onclick = () => { const k = b.dataset.k; all[k] ? showDay(all[k]) : editDay(k); });
    $('#cm-p', el).onclick = () => openMonth(m ? y : y - 1, m ? m - 1 : 11);
    $('#cm-n', el).onclick = () => openMonth(m < 11 ? y : y + 1, m < 11 ? m + 1 : 0);
  });
}
