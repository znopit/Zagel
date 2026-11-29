// Night glows and the rainbow river are drawn once into pictures, so scrolling the
// night road is as light as the day one. The live creatures stay on top, still blinking and hopping.
import { DEFS } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const cache = new Map();
const PROPS = ['fill', 'stroke', 'opacity', 'fill-opacity', 'stroke-opacity', 'display', 'stroke-width'];

// Copy the colours CSS gives each shape (the night palette lives in CSS) onto a clone.
function cloneStyled(src) {
  const out = src.cloneNode(true);
  const a = [src, ...src.querySelectorAll('*')], b = [out, ...out.querySelectorAll('*')];
  a.forEach((el, i) => {
    const t = b[i];
    if (!(el instanceof SVGElement) || el.tagName === 'filter' || el.closest('filter')) return;
    if (el.classList.contains('hit') || el.tagName === 'image') { t.remove(); return; }
    const cs = getComputedStyle(el);
    for (const p of PROPS) { const v = cs.getPropertyValue(p); if (v) t.setAttribute(p, v); }
    if (cs.display === 'none') t.setAttribute('display', 'none');
    t.removeAttribute('class'); t.removeAttribute('style');
  });
  return out;
}

function box(els, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const el of els) {
    const b = el.getBBox();
    if (!b.width && !b.height) continue;
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  if (x0 === Infinity) return null;
  const px = (x1 - x0) * pad + 12, py = (y1 - y0) * pad + 12;
  return { x: x0 - px, y: y0 - py, w: x1 - x0 + px * 2, h: y1 - y0 + py * 2 };
}

async function paint(markup, b, scale, defs) {
  const W = Math.max(1, Math.ceil(b.w * scale)), H = Math.max(1, Math.ceil(b.h * scale));
  const svg = `<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" width="${W}" height="${H}"><defs>${defs}</defs>${markup}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    const png = await new Promise(r => c.toBlob(r, 'image/png'));
    if (!png) return url;
    URL.revokeObjectURL(url);
    return URL.createObjectURL(png);
  } catch (e) { return url; }
}

function place(parent, b, href, cls) {
  const im = document.createElementNS(NS, 'image');
  im.setAttribute('href', href);
  im.setAttribute('x', b.x); im.setAttribute('y', b.y); im.setAttribute('width', b.w); im.setAttribute('height', b.h);
  im.setAttribute('preserveAspectRatio', 'none');
  im.setAttribute('class', cls);
  parent.insertBefore(im, parent.firstChild);
  requestAnimationFrame(() => im.classList.add('in'));
}

let running = null;
export function bakeNight(road) {
  if (!road || !document.body.classList.contains('night')) return;
  if (road.dataset.baked) return;
  road.dataset.baked = '1';
  running = (async () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2) * (road.getScreenCTM()?.a || 1);
    const defs = DEFS.replace(/^<svg[^>]*><defs>/, '').replace(/<\/defs><\/svg>$/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
      + ($('defs', road)?.innerHTML || '');
    const jobs = [];
    // the river, pencil texture and all
    const river = road.querySelector('.river');
    if (river) jobs.push(async () => {
      const b = box([river], 0); if (!b) return;
      const key = 'river' + scale.toFixed(2);
      if (!cache.has(key)) cache.set(key, paint(cloneStyled(river).outerHTML, b, scale, defs));
      const href = await cache.get(key);
      [...river.childNodes].forEach(n => n.remove ? n.remove() : null);
      river.removeAttribute('filter');
      place(river, b, href, 'baked');
    });
    for (const g of road.querySelectorAll('.crt')) {
      const k = g.dataset.k;
      const day = [...g.querySelectorAll('.bob:not(.nf):not(.cat)')].filter(b => !b.querySelector('image') && getComputedStyle(b).display !== 'none');
      if (day.length) jobs.push(async () => {
        const b = box(day, .4); if (!b) return;
        const key = 'g:' + k + scale.toFixed(2);
        if (!cache.has(key)) cache.set(key, paint(`<g filter="url(#zglow)">${day.map(d => cloneStyled(d).innerHTML).join('')}</g>`, b, scale, defs));
        place(day[0], b, await cache.get(key), 'glow');
      });
      for (const nf of g.querySelectorAll('.nf')) {
        if (nf.querySelector('image')) continue;
        jobs.push(async () => {
          const glowGroups = nf.querySelectorAll('[filter="url(#zglow)"]');
          if (!glowGroups.length) return;
          const b = box([...glowGroups], .4); if (!b) return;
          // Full forms never blink, so the whole monster becomes one picture (sharp, at full screen
          // resolution) and the live, grain-filtered version steps aside: a hop then just moves a picture.
          const sharp = Math.min(window.devicePixelRatio || 1, 3) * (road.getScreenCTM()?.a || 1);
          const key = 'n:' + k + sharp.toFixed(2);
          if (!cache.has(key)) cache.set(key, paint([...glowGroups].map(x => { const c = cloneStyled(x); c.setAttribute('filter', 'url(#zglow)'); return c.outerHTML; }).join(''), b, sharp, defs));
          place(glowGroups[0].parentNode, b, await cache.get(key), 'glow');
          setTimeout(() => glowGroups.forEach(x => { x.style.display = 'none'; }), 700);
        });
      }
    }
    // one at a time, so the page never freezes while they paint
    for (const j of jobs) { try { await j(); } catch (e) {} await new Promise(r => setTimeout(r, 0)); }
  })();
  return running;
}
function $(s, r) { return r.querySelector(s); }
