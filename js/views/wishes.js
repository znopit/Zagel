import { db, uid } from '../db.js';
import { $, $$, esc, ask, toast, shrinkImage, blobURL, daysSince, niceDate, pageTop, pageTitle, openSheet, closeSheet, sheetHead, showImage } from '../ui.js';

function twig(leaves, ripe, snapped) {
  const spots = [[-14, -40, -38], [12, -36, 34], [-6, -24, -28], [18, -22, 40], [-16, -12, -48], [8, -8, 26]];
  const lv = spots.slice(0, leaves).map(([x, y, r], i) => {
    const c = ripe && i % 2 === 0 ? '#EBD98C' : ripe ? '#D9C25A' : '#86C97E';
    return `<ellipse cx="${x}" cy="${y}" rx="4" ry="11" fill="${c}" stroke="#2E2C29" stroke-width="1" transform="rotate(${r} ${x} ${y})"/>`;
  }).join('');
  // a wish that came true: snapped clean and made into a wand (gold thread grip, a star, two leaves left on)
  if (snapped) return `<svg viewBox="-34 -60 68 108" width="64" aria-hidden="true"><g filter="url(#zp)" stroke-linecap="round"><g transform="rotate(-14 0 10)">
    <path d="M0 40 L0 -34" stroke="#2E2C29" stroke-width="8.6"/><path d="M0 40 L0 -34" stroke="#DCCBA2" stroke-width="6"/>
    <path d="M-4 36 l8 -3 M-4 31 l8 -3 M-4 26 l8 -3 M-4 21 l8 -3" stroke="#D9A82E" stroke-width="2.2"/>
    <ellipse cx="-7" cy="-20" rx="3.6" ry="9" fill="#86C97E" stroke="#2E2C29" transform="rotate(-40 -7 -20)"/>
    <ellipse cx="7" cy="-10" rx="3.6" ry="9" fill="#86C97E" stroke="#2E2C29" transform="rotate(40 7 -10)"/>
    <path d="M0 -50 l3 7 l7.5 .8 l-5.7 4.8 l1.8 7.4 l-6.6 -4 l-6.6 4 l1.8 -7.4 l-5.7 -4.8 l7.5 -.8z" fill="#F6D44A" stroke="#2E2C29" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="-4" cy="6" r="3.6" fill="#fff" stroke="#2E2C29"/><circle cx="5" cy="6" r="3.6" fill="#fff" stroke="#2E2C29"/><circle cx="-3.4" cy="5.4" r="1.5" fill="#141414"/><circle cx="5.6" cy="5.4" r="1.5" fill="#141414"/></g>
    <path class="twinkle" d="M18 -46 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 l3 -1z M-20 -30 l.8 2.4 l2.4 .8 l-2.4 .8 l-.8 2.4 l-.8 -2.4 l-2.4 -.8 l2.4 -.8z" fill="#F6D44A" stroke="#2E2C29" stroke-width=".7"/>
  </g></svg>`;
  const stem = `<path d="M0 40 L0 -6 Q-2 -26 -14 -46 M0 -6 Q4 -26 16 -44" fill="none" stroke="#2E2C29" stroke-width="9" stroke-linecap="round"/><path d="M0 40 L0 -6 Q-2 -26 -14 -46 M0 -6 Q4 -26 16 -44" fill="none" stroke="#DCCBA2" stroke-width="6.5" stroke-linecap="round"/>${lv}`;
  return `<svg viewBox="-34 -56 68 104" width="64" aria-hidden="true"><g filter="url(#zp)">${stem}<circle cx="-4" cy="10" r="3.6" fill="#fff" stroke="#2E2C29"/><circle cx="5" cy="10" r="3.6" fill="#fff" stroke="#2E2C29"/><circle cx="-3.4" cy="9" r="1.5" fill="#141414"/><circle cx="5.6" cy="9" r="1.5" fill="#141414"/></g></svg>`;
}

