import { db, uid } from '../db.js';
import { $, $$, esc, toast, ask, pageTop, pageTitle, openSheet, closeSheet, sheetHead } from '../ui.js';

// Shelf: a black cupboard that hoards everything Zoi owns, and judges her for it.
// Elixirs (skincare) and Glamours (makeup) warn when there's plenty; the Familiars' pantry
// warns when it's running out; Spellbooks catch a picture book before it's bought twice.

export const PETS = [['cats', 'Juno & Jupiter'], ['chins', 'Jumi & Julie'], ['hams', 'Biscuit & Piglet']];
const CATS = { elixirs: 'Elixirs', glamours: 'Glamours', pets: 'Familiars' };
const GLAMOURS = ['Lipstick', 'Lip gloss', 'Eyeliner', 'Brow pencil', 'Under-eye pencil', 'Palette', 'Blush', 'Powder', 'Highlighter', 'Mascara', 'Foundation'];
const PAL = ['#E2553A', '#EDB43A', '#8FB27F', '#6E86C7', '#C39BD3'];
const SOFT = ['#F2C9C2', '#BFD6E6', '#D9E6C3', '#F0D9A8', '#D9C9EC', '#F6D2B8'];
const T = { body: '#1E1C1F', dark: '#0E0D0F', bay: '#EEE7DA', mouth: '#2E2A2E', throat: '#050405', label: '#D8D2C6', iris: '#8FB27F' };

