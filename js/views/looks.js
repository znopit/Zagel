import { db, uid, getMeta, setMeta } from '../db.js';
import { $, $$, esc, toast, ask, blobURL, loadImage, pageTop, pageTitle, openSheet, closeSheet, onSheetClose, sheetHead } from '../ui.js';

// Looks: a paper doll of Zoi. Cut-outs go in one at a time and straight onto her;
// each piece remembers where it sits and how big it is, and saved looks hang on a wall.

const SHEET = { x: 0, y: -50, w: 300, h: 610 };
// where a piece lands the first time, by what it is (sheet units: x is the centre, y the top edge)
const SLOTS = {
  top: { label: 'Top', x: 150, y: 166, w: 150, z: 4 },
  bottom: { label: 'Bottom', x: 150, y: 268, w: 166, z: 2 },
  dress: { label: 'Dress', x: 150, y: 168, w: 170, z: 3 },
  outer: { label: 'Outer', x: 150, y: 160, w: 176, z: 6 },
  shoes: { label: 'Shoes', x: 150, y: 480, w: 86, z: 1 },
  bag: { label: 'Bag', x: 214, y: 290, w: 74, z: 8 },
  head: { label: 'Head', x: 150, y: -14, w: 124, z: 12 },
};
const ORDER = ['top', 'bottom', 'dress', 'outer', 'shoes', 'bag', 'head'];
const CLASH = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] };

const HAIR = '#E3C788', ROOT = '#3A302A', SKIN = '#F2DFCF';
const BODY = `<svg class="doll" viewBox="0 -50 300 610" aria-hidden="true">
<ellipse cx="150" cy="551" rx="66" ry="6" fill="rgba(20,20,20,.07)"/>
<path d="M140 392 L139 536 M160 392 L161 536" stroke="#141414" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="131" cy="540" rx="13" ry="7" fill="#141414"/><ellipse cx="169" cy="540" rx="13" ry="7" fill="#141414"/>
<path d="M124 196 L104 314 M176 196 L196 314" stroke="#141414" stroke-width="5" stroke-linecap="round"/>
<circle cx="103" cy="320" r="8" fill="${SKIN}"/><circle cx="197" cy="320" r="8" fill="${SKIN}"/>
<rect x="138" y="150" width="24" height="44" fill="${SKIN}"/>
<path d="M128 188 L172 188 L192 398 L108 398 Z" fill="#FFFFFF" stroke="#141414" stroke-width="5"/>
</svg>`;
// straight hair that flips out at the ends, dark roots, a side-swept fringe, one strawberry clip, smiling eyes
const HEAD = `<svg class="doll head" viewBox="0 -50 300 610" aria-hidden="true">
<defs><clipPath id="zoi-crown"><path d="M63 98 C62 54 98 10 150 10 C202 10 238 54 237 98 Z"/></clipPath></defs>
<path d="M112 184 L112 120 L188 120 L188 184 Q200 194 216 192 Q240 190 254 176 Q262 166 258 156 Q248 170 238 166 C238 146 239 120 237 98 C238 54 202 10 150 10 C98 10 62 54 63 98 C61 120 62 146 62 166 Q52 170 42 156 Q38 166 46 176 Q60 190 84 192 Q100 194 112 184 Z" fill="${HAIR}"/>
<g clip-path="url(#zoi-crown)"><path d="M40 0 L260 0 L260 30 Q150 4 40 36 Z" fill="${ROOT}"/></g>
<path d="M96 104 C96 72 120 52 150 52 C180 52 204 72 204 104 C204 146 182 172 150 172 C118 172 96 146 96 104 Z" fill="${SKIN}"/>
<path d="M114 118 Q127 106 140 118 M160 118 Q173 106 186 118" fill="none" stroke="#141414" stroke-width="3.4" stroke-linecap="round"/>
<path d="M110 112 L115 115 M190 112 L185 115" stroke="#141414" stroke-width="3" stroke-linecap="round"/>
<path d="M112 22 Q188 24 214 108 Q178 74 108 66 Q100 44 112 22 Z" fill="${HAIR}"/>
<path d="M112 22 Q140 14 168 18 Q138 22 120 36 Z" fill="${ROOT}"/>
<g transform="translate(190 80) rotate(-22)"><path d="M-10 -4 Q-11 10 0 16 Q11 10 10 -4 Q0 -9 -10 -4 Z" fill="#E0453A"/><circle cx="-4" cy="2" r="1.1" fill="#F6E29A"/><circle cx="3" cy="0" r="1.1" fill="#F6E29A"/><circle cx="0" cy="7" r="1.1" fill="#F6E29A"/><circle cx="5" cy="7" r="1" fill="#F6E29A"/><circle cx="-5" cy="8" r="1" fill="#F6E29A"/><path d="M-9 -5 L-4 -8 L0 -12 L4 -8 L9 -5 L3 -4 L0 -7 L-3 -4 Z" fill="#5E9B4A"/></g>
<circle cx="114" cy="138" r="10" fill="#EBC3B8"/><circle cx="186" cy="138" r="10" fill="#EBC3B8"/>
<path d="M142 150 Q150 157 158 150 Q150 153 142 150 Z" fill="#E0643C" stroke="#E0643C" stroke-width="4" stroke-linejoin="round"/>
</svg>`;

