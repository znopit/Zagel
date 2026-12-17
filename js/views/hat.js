import { db, uid } from '../db.js';
import { $, $$, esc, confetti, ask, toast, pageTop, pageTitle, openSheet, closeSheet, sheetHead, shrinkImage, blobURL } from '../ui.js';

// Every party leaves a paper hat. Each new one balances on the tip of the last.
// The hats are the Days creatures, folded into party hats: each has their colours, their bits and their eyes.
const ROW = 86;
const CONE = 'M30 0 L60 74 Q30 84 0 74 Z';
const INK = '#141414';
const eyes = (y = 60, dx = 0) => `<g stroke="${INK}" stroke-width="1.1"><circle cx="${23 + dx}" cy="${y}" r="5" fill="#fff"/><circle cx="${37 + dx}" cy="${y}" r="5" fill="#fff"/></g><circle cx="${24.4 + dx}" cy="${y + .8}" r="2.2" fill="${INK}"/><circle cx="${38.4 + dx}" cy="${y + .8}" r="2.2" fill="${INK}"/>`;
const pom = (c, r = 6.5) => `<circle cx="30" cy="-4" r="${r}" fill="${c}" stroke="${INK}" stroke-width="1.4"/>`;
const starP = (x, y, s) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * .45 : s; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
export const HATS = {
  draw: { name: 'The little witch', col: '#4A64E8', deco: `<path d="M-2 66 q10 -6 20 0 t20 0 t20 0 t20 0" stroke="#F6E21C" stroke-width="3" fill="none"/><path d="${starP(22, 30, 5)}" fill="#F6E21C"/><path d="${starP(38, 44, 3.4)}" fill="#F6E21C"/>`, top: `<path d="${starP(30, -6, 8)}" fill="#F6E21C" stroke="${INK}" stroke-width="1.3"/>` },
  lines: { name: 'Lines', col: '#F2D27A', deco: [18, 30, 42, 54].map(y => `<path d="M-4 ${y} L64 ${y - 4}" stroke="#4A64E8" stroke-width="1.6"/>`).join(''), top: pom('#4A64E8') },
  ai: { name: 'The genie', col: '#E0884A', deco: `<path d="M8 66 c6 -10 -4 -16 4 -24 c8 -8 16 0 12 -10 c-2 -6 6 -10 10 -6" stroke="#6FC0C8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${starP(44, 34, 3.6)}" fill="#F6E21C"/><path d="${starP(36, 56, 2.6)}" fill="#F6E21C"/>`, top: `<path d="M30 2 c-10 -2 -10 -12 -2 -14 c8 -2 10 6 4 8" fill="#6FC0C8" stroke="${INK}" stroke-width="1.3"/>` },
  read: { name: 'The spellbook', col: '#B98BD6', deco: `<path d="M4 64 L56 64" stroke="#1F1E1C" stroke-width="5"/><path d="M4 64 L56 64" stroke="#E8574A" stroke-width="1.6"/><path d="${starP(30, 36, 5)}" fill="#F6D44A"/><path d="${starP(20, 50, 2.6)}" fill="#F6D44A"/>`, top: `<path d="M30 0 l0 -6 M30 -6 l-3 -6 l6 0z" stroke="${INK}" stroke-width="1.3" fill="#1F1E1C"/><path d="${starP(30, -14, 5.5)}" fill="#F6D44A" stroke="${INK}" stroke-width="1.1"/>` },
  sushi: { name: 'The sushi', col: '#F7F2E8', deco: [8, 22, 36, 50].map(y => `<path d="M-4 ${y + 10} L64 ${y}" stroke="#F0A07A" stroke-width="5"/>`).join('') + `<path d="M-4 70 Q30 78 64 70" stroke="#1F1E1C" stroke-width="7" fill="none"/>`, top: pom('#E8574A', 5.6) },
  show: { name: 'The TV', col: '#9DB4D8', deco: `<rect x="17" y="26" width="26" height="20" rx="3" fill="#E4ECF7" stroke="${INK}" stroke-width="1.2"/>` + [30, 34, 38, 42].map(y => `<path d="M20 ${y} h20" stroke="#9DB4D8" stroke-width="1" stroke-dasharray="2 2"/>`).join(''), top: `<path d="M30 0 L22 -14 M30 0 L38 -14" stroke="${INK}" stroke-width="1.6"/><circle cx="22" cy="-14" r="2.4" fill="${INK}"/><circle cx="38" cy="-14" r="2.4" fill="${INK}"/>` },
  game: { name: 'The game controller', col: '#A9C29A', deco: `<path d="M18 40 h8 M22 36 v8" stroke="${INK}" stroke-width="2.2"/><circle cx="38" cy="38" r="2.8" fill="#E8574A" stroke="${INK}" stroke-width=".9"/><circle cx="43" cy="44" r="2.8" fill="#F6D44A" stroke="${INK}" stroke-width=".9"/>`, top: pom('#E8574A') },
  travel: { name: 'The suitcase', col: '#F2C94C', deco: `<rect x="14" y="30" width="12" height="9" fill="#2A4EFC" stroke="${INK}" stroke-width="1" transform="rotate(-10 20 34)"/><circle cx="40" cy="42" r="5" fill="#EE9BC0" stroke="${INK}" stroke-width="1"/><rect x="26" y="48" width="10" height="7" fill="#86C97E" stroke="${INK}" stroke-width="1" transform="rotate(8 31 51)"/>`, top: `<path d="M24 2 v-8 h12 v8" fill="none" stroke="${INK}" stroke-width="2"/>` },
  penpal: { name: 'Penn', col: '#F0A040', deco: `<path d="M-4 66 Q30 74 64 66 L64 84 L-4 84Z" fill="#8FA6E0"/><path d="M26 66 l4 6 l4 -6" fill="#fff" stroke="${INK}" stroke-width="1"/>`, top: `<path d="M30 0 L22 -12 M30 0 L38 -12" stroke="${INK}" stroke-width="1.5"/><circle cx="22" cy="-13" r="3.4" fill="#F0A040" stroke="${INK}" stroke-width="1.2"/><circle cx="38" cy="-13" r="3.4" fill="#F0A040" stroke="${INK}" stroke-width="1.2"/>` },
  outfit: { name: 'The dress', col: '#E8574A', deco: `<path d="M27 32 l-9 -6 v12z M33 32 l9 -6 v12z" fill="#1F1E1C"/><circle cx="30" cy="32" r="3.2" fill="#1F1E1C"/><path d="M-4 72 Q30 80 64 72" stroke="#F7F2E8" stroke-width="2" stroke-dasharray="3 3" fill="none"/>`, top: pom('#1F1E1C', 5.6) },
  friends: { name: 'The friends', col: '#F3A9C0', deco: `<path d="M16 46 l6 -12 l6 12z M33 34 l6 -12 l6 12z M38 72 l5 -10 l5 10z" fill="#F6D44A" stroke="${INK}" stroke-width="1"/>`, top: `<circle cx="25" cy="-4" r="5" fill="#F3A9C0" stroke="${INK}" stroke-width="1.3"/><path d="M33 0 l4 -10 l4 10z" fill="#F6D44A" stroke="${INK}" stroke-width="1.3"/>` },
  lazy: { name: 'Two cats', col: '#232126', deco: `<path d="M8 74 q10 -12 22 -10 q12 2 22 10" fill="#F2EAD8"/><path d="M14 40 l6 0 M40 40 l6 0" stroke="#F2EAD8" stroke-width=".8"/>`,
    top: '', front: `<path d="M20 26 L14 4 L30 16 Z M40 26 L46 4 L30 16 Z" fill="#232126" stroke="${INK}" stroke-width="1.3"/><path d="M19 20 L17 10 L24 16Z M41 20 L43 10 L36 16Z" fill="#E8A0A8"/>`,
    eyes: `<path d="M19 50 q5 4 10 0 M31 50 q5 4 10 0" stroke="#E3DE84" stroke-width="2" fill="none"/><path d="M28 56 l2 2 l2 -2" stroke="#E8A0A8" stroke-width="1.4" fill="none"/><path d="M14 56 l-10 -2 M14 59 l-10 2 M46 56 l10 -2 M46 59 l10 2" stroke="#F2EAD8" stroke-width=".9"/><text x="46" y="14" font-size="10" font-style="italic" fill="${INK}" font-family="Inter,sans-serif">z</text><text x="53" y="5" font-size="8" font-style="italic" fill="${INK}" font-family="Inter,sans-serif">z</text>` },
};
const IDS = Object.keys(HATS);
// the six old printed hats (b0–b5) become creature hats; parties with no hat get one by their id
const OLD = { b0: 'lines', b1: 'game', b2: 'sushi', b3: 'friends', b4: 'read', b5: 'outfit' };
function rnd(seed) { let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; }; }
const kind = p => HATS[p.hat] ? p.hat : OLD[p.hat] || IDS[Math.floor(rnd(p.id)() * IDS.length)];
function look(p) { return { col: HATS[kind(p)].col }; }