const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s·.,:;'"’“”!?()\-_/《》「」]/g, '');
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// ---------- what each thing looks like ----------
function shapeOf(name, cat) {
  const n = norm(name);
  const has = (...w) => w.some(x => n.includes(norm(x)));
  if (cat === 'pets') return has('treat', 'snack', 'can', '零食', '罐', '冻干') ? 'can' : 'sack';
  if (has('lipstick', 'lip gloss', 'lipgloss', 'gloss', 'tint', '口红', '唇')) return 'lipstick';
  if (has('mascara', '睫毛')) return 'mascara';
  if (has('liner', 'pencil', '眼线', '眉笔', '卧蚕', '笔')) return 'pencil';
  if (has('palette', 'eyeshadow', '眼影')) return 'palette';
  if (has('blush', 'powder', 'highlight', 'compact', 'cushion', '腮红', '粉饼', '高光', '气垫', '散粉')) return 'compact';
  if (has('foundation', 'toner', 'lotion', 'essence', 'serum', 'oil', 'water', 'remover', 'micellar', 'emulsion', '粉底', '水', '乳', '精华', '油', '卸妆')) return 'bottle';
  if (has('cleanser', 'sunscreen', 'mask', 'gel', 'tube', '洗面', '防晒', '膏', '面膜', '啫喱')) return 'tube';
  if (has('cream', 'balm', 'jar', '霜')) return 'jar';
  return cat === 'glamours' ? 'compact' : 'jar';
}
function colourOf(it) {
  const n = norm(it.name), h = hash(n);
  if (it.cat === 'glamours') {
    if (/lip|口红|唇/.test(n)) return '#C8323A';
    if (/blush|腮红/.test(n)) return '#EBA3A8';
    if (/powder|粉饼|散粉|气垫|foundation|粉底/.test(n)) return '#EAD2B8';
    if (/highlight|高光/.test(n)) return '#F4E6C2';
    if (/palette|眼影/.test(n)) return '#D88E6B';
    if (/mascara|liner|眼线|睫毛|brow|眉/.test(n)) return '#2A2A2A';
  }
  if (it.cat === 'pets') return ['#E6D3B2', '#E9DDB0', '#D9CF95', '#E8C3B4'][h % 4];
  return SOFT[h % SOFT.length];
}
const sv = (w, h, inner) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g filter="url(#sh-cr)">${inner}</g></svg>`;
const SH = {
  jar: c => sv(26, 26, `<rect x="4" y="2" width="18" height="6" rx="2" fill="#F4EFE6"/><rect x="2" y="7" width="22" height="18" rx="5" fill="${c}"/><rect x="6" y="12" width="14" height="7" rx="1" fill="#FFFDF8" opacity=".85"/>`),
  bottle: c => sv(16, 40, `<rect x="5" y="1" width="6" height="6" rx="1" fill="#2A2A2A"/><rect x="6" y="6" width="4" height="5" fill="#EFE8DC"/><rect x="1" y="10" width="14" height="29" rx="4" fill="${c}"/><rect x="4" y="18" width="8" height="10" fill="#FFFDF8" opacity=".8"/>`),
  tube: c => sv(14, 38, `<path d="M2 1 H12 L11 28 H3 Z" fill="${c}"/><rect x="3" y="28" width="8" height="9" rx="1" fill="#F4EFE6"/>`),
  lipstick: c => sv(11, 34, `<rect x="1" y="16" width="9" height="17" rx="1" fill="#1E1B1E"/><rect x="2" y="11" width="7" height="6" fill="#D6B66E"/><path d="M3 11 V4 L8 1 V11 Z" fill="${c}"/>`),
  pencil: c => sv(7, 40, `<rect x="1" y="6" width="5" height="33" rx="1" fill="${c}"/><path d="M1 6 L3.5 0 L6 6 Z" fill="#E9D3B3"/><path d="M2.6 2.4 L3.5 0 L4.4 2.4 Z" fill="#141414"/>`),
  palette: c => sv(28, 22, `<rect x="1" y="3" width="26" height="18" rx="3" fill="#1E1B1E"/><rect x="4" y="6" width="9" height="5" rx="1" fill="${c}"/><rect x="15" y="6" width="9" height="5" rx="1" fill="#E8B49A"/><rect x="4" y="13" width="9" height="5" rx="1" fill="#9A6B5A"/><rect x="15" y="13" width="9" height="5" rx="1" fill="#D9A3B6"/>`),
  compact: c => sv(24, 20, `<ellipse cx="12" cy="13" rx="11" ry="6" fill="#2A2A2A"/><ellipse cx="12" cy="11" rx="11" ry="6" fill="#3A3A3A"/><ellipse cx="12" cy="11" rx="7.5" ry="3.6" fill="${c}"/>`),
  mascara: c => sv(9, 40, `<rect x="1" y="1" width="7" height="16" rx="1" fill="#1E1B1E"/><rect x="2" y="16" width="5" height="23" rx="2" fill="${c}"/>`),
  sack: (c, low) => sv(30, 34, low ? `<path d="M4 18 Q2 33 15 33 Q28 33 26 18 Q22 24 15 23 Q8 24 4 18 Z" fill="${c}"/><path d="M4 18 L7 14 L23 14 L26 18" fill="${c}"/><path d="M9 14 Q15 10 21 14" stroke="#7A5F3E" stroke-width="1.4" fill="none"/>` : `<path d="M5 9 Q1 33 15 33 Q29 33 25 9 Z" fill="${c}"/><path d="M8 9 L5 3 L12 6 L15 2 L18 6 L25 3 L22 9 Z" fill="${c}"/><path d="M8 9 Q15 12 22 9" stroke="#7A5F3E" stroke-width="1.4" fill="none"/><rect x="9" y="17" width="12" height="8" fill="#FFFDF8" opacity=".85"/>`),
  can: (c, low) => sv(22, 26, low ? `<rect x="2" y="12" width="18" height="13" rx="3" fill="${c}"/><ellipse cx="11" cy="12" rx="9" ry="3" fill="#E0D6C6"/>` : `<rect x="2" y="4" width="18" height="21" rx="3" fill="${c}"/><ellipse cx="11" cy="4" rx="9" ry="3" fill="#E0D6C6"/><rect x="5" y="11" width="12" height="7" fill="#FFFDF8" opacity=".8"/>`),
};
const EYE = { jar: [26, 13], bottle: [16, 22], tube: [14, 12], lipstick: [11, 22], pencil: [7, 20], palette: [28, 0], compact: [24, 0], mascara: [9, 8], sack: [30, 21], can: [22, 15] };

// the familiars who peek out when their shelf runs low
const FACES = {
  cats: `<circle cx="18" cy="22" r="13" fill="#F2E7DA"/><path d="M6 16 L4 2 L16 11 Z M30 16 L32 2 L20 11 Z" fill="#5E4236"/><ellipse cx="13" cy="21" rx="5" ry="4" fill="#B8937B"/><ellipse cx="23" cy="21" rx="5" ry="4" fill="#B8937B"/><circle cx="13" cy="22" r="2.2" fill="#141414"/><circle cx="23" cy="22" r="2.2" fill="#141414"/>
         <circle cx="48" cy="22" r="13" fill="#1C1A1E"/><path d="M36 16 L34 2 L46 11 Z M60 16 L62 2 L50 11 Z" fill="#1C1A1E"/><circle cx="43" cy="22" r="3" fill="#DDE7B6"/><circle cx="53" cy="22" r="3" fill="#DDE7B6"/><circle cx="43" cy="22.5" r="1.5" fill="#141414"/><circle cx="53" cy="22.5" r="1.5" fill="#141414"/>`,
  chins: `<circle cx="18" cy="23" r="13" fill="#F4F1EC"/><circle cx="7" cy="10" r="7" fill="#F4F1EC"/><circle cx="29" cy="10" r="7" fill="#F4F1EC"/><circle cx="48" cy="23" r="13" fill="#A8A4A2"/><circle cx="37" cy="10" r="7" fill="#A8A4A2"/><circle cx="59" cy="10" r="7" fill="#A8A4A2"/>
          <circle cx="13" cy="22" r="2.4" fill="#141414"/><circle cx="23" cy="22" r="2.4" fill="#141414"/><circle cx="43" cy="22" r="2.4" fill="#141414"/><circle cx="53" cy="22" r="2.4" fill="#141414"/><path d="M10 18 l5 1 M26 18 l-5 1 M40 18 l5 1 M56 18 l-5 1" stroke="#141414" stroke-width="1.1"/>`,
  hams: `<ellipse cx="18" cy="24" rx="13" ry="11" fill="#FBF6EC"/><path d="M8 22 Q18 12 28 22 Q24 30 18 30 Q12 30 8 22 Z" fill="#EDC98A"/><circle cx="9" cy="14" r="4.5" fill="#F2C9C2"/><circle cx="27" cy="14" r="4.5" fill="#F2C9C2"/>
         <ellipse cx="48" cy="24" rx="13" ry="11" fill="#9E9A98"/><circle cx="39" cy="14" r="4.5" fill="#C7B3B0"/><circle cx="57" cy="14" r="4.5" fill="#C7B3B0"/>
         <circle cx="14" cy="22" r="2" fill="#141414"/><circle cx="22" cy="22" r="2" fill="#141414"/><circle cx="44" cy="22" r="2" fill="#141414"/><circle cx="52" cy="22" r="2" fill="#141414"/><path d="M18 26 v2 M48 26 v2" stroke="#C26A6A" stroke-width="1.4" stroke-linecap="round"/>`,
};

const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="sh-cr" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.5 1.62" result="gm"/><feComposite in="d" in2="gm" operator="in"/></filter></defs></svg>`;

