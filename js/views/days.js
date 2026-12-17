import { db } from '../db.js';
import { DEFS, TAGS, OLD_TAGS, tagSVG } from '../art.js';
import { $, $$, esc, openSheet, closeSheet, onSheetClose, sheetHead, dayKey, niceDate, pageTop, pageTitle } from '../ui.js';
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
    ${pageTitle('Days', '01', 'The bagel', 'Feed the bagel a seed a day. By December it’s crawling with creatures.')}
    <div class="throne" id="throne"><img alt="This month’s throne" id="thimg"><button class="ped l" aria-label="Last month’s king"></button><button class="ped r" aria-label="The king before"></button><button class="seat" aria-label="This month"></button><button class="drag" aria-label="The dragon"></button><p class="dsay" id="dsay"></p></div>
    <p class="thcap" id="thcap"></p>
    <div class="yest">
      <span class="kicker" style="flex:none">Yesterday</span>
      ${y && (y.tags.length || y.note) ? `<div class="tags">${y.tags.map(t => tagSVG(t, 34)).join('')}</div><span class="muted" style="font-size:14px">${esc(y.note || y.tags.map(t => LABEL[t]).join(', '))}</span>` : `<span class="muted" style="font-size:14px">The bagel went hungry. It forgives you.</span>`}
    </div>

    <div class="row" style="margin-top:22px">
      <button class="btn" id="feed">${byKey[dayKey()] ? 'Today’s seed' : 'Feed today’s seed'}</button>
      <button class="btn ghost" id="other">Another day</button>
    </div>

    <div class="yearnav"><button class="round" id="py" aria-label="Previous year" style="${year <= START_YEAR ? 'visibility:hidden' : ''}">←</button><b>${year}</b><button class="round" id="ny" aria-label="Next year" style="${year >= new Date().getFullYear() ? 'visibility:hidden' : ''}">→</button></div>
    <div class="mural" id="mural">${MONTHS.map((m, i) => `<div class="month" data-m="${i}"><span class="ml">${String(i + 1).padStart(2, '0')} ${m} · <span class="cnt">0</span></span></div>`).join('')}</div>
    <p class="note">Tap a creature for its day, a month for its calendar.</p>
  </div>`;

  $('#feed').onclick = () => editDay(dayKey());
  $('#other').onclick = () => { const n = new Date(); openMonth(n.getFullYear(), n.getMonth()); };
  $('#py').onclick = () => { if (year > START_YEAR) { year--; draw(); } };
  $('#ny').onclick = () => { if (year < new Date().getFullYear()) { year++; draw(); } };
  mural(byKey);
  throne(all);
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
