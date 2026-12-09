import { db, uid } from '../db.js';
import { $, $$, esc, niceDate, pageTop, pageTitle, openSheet, closeSheet, sheetHead, onSheetClose, confetti } from '../ui.js';
import { PAL, bottle, dueLabel, relDue, daysTo, nextStep } from '../brew.js';

function rnd(seed) { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; }; }

// a red crayon line, drawn across a step that's done
const CRAYON = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="cr-strike" x="-5%" y="-60%" width="110%" height="220%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></svg>`;
const strikePath = seed => { const r = rnd(seed); const a = () => (3 + r() * 4).toFixed(1); return `M1 ${a()} C 22 ${a()}, 40 ${a()}, 62 ${a()} S 92 ${a()}, 99 ${a()}`; };

export async function render() {
  const all = await db.all('brews');
  const brews = all.filter(b => !b.bottled).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.created - b.created);
  const bottled = all.filter(b => b.bottled).sort((a, b) => a.bottled - b.bottled);
  const thoughts = (await db.all('thoughts')).sort((a, b) => b.created - a.created);
  $('#view').innerHTML = `<div class="wrap page">
    ${pageTop()}
    ${pageTitle('Cauldron', '05', 'Brews & bubbles', 'Plans simmer at the bottom until they’re done. Loose thoughts float on top.')}
    ${CRAYON}
    <div class="row" style="margin-top:22px"><button class="btn" id="newbrew">Start a brew</button><button class="btn ghost" id="throwin">Toss a thought</button></div>
    ${brews.length ? `<div class="sec"><span>Brewing</span><span>(${brews.length})</span></div>
    <div class="brews">${brews.map(b => {
      const s = nextStep(b), n = (b.steps || []).length, done = n - (b.steps || []).filter(x => !x.done).length;
      const sub = s ? `next: ${esc(s.text)}` : n ? 'every step done' : relDue(b.due);
      return `<button class="brew" data-id="${b.id}">${bottle(b, 30)}<span class="bn"><span class="bt">${esc(b.name)}</span><span class="bs">${sub}</span></span><span class="bd">${b.due ? `<i>${dueLabel(b.due)}</i><small>${s || n ? relDue(b.due) : ''}</small>` : `<small>${n ? `${done} of ${n}` : ''}</small>`}</span></button>`;
    }).join('')}</div>` : ''}
    <div class="sec"><span>In the pot</span><span>(${thoughts.length})</span></div>
    <div class="froth" id="pot">${thoughts.map(t => {
      const r = rnd(t.id), len = t.text.length;
      const d = Math.round(Math.max(96, Math.min(230, 52 + Math.sqrt(len) * 16)));
      return `<button class="soap" data-id="${t.id}" style="--d:${d}px;--dl:${(-r() * 6).toFixed(2)}s;--du:${(5 + r() * 4).toFixed(2)}s;--dx:${((r() - .5) * 14).toFixed(1)}px;margin-top:${Math.round(r() * 22)}px"><span class="st">${esc(t.text)}</span></button>`;
    }).join('') || '<p class="empty">The pot is empty. Throw something in.</p>'}</div>
    ${bottled.length ? `<div class="sec"><span>Bottled</span><span>(${bottled.length})</span></div>
    <div class="potions">${bottled.map(b => `<button class="potion" data-id="${b.id}">${bottle(b, 40)}<span>${esc(b.name)}</span></button>`).join('')}</div>` : ''}
  </div>`;
  $('#newbrew').onclick = () => brewForm();
  $('#throwin').onclick = () => openSheet(`${sheetHead('Into the pot')}
    <div class="stack">
      <textarea class="field" id="tt" rows="3" maxlength="300" placeholder="Something just occurred to me…"></textarea>
      <button class="btn" id="drop">Drop it in</button>
    </div>`, el => {
    $('#drop', el).onclick = async () => {
      const text = $('#tt', el).value.trim();
      if (!text) { $('#tt', el).focus(); return; }
      await db.put('thoughts', { id: uid(), text });
      closeSheet(); render();
    };
    setTimeout(() => $('#tt', el).focus(), 350);
  });
  $$('.soap').forEach(b => b.onclick = async () => openThought(await db.get('thoughts', b.dataset.id), b));
  $$('.brew').forEach(b => b.onclick = async () => openBrew(await db.get('brews', b.dataset.id)));
  $$('.potion').forEach(b => b.onclick = async () => openPotion(await db.get('brews', b.dataset.id)));
}

// ---------- a brew ----------
async function freeColour() {
  const used = (await db.all('brews')).filter(b => !b.bottled).map(b => b.color);
  return (PAL.find(([c]) => !used.includes(c)) || PAL[Math.floor(Math.random() * PAL.length)])[0];
}

