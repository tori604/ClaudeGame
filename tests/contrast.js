const css = require('fs').readFileSync(__dirname + '/../src/style.css', 'utf8');
function vars(block) { const o = {}; for (const m of block.matchAll(/--([\w-]+):(#[0-9a-fA-F]{3,6})/g)) o[m[1]] = m[2]; return o; }
const light = vars(css.slice(css.indexOf(':root{'), css.indexOf('}', css.indexOf(':root{'))));
const dark = Object.assign({}, light, vars(css.slice(css.indexOf(':root[data-theme=dark]'), css.indexOf('}', css.indexOf(':root[data-theme=dark]')))));
function lum(hex) { hex = hex.replace('#', ''); if (hex.length === 3) hex = hex.split('').map(c => c + c).join(''); const c = [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const rows = []; let fails = 0;
function chk(name, fg, bg, large) { const r = ratio(fg, bg); const need = large ? 3 : 4.5; const ok = r >= need; if (!ok) fails++; rows.push([ok ? 'PASS' : 'FAIL', r.toFixed(2), need, name, fg, bg]); }
for (const [tn, v] of [['light', light], ['dark', dark]]) {
  for (const bg of ['bg', 'surface', 'surface2']) { chk(`${tn} text/${bg}`, v.text, v[bg]); chk(`${tn} muted/${bg}`, v.muted, v[bg]); chk(`${tn} accent/${bg}`, v.accent, v[bg]); }
  chk(`${tn} on-accent/accent (ボタン・選択タブ)`, v['on-accent'], v.accent);
  chk(`${tn} on-chip/chip`, v['on-chip'], v.chip);
  chk(`${tn} good/surface`, v.good, v.surface); chk(`${tn} bad/surface`, v.bad, v.surface); chk(`${tn} bad/surface2`, v.bad, v.surface2);
}
// game overlay (theme independent)
const P = '#ffffff', A = '#ffffff';
[['名前欄 文字', '#2b1b21', P], ['名前欄 能力', '#a8133b', P], ['名前欄 封印', '#6f6468', P], ['名前欄 リーチ/順位', '#7a4a00', P],
 ['風札', '#1b1214', '#f1e6cc'], ['風札 親', '#ffffff', '#c3202c'], ['メニュー', '#2b1b21', P], ['メニュー 押下', '#ffffff', '#a8133b'],
 ['アシスト 文字', '#2b1b21', A], ['アシスト 補足', '#6a4652', A], ['アシスト 強調', '#8a0f30', A], ['アシスト 見出し', '#a8133b', A], ['アシスト フリテン', '#a8133b', A],
 ['ログ', '#2b1b21', A], ['ボタン 鳴き', '#3a1a00', '#f7e7c4'], ['ボタン ロン/ツモ', '#ffffff', '#c3202c'], ['ボタン リーチ', '#3a2600', '#ffd24a'], ['ボタン 見送り', '#2b1b21', '#e8dfe2'],
 ['ツールチップ', '#2b1b21', '#fff8e7'], ['結果 文字', '#2b1b21', '#fff8ef'], ['結果 補足', '#6a4652', '#fff8ef'], ['結果 プラス', '#1d6b39', '#fff8ef'], ['結果 マイナス', '#a8133b', '#fff8ef'],
 ['結果 表見出し', '#2b1b21', '#fbe6ec'], ['結果 ボタン', '#ffffff', '#a8133b'], ['発動帯 文字', '#ffffff', '#781030'], ['発動帯 学校名', '#ffe3ea', '#781030'], ['発動帯 能力名', '#ffd24a', '#781030'],
 ['発動！ラベル', '#3a0a18', '#ffd24a'], ['中央プレート 局', '#ffffff', '#0f1317'], ['中央プレート 残り', '#9fe0ff', '#0f1317'], ['中央プレート 本場', '#ffe08a', '#0f1317'],
 ['中央プレート 点数(大きい文字)', '#ffffff', '#8a8f96', true], ['CSS卓 点数', '#ffffff', '#2a7a55'], ['タグ', '#2b1b21', '#ffffff'], ['初心者タグ', '#4a1426', '#fbe3ea'],
].forEach(a => chk('対局 ' + a[0], a[1], a[2], a[3]));
// badges: best of white/dark
const eng = require('../src/engine.js');
const BADGE_DARK = '#1b1214';
for (const c of eng.CHARAS.map(c => [c.name, c.color]).concat([['CPU1', '#a8133b'], ['CPU2', '#2e5d9f'], ['CPU3', '#2e7d4f'], ['CPU4', '#8a5a00'], ['その他', '#7a6a70']])) {
  const fg = ratio('#ffffff', c[1]) >= ratio(BADGE_DARK, c[1]) ? '#ffffff' : BADGE_DARK;
  chk('バッジ ' + c[0], fg, c[1]);
}
for (const r of rows) console.log(r.join('\t'));
console.log('contrast checks:', rows.length, 'fail', fails);