let DRAWER = {};
export function hatSVG(p, cls = '') {
  if (p.hat && DRAWER[p.hat]) return `<img class="${cls}" src="${blobURL(DRAWER[p.hat])}" alt="">`;
  const k = kind(p), h = HATS[k];
  const id = 'hc' + (p.id + k).replace(/\W/g, '');
  return `<svg class="${cls}" viewBox="-8 -12 76 98" overflow="visible" aria-hidden="true"><defs><clipPath id="${id}"><path d="${CONE}"/></clipPath></defs>
    <g filter="url(#zp)" stroke-linejoin="round" stroke-linecap="round">
      ${h.top}
      <path d="${CONE}" fill="${h.col}"/>
      <g clip-path="url(#${id})">${h.deco}</g>
      <path d="${CONE}" fill="none" stroke="${INK}" stroke-width="1.5"/>
      ${h.front || ''}
      ${h.eyes || eyes()}
    </g></svg>`;
}

// Bottom (oldest) to top: each hat stands on the tip of the one below, leaning back toward the middle.
function balance(list) {
  const out = []; let x = 0;
  for (const p of list) {
    const r = rnd(p.id + 'lean');
    let sign = x > 6 ? -1 : x < -6 ? 1 : (r() < .5 ? -1 : 1);
    const rot = sign * (2 + r() * 7);
    out.push({ p, x, rot });
    x += Math.sin(rot * Math.PI / 180) * 79;
    x = Math.max(-34, Math.min(34, x));
  }
  return out;
}

