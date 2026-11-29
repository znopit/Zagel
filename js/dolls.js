// The three paper dolls in Looks: Zoi, Jupiter and Juno, all in the same crayon grain.
// Each is drawn on one 300 × 610 sheet (viewBox 0 -50 300 610), split into a body layer
// (under the clothes) and a head layer (over them), so collars tuck under chins.

export const DOLL_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="lk-cr" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="1" seed="9" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.5 1.62" result="gm"/>
  <feComposite in="d" in2="gm" operator="in"/>
</filter>
<filter id="lk-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
<clipPath id="lk-eyeL"><circle cx="114" cy="128" r="20"/></clipPath>
<clipPath id="lk-headc"><path d="M150 52 C214 52 248 86 246 128 C244 172 204 196 150 196 C96 196 56 172 54 128 C52 86 86 52 150 52 Z"/></clipPath>
<clipPath id="lk-crown"><path d="M63 98 C62 54 98 10 150 10 C202 10 238 54 237 98 Z"/></clipPath>
</defs></svg>`;

const mirror = x => `<g>${x}</g><g transform="translate(300 0) scale(-1 1)">${x}</g>`;
const svg = (inner, vb, cls) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;

// ---------- Zoi ----------
const HAIR = '#E3C788', ROOT = '#3A302A', SKIN = '#F2DFCF';
const ZOI_BODY = `<ellipse cx="150" cy="551" rx="66" ry="6" fill="rgba(20,20,20,.07)"/>
<g filter="url(#lk-cr)">
<path d="M140 392 L139 536 M160 392 L161 536" stroke="#141414" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="131" cy="540" rx="13" ry="7" fill="#141414"/><ellipse cx="169" cy="540" rx="13" ry="7" fill="#141414"/>
<path d="M124 196 L104 314 M176 196 L196 314" stroke="#141414" stroke-width="5" stroke-linecap="round"/>
<circle cx="103" cy="320" r="8" fill="${SKIN}"/><circle cx="197" cy="320" r="8" fill="${SKIN}"/>
<rect x="138" y="150" width="24" height="44" fill="${SKIN}"/>
<path d="M128 188 L172 188 L192 398 L108 398 Z" fill="#FFFFFF" stroke="#141414" stroke-width="5"/>
</g>`;
const ZOI_HEAD = `<g filter="url(#lk-cr)">
<path d="M112 184 L112 120 L188 120 L188 184 Q200 194 216 192 Q240 190 254 176 Q262 166 258 156 Q248 170 238 166 C238 146 239 120 237 98 C238 54 202 10 150 10 C98 10 62 54 63 98 C61 120 62 146 62 166 Q52 170 42 156 Q38 166 46 176 Q60 190 84 192 Q100 194 112 184 Z" fill="${HAIR}"/>
<g clip-path="url(#lk-crown)"><path d="M40 0 L260 0 L260 30 Q150 4 40 36 Z" fill="${ROOT}"/></g>
<path d="M96 104 C96 72 120 52 150 52 C180 52 204 72 204 104 C204 146 182 172 150 172 C118 172 96 146 96 104 Z" fill="${SKIN}"/>
<path d="M114 118 Q127 106 140 118 M160 118 Q173 106 186 118" fill="none" stroke="#141414" stroke-width="3.4" stroke-linecap="round"/>
<path d="M110 112 L115 115 M190 112 L185 115" stroke="#141414" stroke-width="3" stroke-linecap="round"/>
<path d="M112 22 Q188 24 214 108 Q178 74 108 66 Q100 44 112 22 Z" fill="${HAIR}"/>
<path d="M112 22 Q140 14 168 18 Q138 22 120 36 Z" fill="${ROOT}"/>
<g transform="translate(190 80) rotate(-22)"><path d="M-10 -4 Q-11 10 0 16 Q11 10 10 -4 Q0 -9 -10 -4 Z" fill="#E0453A"/><circle cx="-4" cy="2" r="1.1" fill="#F6E29A"/><circle cx="3" cy="0" r="1.1" fill="#F6E29A"/><circle cx="0" cy="7" r="1.1" fill="#F6E29A"/><circle cx="5" cy="7" r="1" fill="#F6E29A"/><circle cx="-5" cy="8" r="1" fill="#F6E29A"/><path d="M-9 -5 L-4 -8 L0 -12 L4 -8 L9 -5 L3 -4 L0 -7 L-3 -4 Z" fill="#5E9B4A"/></g>
<circle cx="114" cy="138" r="10" fill="#EBC3B8"/><circle cx="186" cy="138" r="10" fill="#EBC3B8"/>
<path d="M142 150 Q150 157 158 150 Q150 153 142 150 Z" fill="#E0643C" stroke="#E0643C" stroke-width="4" stroke-linejoin="round"/>
</g>`;

// ---------- the cats (curly Devon Rex: huge ears, wide cheeks, that look) ----------
const S = {
  tail: 'M186 404 C238 398 254 336 228 292',
  legL: 'M118 418 L118 496 Q118 510 131 510 Q144 510 144 496 L144 418 Z',
  pawL: 'M108 510 Q110 496 130 496 Q152 496 152 510 Q140 520 128 519 Q112 519 108 510 Z',
  body: 'M150 194 C108 194 98 250 100 312 C102 384 118 432 150 434 C182 432 198 384 200 312 C202 250 192 194 150 194 Z',
  armL: 'M112 214 C96 244 92 282 96 318',
  earL: 'M80 104 C50 66 30 14 34 -30 C35 -40 44 -44 52 -38 C92 -10 124 22 142 54 Q108 68 80 104 Z',
  innerL: 'M88 84 C66 54 52 16 52 -20 C84 2 110 28 126 54 Q104 62 88 84 Z',
  head: 'M150 52 C214 52 248 86 246 128 C244 172 204 196 150 196 C96 196 56 172 54 128 C52 86 86 52 150 52 Z',
};
function catBody(c) {
  return `<ellipse cx="150" cy="520" rx="64" ry="6" fill="rgba(20,20,20,.07)"/>
  <g filter="url(#lk-cr)">
    <path d="${S.tail}" stroke="${c.tail}" stroke-width="17" stroke-linecap="round" fill="none"/>
    ${mirror(`<path d="${S.legL}" fill="${c.fur}"/><path d="${S.pawL}" fill="${c.paw}"/>`)}
    <path d="${S.body}" fill="${c.body}"/>
    ${c.chest || ''}
    ${mirror(`<path d="${S.armL}" stroke="${c.fur}" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="96" cy="320" r="12" fill="${c.paw}"/>`)}
  </g>`;
}
function catHead(c) {
  const l = c.line, lw = 2.6;
  const eye = `<g clip-path="url(#lk-eyeL)">
      <circle cx="114" cy="128" r="20" fill="${c.eye}"/><circle cx="118" cy="132" r="10.5" fill="#17141A"/><circle cx="113" cy="128" r="3.6" fill="#FFFFFF"/>
      <path d="M88 125 L140 124 L140 100 L88 100 Z" fill="${c.lid}"/></g>
    <path d="M86 125 Q112 122 141 124" stroke="${l}" stroke-width="${lw + .6}" fill="none" stroke-linecap="round"/>
    <path d="M86 125 L80 121" stroke="${l}" stroke-width="${lw}" stroke-linecap="round"/>
    <path d="M92 156 q-14 -4 -22 0 M94 166 q-14 2 -20 8" stroke="${l}" stroke-width="${lw * .8}" fill="none" stroke-linecap="round"/>`;
  return `<g filter="url(#lk-cr)">
    ${mirror(`<path d="${S.earL}" fill="${c.ear}"/><path d="${S.innerL}" fill="${c.inner}"/>` + (c.earLine ? `<path d="M76 66 C64 40 58 10 58 -16 M96 40 C88 26 82 12 78 0" stroke="${l}" stroke-width="${lw * .8}" fill="none" stroke-linecap="round"/>` : ''))}
    <path d="${S.head}" fill="${c.head}"/>
    <g clip-path="url(#lk-headc)">${c.mask || ''}</g>
    ${mirror(eye)}
    <path d="M143 150 L157 150 Q154 158 150 159 Q146 158 143 150 Z" fill="${c.nose}"/>
    <path d="M150 159 v5 M144 168 q6 -4 12 0" stroke="${l}" stroke-width="${lw * .8}" fill="none" stroke-linecap="round"/>
  </g>`;
}
const JUP = {
  fur: '#EFE2D2', body: '#EFE2D2', paw: '#FFFBF5', head: '#F2E7DA', ear: '#5E4236', inner: '#E6AFA9', eye: '#86AED3', lid: '#B8937B',
  nose: '#E99DA3', tail: '#7E5A49', line: '#5A4038',
  mask: `<g filter="url(#lk-soft)"><ellipse cx="108" cy="122" rx="44" ry="38" fill="#B8937B"/><ellipse cx="192" cy="122" rx="44" ry="38" fill="#B8937B"/><ellipse cx="150" cy="58" rx="80" ry="22" fill="#C9A68F"/></g>
    <path d="M150 64 Q140 104 128 160 Q150 176 172 160 Q160 104 150 64 Z" fill="#FAF4EC"/>`,
  chest: `<path d="M182 230 C196 270 198 330 190 380 C186 404 176 422 162 430 C182 400 188 340 182 230 Z" fill="#D9C4AE"/>
    <path d="M126 206 q8 12 14 2 q6 12 10 2 q4 12 10 2 q6 12 14 -4 q-4 20 -24 24 q-20 -4 -24 -26 Z" fill="#FFFFFF"/>`,
};
const JUNO = {
  fur: '#1C1A1E', body: '#1C1A1E', paw: '#1C1A1E', head: '#1C1A1E', ear: '#1C1A1E', inner: '#55444D', eye: '#DDE7B6', lid: '#1C1A1E',
  nose: '#3A3036', tail: '#1C1A1E', line: '#060507', earLine: true,
  mask: `<path d="M140 74 l-2 9 M150 72 v11 M160 74 l2 9" stroke="#060507" stroke-width="2.6" stroke-linecap="round"/>`,
};

const ZOI_SLOTS = {
  top: { x: 150, y: 166, w: 150, z: 4 }, bottom: { x: 150, y: 268, w: 166, z: 2 }, dress: { x: 150, y: 168, w: 170, z: 3 },
  outer: { x: 150, y: 160, w: 176, z: 6 }, shoes: { x: 150, y: 480, w: 86, z: 1 }, bag: { x: 214, y: 290, w: 74, z: 8 }, head: { x: 150, y: -14, w: 124, z: 12 },
};
const CAT_SLOTS = {
  top: { x: 150, y: 188, w: 176, z: 4 }, bottom: { x: 150, y: 300, w: 176, z: 2 }, dress: { x: 150, y: 190, w: 184, z: 3 },
  outer: { x: 150, y: 182, w: 196, z: 6 }, shoes: { x: 150, y: 474, w: 100, z: 1 }, bag: { x: 218, y: 300, w: 76, z: 8 }, head: { x: 150, y: -6, w: 118, z: 12 },
};

export const DOLLS = {
  zoi: {
    name: 'Zoi', body: ZOI_BODY, head: ZOI_HEAD, slots: ZOI_SLOTS, face: '30 0 240 210', box: '#F3C6D3', boxInk: '#141414', cat: false,
    bare: 'in her slip.<br>Waiting for something good.',
    lines: ['Is this CDG?', 'More bows.', 'Take me to the museum.', 'Black goes with black.', 'Too normal. Add something weird.', 'Can I keep the hat on?', 'I’d wear this to a very fun funeral.', 'The bagel approves.', 'Pull it again. I dare you.'],
  },
  jupiter: {
    name: 'Jupiter', body: catBody(JUP), head: catHead(JUP), slots: CAT_SLOTS, face: '26 -50 248 250', box: '#D9BFA4', boxInk: '#3A2A22', cat: true,
    bare: 'wearing nothing but fur.<br>Unimpressed.',
    lines: ['mrrp.', '…', '*judges you*', 'mrrrow?', 'not the hat.', '*sits on the dress*', '*slow blink*'],
  },
  juno: {
    name: 'Juno', body: catBody(JUNO), head: catHead(JUNO), slots: CAT_SLOTS, face: '26 -50 248 250', box: '#2A262B', boxInk: '#EEEBE3', cat: true,
    bare: 'wearing nothing but fur.<br>Unimpressed.',
    lines: ['…', '*stares*', 'mrrp.', '*knocks a shoe off the table*', 'feed me first.', 'meow (no).', '*walks away*'],
  },
};
export const DOLL_IDS = ['zoi', 'jupiter', 'juno'];
export const dollBody = id => svg(DOLLS[id].body, '0 -50 300 610', 'doll');
export const dollHead = id => svg(DOLLS[id].head, '0 -50 300 610', 'doll head');
export const dollFace = id => svg(DOLLS[id].head, DOLLS[id].face, 'face');
