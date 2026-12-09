import { db, uid, getMeta, setMeta } from '../db.js';
import { DOLLS, DOLL_IDS, DOLL_DEFS, dollBody, dollHead, dollFace } from '../dolls.js';
import { $, $$, esc, toast, ask, blobURL, loadImage, pageTop, pageTitle, openSheet, closeSheet, onSheetClose, sheetHead, dayKey, niceDate } from '../ui.js';

// Looks: a paper doll of Zoi. Cut-outs go in one at a time and straight onto her;
// each piece remembers where it sits and how big it is, and saved looks hang on a wall.

const SHEET = { x: 0, y: -50, w: 300, h: 610 };
const LABELS = { top: 'Top', bottom: 'Bottom', dress: 'Dress', outer: 'Outer', shoes: 'Shoes', bag: 'Bag', head: 'Head' };
const ORDER = ['top', 'bottom', 'dress', 'outer', 'shoes', 'bag', 'head'];
const CLASH = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] };

let pieces = {};       // id -> {id, img, ar, slot, fit: {zoi: {x, y, w, rot, z}, jupiter: …}}
let doll = 'zoi';      // who's on the stage
let dressing = { zoi: [], jupiter: [], juno: [] };
let wearing = [];      // what the doll on stage has on: [{pid, slot, x, y, w, rot, z}]
let selected = null;   // pid of the piece being adjusted
let busy = false;      // mid-runway
let newest = null;

const itemStyle = it => {
  const p = pieces[it.pid]; const h = it.w * (p ? p.ar : 1);
  const zz = it.slot === 'head' && it.z < 51 ? 51 : it.z;
  return `left:${((it.x - it.w / 2 - SHEET.x) / SHEET.w * 100).toFixed(3)}%;top:${((it.y - SHEET.y) / SHEET.h * 100).toFixed(3)}%;width:${(it.w / SHEET.w * 100).toFixed(3)}%;height:${(h / SHEET.h * 100).toFixed(3)}%;z-index:${zz};transform:rotate(${(it.rot || 0).toFixed(1)}deg)`;
};
const PULL = `<button class="pull" aria-label="Pull the string"><svg viewBox="0 0 42 110"><path d="M21 0 C19 30 23 52 21 80" stroke="#8A857A" stroke-width="1.6" fill="none"/><g class="ring"><path d="M21 80 v3" stroke="#8A857A" stroke-width="1.6"/><circle cx="21" cy="93" r="9" fill="none" stroke="#C9A45C" stroke-width="3.2"/></g></svg></button>`;
export function dollHTML(items, who = 'zoi', cls = '') {
  const live = cls.includes('live');
  return `<div class="dstage ${cls}"><div class="dwrap">${dollBody(who)}${items.filter(it => pieces[it.pid]).map(it =>
    `<div class="worn${it.pid === selected && live ? ' sel' : ''}" data-pid="${it.pid}" data-slot="${it.slot}" style="${itemStyle(it)}"><img src="${blobURL(pieces[it.pid].img)}" alt="" draggable="false"></div>`).join('')}${dollHead(who)}</div>${live ? PULL + '<div class="say" aria-live="polite"></div>' : ''}</div>`;
}

async function load() {
  pieces = Object.fromEntries((await db.all('pieces')).map(p => [p.id, p]));
  const d = await getMeta('dressing');
  dressing = { zoi: [], jupiter: [], juno: [] };
  if (d && Array.isArray(d.items)) dressing.zoi = d.items;          // before the cats moved in
  else if (d && d.items) Object.assign(dressing, d.items);
  for (const k of DOLL_IDS) dressing[k] = (dressing[k] || []).filter(it => pieces[it.pid]).map(it => it.slot === 'head' && it.z < 51 ? { ...it, z: 51 } : it);
  doll = d && DOLLS[d.doll] ? d.doll : 'zoi';
  wearing = dressing[doll];
}
const saveDressing = () => { dressing[doll] = wearing; return setMeta('dressing', { doll, items: dressing }); };
const fitOf = p => (p.fit && p.fit[doll]) || (doll === 'zoi' && p.x != null ? { x: p.x, y: p.y, w: p.w, rot: p.rot, z: p.z } : null);

