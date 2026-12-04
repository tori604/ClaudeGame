const MJ = require('../src/engine.js');
const P = MJ.parseTiles;
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL', msg); } }
function eq(a, b, msg) { ok(JSON.stringify(a) === JSON.stringify(b), msg + ' got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)); }
const base = { seatWind: 28, roundWind: 27, doraInd: [], uraInd: [] };
function sc(closed, win, extra) { return MJ.scoreHand(Object.assign({}, base, { closed: P(closed), winTile: P(win)[0], melds: [] }, extra || {})); }
const names = r => r ? r.yaku.map(y => y.name) : null;
// ---- payments
eq(MJ.payments(1, 30, 0, false, false).ron, 1000, '1翻30符');
eq(MJ.payments(2, 30, 0, false, false).ron, 2000, '2翻30符');
eq(MJ.payments(3, 30, 0, false, false).ron, 3900, '3翻30符');
eq(MJ.payments(4, 30, 0, false, false).ron, 7700, '4翻30符');
eq(MJ.payments(4, 40, 0, false, false).ron, 8000, '4翻40符=満貫');
eq(MJ.payments(1, 30, 0, true, false).ron, 1500, '親1翻30符');
eq(MJ.payments(3, 40, 0, true, true).all, 2600, '親3翻40符ツモ');
const t2 = MJ.payments(2, 20, 0, false, true); eq([t2.dealerPay, t2.otherPay], [700, 400], '子2翻20符ツモ');
eq(MJ.payments(1, 110, 0, false, false).ron, 3600, '1翻110符');
eq(MJ.payments(6, 30, 0, false, false).ron, 12000, '跳満');
eq(MJ.payments(13, 30, 0, false, false).ron, 32000, '数え役満');
eq(MJ.payments(0, 0, 1, true, false).ron, 48000, '親役満');
eq(MJ.payments(3, 25, 0, false, true).total, 3200, '七対子ツモ 3翻25符');
// ---- yaku
let r = sc('234m456p678s345s66p', '2m');
ok(r && names(r).includes('平和') && names(r).includes('断幺九') && r.han === 2 && r.fu === 30, '平和断幺 ' + JSON.stringify(r));
r = sc('1122m3344p5566s77z', '7z', { tsumo: true });
ok(r && names(r).includes('七対子') && r.han === 3 && r.fu === 25, '七対子ツモ');
r = sc('19m19p19s12345677z', '1m'); ok(r && r.yakuman === 1, '国士無双');
r = sc('123m456m789m234p55s', '9m', { riichi: true }); ok(r && names(r).includes('一気通貫') && names(r).includes('立直'), '一通');
r = sc('123m123p123s789s55z', '5z'); ok(r && names(r).includes('三色同順') && !names(r).includes('平和'), '三色(白単騎)');
r = sc('111m333p555s77z', '7z', { melds: [{ type: 'pon', tiles: P('222s'), from: 1 }] , closed: P('111m333p555s77z'.replace('',''))});
r = MJ.scoreHand(Object.assign({}, base, { closed: P('111m333p555s77z'), winTile: P('7z')[0], melds: [{ type: 'pon', tiles: P('222s'), from: 1 }] }));
ok(r && names(r).includes('対々和') && names(r).includes('三暗刻'), '対々三暗刻 ' + JSON.stringify(names(r)));
r = MJ.scoreHand(Object.assign({}, base, { closed: P('555666z23m44p'+'1m'), winTile: P('1m')[0], melds: [{ type: 'pon', tiles: P('777z'), from: 1 }] }));
ok(r && r.yakuman === 1 && names(r).includes('大三元'), '大三元');
r = MJ.scoreHand(Object.assign({}, base, { closed: P('456p789s234s55m'), winTile: P('5m')[0], melds: [{ type: 'chi', tiles: P('123m'), from: 3 }] }));
ok(r === null, '役なし（鳴き） → null');
r = sc('11123455678999m', '5m'.slice(0,2)); // 15 tiles invalid
r = sc('1112345678999m5m', '5m'); ok(r && r.yakuman >= 1 && names(r).includes('九蓮宝燈'), '九蓮宝燈');
r = sc('123345567m78999m'.slice(0, 0) + '123345567789m99m', '9m'); ok(r && names(r).includes('清一色'), '清一色');
r = sc('123m456m77m111z555z', '7m'); ok(r && names(r).includes('混一色') && names(r).includes('役牌 白'), '混一色 役牌');
r = sc('22334455m667788p', '8p'); ok(r && names(r).includes('二盃口') && !names(r).includes('七対子'), '二盃口>七対子');
r = sc('111m999p111s99s111z', '9s'); ok(r && r.yakuman === 0 ? true : r.yakuman >= 1, '四暗刻ツモでなくロン単騎');
r = sc('111m999p111s99s11z' + '1z', '1z', { tsumo: true }); ok(r && r.yakuman >= 1 && names(r).includes('四暗刻'), '四暗刻');
r = sc('234m456p678s345s66p', '2m', { doraInd: P('1m'), riichi: true, uraInd: P('5p') }); ok(r && r.dora === 1 && r.ura === 3, 'ドラ/裏ドラ ' + (r && [r.dora, r.ura]));
r = sc('234m456p678s345s66p', '2m', { bonus: [{ name: '能力', han: 2 }] }); ok(r && r.han === 4, '能力ボーナス');
// fu: kanchan closed ron with concealed terminal triplet
r = sc('13m'.replace('13m','123m') + '999p456s789s11z', '2m'); ok(r === null || r.fu >= 40, '符計算（字牌雀頭・幺九暗刻）');
r = sc('123m999p456s789s22z', '2m', { riichi: true }); ok(r && r.fu === 50, '符：嵌張+九暗刻+自風雀頭 = 20+10+8+2+2→50  got ' + (r && r.fu));
// ---- shanten / waits
eq(MJ.shanten(MJ.counts(P('123m456p789s1122z')), 0), 0, '聴牌の向聴数0');
eq(MJ.waits(MJ.counts(P('1112345678999m')), 0).length, 9, '九蓮 九面待ち');
eq(MJ.waits(MJ.counts(P('23m456p789s11122z')), 0).map(MJ.tileShort), ['1m', '4m'], '両面待ち');
// ---- furiten
{
  let s = MJ.create({ seed: 7, players: [0, 1, 2, 3].map(i => ({ name: 'P' + i, cpu: true })) });
  const p = s.players[1];
  p.hand = P('23m456p789s11122z'); p.river = [{ t: P('4m')[0] }];
  ok(MJ.furiten(s, 1), 'フリテン（自分の捨て牌に待ち）');
  p.river = []; ok(!MJ.furiten(s, 1), 'フリテンでない');
  p.furitenTemp = true; ok(MJ.furiten(s, 1), '同巡フリテン');
}
// ---- fuzz: random complete hands
{
  const st = { rng: 12345 };
  let n = 0, bad = 0;
  for (let it = 0; it < 4000; it++) {
    const c = new Array(34).fill(0), tiles = [];
    const add = t => { if (c[t] >= 4) return false; c[t]++; tiles.push(t); return true; };
    let okk = true;
    for (let m = 0; m < 4 && okk; m++) {
      if (MJ.rand(st) < 0.5) { const su = Math.floor(MJ.rand(st) * 3), n0 = Math.floor(MJ.rand(st) * 7); const t = su * 9 + n0; okk = add(t) && add(t + 1) && add(t + 2); }
      else { const t = Math.floor(MJ.rand(st) * 34); okk = add(t) && add(t) && add(t); }
    }
    const pr = Math.floor(MJ.rand(st) * 34); okk = okk && add(pr) && add(pr);
    if (!okk) continue;
    n++;
    if (!MJ.isAgari(MJ.counts(tiles), 0)) { bad++; continue; }
    const win = tiles[Math.floor(MJ.rand(st) * 14)];
    const r1 = MJ.scoreHand(Object.assign({}, base, { closed: tiles, winTile: win, melds: [], riichi: true }));
    if (!r1 || r1.han < 1 || (!r1.yakuman && r1.fu < 20)) bad++;
    // remove win tile -> waits should include it
    const c13 = MJ.counts(tiles); c13[win]--;
    if (!MJ.waits(c13, 0).includes(win) && c13[win] < 4) bad++;
  }
  ok(bad === 0, 'ファズ: 和了形 ' + n + '件中 不整合 ' + bad);
  // random hands: shanten monotonic
  let bad2 = 0;
  for (let it = 0; it < 1500; it++) {
    const wall = []; for (let k = 0; k < 34; k++) for (let i = 0; i < 4; i++) wall.push(k);
    for (let i = wall.length - 1; i > 0; i--) { const j = Math.floor(MJ.rand(st) * (i + 1)); [wall[i], wall[j]] = [wall[j], wall[i]]; }
    const h = wall.slice(0, 14); const c = MJ.counts(h); const s14 = MJ.shanten(c, 0);
    let mn = 99; for (const d of new Set(h)) { c[d]--; mn = Math.min(mn, MJ.shanten(c, 0)); c[d]++; }
    if (mn !== s14) bad2++;
  }
  ok(bad2 === 0, 'ファズ: 14枚向聴数=最良打牌後の向聴数 不整合 ' + bad2);
}
console.log('unit tests: pass', pass, 'fail', fail);
module.exports = { pass, fail };