// ---------- the creature ----------
const CROWN = `<svg class="crown" viewBox="0 0 353 92" aria-hidden="true"><g filter="url(#sh-cr)">
  <path d="M6 92 L6 46 Q176 -18 347 46 L347 92 Z" fill="${T.dark}"/>
  <path d="M30 88 L30 54 Q176 4 323 54 L323 88 Z" fill="${T.body}"/>
  <ellipse cx="128" cy="58" rx="30" ry="24" fill="#FFF8E8"/><ellipse cx="225" cy="58" rx="30" ry="24" fill="#FFF8E8"/>
  <g class="iris"><circle cx="128" cy="60" r="13" fill="${T.iris}"/><circle cx="225" cy="60" r="13" fill="${T.iris}"/>
  <ellipse cx="128" cy="60" rx="3.6" ry="10" fill="#141414"/><ellipse cx="225" cy="60" rx="3.6" ry="10" fill="#141414"/></g>
  <g class="lids"><path d="M96 52 Q128 46 160 50 L160 28 L96 28 Z M193 50 Q225 46 257 52 L257 28 L193 28 Z" fill="${T.body}"/>
  <path d="M96 52 Q128 46 160 50 M193 50 Q225 46 257 52" stroke="#000" stroke-width="3" fill="none" stroke-linecap="round"/></g>
</g></svg>`;
const MOUTH = `<svg class="mouth" viewBox="0 0 333 40" aria-hidden="true"><g filter="url(#sh-cr)"><rect x="0" y="0" width="333" height="40" rx="4" fill="${T.mouth}"/>
  <path class="gap" d="M14 10 Q166 30 319 10 Q166 16 14 10 Z" fill="${T.throat}"/>
  ${[40, 70, 100, 130, 166, 202, 232, 262, 292].map((x, i) => `<path d="M${x - 7} 11 L${x} ${22 + (i % 2) * 3} L${x + 7} 11 Z" fill="#FFF8E8"/>`).join('')}</g></svg>`;
const FEET = `<svg class="feet" viewBox="0 0 353 40" aria-hidden="true"><g filter="url(#sh-cr)"><path d="M30 0 C30 20 10 26 8 38 L26 38 C30 30 44 24 48 0 Z M323 0 C323 20 343 26 345 38 L327 38 C323 30 309 24 305 0 Z" fill="${T.dark}"/><path d="M8 38 l-4 2 M14 38 v3 M20 38 l3 2 M345 38 l4 2 M339 38 v3 M333 38 l-3 2" stroke="#555" stroke-width="2" stroke-linecap="round"/></g></svg>`;
const JUNO = `<svg class="junocab" viewBox="0 0 90 70" aria-hidden="true"><g filter="url(#sh-cr)"><path d="M14 70 Q10 40 30 34 L60 34 Q80 40 76 70 Z" fill="#1C1A1E"/><path d="M22 38 L12 4 L42 30 Z M68 38 L78 4 L48 30 Z" fill="#1C1A1E"/><circle cx="45" cy="44" r="22" fill="#1C1A1E"/><circle cx="36" cy="44" r="6" fill="#DDE7B6"/><circle cx="54" cy="44" r="6" fill="#DDE7B6"/><circle cx="37" cy="45" r="3" fill="#141414"/><circle cx="55" cy="45" r="3" fill="#141414"/><path d="M29 41 h13 M47 41 h13" stroke="#1C1A1E" stroke-width="5"/><path d="M60 64 q12 -2 14 -14" stroke="#1C1A1E" stroke-width="7" fill="none" stroke-linecap="round" class="paw"/></g></svg>`;
const LIPSTICK = `<button class="lipfall" aria-label="Put the lipstick back"><svg viewBox="0 0 30 12"><g filter="url(#sh-cr)"><rect x="4" y="2" width="14" height="8" rx="1" fill="#1E1B1E"/><rect x="18" y="3" width="4" height="6" fill="#D6B66E"/><path d="M22 3 L28 4 L28 8 L22 9 Z" fill="#C8323A"/></g></svg></button>`;