export async function render() {
  await load();
  selected = null; busy = false;
  $('#view').innerHTML = `<div class="wrap page wide">
    ${pageTop()}
    ${pageTitle('Looks', '04', 'Dress-up', 'Put something on her. Tap what she’s wearing to move it, pinch to fit. Pull the string.')}
    ${DOLL_DEFS}
    <div class="dress">
      <div class="dleft">
        <div class="dpick" id="dpick"></div>
        <div id="stagebox"></div>
        <div class="dtools" id="dtools"></div>
        <div class="dlabel" id="dlabel"></div>
      </div>
      <div class="dright">
        <div class="row"><label class="btn filebtn">Add a piece<input type="file" id="addp" accept="image/*" multiple></label><button class="btn ghost" id="saveL">Save the look</button></div>
        <div class="sec"><span>Wardrobe</span><span id="wcount"></span></div>
        <div class="wardrobe" id="wardrobe"></div>
        <div class="sec"><span>The shelf of boxed dolls</span><span id="lcount"></span></div>
        <div class="lookwall" id="wall"></div>
        <div id="oldboards"></div>
      </div>
    </div>
  </div>`;
  drawPicker(); drawStage(); drawWardrobe(); drawWall(); oldBoards();
  $('#addp').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; addPieces(fs); };
  $('#saveL').onclick = saveLook;
  // a tap anywhere off the doll puts the piece down
  $('.dress').addEventListener('pointerdown', e => {
    if (!selected || busy || e.target.closest('.dstage, #dtools, .wpiece')) return;
    selected = null; drawStage();
  });
}

// ---------- who's dressing up ----------
function drawPicker() {
  $('#dpick').innerHTML = DOLL_IDS.map(id => `<button class="dp${id === doll ? ' on' : ''}" data-doll="${id}">${dollFace(id)}<span>${DOLLS[id].name}</span></button>`).join('');
  $$('#dpick .dp').forEach(b => b.onclick = () => {
    if (busy || b.dataset.doll === doll) return;
    dressing[doll] = wearing;
    doll = b.dataset.doll; wearing = dressing[doll]; selected = null;
    saveDressing(); drawPicker(); drawStage('*'); drawWardrobe();
  });
}