async function brewForm(b) {
  const isNew = !b;
  b = b || { id: uid(), name: '', due: '', steps: [], color: await freeColour() };
  let colour = b.color;
  openSheet(`${sheetHead(isNew ? 'A new brew' : 'Change the recipe')}
    <div class="stack">
      <input class="field" id="bn" maxlength="60" placeholder="Europe, a birthday gift, Saturday’s shoot…" value="${esc(b.name)}">
      <label class="dueline"><span class="kicker">Ready by</span><input class="field" type="date" id="bdue" value="${b.due || ''}"></label>
      <textarea class="field" id="bsteps" rows="3" placeholder="Steps, one per line (or none at all)">${esc((b.steps || []).map(s => s.text).join('\n'))}</textarea>
      <div><span class="kicker">Colour</span><div class="swatches">${PAL.map(([c, n]) => `<button class="sw${c === colour ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="${n}"></button>`).join('')}</div></div>
      <button class="btn" id="bsave">${isNew ? 'Into the pot' : 'Save'}</button>
    </div>`, el => {
    $$('.sw', el).forEach(s => s.onclick = () => { colour = s.dataset.c; $$('.sw', el).forEach(x => x.classList.toggle('on', x === s)); });
    $('#bsave', el).onclick = async () => {
      const name = $('#bn', el).value.trim();
      if (!name) { $('#bn', el).focus(); return; }
      const old = b.steps || [];
      const steps = $('#bsteps', el).value.split('\n').map(t => t.trim()).filter(Boolean).map(text => {
        const was = old.find(s => s.text === text);
        return was ? was : { id: uid(), text, done: false };
      });
      Object.assign(b, { name, due: $('#bdue', el).value || '', steps, color: colour });
      await db.put('brews', b);
      closeSheet(); render();
      if (!isNew) setTimeout(() => openBrew(b), 380);
    };
    if (isNew) setTimeout(() => $('#bn', el).focus(), 350);
  });
}

function stepsHTML(b) {
  return (b.steps || []).map(s => `<li class="step${s.done ? ' done' : ''}" data-s="${s.id}"><span class="stx">${esc(s.text)}<svg class="strike" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="${strikePath(s.id)}" pathLength="100"/></svg></span></li>`).join('');
}

function openBrew(b) {
  if (!b) return;
  const head = b.due ? `${niceDate(b.due, true)} · ${relDue(b.due)}` : 'No date';
  openSheet(`${sheetHead(head)}
    <div class="brewhead"><h2 class="thought">${esc(b.name)}</h2><div class="bigbottle">${bottle(b, 64)}</div></div>
    <ul class="steps" id="steps">${stepsHTML(b)}</ul>
    <div class="addstep"><input class="field" id="ns" maxlength="80" placeholder="Add a step"><button class="btn ghost small" id="nsgo">Add</button></div>
    <p class="hhint" style="text-align:left;margin-top:8px">${(b.steps || []).length ? 'Swipe a step (or tap it) to cross it out.' : 'No steps? Cork it when it’s done.'}</p>
    <div class="row" style="margin-top:20px"><button class="btn" id="cork">Cork it</button><button class="btn ghost" id="bedit">Edit</button><button class="btn danger" id="pour">Pour it out</button></div>`, el => {
    const redraw = () => { $('.bigbottle', el).innerHTML = bottle(b, 64); };
    const bind = () => $$('.step', el).forEach(li => {
      let sx = 0, sy = 0;
      li.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
      li.addEventListener('pointerup', async e => {
        const dx = e.clientX - sx, dy = Math.abs(e.clientY - sy);
        const s = b.steps.find(x => x.id === li.dataset.s); if (!s) return;
        if (Math.abs(dx) < 8 && dy < 8) s.done = !s.done;        // tap: cross out, or un-cross
        else if (dx > 36 && dy < 30) s.done = true;               // swipe right: cross out
        else if (dx < -36 && dy < 30) s.done = false;             // swipe left: rub it out
        else return;
        li.classList.toggle('done', s.done);
        await db.put('brews', b); redraw();
        if (b.steps.every(x => x.done)) setTimeout(() => cork(b, el), 650);
      });
    });
    bind();
    const add = async () => {
      const t = $('#ns', el).value.trim(); if (!t) { $('#ns', el).focus(); return; }
      b.steps = [...(b.steps || []), { id: uid(), text: t, done: false }];
      await db.put('brews', b);
      $('#steps', el).innerHTML = stepsHTML(b); bind(); redraw();
      $('#ns', el).value = ''; $('#ns', el).focus();
    };
    $('#nsgo', el).onclick = add;
    $('#ns', el).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    $('#cork', el).onclick = () => cork(b, el);
    $('#bedit', el).onclick = () => { closeSheet(); setTimeout(() => brewForm(b), 380); };
    $('#pour', el).onclick = () => pour(b, el);
  });
}

async function cork(b, el) {
  if (b.bottled) return;
  const left = daysTo(b.due);
  b.bottled = Date.now();
  b.early = left != null && left > 0;
  (b.steps || []).forEach(s => s.done = true);
  await db.put('brews', b);
  const box = $('.bigbottle', el);
  if (box) {
    box.innerHTML = bottle(b, 64);
    box.classList.add('corking');
    const r = box.getBoundingClientRect();
    if (b.early) setTimeout(() => confetti(r.left + r.width / 2, r.top + 20, 18), 380);
  }
  const msg = $('.hhint', el);
  if (msg) msg.textContent = b.early ? `Bottled ${left === 1 ? 'a day' : `${left} days`} early.` : 'Bottled.';
  $$('.addstep, .row', el).forEach(x => x.remove());
  el.insertAdjacentHTML('beforeend', `<div class="partyask"><p class="intro">Throw it a party? It gets a hat on the tower.</p>
    <div class="row" style="margin-top:12px"><button class="btn" id="party">Throw a party</button><button class="btn ghost" id="noparty">Not this time</button></div></div>`);
  $('#party', el).onclick = () => party(b);
  $('#noparty', el).onclick = () => closeSheet();
  onSheetClose(() => render());
}

// a finished brew can leave a hat on the Party Hat tower
async function party(b) {
  const { throwParty } = await import('./hat.js');
  b.party = await throwParty(`${b.name}, done${b.early ? ' early' : ''}`, { brew: b.id });
  await db.put('brews', b);
  onSheetClose(null); closeSheet();
  location.hash = '#/hat';
  setTimeout(() => confetti(innerWidth / 2, innerHeight * .45, 46), 500);
}

async function pour(b, el) {
  const box = $('.bigbottle', el);
  if (box) box.classList.add('pouring');
  setTimeout(async () => { await db.del('brews', b.id); closeSheet(); render(); }, 650);
}

function openPotion(b) {
  if (!b) return;
  const done = new Date(b.bottled).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const left = b.due ? Math.round((new Date(b.due + 'T00:00') - new Date(new Date(b.bottled).toDateString())) / 86400000) : null;
  openSheet(`${sheetHead(`Bottled ${done}`)}
    <div class="brewhead"><h2 class="thought">${esc(b.name)}</h2><div class="bigbottle">${bottle(b, 64)}</div></div>
    ${left > 0 ? `<p class="intro">Done ${left === 1 ? 'a day' : `${left} days`} before ${niceDate(b.due)}. ✦</p>` : b.due ? `<p class="intro">Meant for ${niceDate(b.due, true)}.</p>` : ''}
    ${(b.steps || []).length ? `<ul class="steps quiet">${stepsHTML(b)}</ul>` : ''}
    <div class="row" style="margin-top:20px">${b.party ? '' : '<button class="btn" id="party">Throw it a party</button>'}<button class="btn ghost" id="uncork">Uncork it</button><button class="btn danger" id="pour">Pour it out</button></div>
    ${b.party ? '<p class="hhint" style="text-align:left;margin-top:10px">It has a hat on the <a class="linkish" href="#/hat">Party Hat</a> tower.</p>' : ''}`, el => {
    const pb = $('#party', el); if (pb) pb.onclick = () => party(b);
    $('#uncork', el).onclick = async () => { b.bottled = null; b.early = false; await db.put('brews', b); closeSheet(); render(); };
    $('#pour', el).onclick = () => pour(b, el);
  });
}

// ---------- a thought ----------
function openThought(t, el) {
  openSheet(`${sheetHead(niceDate(t.created, true))}
    <p class="thought">${esc(t.text)}</p>
    <div class="row" style="margin-top:22px"><button class="btn ghost" id="te">Edit</button><button class="btn danger" id="tp">Pop</button></div>`, box => {
    $('#te', box).onclick = () => {
      $('.thought', box).outerHTML = `<textarea class="field" id="tx" rows="4" maxlength="300">${esc(t.text)}</textarea>`;
      $('#tx', box).focus();
      $('#te', box).outerHTML = `<button class="btn" id="ts">Save</button>`;
      $('#ts', box).onclick = async () => {
        const text = $('#tx', box).value.trim(); if (!text) return;
        t.text = text; await db.put('thoughts', t); closeSheet(); render();
      };
    };
    $('#tp', box).onclick = () => {
      closeSheet();
      el.classList.add('popping');
      setTimeout(async () => { await db.del('thoughts', t.id); render(); }, 280);
    };
  });
}
