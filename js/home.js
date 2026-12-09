import { ROAD } from './art.js';
import { brewWhisper } from './brew.js';
import { db, getMeta } from './db.js';
import { $, $$, esc, niceDate, pageTop, blobURL } from './ui.js';
import { bakeNight } from './bake.js';

export const MODE_BTN = `<button class="round mode" type="button" aria-label="Switch to night"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="moon" d="M15.5 3.5a8.5 8.5 0 1 0 5 13.5 7 7 0 1 1 -5 -13.5z"/><g class="sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g></svg></button>`;

const ROUTE = { days: 'days', hat: 'hat', wishes: 'wishes', looks: 'looks', cauldron: 'cauldron', shelf: 'shelf', grimoire: 'grimoire', home: 'home' };

let cleanup = [];

// Zoi's eyelids, drawn over her own self-portrait (442 × 560): blue skin, a crayon lash line, closed for a blink
const LIDS = `<svg class="lids" viewBox="0 0 442 560" aria-hidden="true">
  <filter id="lidcr" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>
  <g filter="url(#lidcr)">
    <path d="M128 432 C130 406 166 406 194 428 C196 447 187 459 160 460 C138 460 128 450 128 432Z" fill="#2C50FF"/>
    <path d="M237 442 C240 412 288 410 313 434 C314 453 300 462 276 462 C251 462 237 455 237 442Z" fill="#2C50FF"/>
    <g fill="none" stroke="#0E0E10" stroke-width="5.5" stroke-linecap="round">
      <path d="M132 442 C148 455 172 456 188 444"/><path d="M147 452 l-3 8M162 455 l0 8M176 452 l3 7"/>
      <path d="M246 446 C262 459 288 460 304 448"/><path d="M261 456 l-3 8M276 459 l0 8M291 456 l3 7"/>
    </g>
  </g>
</svg>`;
export async function renderHome() {
  cleanup.forEach(f => f()); cleanup = [];
  const view = $('#view');
  view.innerHTML = `<div class="wrap homewrap">
    ${pageTop(MODE_BTN)}
    <div class="homegrid">
      <section class="hero">
        <div class="big">Zagel<span class="dash"></span></div>
        <div class="portrait"><img src="img/zoi.png" alt="Zoi's self-portrait: blue hair, yellow party hat with two cats">${LIDS}</div>
        <div class="sub"><span class="g">about</span> <span class="z">Zoi</span></div>
        <p class="lede"><span class="nw"><i>Zoi the witch</i>, 2026.</span><br>Put everything on a bagel and walked down the witches’ road.</p>
      </section>
      <div class="roadcol">
        <div class="sec"><span>Down the road</span><span>(07)</span></div>
        <div class="roadbox" id="roadbox">${ROAD}</div>
        <footer><span>Zagel</span><span>Down, down, down the road</span></footer>
      </div>
    </div>
  </div>`;

  // creatures
  $$('.crt').forEach(g => g.addEventListener('click', () => {
    g.classList.remove('hop'); void g.getBoundingClientRect(); g.classList.add('hop');
    const k = g.dataset.k;
    // the mimic flings its lid open first, then you go in
    const mimic = g.querySelector('.mopen');
    if (mimic) setTimeout(() => g.classList.add('opened'), 90);
    setTimeout(() => { location.hash = '#/' + (ROUTE[k] || ''); }, mimic ? 520 : 320);
  }));

  // blinking
  let alive = true;
  cleanup.push(() => { alive = false; });
  (function blink() {
    if (!alive) return;
    const eyes = $$('.road .eyes');
    const e = eyes[Math.floor(Math.random() * eyes.length)];
    if (e) { e.classList.remove('blink'); void e.getBoundingClientRect(); e.classList.add('blink'); }
    setTimeout(blink, 900 + Math.random() * 1800);
  })();

  await applyDrawings();
  setupWalker();
  const road = $('.road:not(.movers)');
  bakeNight(road);
  const mo = new MutationObserver(() => { if (!document.body.contains(road)) return mo.disconnect(); bakeNight(road); });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  placeCats();
  const t = setInterval(placeCats, 60000); cleanup.push(() => clearInterval(t));
  blinkZoi();
  shelfTop();
  cauldronBubble();
}
window.addEventListener('zagel:leave', () => { cleanup.forEach(f => f()); cleanup = []; });

// Zoi's own drawings (from the Grimoire) take the place of the sketched creatures.
async function applyDrawings() {
  const mine = (await db.all('creatures')).filter(c => c.builtin && (c.day || c.night));
  const NS = 'http://www.w3.org/2000/svg';
  for (const c of mine) {
    const g = $(`.road .crt[data-k="${c.id}"]`);
    if (!g) continue;
    const swap = (parts, blob) => {
      if (!parts.length || !blob) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const el of parts) {
        const d = el.style.display; el.style.display = 'inline';
        const b = el.getBBox(); el.style.display = d;
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      }
      const im = document.createElementNS(NS, 'image');
      im.setAttribute('href', blobURL(blob));
      im.setAttribute('x', x0); im.setAttribute('y', y0); im.setAttribute('width', x1 - x0); im.setAttribute('height', y1 - y0);
      im.setAttribute('preserveAspectRatio', 'xMidYMax meet');
      parts.forEach((el, i) => { el.removeAttribute('filter'); el.innerHTML = ''; if (!i) el.appendChild(im); });
    };
    swap($$('.bob', g).filter(b => !b.classList.contains('nf')), c.day);
    swap($$('.nf', g), c.night);
  }
}