let justAdded = null;

async function loadDrawer() {
  const rows = (await db.all('meta')).filter(m => m.id.startsWith('hat-'));
  DRAWER = Object.fromEntries(rows.map(m => [m.id, m.value]));
  return rows.sort((a, b) => a.created - b.created);
}
// A new party picks a creature's hat, or lets one pick itself.
function picker(sel, random) {
  const ids = IDS;
  return `<div class="picker">${random ? `<button class="pk any ${sel ? '' : 'on'}" data-pick="" aria-label="Surprise me">?</button>` : ''}${ids.map(h => `<button class="pk ${h === sel || OLD[sel] === h ? 'on' : ''}" data-pick="${h}" aria-label="${HATS[h].name}">${hatSVG({ id: 'pk' + h, hat: h })}</button>`).join('')}</div>`;
}
function bindPicker(el, onPick) {
  $$('[data-pick]', el).forEach(b => b.onclick = () => { $$('[data-pick]', el).forEach(x => x.classList.toggle('on', x === b)); onPick(b.dataset.pick); });
}
// other rooms can throw a party too (a brew bottled in the Cauldron)
export async function throwParty(text, extra = {}) {
  await loadDrawer();
  const id = uid();
  await db.put('parties', { id, text, hat: pickHat(), ...extra });
  justAdded = id;
  return id;
}
function pickHat(not) {
  const pool = IDS.filter(h => h !== not);
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function render() {
  await loadDrawer();
  const parties = (await db.all('parties')).sort((a, b) => a.created - b.created);
  const years = {};
  parties.forEach(p => (years[new Date(p.created).getFullYear()] ||= []).push(p));
  const y = new Date().getFullYear();
  const thisYear = (years[y] || []).length;
  const ys = Object.keys(years).map(Number).sort((a, b) => b - a);

  $('#view').innerHTML = `<div class="wrap page">
    ${pageTop()}
    ${pageTitle('Party Hat', '02', 'Small parties', 'Small things nobody else would throw a party for. Every party leaves a hat on the tower.')}
    <div class="row" style="margin-top:22px"><button class="btn" id="throw">Throw a party</button></div>
    <div class="party" style="margin-top:40px"><span class="n">${thisYear}</span><span class="kicker">${thisYear === 1 ? 'party' : 'parties'} in ${y}</span></div>
    ${ys.length ? ys.map(yr => {
      const stack = balance(years[yr]).reverse();
      return `<div class="tower">${stack.map(({ p, x, rot }, i) => `<button class="hrow ${i % 2 ? 'l' : 'r'}${p.id === justAdded ? ' drop' : ''}" data-id="${p.id}" style="z-index:${stack.length - i};height:${ROW}px">
          <span class="hl"><span class="ht">${esc(p.text)}</span><span class="hd">${new Date(p.created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></span>
          <span class="hcol"><span class="hat" style="left:calc(50% + ${x.toFixed(1)}px - 38px);top:${ROW - 91}px;transform:rotate(${rot.toFixed(1)}deg)">${hatSVG(p)}</span></span>
          <span class="hl"></span>
        </button>`).join('')}
        <div class="ground"><span class="ld">Party hats, ${yr}. Paper, glue, ${years[yr].length} ${years[yr].length === 1 ? 'party' : 'parties'}.</span><span class="ld ldt">Still balancing.</span></div>
      </div>`;
    }).join('') : '<p class="empty" style="margin-top:20px">No parties yet. The first hat is waiting.</p>'}
  </div>`;
  justAdded = null;

  $('#throw').onclick = () => openSheet(`${sheetHead('New party')}
    <div class="stack">
      <input class="field" id="what" maxlength="160" placeholder="What are we celebrating?">
      <div class="kicker" style="margin-top:6px">Which hat?</div>
      ${picker('', true)}
      <button class="btn" id="go">Put the hat on</button>
    </div>`, el => {
    let chosen = '';
    bindPicker(el, h => { chosen = h; });
    const go = async () => {
      const text = $('#what', el).value.trim();
      if (!text) { $('#what', el).focus(); return; }
      const id = uid();
      await db.put('parties', { id, text, hat: chosen || pickHat() });
      justAdded = id;
      closeSheet();
      confetti(innerWidth / 2, innerHeight * .45, 46);
      setTimeout(render, 380);
    };
    $('#go', el).onclick = go;
    $('#what', el).addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    setTimeout(() => $('#what', el).focus(), 350);
  });
  $$('.hrow').forEach(b => b.onclick = async () => invite(await db.get('parties', b.dataset.id)));
}

function invite(p) {
  const { col } = look(p);
  const when = new Date(p.created).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  openSheet(`${sheetHead('Invitation')}
    <div class="invite" style="--hc:${col}">
      <div class="iv-in">
        <span class="kicker">You’re invited</span>
        <div class="iv-hat">${hatSVG(p)}</div>
        <h2 class="iv-t">${esc(p.text)}</h2>
        <p class="iv-d">${when}</p>
        <p class="iv-s">Dress code: the hat. RSVP: not required.</p>
      </div>
    </div>
    <div class="kicker" style="margin-top:22px">Wear another hat</div>
    ${picker(p.hat || '', false)}
    <div class="row" style="margin-top:22px"><button class="btn ghost" id="pe">Edit</button><button class="btn danger" id="px">Take the hat off</button></div>`, el => {
    bindPicker(el, async h => {
      p.hat = h; await db.put('parties', p);
      $('.iv-hat', el).innerHTML = hatSVG(p); $('.invite', el).style.setProperty('--hc', look(p).col);
      render();
    });
    $('#pe', el).onclick = () => {
      $('.iv-t', el).outerHTML = `<textarea class="field" id="ptx" rows="2" maxlength="160">${esc(p.text)}</textarea>`;
      $('#ptx', el).focus();
      $('#pe', el).outerHTML = '<button class="btn" id="ps">Save</button>';
      $('#ps', el).onclick = async () => { const t = $('#ptx', el).value.trim(); if (!t) return; p.text = t; await db.put('parties', p); closeSheet(); render(); };
    };
    $('#px', el).onclick = async () => { if (await ask('Take this hat off the tower?', 'Take it off', true)) { await db.del('parties', p.id); render(); } };
  });
}