// ---------- the stage ----------
function drawStage(pop) {
  $('#stagebox').innerHTML = dollHTML(wearing, doll, 'live' + (selected ? ' editing' : ''));
  if (pop) { const el = $(`.dstage .worn[data-pid="${pop}"]`); if (el) el.classList.add('pop'); const w = $('.dstage .dwrap'); w.classList.add('hop'); }
  bindStage(); bindPull();
  drawTools(); drawLabel();
}
function drawLabel() {
  const d = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const on = ORDER.filter(s => wearing.some(it => it.slot === s)).map(s => { const n = wearing.filter(it => it.slot === s).length; const l = LABELS[s].toLowerCase(); return n > 1 ? `${n} ${l === 'dress' ? 'dresses' : l + 's'}` : l; });
  const n = DOLLS[doll].name;
  $('#dlabel').innerHTML = on.length
    ? `<i>Look</i>, ${d}.<br>${on.join(', ').replace(/^./, c => c.toUpperCase())}.<br>Worn by ${n}.<br><button class="linkish" id="undress">undress</button>`
    : `<i>${n}</i>, ${DOLLS[doll].bare}`;
  const u = $('#undress');
  if (u) u.onclick = () => { if (busy) return; wearing = []; selected = null; saveDressing(); drawStage(); drawWardrobe(); };
}
// the piece being fitted wears a little swing tag: forward a layer, back a layer, off.
// Size and angle are two fingers on the piece; a tap anywhere else puts it down.
const ICON = {
  front: '<svg viewBox="0 0 24 24"><path d="M4 16.5h16M4 20.5h16"/><path d="M12 13V3.5M8 7.5l4-4 4 4"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M4 3.5h16M4 7.5h16"/><path d="M12 11v9.5M8 16.5l4 4 4-4"/></svg>',
  off: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
let hinted = false;
function hint() {
  if (hinted) return true;
  let n = 0; try { n = +localStorage.getItem('zagel-taghint') || 0; } catch (_) {}
  if (n >= 4) return false;
  hinted = true; try { localStorage.setItem('zagel-taghint', n + 1); } catch (_) {}
  return true;
}
function drawTools() {
  const it = wearing.find(i => i.pid === selected);
  $('#dtools').innerHTML = it ? `<div class="swing"><svg class="cord" viewBox="0 0 40 30" aria-hidden="true"><path d="M2 4 C14 2 20 26 39 15"/></svg><div class="htag">
      <span class="hole"></span><span class="hk">${LABELS[it.slot]}</span><span class="hsep"></span>
      <button data-t="front" aria-label="Bring forward">${ICON.front}</button><button data-t="back" aria-label="Send back">${ICON.back}</button><button data-t="off" aria-label="Take off">${ICON.off}</button>
    </div></div></div>${hint() ? '<p class="hhint">Two fingers to resize and turn. Tap off to finish.</p>' : ''}` : '';
  $$('#dtools [data-t]').forEach(b => b.onclick = () => tool(b.dataset.t));
}
function tool(t) {
  const it = wearing.find(i => i.pid === selected); if (!it) return;
  if (t === 'smaller' || t === 'bigger') resize(it, it.w * (t === 'bigger' ? 1.08 : 1 / 1.08));
  if (t === 'left') it.rot = (it.rot || 0) - 4;
  if (t === 'right') it.rot = (it.rot || 0) + 4;
  if (t === 'front' || t === 'back') {
    // swap places with the neighbour in the same layer band
    const band = wearing.filter(i => (i.slot === 'head') === (it.slot === 'head')).sort((a, b) => a.z - b.z);
    const k = band.indexOf(it), o = band[k + (t === 'front' ? 1 : -1)];
    if (o) { const z = it.z; it.z = o.z === z ? z + (t === 'front' ? 1 : -1) : o.z; o.z = z; remember(o); }
  }
  if (t === 'off') { takeOff(it.pid); return; }
  if (t === 'done') { selected = null; drawStage(); return; }
  remember(it); drawStage();
}
function resize(it, w) {
  const p = pieces[it.pid]; w = Math.max(16, Math.min(700, w));
  const cy = it.y + it.w * p.ar / 2;
  it.w = w; it.y = cy - w * p.ar / 2;
}
// the piece remembers how it sat, so next time it goes on the same way
function remember(it) {
  const p = pieces[it.pid]; if (!p) return;
  p.fit = { ...(p.fit || {}), [doll]: { x: it.x, y: it.y, w: it.w, rot: it.rot || 0 } };
  db.put('pieces', p); saveDressing();
}

function bindStage() {
  const stage = $('.dstage.live'); if (!stage) return;
  const pts = new Map(); let g = null;
  const unit = () => SHEET.w / stage.getBoundingClientRect().width;
  const live = it => { const el = $(`.dstage .worn[data-pid="${it.pid}"]`); if (el) el.style.cssText = itemStyle(it); };
  stage.addEventListener('pointerdown', e => {
    if (busy || e.target.closest('.pull')) return;
    const w = e.target.closest('.worn');
    if (!selected && !w) return; // let a finger on the empty doll scroll the page
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    if (pts.size === 1) {
      const slot = w ? w.dataset.pid : null;
      const it = wearing.find(i => i.pid === (slot || selected));
      g = { kind: 'drag', slot, it, sx: e.clientX, sy: e.clientY, x0: it && it.x, y0: it && it.y, moved: false, onItem: !!w };
    } else if (pts.size === 2 && selected) {
      const it = wearing.find(i => i.pid === selected); const [a, b] = [...pts.values()];
      g = { kind: 'pinch', it, d0: Math.hypot(b.x - a.x, b.y - a.y), a0: Math.atan2(b.y - a.y, b.x - a.x), w0: it.w, r0: it.rot || 0, moved: true };
    }
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !g) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.kind === 'drag' && g.it && g.onItem && (g.slot === selected || !selected)) {
      const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
      if (Math.hypot(dx, dy) > 6) g.moved = true;
      if (g.moved && g.slot === selected) { g.it.x = g.x0 + dx * unit(); g.it.y = g.y0 + dy * unit(); live(g.it); }
    } else if (g.kind === 'pinch' && pts.size === 2) {
      const [a, b] = [...pts.values()];
      resize(g.it, g.w0 * Math.hypot(b.x - a.x, b.y - a.y) / g.d0);
      g.it.rot = g.r0 + (Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180 / Math.PI;
      live(g.it);
    }
  });
  const end = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!g) return;
    if (pts.size) return; // wait for the last finger
    const done = g; g = null;
    if (done.kind === 'drag' && !done.moved) {
      // a tap: pick the piece up (or put it down)
      selected = done.slot && done.slot !== selected ? done.slot : null;
      drawStage(); return;
    }
    if (done.it) remember(done.it);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
}

