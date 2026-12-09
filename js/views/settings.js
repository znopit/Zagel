import { exportAll, importAll, readBackup, setMeta, SECTIONS, db } from '../db.js';
import { VERSION, BUILT } from '../app.js';
import { $, $$, esc, toast, ask, openSheet, closeSheet, sheetHead, shareOrDownload, pageTop, pageTitle, dayKey } from '../ui.js';
import { setNight, resetModeToAuto, isNight } from '../app.js';

const HOUSE = `<svg class="dh" viewBox="200 20 400 420" role="img" aria-label="The dollhouse: four rooms">
<g filter="url(#zp)" stroke="#2E2C29" stroke-width="1.4" stroke-linejoin="round">
 <polygon points="230,120 590,120 410,30" fill="#F3C6D3"/>
 <circle cx="410" cy="86" r="22" fill="#F7F1E2"/>
 <rect x="244" y="120" width="332" height="300" fill="#F2C09A"/>
 <g class="room" data-room="backup"><rect x="258" y="134" width="148" height="130" fill="#DCE7F5"/>
  <rect x="272" y="200" width="44" height="40" fill="#8BA3BC"/><circle cx="294" cy="220" r="8" fill="#F7F1E2"/><line x1="294" y1="220" x2="300" y2="214"/>
  <path d="M352 252 q-2 -16 10 -18 l-1 -8 l6 5 q4 -1 8 0 l6 -5 l-1 8 q10 4 8 18 z" fill="#141414"/></g>
 <g class="room" data-room="restore"><rect x="414" y="134" width="148" height="130" fill="#F8DDE6"/>
  <path d="M432 250 l0 -34 l40 0 l0 34 z" fill="#E4C08E"/><path d="M432 216 l-8 -12 l40 0 l8 12" fill="#D6A96E"/><path d="M446 210 l4 -22 l6 14 l6 -18 l4 22" fill="none" stroke="#2A4EFC" stroke-width="1.6"/></g>
 <g class="room" data-room="send"><rect x="258" y="276" width="148" height="130" fill="#E3ECCF"/>
  <rect x="276" y="330" width="58" height="42" rx="4" fill="#2E2C29"/><rect x="280" y="334" width="50" height="34" rx="2" fill="#CFE0B4" stroke="none"/>
  <path d="M352 360 l40 -18 l-14 30 l-6 -10 z" fill="#FBF8F0"/>
  <path d="M362 394 q-2 -14 8 -16 l-1 -8 l6 5 q4 -1 8 0 l6 -5 l-1 8 q10 4 8 16 z" fill="#F7F1E2"/></g>
 <g class="room" data-room="night"><rect x="414" y="276" width="148" height="130" fill="#F7F0C8"/>
  <rect x="430" y="292" width="40" height="34" fill="#1F2A44"/><path d="M452 298 a10 10 0 1 0 8 14 a8 8 0 1 1 -8 -14 z" fill="#F7E87A" stroke-width="1"/>
  <circle cx="512" cy="340" r="16" fill="#F6E21C"/></g>
 <rect x="258" y="252" width="148" height="12" fill="#D8B48F"/><rect x="414" y="252" width="148" height="12" fill="#D8B48F"/>
 <rect x="258" y="394" width="148" height="12" fill="#D8B48F"/><rect x="414" y="394" width="148" height="12" fill="#D8B48F"/>
</g>
<g font-size="12" font-weight="500" fill="#141414" style="pointer-events:none">
 <text x="410" y="91" text-anchor="middle">Zagel</text>
 <text x="266" y="152">Backup</text><text x="554" y="152" text-anchor="end">Restore</text>
 <text x="266" y="294">Teleport</text><text x="554" y="294" text-anchor="end">Night</text>
</g></svg>`;

export async function render() {
  let usage = '';
  try { const e = await navigator.storage.estimate(); usage = `${(e.usage / 1048576).toFixed(1)} MB used on this device.`; } catch (e) {}
  let persisted = false;
  try { persisted = await navigator.storage.persisted(); } catch (e) {}
  $('#view').innerHTML = `<div class="wrap page">
    ${pageTop()}
    ${pageTitle('Home', '', 'Everything stays home', 'Juno and Jupiter keep watch. Tap a room.')}
    ${HOUSE}
    <p class="note" style="text-align:center">${usage} ${persisted ? 'Your browser has promised to keep it.' : ''}</p>
    <p class="note">Everything lives only on this device. Delete the app or clear Safari’s data and it’s gone — bottle up a backup now and then, the cats can’t help you.</p>
    <p class="ver">Zagel v${VERSION} · ${BUILT}</p>
  </div>`;
  $$('.room').forEach(r => r.onclick = () => ROOMS[r.dataset.room]());
}

async function backup() {
  toast('Packing everything up…', 1500);
  const blob = await exportAll();
  await setMeta('lastBackup', Date.now());
  await shareOrDownload(blob, `zagel-backup-${dayKey()}.json`, 'Zagel backup');
}
async function teleport(only) {
  toast('Bottling it up…', 1500);
  const blob = await exportAll(only);
  const name = only.length === SECTIONS.length ? 'everything' : only.join('-');
  await shareOrDownload(blob, `zagel-${name}-${dayKey()}.json`, 'Zagel teleport');
}