let pieces = {};       // id -> piece record {id, img, ar, slot, x, y, w, rot, z}
let wearing = [];      // [{pid, slot, x, y, w, rot, z}]
let selected = null;   // slot being adjusted

const itemStyle = it => {
  const p = pieces[it.pid]; const h = it.w * (p ? p.ar : 1);
  return `left:${((it.x - it.w / 2 - SHEET.x) / SHEET.w * 100).toFixed(3)}%;top:${((it.y - SHEET.y) / SHEET.h * 100).toFixed(3)}%;width:${(it.w / SHEET.w * 100).toFixed(3)}%;height:${(h / SHEET.h * 100).toFixed(3)}%;z-index:${it.z};transform:rotate(${(it.rot || 0).toFixed(1)}deg)`;
};
export function dollHTML(items, cls = '') {
  return `<div class="dstage ${cls}"><div class="dwrap">${BODY}${items.filter(it => pieces[it.pid]).map(it =>
    `<div class="worn${it.slot === selected && cls.includes('live') ? ' sel' : ''}" data-slot="${it.slot}" style="${itemStyle(it)}"><img src="${blobURL(pieces[it.pid].img)}" alt="" draggable="false"></div>`).join('')}${HEAD}</div></div>`;
}

async function load() {
  pieces = Object.fromEntries((await db.all('pieces')).map(p => [p.id, p]));
  const d = await getMeta('dressing');
  wearing = (d && d.items || []).filter(it => pieces[it.pid]);
}
const saveDressing = () => setMeta('dressing', { items: wearing });

export async function render() {
  await load();
  selected = null;
  $('#view').innerHTML = `<div class="wrap page wide">
    ${pageTop()}
    ${pageTitle('Looks', '04', 'Dress-up', 'Put something on her. Tap what she’s wearing to move it, pinch to fit.')}
    <div class="dress">
      <div class="dleft">
        <div id="stagebox"></div>
        <div class="dtools" id="dtools"></div>
        <div class="dlabel" id="dlabel"></div>
      </div>
      <div class="dright">
        <div class="row"><label class="btn filebtn">Add a piece<input type="file" id="addp" accept="image/*" multiple></label><button class="btn ghost" id="saveL">Save the look</button><button class="btn ghost small" id="undress">Undress</button></div>
        <div class="sec"><span>Wardrobe</span><span id="wcount"></span></div>
        <div class="wardrobe" id="wardrobe"></div>
        <div class="sec"><span>Look wall</span><span id="lcount"></span></div>
        <div class="lookwall" id="wall"></div>
        <div id="oldboards"></div>
      </div>
    </div>
  </div>`;
  drawStage(); drawWardrobe(); drawWall(); oldBoards();
  $('#addp').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; addPieces(fs); };
  $('#undress').onclick = () => { wearing = []; selected = null; saveDressing(); drawStage(); drawWardrobe(); };
  $('#saveL').onclick = saveLook;
}

