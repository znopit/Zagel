import { DEFS } from './art.js';
import { closeSheet, openMenu } from './ui.js';
import { renderHome } from './home.js';

// Bump together with VERSION in sw.js.
export const VERSION = '24';
export const BUILT = '9 Dec 2026';

document.getElementById('defs').innerHTML = DEFS;

// ----- day / night -----
export function isNight() { return document.body.classList.contains('night'); }
export function applyChrome() {
  const home = document.body.classList.contains('onhome'), n = isNight();
  document.documentElement.classList.toggle('night', n);
  document.documentElement.classList.toggle('onhome', home);
  const tc = document.querySelector('meta[name=theme-color]');
  if (tc) tc.setAttribute('content', n && home ? '#090B16' : document.body.classList.contains('riso') ? '#2B1A4E' : '#EEEBE3');
}
export function setNight(n, save) {
  document.body.classList.toggle('night', n);
  applyChrome();
  if (save) { try { localStorage.setItem('zagel-mode', n ? 'night' : 'day'); } catch (e) {} }
  document.querySelectorAll('.mode').forEach(b => b.setAttribute('aria-label', n ? 'Switch to day' : 'Switch to night'));
}
// Automatic follows the sky (roughly Shanghai's sunrise and sunset, month by month):
// night from half an hour after sunset until sunrise.
const SUNSET = [17.4, 17.9, 18.2, 18.5, 18.8, 19.0, 19.0, 18.7, 18.1, 17.6, 17.1, 17.0];
const SUNRISE = [6.9, 6.6, 6.1, 5.5, 5.1, 4.9, 5.0, 5.3, 5.6, 5.9, 6.3, 6.8];
const hrs = d => d.getHours() + d.getMinutes() / 60;
export function skyNight(d = new Date()) { const h = hrs(d), m = d.getMonth(); return h >= SUNSET[m] + 0.5 || h < SUNRISE[m]; }
// the next moment the sky turns over (dusk or dawn)
function nextTurn(d = new Date()) {
  const n = skyNight(d), t = new Date(d);
  for (let i = 0; i < 48 * 4; i++) { t.setMinutes(t.getMinutes() + 15); if (skyNight(t) !== n) return t.getTime(); }
  return d.getTime() + 12 * 3600e3;
}
// 'zagel-mode' = Always day / Always night (from the settings);
// the moon button on its own only flips things until the sky next turns over.
function mode() {
  let always = null, flip = null;
  try { always = localStorage.getItem('zagel-mode'); flip = JSON.parse(localStorage.getItem('zagel-flip') || 'null'); } catch (e) {}
  if (always === 'day' || always === 'night') return always === 'night';
  if (flip && flip.until > Date.now()) return flip.n;
  return skyNight();
}
export function resetModeToAuto() {
  try { localStorage.removeItem('zagel-mode'); localStorage.removeItem('zagel-flip'); } catch (e) {}
  setNight(skyNight(), false);
}
function flipMode() {
  const n = !isNight();
  let always = null; try { always = localStorage.getItem('zagel-mode'); } catch (e) {}
  if (always) setNight(n, true);
  else { try { localStorage.setItem('zagel-flip', JSON.stringify({ n, until: nextTurn() })); } catch (e) {} setNight(n, false); }
}
setNight(mode(), false);
// when the app comes back (or sits open across dusk), look at the sky again
const recheck = () => { if (document.visibilityState === 'visible' && mode() !== isNight()) setNight(mode(), false); };
document.addEventListener('visibilitychange', recheck);
setInterval(recheck, 60e3);
document.addEventListener('click', e => {
  if (e.target.closest('.mode')) flipMode();
  if (e.target.closest('[data-menu]')) openMenu();
  if (e.target.closest('[data-home]')) {
    window.__roadY = 0;
    if (!location.hash || location.hash === '#/') { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }
});

// back to top
const up = document.createElement('button');
up.className = 'totop'; up.type = 'button'; up.setAttribute('aria-label', 'Back to top'); up.innerHTML = '↑';
document.body.appendChild(up);
up.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
window.addEventListener('scroll', () => up.classList.toggle('show', scrollY > 700), { passive: true });

// ----- routes -----
const routes = {
  '': () => renderHome(),
  'days': () => import('./views/days.js').then(m => m.render()),
  'hat': () => import('./views/hat.js').then(m => m.render()),
  'wishes': () => import('./views/wishes.js').then(m => m.render()),
  'looks': (id) => import('./views/looks.js').then(m => m.render(id)),
  'cauldron': () => import('./views/cauldron.js').then(m => m.render()),
  'shelf': () => import('./views/shelf.js').then(m => m.render()),
  'grimoire': () => import('./views/grimoire.js').then(m => m.render()),
  'home': () => import('./views/settings.js').then(m => m.render()),
};
let lastRoute = null;
async function route() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  closeSheet();
  document.body.classList.remove('riso');
  window.dispatchEvent(new Event('zagel:leave'));
  const fn = routes[name] || routes[''];
  // Going between pages swaps the palette at once; only the moon button fades day into night.
  // (A fade here repaints every multiply-blended creature on the Days mural, frame after frame.)
  const html = document.documentElement;
  html.classList.add('instant');
  document.body.classList.toggle('onhome', !routes[name] || name === '');
  await fn(arg);
  applyChrome();
  if (lastRoute !== name) window.scrollTo(0, name === '' && window.__roadY ? window.__roadY : 0);
  lastRoute = name;
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('instant')));
}
window.addEventListener('hashchange', route);
route();

// remember where you were on the road
window.addEventListener('scroll', () => { if (!location.hash || location.hash === '#/') window.__roadY = scrollY; }, { passive: true });

// ----- offline + storage -----
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
  }).catch(() => {});
  // when a new version takes over, reload once so you see it right away (your data is untouched)
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    const busy = document.querySelector('.studio') || document.body.classList.contains('sheet-open');
    if (busy) return;
    reloaded = true; location.reload();
  });
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