let photo = null;
export async function render() {
  const all = (await db.all('wishes')).sort((a, b) => b.created - a.created);
  const waiting = all.filter(w => w.status === 'waiting');
  const snapped = all.filter(w => w.status === 'snapped');
  const gone = all.filter(w => w.status === 'gone');
  photo = null;

  const row = w => {
    const d = daysSince(w.created);
    const ripe = d >= 30;
    const leaves = Math.min(6, 1 + Math.floor(d / 5));
    const asking = ripe && !w.confirmed && w.status === 'waiting';
    return `<div class="wish" data-id="${w.id}">
      <div class="twig">${twig(w.status === 'snapped' ? 6 : leaves, ripe || w.status === 'snapped', w.status === 'snapped')}</div>
      ${w.img ? `<button class="thumbb" data-img aria-label="See the photo"><img class="thumb" src="${blobURL(w.img)}" alt=""></button>` : ''}
      <div class="grow" style="flex:1;min-width:0">
        <button class="wname" data-open><h3 style="font-family:var(--display);font-weight:500;font-size:22px;letter-spacing:-0.03em;line-height:1.15">${esc(w.name)}</h3></button>
        <p class="muted" style="font-size:14px">${[w.price ? esc(w.price) : '', w.status === 'snapped' ? `Came true ${niceDate(w.snappedAt, true)}` : w.status === 'gone' ? 'Let go' : `${d} ${d === 1 ? 'day' : 'days'} on the willow${ripe ? ' · ripe' : ''}`].filter(Boolean).join(' · ')}</p>
        ${asking ? `<p style="margin-top:10px;font-size:15px">Thirty days later — still want it?</p><div class="row" style="margin-top:8px"><button class="btn small" data-keep>Yes, still</button><button class="btn small ghost" data-go>Let it go</button></div>` : ''}
        ${w.status === 'waiting' ? `<div class="row" style="margin-top:10px"><button class="btn small" data-snap>Snap · it’s mine</button></div>` : ''}
      </div>
    </div>`;
  };

  $('#view').innerHTML = `<div class="wrap page">
    ${pageTop()}
    ${pageTitle('Wishes', '03', 'One wish willow', 'Plant a twig. Wait thirty days. Snap it when it’s yours. No takebacks.')}
    <div class="row" style="margin-top:22px"><button class="btn" id="plant">Plant a twig</button></div>
    <div class="sec"><span>On the willow</span><span>(${waiting.length})</span></div>
    <div>${waiting.map(row).join('') || '<p class="empty">No twigs yet.</p>'}</div>
    ${snapped.length ? `<div class="sec"><span>Came true</span><span>(${snapped.length})</span></div><div>${snapped.map(row).join('')}</div>` : ''}
    ${gone.length ? `<div class="sec"><span>Let go</span><span>(${gone.length})</span></div><div>${gone.map(row).join('')}</div>` : ''}
  </div>`;

  $('#plant').onclick = () => openSheet(`${sheetHead('New twig')}
    <div class="stack">
      <input class="field" id="wn" placeholder="What do you want?" maxlength="100">
      <input class="field" id="wp" placeholder="Price" maxlength="30">
      <div class="row"><label class="btn ghost filebtn">Add a photo<input type="file" id="wf" accept="image/*"></label><span class="muted" id="wfn" style="font-size:14px"></span></div>
      <button class="btn" id="add">Plant it</button>
    </div>`, el => {
    photo = null;
    $('#wf', el).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      photo = (await shrinkImage(f, 1000)).blob; $('#wfn', el).textContent = 'Photo added';
    };
    $('#add', el).onclick = async () => {
      const name = $('#wn', el).value.trim();
      if (!name) { $('#wn', el).focus(); return; }
      await db.put('wishes', { id: uid(), name, price: $('#wp', el).value.trim(), img: photo, status: 'waiting' });
      closeSheet(); render();
    };
  });
  $$('.wish').forEach(el => {
    const id = el.dataset.id;
    const upd = async patch => { const w = await db.get('wishes', id); await db.put('wishes', Object.assign(w, patch)); render(); };
    const s = $('[data-snap]', el); if (s) s.onclick = () => {
      $('.twig', el).classList.add('snap');
      toast('Snap. No takebacks.');
      setTimeout(() => upd({ status: 'snapped', snappedAt: Date.now() }), 520);
    };
    const k = $('[data-keep]', el); if (k) k.onclick = () => upd({ confirmed: Date.now() });
    const g = $('[data-go]', el); if (g) g.onclick = () => upd({ status: 'gone' });
    $('[data-open]', el).onclick = () => openWish(id);
    const im = $('[data-img]', el); if (im) im.onclick = async () => { const w = await db.get('wishes', id); showImage(blobURL(w.img), w.name); };
  });
}

// a wish, opened: change its name, price or photo; or uproot it
async function openWish(id) {
  const w = await db.get('wishes', id); if (!w) return;
  let img = w.img, changed = false;
  const status = w.status === 'snapped' ? `Came true ${niceDate(w.snappedAt, true)}` : w.status === 'gone' ? 'Let go' : `Planted ${niceDate(w.created, true)}`;
  openSheet(`${sheetHead(status)}
    <div class="stack">
      <div class="wphoto" id="wph"></div>
      <input class="field" id="wn" maxlength="100" value="${esc(w.name)}" placeholder="What do you want?">
      <input class="field" id="wp" maxlength="30" value="${esc(w.price || '')}" placeholder="Price">
      <div class="row"><button class="btn" id="wsave">Save</button><button class="btn danger" id="wdel">Uproot it</button></div>
    </div>`, el => {
    const drawPh = () => {
      $('#wph', el).innerHTML = img
        ? `<button class="wbig" id="wbig"><img src="${blobURL(img)}" alt=""></button><div class="row"><label class="linkish filebtn">Change the photo<input type="file" id="wf" accept="image/*"></label><button class="linkish" id="wrm">Remove it</button></div>`
        : `<label class="btn ghost filebtn">Add a photo<input type="file" id="wf" accept="image/*"></label>`;
      const b = $('#wbig', el); if (b) b.onclick = () => showImage(blobURL(img), $('#wn', el).value);
      const r = $('#wrm', el); if (r) r.onclick = () => { img = null; changed = true; drawPh(); };
      $('#wf', el).onchange = async e => { const f = e.target.files[0]; if (!f) return; img = (await shrinkImage(f, 1000)).blob; changed = true; drawPh(); };
    };
    drawPh();
    $('#wsave', el).onclick = async () => {
      const name = $('#wn', el).value.trim(); if (!name) { $('#wn', el).focus(); return; }
      w.name = name; w.price = $('#wp', el).value.trim(); if (changed) w.img = img;
      await db.put('wishes', w); closeSheet(); render();
    };
    $('#wdel', el).onclick = async () => { if (await ask('Remove this wish completely?', 'Uproot it', true)) { await db.del('wishes', id); render(); } };
  });
}