// ---------- the stage ----------
function drawStage(pop) {
  $('#stagebox').innerHTML = dollHTML(wearing, 'live' + (selected ? ' editing' : ''));
  if (pop) { const el = $(`.dstage .worn[data-slot="${pop}"]`); if (el) el.classList.add('pop'); const w = $('.dstage .dwrap'); w.classList.add('hop'); }
  bindStage();
  drawTools(); drawLabel();
}
function drawLabel() {
  const d = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const on = ORDER.filter(s => wearing.some(it => it.slot === s)).map(s => SLOTS[s].label.toLowerCase());
  $('#dlabel').innerHTML = on.length
    ? `<i>Look</i>, ${d}.<br>${on.join(', ').replace(/^./, c => c.toUpperCase())}.<br>Worn by Zoi.`
    : `<i>Zoi</i>, in her slip.<br>Waiting for something good.`;
}
function drawTools() {
  const it = wearing.find(i => i.slot === selected);
  $('#dtools').innerHTML = it ? `<span class="kicker">${SLOTS[it.slot].label}</span>
    <button class="round" data-t="smaller" aria-label="Smaller">−</button><button class="round" data-t="bigger" aria-label="Bigger">+</button>
    <button class="round" data-t="left" aria-label="Turn left">↺</button><button class="round" data-t="right" aria-label="Turn right">↻</button>
    <button class="btn ghost small" data-t="front">Front</button><button class="btn ghost small" data-t="back">Back</button>
    <button class="btn ghost small" data-t="off">Take off</button><button class="btn small" data-t="done">Done</button>` : '';
  $$('#dtools [data-t]').forEach(b => b.onclick = () => tool(b.dataset.t));
}
function tool(t) {
  const it = wearing.find(i => i.slot === selected); if (!it) return;
  if (t === 'smaller' || t === 'bigger') resize(it, it.w * (t === 'bigger' ? 1.08 : 1 / 1.08));
  if (t === 'left') it.rot = (it.rot || 0) - 4;
  if (t === 'right') it.rot = (it.rot || 0) + 4;
  if (t === 'front' || t === 'back') {
    const lim = it.slot === 'head' ? [11, 19] : [1, 9];
    it.z = Math.max(lim[0], Math.min(lim[1], it.z + (t === 'front' ? 1 : -1)));
  }
  if (t === 'off') { takeOff(it.slot); return; }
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
  Object.assign(p, { x: it.x, y: it.y, w: it.w, rot: it.rot || 0, z: it.z });
  db.put('pieces', p); saveDressing();
}