// what's in the file, then: add to this device, or replace the same sections on it
async function restoreChoice(f, read) {
  const here = {};
  for (const [k, , stores] of SECTIONS) { let n = 0; for (const st of stores) n += (await db.all(st)).filter(r => !r.builtin).length; here[k] = n; }
  const names = read.full ? 'everything' : read.sections.map(x => x.t).join(', ');
  openSheet(`${sheetHead(read.full ? 'A whole backup' : 'A teleport')}
    <table class="rtable"><tr><th></th><th>In the file</th><th>Here now</th></tr>
      ${read.sections.map(x => `<tr><td>${esc(x.t)}</td><td>${x.n}</td><td>${here[x.k]}</td></tr>`).join('')}</table>
    <div class="rchoice">
      <button class="rbtn" id="radd"><b>Add to what’s here</b><span>New things come in, nothing is lost. If both sides have the same thing, the newer edit wins.</span></button>
      <button class="rbtn" id="rrep"><b>Replace what’s here</b><span>${esc(read.full ? 'This device becomes an exact copy of the backup.' : `${names} on this device ${read.sections.length === 1 ? 'becomes' : 'become'} exactly what’s in the file. Everything else stays.`)}</span></button>
    </div>`, el => {
    const go = async mode => {
      try {
        const r = await importAll(f, mode, read); closeSheet();
        toast(mode === 'replace' ? `Replaced: ${r.added} things came in.` : `Added: ${r.added} new, ${r.updated} updated.`, 3200);
        setTimeout(() => location.reload(), 1200);
      } catch (err) { toast(err.message || 'Couldn’t read that file.', 3200); }
    };
    $('#radd', el).onclick = () => go('add');
    $('#rrep', el).onclick = async () => {
      if (await ask(`Replace ${names} on this device? What’s here now in ${read.full ? 'Zagel' : 'those sections'} will be gone.`, 'Replace', true)) go('replace');
      else restoreChoice(f, read);
    };
  });
}

const ROOMS = {
  backup: () => openSheet(`${sheetHead('Backup')}<p class="intro">Zagel lives only on this device. Bottle up everything — days, wishes, boards, books, photos — into one file and keep it in Files or iCloud Drive. If this phone gets lost or Safari wipes its data, Restore brings it all back.</p>
    <div class="row" style="margin-top:18px"><button class="btn" id="bk">Make a backup</button></div>`, el => { $('#bk', el).onclick = () => backup(); }),
  restore: () => openSheet(`${sheetHead('Restore')}<p class="intro">Open a backup or a teleported file. Then choose: add it to what’s here, or replace what’s here with it.</p>
    <div class="row" style="margin-top:18px"><label class="btn filebtn">Choose a file<input type="file" id="rf" accept="application/json,.json"></label></div>`, el => {
    $('#rf', el).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      let read; try { read = await readBackup(f); } catch (err) { toast(err.message || 'Couldn’t read that file.', 3200); return; }
      restoreChoice(f, read);
    };
  }),
  send: async () => {
    const counts = {};
    for (const [k, , stores] of SECTIONS) { let n = 0; for (const st of stores) n += (await db.all(st)).filter(r => !r.builtin).length; counts[k] = n; }
    openSheet(`${sheetHead('Teleport')}<p class="intro">A teleport spell for your other iPhone or iPad. Pick what goes through, cast it, and AirDrop the file. On the other side: save it, open Zagel → Home → Restore, pick the file, then add it or replace.</p>
      <div class="row" style="margin-top:16px">${SECTIONS.map(([k, t]) => `<button class="chip" data-s="${k}">${t} <small>${counts[k]}</small></button>`).join('')}</div>
      <div class="row" style="margin-top:18px"><button class="btn" id="sd">Cast it</button><button class="btn ghost small" id="sall">None</button></div>`, el => {
      const chips = $$('[data-s]', el);
      chips.forEach(c => c.onclick = () => { c.classList.toggle('on'); sync(); });
      const sync = () => { const any = chips.some(c => c.classList.contains('on')); $('#sall', el).textContent = any ? 'None' : 'All'; $('#sd', el).disabled = !any; $('#sd', el).style.opacity = any ? 1 : .35; };
      $('#sall', el).onclick = () => { const any = chips.some(c => c.classList.contains('on')); chips.forEach(c => c.classList.toggle('on', !any)); sync(); };
      $('#sd', el).onclick = () => teleport(chips.filter(c => c.classList.contains('on')).map(c => c.dataset.s));
      sync();
    });
  },
  night: () => {
    let saved = null; try { saved = localStorage.getItem('zagel-mode'); } catch (e) {}
    const cur = saved || 'auto';
    openSheet(`${sheetHead('Night')}<p class="intro">After the museum closes, the exhibits wake up. On Automatic, night comes at eight in the evening and lifts at five. The moon on the road only swaps it until the sky next turns.</p>
      <div class="row" style="margin-top:18px">${[['auto', 'Automatic'], ['day', 'Always day'], ['night', 'Always night']].map(([k, t]) => `<button class="chip ${cur === k ? 'on' : ''}" data-m="${k}">${t}</button>`).join('')}</div>`, el => {
      $$('[data-m]', el).forEach(b => b.onclick = () => {
        if (b.dataset.m === 'auto') resetModeToAuto(); else setNight(b.dataset.m === 'night', true);
        $$('[data-m]', el).forEach(x => x.classList.toggle('on', x === b));
        toast(isNight() ? 'Night it is. Go see the road.' : 'Day it is.');
      });
    });
  },
};