const IDLE = ['…what are you buying now.', 'Everything you own is mine now.', 'Ask me first.', 'I’m full.', 'Another one? Really?', 'I see you have a basket.'];
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = n => WORDS[n] || String(n);
// English names get a plural; anything else (口红) stays as typed
const plural = (name, n) => n === 1 || !/^[a-z -]+$/i.test(name) || /s$/i.test(name) ? name : /(ch|sh|x)$/i.test(name) ? name + 'es' : name + 's';

let stock = [], books = [], q = '';

export async function render() {
  stock = await db.all('stock');
  books = (await db.all('books')).filter(b => b.title);
  q = '';
  $('#view').innerHTML = `<div class="wrap page">
    ${pageTop()}
    ${pageTitle('Shelf', '06', 'The hoard', 'It keeps everything. Ask before you buy more.')}
    ${DEFS}
    <div class="ask"><span aria-hidden="true">⌕</span><input id="askq" type="search" placeholder="Ask the cupboard…" autocomplete="off" enterkeyhint="search"></div>
    <div id="answer"></div>
    <div class="mimic" id="mimic">
      <div class="bubble" id="mbub">${IDLE[Math.floor(Math.random() * IDLE.length)]}</div>
      ${CROWN}
      <div class="cab" id="cab"></div>
      ${MOUTH}
      ${FEET}
    </div>
    <p class="note" style="text-align:center">Tap anything to count it up or down. The familiars peek out when their shelf runs low.</p>
  </div>`;
  drawCab();
  if (Math.random() < 0.5) junoVisits();
  const inp = $('#askq');
  inp.addEventListener('input', () => { q = inp.value.trim(); drawAnswer(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  blinkLoop();
}

// ---------- the cupboard ----------
function itemHTML(it) {
  const shape = it.shape || shapeOf(it.name, it.cat), c = colourOf(it);
  const pet = it.cat === 'pets', low = pet && it.count <= (it.low ?? 1);
  const enough = !pet && it.count >= (it.enough ?? 3);
  const shown = Math.max(1, Math.min(it.count, 7));
  const [ew, ey] = EYE[shape];
  const objs = Array.from({ length: shown }, (_, k) => `<span class="ob" style="--d:${(hash(it.id + k) % 50) / 10}s">${SH[shape](c, low)}${ey && !low && it.count ? `<span class="ey" style="top:${ey}px"><i style="left:${ew / 2 - 5}px"></i><i style="left:${ew / 2 + 2}px"></i></span>` : ''}</span>`).join('');
  return `<button class="item${it.count ? '' : ' ghost'}${enough ? ' squish' : ''}${low ? ' low' : ''}" data-id="${it.id}"><span class="objs">${objs}${it.count > 7 ? `<small class="more">+${it.count - 7}</small>` : ''}</span><small>${esc(it.name)} ×${it.count}</small></button>`;
}
function noteFor(list, cat) {
  if (cat === 'pets') {
    const low = list.filter(it => it.count <= (it.low ?? 1)).sort((a, b) => a.count - b.count)[0];
    if (!low) return '';
    return `<div class="tag pink">${low.count ? `${low.count} ${esc(low.name.toLowerCase())} left!` : `Out of ${esc(low.name.toLowerCase())}!`}</div>`;
  }
  const big = list.filter(it => it.count >= (it.enough ?? 3)).sort((a, b) => b.count - a.count)[0];
  if (!big) return '';
  const n = big.count, nm = esc(plural(big.name, n).toLowerCase());
  const lines = [`${n} ${nm}.<br>A curse of plenty.`, `${word(n).replace(/^./, c => c.toUpperCase())} ${nm}.<br>Walk away.`, `${n} ${nm}.<br>Enough till ${new Date().getFullYear() + Math.ceil(n / 2)}.`];
  return `<div class="tag">${lines[hash(big.id + n) % lines.length]}</div>`;
}
function bay(title, small, list, cat, extra = '') {
  const items = list.slice().sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const bent = cat !== 'pets' && items.some(it => it.count >= 5);
  return `<div class="bay${extra}" data-cat="${cat}"><h4><span>${title}</span><button class="addin" data-add="${cat}" aria-label="Add to ${title}">+</button><span class="sub">${small}</span></h4>
    <div class="row">${items.map(itemHTML).join('') || '<span class="empty-bay">Empty. Suspicious.</span>'}</div>
    <div class="plank${bent ? ' bent' : ''}"></div>${noteFor(items, cat)}</div>`;
}
function petBay([key, name]) {
  const list = stock.filter(it => it.cat === 'pets' && it.pet === key);
  const hungry = list.some(it => it.count <= (it.low ?? 1));
  return bay(name, '', list, 'pets', `${hungry ? ' hungry' : ''}" data-pet="${key}`);
}
function spineHTML(b, authors) {
  const k = authors.indexOf(norm(b.author) || '?');
  const c = PAL[k % 5], m = ['band', 'stripes', 'dot', 'cap', 'plain'][Math.floor(k / 5) % 5];
  const h = 76 + (hash(b.id) % 3) * 7;
  return `<button class="sp" data-book="${b.id}" style="background:${c};height:${h}px"><span class="d ${m}"></span><em>${esc(b.title)}</em></button>`;
}
function drawCab() {
  const authors = [...new Set(books.slice().sort(byAuthor).map(b => norm(b.author) || '?'))];
  const sorted = books.slice().sort(byAuthor);
  $('#cab').innerHTML = `
    ${bay('Elixirs', 'skincare', stock.filter(it => it.cat === 'elixirs'), 'elixirs')}
    ${bay('Glamours', 'makeup', stock.filter(it => it.cat === 'glamours'), 'glamours')}
    <div class="fam"><h5>Familiars’ pantry</h5><div class="pets">${PETS.map(petBay).join('')}</div></div>
    <div class="bay books" data-cat="books"><h4><span>Spellbooks</span><button class="addin" data-add="books" aria-label="Add a picture book">+</button><span class="sub">${books.length} picture book${books.length === 1 ? '' : 's'}</span></h4>
      <div class="spines" id="spines">${sorted.map(b => spineHTML(b, authors)).join('') || '<span class="empty-bay">No spellbooks yet. Add one, or paste a whole list.</span>'}</div>
      <div class="plank"></div>
      <div class="bookbtns">${books.length ? '<button class="paste" id="allbooks">See them all</button>' : ''}<button class="paste" id="paste">Paste a list</button></div></div>`;
  // familiars peek out of a hungry bay
  $$('.bay.hungry').forEach(b => b.insertAdjacentHTML('beforeend', `<svg class="peek" viewBox="0 0 66 36" aria-hidden="true"><g filter="url(#sh-cr)">${FACES[b.dataset.pet]}</g></svg>`));
  $$('#cab .item').forEach(b => b.onclick = () => itemSheet(b.dataset.id));
  $$('#cab [data-add]').forEach(b => b.onclick = () => b.dataset.add === 'books' ? bookSheet() : addSheet(b.dataset.add));
  $$('#cab .sp').forEach(b => b.onclick = () => bookView(b.dataset.book));
  $('#paste').onclick = pasteSheet;
  const ab = $('#allbooks'); if (ab) ab.onclick = listSheet;
  if (q) drawAnswer();
}
const byAuthor = (a, b) => (!a.author - !b.author) || norm(a.author).localeCompare(norm(b.author)) || norm(a.title).localeCompare(norm(b.title));

// ---------- asking the cupboard ----------
function say(text) { const b = $('#mbub'); if (b) { b.innerHTML = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
function lookAt(el) {
  const iris = $('#mimic .iris'); if (!iris) return;
  if (!el) { iris.style.transform = ''; return; }
  const c = $('#mimic .crown').getBoundingClientRect(), r = el.getBoundingClientRect();
  const dx = (r.left + r.width / 2) - (c.left + c.width / 2), dy = (r.top + r.height / 2) - (c.top + c.height * .6);
  const len = Math.hypot(dx, dy) || 1;
  iris.style.transform = `translate(${(dx / len * 9).toFixed(1)}px, ${(Math.max(0, dy) / len * 5).toFixed(1)}px)`;
}
function drawAnswer() {
  const box = $('#answer');
  $$('#cab .hit').forEach(e => e.classList.remove('hit'));
  $('#cab').classList.toggle('dim', !!q);
  if (!q) { box.innerHTML = ''; lookAt(null); $('#mimic').classList.remove('open'); return; }
  const n = norm(q);
  const items = stock.filter(it => norm(it.name).includes(n) || n.includes(norm(it.name)) && norm(it.name).length > 1);
  const bks = books.filter(b => norm(b.title).includes(n) || norm(b.author).includes(n));
  items.forEach(it => $(`#cab .item[data-id="${it.id}"]`)?.classList.add('hit'));
  bks.forEach(b => $(`#cab .sp[data-book="${b.id}"]`)?.classList.add('hit'));
  const first = $('#cab .hit');
  if (first && first.classList.contains('sp')) first.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  lookAt(first);
  $('#mimic').classList.toggle('open', !!first);
  let html = items.slice(0, 4).map(it => {
    const pet = it.cat === 'pets', many = !pet && it.count >= (it.enough ?? 3), low = pet && it.count <= (it.low ?? 1);
    const line = it.count === 0 ? 'None left.' : many ? (it.count >= 5 ? 'Walk away.' : 'You have plenty.') : low ? 'Running low. Buy some.' : 'You’re fine.';
    return `<div class="ans"><div><b>${esc(it.name)} × ${it.count}</b><small>${line}</small></div><div class="pm"><button class="round" data-dec="${it.id}" aria-label="One less">−</button><button class="round" data-inc="${it.id}" aria-label="One more">+</button></div></div>`;
  }).join('');
  html += bks.slice(0, 4).map(b => `<div class="ans book"><div><b>${esc(b.title)}</b><small>${esc(b.author || 'Unknown author')} · already on the shelf</small></div></div>`).join('');
  if (bks.length > 4) html += `<p class="more-ans">and ${bks.length - 4} more on the shelf</p>`;
  if (!items.length && !bks.length) {
    html = `<div class="ans new"><div><b>Never seen it.</b><small>Put “${esc(q)}” in the cupboard:</small></div></div>
      <div class="row" style="margin-top:8px">${Object.entries(CATS).filter(([k]) => k !== 'pets').map(([k, v]) => `<button class="chip" data-newin="${k}">${v}</button>`).join('')}${PETS.map(([k, v]) => `<button class="chip" data-newpet="${k}">${v.split(' & ')[0]}…</button>`).join('')}<button class="chip" data-newbook>Spellbook</button></div>`;
    say('Never seen it. <b>Yet.</b>');
  } else if (items[0]) {
    const it = items[0];
    say(it.count >= (it.enough ?? 3) && it.cat !== 'pets' ? `${word(it.count).replace(/^./, c => c.toUpperCase())}. You have <b>${word(it.count).toUpperCase()}.</b>` : it.count === 0 ? 'None. Go on, then.' : it.cat === 'pets' && it.count <= (it.low ?? 1) ? 'Buy it. They’re hungry.' : `${word(it.count).replace(/^./, c => c.toUpperCase())}. You’re fine.`);
  } else say(bks.length === 1 ? 'You already own it. <b>Put it down.</b>' : `You own ${word(bks.length)} of those.`);
  box.innerHTML = html;
  $$('#answer [data-inc]').forEach(b => b.onclick = () => bump(b.dataset.inc, 1));
  $$('#answer [data-dec]').forEach(b => b.onclick = () => bump(b.dataset.dec, -1));
  $$('#answer [data-newin]').forEach(b => b.onclick = () => create(q, b.dataset.newin));
  $$('#answer [data-newpet]').forEach(b => b.onclick = () => create(q, 'pets', b.dataset.newpet));
  $$('#answer [data-newbook]').forEach(b => b.onclick = () => bookSheet(q));
}

// ---------- counting ----------
async function bump(id, d) {
  const it = stock.find(x => x.id === id); if (!it) return;
  it.count = Math.max(0, it.count + d);
  await db.put('stock', it);
  drawCab();
  const el = $(`#cab .item[data-id="${id}"]`);
  if (el && d > 0) { const obs = $$('.ob', el); obs[obs.length - 1]?.classList.add('drop'); }
  if (el && d < 0) el.classList.add('wobble');
}
async function create(name, cat, pet) {
  name = name.trim(); if (!name) return;
  const dupe = stock.find(it => norm(it.name) === norm(name) && it.cat === cat && (cat !== 'pets' || it.pet === pet));
  if (dupe) return bump(dupe.id, 1);
  const it = { id: uid(), name: name.replace(/^./, c => c.toUpperCase()), cat, count: 1 };
  if (cat === 'pets') it.pet = pet;
  await db.put('stock', it);
  stock.push(it);
  const inp = $('#askq'); if (inp) { inp.value = ''; q = ''; }
  drawCab(); drawAnswer();
  const el = $(`#cab .item[data-id="${it.id}"]`);
  if (el) { el.querySelector('.ob')?.classList.add('drop'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  say(cat === 'pets' ? 'For the familiars. Fine.' : 'Mine now.');
}

function addSheet(cat) {
  const pets = cat === 'pets';
  openSheet(`${sheetHead(pets ? 'For the familiars' : CATS[cat])}
    <div class="stack">
      ${pets ? `<div class="row">${PETS.map(([k, v], i) => `<button class="chip${i ? '' : ' on'}" data-pet="${k}">${v}</button>`).join('')}</div>` : ''}
      ${cat === 'glamours' ? `<div class="row">${GLAMOURS.map(g => `<button class="chip" data-quick="${g}">${g}</button>`).join('')}</div>` : ''}
      <input class="field" id="nn" placeholder="${pets ? 'Litter, hay, treats…' : cat === 'glamours' ? 'Or type one' : 'Cream, toner, serum…'}" maxlength="40">
      <button class="btn" id="nadd">Into the cupboard</button>
    </div>`, el => {
    let pet = 'cats';
    $$('[data-pet]', el).forEach(b => b.onclick = () => { pet = b.dataset.pet; $$('[data-pet]', el).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-quick]', el).forEach(b => b.onclick = () => { closeSheet(); create(b.dataset.quick, cat); });
    const go = () => { const v = $('#nn', el).value.trim(); if (!v) return; closeSheet(); create(v, cat, pets ? pet : undefined); };
    $('#nadd', el).onclick = go;
    $('#nn', el).addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  });
}

function itemSheet(id) {
  const it = stock.find(x => x.id === id); if (!it) return;
  const pet = it.cat === 'pets';
  openSheet(`${sheetHead(pet ? PETS.find(p => p[0] === it.pet)?.[1] || 'Familiars' : CATS[it.cat])}
    <div class="count">
      <button class="round big" id="dec" aria-label="One less">−</button>
      <div><input class="cname" id="cname" value="${esc(it.name)}" maxlength="40"><b id="cn">${it.count}</b></div>
      <button class="round big" id="inc" aria-label="One more">+</button>
    </div>
    <p class="intro" style="text-align:center"><span id="thrt">${pet ? `Warn me when there’s <b>${it.low ?? 1}</b> left.` : `Nag me from <b>${it.enough ?? 3}</b>.`}</span> <button class="btn ghost small" id="thr">Change</button></p>
    <div class="row" style="margin-top:14px;justify-content:center"><button class="btn" data-close>Done</button><button class="btn danger" id="rm">Throw it out</button></div>`, el => {
    const set = async n => { it.count = Math.max(0, n); $('#cn', el).textContent = it.count; await db.put('stock', it); drawCab(); };
    $('#dec', el).onclick = () => set(it.count - 1);
    $('#inc', el).onclick = () => set(it.count + 1);
    $('#cname', el).addEventListener('change', async e => { const v = e.target.value.trim(); if (v) { it.name = v; await db.put('stock', it); drawCab(); } });
    $('#thr', el).onclick = async () => {
      const key = pet ? 'low' : 'enough';
      const cur = it[key] ?? (pet ? 1 : 3);
      it[key] = pet ? (cur >= 3 ? 0 : cur + 1) : (cur >= 6 ? 2 : cur + 1);
      await db.put('stock', it); drawCab();
      $('#thrt', el).innerHTML = pet ? `Warn me when there’s <b>${it.low}</b> left.` : `Nag me from <b>${it.enough}</b>.`;
    };
    $('#rm', el).onclick = async () => {
      if (!(await ask(`Throw out ${it.name} for good?`, 'Throw it out', true))) return;
      await db.del('stock', it.id); stock = stock.filter(x => x.id !== it.id); drawCab();
    };
  });
}

// ---------- spellbooks ----------
// bring a spine into view by sliding the shelf sideways only (the page itself stays put,
// so a tap that follows lands where the finger meant it to)
function slideTo(sp) {
  const row = sp.parentElement; if (!row) return;
  row.scrollTo({ left: sp.offsetLeft - row.clientWidth / 2 + sp.offsetWidth / 2, behavior: 'smooth' });
}
function findBook(title) { const n = norm(title); return n ? books.find(b => norm(b.title) === n) : null; }
function catchDupe(b) {
  closeSheet();
  const el = $(`#cab .sp[data-book="${b.id}"]`);
  if (el) { el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); setTimeout(() => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }, 350); }
  say('You already own it. <b>Put it down.</b>');
  toast(`You already own “${b.title}”.`, 2600);
}
function bookSheet(title = '') {
  openSheet(`${sheetHead('A new spellbook')}
    <div class="stack">
      <input class="field" id="bt" placeholder="Title" value="${esc(title)}" maxlength="120">
      <p class="dupe" id="dupe"></p>
      <input class="field" id="ba" placeholder="Author" maxlength="80">
      <p class="note">Tip: long-press a field and tap the Scan Text icon to read the title straight off the cover.</p>
      <button class="btn" id="badd">Shelve it</button>
    </div>`, el => {
    const check = () => { const d = findBook($('#bt', el).value); $('#dupe', el).innerHTML = d ? `Already on the shelf${d.author ? `, by ${esc(d.author)}` : ''}.` : ''; return d; };
    $('#bt', el).addEventListener('input', check); check();
    $('#badd', el).onclick = async () => {
      const t = $('#bt', el).value.trim(); if (!t) { $('#bt', el).focus(); return; }
      const d = findBook(t); if (d) return catchDupe(d);
      const b = { id: uid(), title: t, author: $('#ba', el).value.trim() };
      await db.put('books', b); books.push(b);
      closeSheet(); const inp = $('#askq'); if (inp) { inp.value = ''; q = ''; }
      drawCab(); drawAnswer();
      const s = $(`#cab .sp[data-book="${b.id}"]`);
      if (s) { slideTo(s); s.classList.add('drop'); }
      say('Another spellbook. <b>Mine.</b>');
    };
  });
}
function bookView(id) {
  const b = books.find(x => x.id === id); if (!b) return;
  openSheet(`${sheetHead('Spellbook')}
    <div class="stack">
      <input class="field" id="et" value="${esc(b.title)}" maxlength="120">
      <input class="field" id="ea" value="${esc(b.author || '')}" placeholder="Author" maxlength="80">
      <div class="row"><button class="btn" id="esave">Save</button><button class="btn danger" id="erm">Take it off the shelf</button></div>
    </div>`, el => {
    $('#esave', el).onclick = async () => { b.title = $('#et', el).value.trim() || b.title; b.author = $('#ea', el).value.trim(); await db.put('books', b); closeSheet(); drawCab(); };
    $('#erm', el).onclick = async () => { if (await ask(`Take “${b.title}” off the shelf?`, 'Take it off', true)) { await db.del('books', b.id); books = books.filter(x => x.id !== b.id); drawCab(); } };
  });
}
// every spellbook as a list, by author (filter as you type)
function listSheet() {
  const sorted = books.slice().sort(byAuthor);
  openSheet(`${sheetHead(`${books.length} spellbook${books.length === 1 ? '' : 's'}`)}
    <input class="field" id="lf" type="search" placeholder="Find a title or an author" autocomplete="off">
    <div class="blist" id="bl"></div>`, el => {
    const draw = () => {
      const n = norm($('#lf', el).value);
      const list = sorted.filter(b => !n || norm(b.title).includes(n) || norm(b.author).includes(n));
      let last = null;
      $('#bl', el).innerHTML = list.map(b => {
        const a = b.author || 'Unknown author', head = a !== last ? `<h6>${esc(a)}</h6>` : ''; last = a;
        return `${head}<button class="bli" data-book="${b.id}">${esc(b.title)}</button>`;
      }).join('') || '<p class="note">Not on the shelf.</p>';
      $$('.bli', el).forEach(x => x.onclick = () => bookView(x.dataset.book));
    };
    $('#lf', el).addEventListener('input', draw); draw();
  });
}
// many books at once: one per line, "Title / Author" (or — or ,)
function pasteSheet() {
  openSheet(`${sheetHead('Paste a list')}
    <p class="intro">One book per line: <i>Title / Author</i>. Books already on the shelf are skipped.</p>
    <textarea class="field" id="pl" rows="8" placeholder="Hansel and Gretel / Lorenzo Mattotti&#10;The Arrival / Shaun Tan"></textarea>
    <div class="row" style="margin-top:12px"><button class="btn" id="pgo">Shelve them all</button></div>`, el => {
    $('#pgo', el).onclick = async () => {
      let added = 0, skipped = 0;
      for (const line of $('#pl', el).value.split('\n')) {
        const [t, a] = line.split(/\s*(?:\/|—|–|\||，|,|\t)\s*/);
        if (!t || !t.trim()) continue;
        if (findBook(t)) { skipped++; continue; }
        const b = { id: uid(), title: t.trim(), author: (a || '').trim() };
        await db.put('books', b); books.push(b); added++;
      }
      closeSheet(); drawCab();
      toast(`${added} shelved${skipped ? `, ${skipped} already there` : ''}.`, 2600);
      say(added ? `${word(added) === String(added) ? added : word(added).replace(/^./, c => c.toUpperCase())} new spellbooks. <b>Mine.</b>` : 'Nothing new.');
    };
  });
}

// ---------- little lives ----------
function blinkLoop() {
  const tick = () => {
    const m = $('#mimic'); if (!m) return;
    if (Math.random() < .5) { m.classList.add('blink'); setTimeout(() => m.classList.remove('blink'), 160); }
    const obs = $$('#cab .ob'); const o = obs[Math.floor(Math.random() * obs.length)];
    if (o) { o.classList.add('blink'); setTimeout(() => o.classList.remove('blink'), 180); }
    setTimeout(tick, 1400 + Math.random() * 2200);
  };
  setTimeout(tick, 1200);
}
// Juno sits on top of the cupboard and, eventually, knocks a lipstick off
function junoVisits() {
  const m = $('#mimic'); if (!m) return;
  m.insertAdjacentHTML('beforeend', JUNO + LIPSTICK);
  setTimeout(() => {
    $('#mimic .junocab')?.classList.add('swat');
    setTimeout(() => {
      const l = $('#mimic .lipfall'); if (!l) return;
      l.classList.add('fall');
      say('Juno. <b>Again.</b>');
      l.onclick = () => { l.classList.add('back'); say('Thank you.'); setTimeout(() => l.remove(), 500); };
    }, 380);
  }, 1500);
}

// for the road: what the familiars are short of
export async function hungry() {
  const list = (await db.all('stock')).filter(it => it.cat === 'pets' && it.count <= (it.low ?? 1));
  return list.map(it => `${PETS.find(p => p[0] === it.pet)?.[1] || 'The familiars'}: ${it.count ? `${it.count} ${it.name.toLowerCase()} left` : `no ${it.name.toLowerCase()}`}`);
}