function bindStage() {
  const stage = $('.dstage.live'); if (!stage) return;
  const pts = new Map(); let g = null;
  const unit = () => SHEET.w / stage.getBoundingClientRect().width;
  const live = it => { const el = $(`.dstage .worn[data-slot="${it.slot}"]`); if (el) el.style.cssText = itemStyle(it); };
  stage.addEventListener('pointerdown', e => {
    const w = e.target.closest('.worn');
    if (!selected && !w) return; // let a finger on the empty doll scroll the page
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    if (pts.size === 1) {
      const slot = w ? w.dataset.slot : null;
      const it = wearing.find(i => i.slot === (slot || selected));
      g = { kind: 'drag', slot, it, sx: e.clientX, sy: e.clientY, x0: it && it.x, y0: it && it.y, moved: false, onItem: !!w };
    } else if (pts.size === 2 && selected) {
      const it = wearing.find(i => i.slot === selected); const [a, b] = [...pts.values()];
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
  const p = pieces[pid]; if (!p) return;
  const drop = [p.slot, ...(CLASH[p.slot] || [])];
  wearing = wearing.filter(it => !drop.includes(it.slot));
  const d = SLOTS[p.slot];
  const it = { pid, slot: p.slot, x: p.x ?? d.x, y: p.y ?? d.y, w: p.w ?? d.w, rot: p.rot || 0, z: p.z ?? d.z };
  wearing.push(it);
  saveDressing(); drawStage(p.slot); drawWardrobe();
}
function takeOff(slot) {
  wearing = wearing.filter(it => it.slot !== slot);
  if (selected === slot) selected = null;
  saveDressing(); drawStage(); drawWardrobe();
}

// ---------- the wardrobe ----------
function drawWardrobe() {
  const list = Object.values(pieces).sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot) || a.created - b.created);
  $('#wcount').textContent = `(${list.length})`;
  $('#wardrobe').innerHTML = list.length ? list.map(p => `<button class="wpiece${wearing.some(it => it.pid === p.id) ? ' on' : ''}" data-id="${p.id}"><img src="${blobURL(p.img)}" alt="" draggable="false"><span>${SLOTS[p.slot].label}</span></button>`).join('')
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
      on ? takeOff(on.slot) : wear(id);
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
      <div class="row" style="margin-top:14px">${ORDER.map(s => `<button class="chip" data-s="${s}">${SLOTS[s].label}</button>`).join('')}</div>`, el => {
      $$('[data-s]', el).forEach(b => b.onclick = () => { picked = b.dataset.s; closeSheet(); });
      onSheetClose(() => setTimeout(() => res(picked), 0));
    });
  });
}

function pieceSheet(id) {
  const p = pieces[id]; if (!p) return;
  openSheet(`${sheetHead(SLOTS[p.slot].label)}
    <div class="whatimg"><img src="${blobURL(p.img)}" alt=""></div>
    <div class="kicker" style="margin-top:14px">It’s a…</div>
    <div class="row" style="margin-top:6px">${ORDER.map(s => `<button class="chip ${s === p.slot ? 'on' : ''}" data-s="${s}">${SLOTS[s].label}</button>`).join('')}</div>
    <div class="row" style="margin-top:18px"><button class="btn ghost" id="refit">Fit it again</button><button class="btn danger" id="rm">Out of the wardrobe</button></div>`, el => {
    $$('[data-s]', el).forEach(b => b.onclick = async () => {
      const was = wearing.find(it => it.pid === id);
      Object.assign(p, { slot: b.dataset.s, x: undefined, y: undefined, w: undefined, rot: 0, z: undefined });
      await db.put('pieces', p);
      if (was) { wearing = wearing.filter(it => it.pid !== id); wear(id); } else drawWardrobe();
      closeSheet();
    });
    $('#refit', el).onclick = async () => {
      Object.assign(p, { x: undefined, y: undefined, w: undefined, rot: 0, z: undefined });
      await db.put('pieces', p);
      if (wearing.some(it => it.pid === id)) { wearing = wearing.filter(it => it.pid !== id); wear(id); }
      closeSheet();
    };
    $('#rm', el).onclick = async () => {
      if (!(await ask('Take this out of the wardrobe? Saved looks that wore it will go without.', 'Take it out', true))) return;
      await db.del('pieces', id); delete pieces[id];
      wearing = wearing.filter(it => it.pid !== id); saveDressing();
      drawStage(); drawWardrobe(); drawWall();
    };
  });
}

// ---------- the look wall ----------
async function saveLook() {
  if (!wearing.length) { toast('Put something on her first.'); return; }
  await db.put('outfits', { id: uid(), items: wearing.map(it => ({ ...it })) });
  selected = null; drawStage();
  toast('Hung on the wall.');
  drawWall();
}
async function drawWall() {
  const looks = (await db.all('outfits')).sort((a, b) => b.created - a.created);
  $('#lcount').textContent = `(${looks.length})`;
  $('#wall').innerHTML = looks.length ? looks.map(l => `<button class="lmini" data-id="${l.id}">${dollHTML(l.items)}<span>${new Date(l.created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></button>`).join('')
    : '<p class="empty">No looks on the wall yet.</p>';
  $$('.lmini').forEach(b => b.onclick = async () => {
    const l = await db.get('outfits', b.dataset.id);
    openSheet(`${sheetHead(new Date(l.created).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
      <div class="lbig">${dollHTML(l.items)}</div>
      <div class="row" style="margin-top:16px"><button class="btn" id="again">Wear it again</button><button class="btn danger" id="down">Take it down</button></div>`, el => {
      $('#again', el).onclick = () => { wearing = l.items.filter(it => pieces[it.pid]).map(it => ({ ...it })); selected = null; saveDressing(); closeSheet(); drawStage(); drawWardrobe(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      $('#down', el).onclick = async () => { if (await ask('Take this look off the wall?', 'Take it down', true)) { await db.del('outfits', l.id); drawWall(); } };
    });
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