// mini Zoi walks down the road as you scroll
function setupWalker() {
  const road = $('.road'), walker = $('#walker'), src = $('.road .path');
  if (!road || !walker || !src) return;
  // Everything that moves lives on its own layer above the road, so the heavy
  // pencil and glow filters on the road are drawn once instead of every frame.
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = document.createElement('div'); wrap.className = 'roadwrap';
  road.parentNode.insertBefore(wrap, road); wrap.appendChild(road);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'road movers'); svg.setAttribute('viewBox', road.getAttribute('viewBox')); svg.setAttribute('aria-hidden', 'true');
  const riv = document.createElementNS(NS, 'g'); riv.setAttribute('class', 'river');
  $$('.rvs', road).forEach(n => riv.appendChild(n));
  svg.appendChild(riv);
  svg.appendChild(walker);
  $$('.ff', road).forEach(n => svg.appendChild(n));
  wrap.appendChild(svg);
  const track = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  track.setAttribute('d', src.getAttribute('d'));
  track.setAttribute('fill', 'none');
  svg.insertBefore(track, svg.firstChild);
  track.setAttribute('stroke', 'none');
  const total = track.getTotalLength();
  const ys = [];
  for (let i = 0; i <= 200; i++) ys.push(track.getPointAtLength(total * i / 200));
  let stopT = null;
  function update() {
    const r = road.getBoundingClientRect();
    const scale = r.width / 400;
    let y = (innerHeight * 0.55 - r.top) / scale;
    y = Math.max(0, Math.min(1282, y));
    let p = ys[0];
    for (const q of ys) { if (q.y <= y) p = q; else break; }
    walker.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    svg.classList.add('walking');
    clearTimeout(stopT); stopT = setTimeout(() => svg.classList.remove('walking'), 220);
  }
  update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  cleanup.push(() => { removeEventListener('scroll', update); removeEventListener('resize', update); });
}

// Juno and Jupiter: outside by day, at the door in the evening, gone after midnight
function placeCats() {
  const h = new Date().getHours();
  const j = $('#cat-juno'), p = $('#cat-jupiter');
  if (!j || !p) return;
  let jt = '', pt = '', op = '1';
  if (h >= 18) { jt = 'translate(-74px,6px)'; pt = 'translate(90px,6px)'; }
  else if (h < 6) { op = '0'; }
  j.style.transform = jt; p.style.transform = pt;
  j.style.opacity = op; p.style.opacity = op;
}

// the cupboard holds up a note when the familiars are running out
async function shelfTop() {
  const { hungry } = await import('./views/shelf.js');
  const notes = await hungry();
  const box = $('#roadbox'), c = $('.crt[data-k="shelf"]');
  if (!notes.length || !box || !c) return;
  const br = box.getBoundingClientRect(), cr = c.getBoundingClientRect();
  const n = document.createElement('a');
  n.className = 'roadnote'; n.href = '#/shelf';
  n.innerHTML = notes.slice(0, 2).map(esc).join('<br>') + (notes.length > 2 ? `<br>+${notes.length - 2} more` : '');
  n.style.left = Math.max(0, Math.min(br.width - 170, cr.left - br.left + cr.width * 0.55)) + 'px';
  n.style.top = Math.max(0, cr.top - br.top - 6) + 'px';
  box.appendChild(n);
}

// every few seconds she blinks (now and then twice)
function blinkZoi() {
  const p = $('.hero .portrait'); if (!p) return;
  let timer = null, on = true;
  const shut = ms => new Promise(r => { p.classList.add('shut'); setTimeout(() => { p.classList.remove('shut'); setTimeout(r, 120); }, ms); });
  const loop = () => { timer = setTimeout(async () => { if (!on) return; await shut(130); if (Math.random() < .25) await shut(110); loop(); }, 2400 + Math.random() * 4200); };
  loop();
  cleanup.push(() => { on = false; clearTimeout(timer); });
}

// an old thought floats back up out of the cauldron
async function cauldronBubble() {
  const thoughts = (await db.all('thoughts')).filter(t => t.text);
  const whisper = await brewWhisper();
  if ((!thoughts.length && !whisper) || Math.random() > 0.7) return;
  const old = thoughts.filter(t => Date.now() - t.created > 2 * 86400000);
  const pool = old.length ? old : thoughts;
  // sometimes it's the nearest brew that comes up instead of an old thought
  const t = whisper && (!pool.length || Math.random() < 0.4)
    ? { text: whisper, created: Date.now() }
    : pool[Math.floor(Math.random() * pool.length)];
  setTimeout(() => {
    const box = $('#roadbox'), c = $('#crt-cauldron');
    if (!box || !c) return;
    const br = box.getBoundingClientRect(), cr = c.getBoundingClientRect();
    // the same round soap bubble as inside the Cauldron, sized by how much was said
    const d = Math.round(Math.max(92, Math.min(124, 44 + Math.sqrt(t.text.length) * 10)));
    const b = document.createElement('button');
    b.className = 'soap homesoap';
    b.style.setProperty('--d', d + 'px'); b.style.setProperty('--du', '6s'); b.style.setProperty('--dl', '0s'); b.style.setProperty('--dx', '6px');
    b.innerHTML = `<span class="st">${esc(t.text)}</span>`;
    b.setAttribute('aria-label', `${t.text}, ${niceDate(t.created, true)}. Tap to pop.`);
    b.style.left = Math.min(br.width - d, Math.max(0, cr.left - br.left + cr.width * 0.5 - d * 0.5)) + 'px';
    b.style.top = Math.max(0, cr.top - br.top - d * 0.95) + 'px';
    box.appendChild(b);
    b.onclick = () => { b.classList.add('popping'); setTimeout(() => b.remove(), 280); };
  }, 1400);
}