// ---------- wearing ----------
function wear(pid) {
  const p = pieces[pid]; if (!p || busy) return;
  // Everything layers: whatever goes on last sits on top. Shoes stay underneath, headwear on the hair.
  wearing = wearing.filter(it => it.pid !== pid);
  const d = DOLLS[doll].slots[p.slot], f = fitOf(p) || {};
  const clothes = wearing.filter(i => i.slot !== 'head' && i.slot !== 'shoes');
  const z = p.slot === 'shoes' ? 1 : p.slot === 'head' ? Math.max(51, ...wearing.filter(i => i.slot === 'head').map(i => i.z + 1))
    : Math.max(2, ...clothes.map(i => i.z + 1));
  const it = { pid, slot: p.slot, x: f.x ?? d.x, y: f.y ?? d.y, w: f.w ?? d.w, rot: f.rot || 0, z };
  wearing.push(it);
  saveDressing(); drawStage(pid); drawWardrobe();
}
function takeOff(pid) {
  wearing = wearing.filter(it => it.pid !== pid);
  if (selected === pid) selected = null;
  saveDressing(); drawStage(); drawWardrobe();
}

// ---------- the wardrobe ----------
function drawWardrobe() {
  const list = Object.values(pieces).sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot) || a.created - b.created);
  $('#wcount').textContent = `(${list.length})`;
  $('#wardrobe').innerHTML = list.length ? list.map(p => `<button class="wpiece${wearing.some(it => it.pid === p.id) ? ' on' : ''}" data-id="${p.id}"><img src="${blobURL(p.img)}" alt="" draggable="false"><span>${LABELS[p.slot]}</span></button>`).join('')
    : '<p class="empty">Nothing in here yet. Add a cut-out (a PNG with a see-through background works best).</p>';
  $$('.wpiece').forEach(b => {
    let timer = null, long = false;
    b.addEventListener('pointerdown', () => { long = false; timer = setTimeout(() => { long = true; pieceSheet(b.dataset.id); }, 550); });
    const clear = () => clearTimeout(timer);
    b.addEventListener('pointerup', clear); b.addEventListener('pointerleave', clear); b.addEventListener('pointercancel', clear);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.onclick = () => {
      if (long) return;
      const id = b.dataset.id;
      const on = wearing.find(it => it.pid === id);
      on ? takeOff(id) : wear(id);
    };
  });
}

// trims the empty edges off a cut-out so it sits where it should
async function trim(file) {
  const img = await loadImage(file);
  const s = Math.min(1, 1000 / Math.max(img.width, img.height));
  const W = Math.round(img.width * s), H = Math.round(img.height * s);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  try {
    const d = ctx.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  } catch (e) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const o = document.createElement('canvas'); o.width = cw; o.height = ch;
  o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
  const blob = await new Promise(r => o.toBlob(r, 'image/png'));
  return { blob, ar: ch / cw };
}

async function addPieces(files) {
  for (const f of files) {
    let cut;
    try { cut = await trim(f); } catch (e) { toast('That picture wouldn’t open.'); continue; }
    const slot = await whatIsIt(cut.blob);
    if (!slot) continue;
    const id = uid();
    pieces[id] = { id, img: cut.blob, ar: cut.ar, slot, created: Date.now() };
    await db.put('pieces', { id, img: cut.blob, ar: cut.ar, slot });
    pieces[id] = await db.get('pieces', id);
    wear(id);
  }
}
function whatIsIt(blob) {
  return new Promise(res => {
    let picked = null;
    openSheet(`${sheetHead('What is it?')}
      <div class="whatimg"><img src="${URL.createObjectURL(blob)}" alt=""></div>
      <div class="row" style="margin-top:14px">${ORDER.map(s => `<button class="chip" data-s="${s}">${LABELS[s]}</button>`).join('')}</div>`, el => {
      $$('[data-s]', el).forEach(b => b.onclick = () => { picked = b.dataset.s; closeSheet(); });
      onSheetClose(() => setTimeout(() => res(picked), 0));
    });
  });
}

