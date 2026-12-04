/* 牌の絵（C案）: SVGで生成。2D表示と3Dテクスチャで同じ face を使う */
(function (root) {
'use strict';
const NAVY = '#1f2f6b', RED = '#c3202c', GREEN = '#17703a', BLACK = '#161214';
const FONT = "'Zen Old Mincho','Yu Mincho','YuMincho','Hiragino Mincho ProN','Noto Serif JP','Noto Serif CJK JP','Source Han Serif JP',serif";
const KNUM = ['一','二','三','四','五','六','七','八','九'];

function ring(x, y, r, c) {
  return `<circle cx="${x}" cy="${y}" r="${r * 0.84}" fill="none" stroke="${c}" stroke-width="${r * 0.32}"/>` +
         `<circle cx="${x}" cy="${y}" r="${r * 0.36}" fill="none" stroke="${c}" stroke-width="${r * 0.2}"/>`;
}
function stick(x, y, h, c, rot) {
  const w = 4.2, cap = 7.2, ch = 3.2, top = y - h / 2;
  const g = `<g transform="rotate(${rot || 0} ${x} ${y})" fill="${c}">` +
    `<rect x="${x - w / 2}" y="${top + 1}" width="${w}" height="${h - 2}" rx="1"/>` +
    `<rect x="${x - cap / 2}" y="${top}" width="${cap}" height="${ch}" rx="1.5"/>` +
    `<rect x="${x - cap / 2}" y="${top + h - ch}" width="${cap}" height="${ch}" rx="1.5"/>` +
    `<rect x="${x - cap / 2 + 0.4}" y="${y - 1.3}" width="${cap - 0.8}" height="2.6" rx="1.2"/>` +
    `</g>`;
  return g;
}
function bird() {
  let s = '';
  const cx = 30, cy = 50;
  for (let i = 0; i < 7; i++) {
    const a = -150 + i * 20; // fan
    const rad = a * Math.PI / 180, L = 25;
    const x = cx + Math.cos(rad) * L, y = cy + Math.sin(rad) * L;
    s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${GREEN}" stroke-width="1.4"/>`;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.2" ry="6" fill="${GREEN}" transform="rotate(${a + 90} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.9" fill="#fffaf0"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1" fill="${NAVY}"/>`;
  }
  // body
  s += `<path d="M18 62 Q22 50 33 52 Q44 54 46 64 Q40 72 30 71 Q21 70 18 62Z" fill="${NAVY}"/>`;
  s += `<path d="M24 62 Q30 56 40 62 Q34 67 26 66Z" fill="#fffaf0" opacity=".9"/>`;
  s += `<path d="M27 62 Q32 59 38 62" stroke="${GREEN}" stroke-width="1.6" fill="none"/>`;
  s += `<circle cx="20" cy="56" r="4.4" fill="${RED}"/><path d="M15.6 55.6 L11.5 57 L15.8 58" fill="${RED}"/><circle cx="19.6" cy="55" r="1" fill="#fffaf0"/>`;
  s += `<path d="M30 71 L26 77 M33 71 L34 77" stroke="${RED}" stroke-width="1.6"/>`;
  return s;
}
function design(k) {
  if (k < 9) { // 萬子
    return `<text x="30" y="34" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="27" fill="${BLACK}">${KNUM[k]}</text>` +
           `<text x="30" y="70" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="30" fill="${RED}">萬</text>`;
  }
  if (k < 18) { // 筒子
    const n = k - 9 + 1; let s = '';
    if (n === 1) {
      s += `<circle cx="30" cy="40" r="21" fill="none" stroke="${NAVY}" stroke-width="5"/>`;
      s += `<circle cx="30" cy="40" r="15.5" fill="none" stroke="${NAVY}" stroke-width="1.4"/>`;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += `<circle cx="${(30 + Math.cos(a) * 7.5).toFixed(2)}" cy="${(40 + Math.sin(a) * 7.5).toFixed(2)}" r="3.6" fill="${RED}"/>`; }
      s += `<circle cx="30" cy="40" r="3.4" fill="#fffaf0"/><circle cx="30" cy="40" r="1.8" fill="${RED}"/>`;
      return s;
    }
    const L = {
      2: [[30, 22, 10, NAVY], [30, 58, 10, NAVY]],
      3: [[16, 17, 9, NAVY], [30, 40, 9, RED], [44, 63, 9, NAVY]],
      4: [[18, 23, 10, NAVY], [42, 23, 10, NAVY], [18, 57, 10, NAVY], [42, 57, 10, NAVY]],
      5: [[17, 18, 9, NAVY], [43, 18, 9, NAVY], [30, 40, 9, RED], [17, 62, 9, NAVY], [43, 62, 9, NAVY]],
      6: [[19, 15, 8.6, NAVY], [41, 15, 8.6, NAVY], [19, 43, 8.6, RED], [41, 43, 8.6, RED], [19, 65, 8.6, RED], [41, 65, 8.6, RED]],
      7: [[13, 11, 7.4, NAVY], [30, 18, 7.4, NAVY], [47, 25, 7.4, NAVY], [19, 46, 8.4, RED], [41, 46, 8.4, RED], [19, 66, 8.4, RED], [41, 66, 8.4, RED]],
      8: [[19, 12, 8, NAVY], [41, 12, 8, NAVY], [19, 31, 8, NAVY], [41, 31, 8, NAVY], [19, 50, 8, NAVY], [41, 50, 8, NAVY], [19, 69, 8, NAVY], [41, 69, 8, NAVY]],
      9: [14, 30, 46].flatMap(x => [[x, 15, 7.6, NAVY], [x, 40, 7.6, RED], [x, 65, 7.6, NAVY]]),
    }[n];
    return L.map(a => ring(a[0], a[1], a[2], a[3])).join('');
  }
  if (k < 27) { // 索子
    const n = k - 18 + 1;
    if (n === 1) return bird();
    const G = GREEN, R = RED;
    const L = {
      2: [[30, 22, 27, G], [30, 58, 27, G]],
      3: [[30, 22, 27, G], [17, 58, 27, G], [43, 58, 27, G]],
      4: [[18, 22, 27, G], [42, 22, 27, G], [18, 58, 27, G], [42, 58, 27, G]],
      5: [[15, 22, 27, G], [45, 22, 27, G], [30, 40, 27, R], [15, 58, 27, G], [45, 58, 27, G]],
      6: [14, 30, 46].flatMap(x => [[x, 22, 27, G], [x, 58, 27, G]]),
      7: [[30, 13, 20, R], ...[14, 30, 46].flatMap(x => [[x, 40, 20, G], [x, 66, 20, G]])],
      8: [[11, 22, 27, G, 14], [23, 22, 27, G, -14], [37, 22, 27, G, 14], [49, 22, 27, G, -14],
          [11, 58, 27, G, -14], [23, 58, 27, G, 14], [37, 58, 27, G, -14], [49, 58, 27, G, 14]],
      9: [14, 30, 46].flatMap(x => [[x, 15, 21, x === 30 ? R : G], [x, 40, 21, x === 30 ? R : G], [x, 65, 21, x === 30 ? R : G]]),
    }[n];
    return L.map(a => stick(a[0], a[1], a[2], a[3], a[4])).join('');
  }
  if (k === 31) return ''; // 白：まっしろ
  const ch = ['東', '南', '西', '北', '', '發', '中'][k - 27];
  const col = k === 32 ? GREEN : k === 33 ? RED : BLACK;
  return `<text x="30" y="56" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="44" fill="${col}">${ch}</text>`;
}
const FACE_DEFS = `<defs><linearGradient id="iv" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#fffef8"/><stop offset=".6" stop-color="#fbf5e6"/><stop offset="1" stop-color="#efe5cc"/></linearGradient>` +
  `<radialGradient id="hl" cx=".3" cy=".18" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
function faceInner(k) {
  return `<rect x="0.5" y="0.5" width="59" height="79" rx="8" fill="url(#iv)"/><rect x="0.5" y="0.5" width="59" height="79" rx="8" fill="url(#hl)"/>` +
    (k >= 0 ? design(k) : '');
}
// face only (3D texture): 60x80
function faceSVG(k) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80" width="240" height="320">${FACE_DEFS}${faceInner(k)}</svg>`;
}
// 2D tile: face + beige thickness + soft shadow (60x90)
function tileSVG(k, opts) {
  opts = opts || {};
  const back = opts.back;
  const thick = `<rect x="1" y="7" width="58" height="80" rx="8" fill="#d9c08a"/><rect x="1" y="5" width="58" height="78" rx="8" fill="#e7d6ad"/>`;
  const shadow = `<ellipse cx="30" cy="87.5" rx="27" ry="2.4" fill="#000" opacity=".16"/>`;
  const face = back ? `<rect x="0.5" y="0.5" width="59" height="79" rx="8" fill="#c94d6a"/><rect x="5" y="5" width="50" height="70" rx="5" fill="none" stroke="#f4c2cf" stroke-width="1.2" opacity=".7"/>` : faceInner(k);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 90">${FACE_DEFS}${shadow}${thick}${face}</svg>`;
}
const cache = {};
function url(k, opts) {
  const key = k + (opts && opts.back ? 'b' : '');
  if (!cache[key]) cache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tileSVG(k, opts));
  return cache[key];
}
function faceURL(k) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(faceSVG(k)); }
function img(k, cls, label) {
  const MJ = root.MJ;
  const alt = label || (k >= 0 && MJ ? MJ.tileName(k) : '牌');
  return `<img class="tile ${cls || ''}" src="${url(k)}" alt="${alt}" draggable="false">`;
}
function row(str, cls) { return root.MJ.parseTiles(str).map(k => img(k, cls)).join(''); }
root.MJT = { faceSVG, tileSVG, url, faceURL, img, row };
})(typeof window !== 'undefined' ? window : globalThis);