function pieceSheet(id) {
  const p = pieces[id]; if (!p) return;
  openSheet(`${sheetHead(LABELS[p.slot])}
    <div class="whatimg"><img src="${blobURL(p.img)}" alt=""></div>
    <div class="kicker" style="margin-top:14px">It’s a…</div>
    <div class="row" style="margin-top:6px">${ORDER.map(s => `<button class="chip ${s === p.slot ? 'on' : ''}" data-s="${s}">${LABELS[s]}</button>`).join('')}</div>
    <div class="row" style="margin-top:18px"><button class="btn ghost" id="refit">Fit it again</button><button class="btn danger" id="rm">Out of the wardrobe</button></div>`, el => {
    $$('[data-s]', el).forEach(b => b.onclick = async () => {
      const was = wearing.find(it => it.pid === id);
      Object.assign(p, { slot: b.dataset.s, fit: {}, x: undefined, y: undefined, w: undefined, rot: 0, z: undefined });
      await db.put('pieces', p);
      if (was) { wearing = wearing.filter(it => it.pid !== id); wear(id); } else drawWardrobe();
      closeSheet();
    });
    $('#refit', el).onclick = async () => {
      p.fit = { ...(p.fit || {}) }; delete p.fit[doll];
      if (doll === 'zoi') Object.assign(p, { x: undefined, y: undefined, w: undefined, rot: 0, z: undefined });
      await db.put('pieces', p);
      if (wearing.some(it => it.pid === id)) { wearing = wearing.filter(it => it.pid !== id); wear(id); }
      closeSheet();
    };
    $('#rm', el).onclick = async () => {
      if (!(await ask('Take this out of the wardrobe? Boxed dolls that wore it will go without.', 'Take it out', true))) return;
      await db.del('pieces', id); delete pieces[id];
      for (const k of DOLL_IDS) dressing[k] = dressing[k].filter(it => it.pid !== id);
      wearing = dressing[doll]; saveDressing();
      drawStage(); drawWardrobe(); drawWall();
    };
  });
}

// ---------- pull the string ----------
let lastLine = '';
function say(text, ms = 2300) {
  const el = $('.dstage.live .say'); if (!el) return;
  el.textContent = text; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms);
}
function speak() {
  const pool = DOLLS[doll].lines.filter(l => l !== lastLine);
  lastLine = pool[Math.floor(Math.random() * pool.length)];
  say(lastLine);
  const w = $('.dstage.live .dwrap'); if (w) { w.classList.remove('hop'); void w.offsetWidth; w.classList.add('hop'); }
}
function bindPull() {
  const el = $('.dstage.live .pull'); if (!el) return;
  const ring = $('.ring', el);
  el.addEventListener('pointerdown', e => {
    if (busy) return;
    e.preventDefault(); e.stopPropagation();
    const y0 = e.clientY; let dy = 0;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    ring.style.transition = 'none';
    const move = ev => { dy = Math.max(0, Math.min(40, ev.clientY - y0)); ring.style.transform = `translateY(${dy * 110 / el.getBoundingClientRect().height}px)`; };
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      ring.style.transition = 'transform .5s cubic-bezier(.3,1.8,.5,1)'; ring.style.transform = '';
      speak();
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}

// ---------- the runway, then into a box ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
async function saveLook() {
  if (busy) return;
  if (!wearing.length) { toast('Put something on first.'); return; }
  busy = true; selected = null; drawStage();
  const w = $('.dstage.live .dwrap');
  w.classList.remove('hop'); void w.offsetWidth;
  w.classList.add(DOLLS[doll].cat ? 'runway-cat' : 'runway');
  if (DOLLS[doll].cat) setTimeout(() => say('*licks paw*', 1200), 1050);
  else setTimeout(() => say('✦', 700), 1100);
  await wait(2600);
  const id = uid();
  const items = wearing.map(it => ({ ...it }));
  await db.put('outfits', { id, doll, items, ...(await boxColor(items) || {}) });
  busy = false; newest = id;
  drawStage();
  await drawWall();
  const b = $(`.dollbox[data-id="${id}"]`); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast('Boxed and on the shelf.');
}

// A look can be tied to the days it was worn (from its box here, or from the day in Days).
export const wornOf = l => Array.isArray(l.worn) ? l.worn : l.worn ? [l.worn] : [];
export async function linkLook(id, key, on = true) {
  const l = await db.get('outfits', id); if (!l) return;
  const w = new Set(wornOf(l)); on ? w.add(key) : w.delete(key);
  l.worn = [...w].sort(); await db.put('outfits', l);
  const d = (await db.get('days', key)) || { id: key, tags: [], note: '' };
  const looks = new Set(d.looks || []); on ? looks.add(id) : looks.delete(id);
  d.looks = [...looks];
  if (on && !d.tags.includes('outfit')) d.tags.push('outfit');
  if (!d.tags.length && !d.note && !d.looks.length) await db.del('days', key);
  else await db.put('days', d);
}
async function unlinkDays(l) { for (const k of wornOf(l)) await linkLook(l.id, k, false); }

// a boxed doll, small, for other rooms (Days shows the look you wore)
// every boxed look, newest first (the cats' looks are still Zoi's outfits)
export async function allBoxes() {
  if (!Object.keys(pieces).length) pieces = Object.fromEntries((await db.all('pieces')).map(p => [p.id, p]));
  const all = (await db.all('outfits')).sort((a, b) => a.created - b.created);
  const count = {};
  return all.map(l => { const k = l.doll || 'zoi'; count[k] = (count[k] || 0) + 1; return { id: l.id, html: boxHTML(l, count[k]) }; }).reverse();
}
export async function boxFor(id) {
  if (!Object.keys(pieces).length) pieces = Object.fromEntries((await db.all('pieces')).map(p => [p.id, p]));
  const l = await db.get('outfits', id); if (!l) return '';
  const all = (await db.all('outfits')).filter(o => (o.doll || 'zoi') === (l.doll || 'zoi')).sort((a, b) => a.created - b.created);
  return boxHTML(l, all.findIndex(o => o.id === id) + 1);
}

// The box takes the colour that covers the most of the outfit.
async function boxColor(items) {
  const W = 120, H = 244, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); const k = W / SHEET.w;
  for (const it of items.slice().sort((a, b) => a.z - b.z)) {
    const p = pieces[it.pid]; if (!p) continue;
    try {
      const img = await loadImage(blobURL(p.img));
      ctx.drawImage(img, (it.x - it.w / 2 - SHEET.x) * k, (it.y - SHEET.y) * k, it.w * k, it.w * p.ar * k);
    } catch (e) {}
  }
  let d; try { d = ctx.getImageData(0, 0, W, H).data; } catch (e) { return null; }
  const bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 160) continue;
    const key = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | (d[i + 2] >> 5);
    const b = bins.get(key) || [0, 0, 0, 0]; b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; bins.set(key, b);
  }
  let best = null; for (const b of bins.values()) if (!best || b[0] > best[0]) best = b;
  if (!best) return null;
  const [r, g, bl] = [best[1] / best[0], best[2] / best[0], best[3] / best[0]].map(Math.round);
  const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
  return { bc: '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join(''), bi: lum < 0.5 ? '#EEEBE3' : '#141414' };
}

function boxHTML(l, no, big) {
  const d = DOLLS[l.doll] || DOLLS.zoi;
  return `<div class="dollbox${big ? ' big' : ''}" style="--bc:${l.bc || d.box};--bi:${l.bi || d.boxInk}">
    <div class="bh">Zagel</div>
    <div class="win">${dollHTML(l.items, l.doll || 'zoi')}</div>
    <div class="bf"><b>${d.name} doll</b><span>Look No. ${String(no).padStart(2, '0')}</span></div>
    <div class="bc">Collect them all</div>
  </div>`;
}
async function drawWall() {
  const all = (await db.all('outfits')).sort((a, b) => a.created - b.created);
  for (const l of all) if (!l.bc) { const c = await boxColor(l.items); if (c) { Object.assign(l, c); const cr = l.created; await db.put('outfits', l); l.created = cr; } }
  const no = {}, count = {};
  for (const l of all) { const k = l.doll || 'zoi'; count[k] = (count[k] || 0) + 1; no[l.id] = count[k]; }
  const looks = all.slice().reverse();
  $('#lcount').textContent = `(${looks.length})`;
  $('#wall').innerHTML = looks.length ? looks.map(l => `<button class="lmini dollbox-b${l.id === newest ? ' new' : ''}" data-id="${l.id}">${boxHTML(l, no[l.id]).replace('class="dollbox', `data-id="${l.id}" class="dollbox`)}</button>`).join('')
    : '<p class="empty">No dolls on the shelf yet. Dress one up and box her.</p>';
  newest = null;
  $$('.lmini').forEach(b => b.onclick = () => openBox(b.dataset.id, no));
  // arriving from a day in Days that points at this box
  let want = null; try { want = sessionStorage.getItem('zagel-box'); sessionStorage.removeItem('zagel-box'); } catch (_) {}
  if (want && no[want]) { const el = $(`.dollbox[data-id="${want}"]`); if (el) el.scrollIntoView({ block: 'center' }); setTimeout(() => openBox(want, no), 300); }
}

// the days a look went out: each opens that day in Days; another one can be added
function drawWorn(l, box) {
  const days = wornOf(l), today = dayKey();
  box.innerHTML = `<div class="kicker" style="text-align:center">${days.length ? 'Worn on' : 'Not worn out yet'}</div>
    <div class="row wdays">${days.map(k => `<button class="chip" data-k="${k}">${niceDate(k, k.slice(0, 4) !== today.slice(0, 4))}</button>`).join('')}
    <label class="chip addday">+ a day<input type="date" max="${today}" aria-label="The day you wore it"></label></div>`;
  $$('[data-k]', box).forEach(b => b.onclick = () => { try { sessionStorage.setItem('zagel-day', b.dataset.k); } catch (_) {} closeSheet(); location.hash = '#/days'; });
  const inp = $('.addday input', box);
  inp.onclick = () => { try { inp.showPicker(); } catch (_) {} };
  inp.onchange = async () => {
    const k = inp.value; if (!k || k > today) return;
    await linkLook(l.id, k, true); l.worn = [...new Set([...days, k])].sort();
    toast(`Tied to ${niceDate(k)} in Days.`); drawWorn(l, box);
  };
}
async function openBox(id, no) {
  const l = await db.get('outfits', id); if (!l) return;
  openSheet(`${sheetHead(new Date(l.created).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
    ${boxHTML(l, no[l.id], true)}
    <div class="wornon" id="wornon"></div>
    <div class="row" style="margin-top:16px;justify-content:center"><button class="btn" id="again">Unbox it</button><button class="btn danger" id="down">Take it off the shelf</button></div>`, el => {
    $('#again', el).onclick = () => {
      dressing[doll] = wearing;
      doll = DOLLS[l.doll] ? l.doll : 'zoi';
      wearing = l.items.filter(it => pieces[it.pid]).map(it => ({ ...it })); selected = null;
      saveDressing(); closeSheet(); drawPicker(); drawStage('*'); drawWardrobe(); window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    drawWorn(l, $('#wornon', el));
    $('#down', el).onclick = async () => { if (await ask('Take this doll off the shelf?', 'Take it off', true)) { await unlinkDays(l); await db.del('outfits', l.id); drawWall(); } };
  });
}

// The drawing boards from the old Looks are still in storage until Zoi clears them.
function bytes(v) {
  if (v instanceof Blob) return v.size;
  if (Array.isArray(v)) return v.reduce((n, x) => n + bytes(x), 0);
  if (v && typeof v === 'object') return Object.values(v).reduce((n, x) => n + bytes(x), 0);
  return typeof v === 'string' ? v.length : 8;
}
async function oldBoards() {
  const boards = await db.all('looks');
  const box = $('#oldboards'); if (!box) return;
  if (!boards.length) { box.innerHTML = ''; return; }
  const mb = (bytes(boards) / 1048576).toFixed(1);
  box.innerHTML = `<p class="note" style="margin-top:28px">${boards.length} old drawing ${boards.length === 1 ? 'board is' : 'boards are'} still kept from the old Looks (about ${mb} MB). <button class="btn ghost small" id="clearold" style="margin-left:6px">Clear them</button></p>`;
  $('#clearold').onclick = async () => {
    if (!(await ask(`Delete the ${boards.length} old drawing ${boards.length === 1 ? 'board' : 'boards'} for good?`, 'Delete', true))) return;
    await db.clear('looks');
    toast('Cleared.'); oldBoards();
  };
}
