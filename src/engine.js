/* 麻雀手帖 engine — pure, deterministic. Works in browser (window.MJ) and Node (module.exports). */
(function (root) {
'use strict';

// ---------------------------------------------------------------- tiles
// 0-8 萬子1-9, 9-17 筒子, 18-26 索子, 27東 28南 29西 30北 31白 32發 33中
const KANJI_NUM = ['一','二','三','四','五','六','七','八','九'];
const HONOR = ['東','南','西','北','白','發','中'];
function tileName(k) {
  if (k >= 27) return HONOR[k - 27];
  return (k % 9 + 1) + ['萬','筒','索'][Math.floor(k / 9)];
}
function tileShort(k) { if (k >= 27) return HONOR[k - 27]; return (k % 9 + 1) + ['m','p','s'][Math.floor(k / 9)]; }
const isHonor = k => k >= 27;
const isTerm = k => k >= 27 || k % 9 === 0 || k % 9 === 8;
const isTermNum = k => k < 27 && (k % 9 === 0 || k % 9 === 8);
const isSimple = k => !isTerm(k);
const suitOf = k => k >= 27 ? 3 : Math.floor(k / 9);
function doraOf(ind) {
  if (ind < 27) return ind % 9 === 8 ? ind - 8 : ind + 1;
  if (ind <= 30) return ind === 30 ? 27 : ind + 1;
  return ind === 33 ? 31 : ind + 1;
}
function parseTiles(str) { // "123m456p11z" z:1-7 東南西北白發中
  const out = []; let buf = [];
  for (const ch of str.replace(/\s/g, '')) {
    if (/[0-9]/.test(ch)) buf.push(+ch);
    else { const base = { m: 0, p: 9, s: 18, z: 27 }[ch]; for (const n of buf) out.push(base + n - 1); buf = []; }
  }
  return out;
}
function counts(tiles) { const c = new Array(34).fill(0); for (const t of tiles) c[t]++; return c; }
const sortTiles = a => a.sort((x, y) => x - y);

// ---------------------------------------------------------------- shanten
const _suitMemo = new Map();
function suitOptions(c, off, len, honor) {
  let key = honor ? 'h' : 's';
  for (let i = 0; i < len; i++) key += c[off + i];
  let r = _suitMemo.get(key);
  if (r) return r;
  const a = []; for (let i = 0; i < len; i++) a.push(c[off + i]);
  const found = new Set(); let m = 0, t = 0, p = 0;
  (function rec(i) {
    while (i < len && a[i] === 0) i++;
    if (i >= len) { found.add(m * 100 + t * 10 + p); return; }
    if (a[i] >= 3) { a[i] -= 3; m++; rec(i); m--; a[i] += 3; }
    if (!honor && i <= len - 3 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; m++; rec(i); m--; a[i]++; a[i + 1]++; a[i + 2]++; }
    if (a[i] >= 2) {
      if (!p) { a[i] -= 2; p = 1; rec(i); p = 0; a[i] += 2; }
      a[i] -= 2; t++; rec(i); t--; a[i] += 2;
    }
    if (!honor) {
      if (i <= len - 2 && a[i + 1]) { a[i]--; a[i + 1]--; t++; rec(i); t--; a[i]++; a[i + 1]++; }
      if (i <= len - 3 && a[i + 2]) { a[i]--; a[i + 2]--; t++; rec(i); t--; a[i]++; a[i + 2]++; }
    }
    const v = a[i]; a[i] = 0; rec(i + 1); a[i] = v;
  })(0);
  // pareto prune
  const opts = [...found].map(x => [Math.floor(x / 100), Math.floor(x / 10) % 10, x % 10]);
  r = opts.filter(o => !opts.some(q => q !== o && q[0] >= o[0] && q[0] + q[1] >= o[0] + o[1] && q[2] >= o[2] && (q[0] > o[0] || q[0] + q[1] > o[0] + o[1] || q[2] > o[2])));
  _suitMemo.set(key, r);
  return r;
}
function shantenNormal(c, meldCount) {
  let states = [[meldCount, 0, 0]];
  const parts = [suitOptions(c, 0, 9, false), suitOptions(c, 9, 9, false), suitOptions(c, 18, 9, false), suitOptions(c, 27, 7, true)];
  for (const opts of parts) {
    const next = new Map();
    for (const st of states) for (const o of opts) {
      const pp = st[2] + o[2]; if (pp > 1) continue;
      const mm = st[0] + o[0]; const tt = Math.min(st[1] + o[1], 8);
      const k = mm * 100 + tt * 10 + pp; if (!next.has(k)) next.set(k, [mm, tt, pp]);
    }
    states = [...next.values()];
  }
  let best = 8;
  for (const [m, t, p] of states) {
    const mm = Math.min(m, 4);
    const s = 8 - 2 * mm - Math.min(t, 4 - mm) - p;
    if (s < best) best = s;
  }
  return best;
}
function shantenChiitoi(c) {
  let pairs = 0, kinds = 0;
  for (let i = 0; i < 34; i++) { if (c[i]) kinds++; if (c[i] >= 2) pairs++; }
  return 6 - pairs + Math.max(0, 7 - kinds);
}
const TERMS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
function shantenKokushi(c) {
  let k = 0, p = 0;
  for (const t of TERMS) { if (c[t]) k++; if (c[t] >= 2) p = 1; }
  return 13 - k - p;
}
function shanten(c, meldCount) {
  meldCount = meldCount || 0;
  let s = shantenNormal(c, meldCount);
  if (meldCount === 0) { s = Math.min(s, shantenChiitoi(c), shantenKokushi(c)); }
  return s;
}
function isAgari(c, meldCount) { return shanten(c, meldCount) === -1; }
function waits(c, meldCount) {
  const out = [];
  for (let k = 0; k < 34; k++) {
    if (c[k] >= 4) continue;
    c[k]++; if (isAgari(c, meldCount)) out.push(k); c[k]--;
  }
  return out;
}

// ---------------------------------------------------------------- decomposition / scoring
function decompose(c) {
  const res = [];
  for (let p = 0; p < 34; p++) {
    if (c[p] < 2) continue;
    c[p] -= 2;
    const sets = [];
    (function rec(i) {
      while (i < 34 && !c[i]) i++;
      if (i === 34) { res.push({ pair: p, sets: sets.slice() }); return; }
      if (c[i] >= 3) { c[i] -= 3; sets.push({ type: 'kou', t: i }); rec(i); sets.pop(); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
        c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ type: 'shun', t: i }); rec(i); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
      }
    })(0);
    c[p] += 2;
  }
  return res;
}

const YAKUMAN_NAMES = { kokushi: '国士無双', suuankou: '四暗刻', daisangen: '大三元', shousuushii: '小四喜', daisuushii: '大四喜', tsuuiisou: '字一色', ryuuiisou: '緑一色', chinroutou: '清老頭', chuuren: '九蓮宝燈', suukantsu: '四槓子', tenhou: '天和', chiihou: '地和' };
const GREEN = new Set([19, 20, 21, 23, 25, 32]);

function payments(han, fu, yakuman, dealer, tsumo) {
  let base;
  if (yakuman) base = 8000 * yakuman;
  else if (han >= 13) base = 8000;
  else if (han >= 11) base = 6000;
  else if (han >= 8) base = 4000;
  else if (han >= 6) base = 3000;
  else { base = fu * Math.pow(2, 2 + han); if (base > 2000 || han >= 5) base = 2000; }
  const up = x => Math.ceil(x / 100) * 100;
  let limit = '';
  if (yakuman) limit = yakuman > 1 ? yakuman + '倍役満' : '役満';
  else if (base === 8000) limit = '数え役満'; else if (base === 6000) limit = '三倍満'; else if (base === 4000) limit = '倍満';
  else if (base === 3000) limit = '跳満'; else if (base === 2000) limit = '満貫';
  if (tsumo) {
    if (dealer) { const a = up(base * 2); return { base, limit, all: a, total: a * 3 }; }
    const d = up(base * 2), n = up(base);
    return { base, limit, dealerPay: d, otherPay: n, total: d + n * 2 };
  }
  const r = up(base * (dealer ? 6 : 4));
  return { base, limit, ron: r, total: r };
}

// ctx: {closed:[14-ish kinds incl win], melds, winTile, tsumo, seatWind, roundWind, riichi, doubleRiichi, ippatsu,
//       haitei, houtei, rinshan, chankan, tenhou, chiihou, doraInd:[], uraInd:[], bonusHan, bonus:[{name,han}]}
function scoreHand(ctx) {
  const c = counts(ctx.closed);
  const melds = ctx.melds || [];
  const closedHand = melds.every(m => m.type === 'ankan');
  const meldCount = melds.length;
  if (!isAgari(c, meldCount)) return null;
  const allTiles = ctx.closed.concat(...melds.map(m => m.tiles));
  const seatW = ctx.seatWind, roundW = ctx.roundWind;
  const yakuhaiKind = k => k >= 31 || k === seatW || k === roundW;

  // dora
  let dora = 0, ura = 0;
  for (const ind of ctx.doraInd || []) { const d = doraOf(ind); for (const t of allTiles) if (t === d) dora++; }
  if (ctx.riichi) for (const ind of ctx.uraInd || []) { const d = doraOf(ind); for (const t of allTiles) if (t === d) ura++; }

  const cands = [];
  // ---- yakuman checks shared
  function commonYakuman(sets, pairT) {
    const ym = [];
    if (ctx.tenhou) ym.push('tenhou');
    if (ctx.chiihou) ym.push('chiihou');
    if (allTiles.every(isHonor)) ym.push('tsuuiisou');
    if (allTiles.every(t => GREEN.has(t))) ym.push('ryuuiisou');
    if (allTiles.every(isTermNum)) ym.push('chinroutou');
    if (sets) {
      const kous = sets.filter(s => s.type !== 'shun');
      const dr = kous.filter(s => s.t >= 31).length;
      if (dr === 3) ym.push('daisangen');
      const wk = kous.filter(s => s.t >= 27 && s.t <= 30).length;
      if (wk === 4) ym.push('daisuushii');
      else if (wk === 3 && pairT >= 27 && pairT <= 30) ym.push('shousuushii');
      if (sets.filter(s => s.type === 'kan').length === 4) ym.push('suukantsu');
      if (kous.filter(s => s.concealed).length === 4) ym.push('suuankou');
    }
    return ym;
  }

  // kokushi
  if (meldCount === 0 && shantenKokushi(c) === -1) {
    const ym = commonYakuman(null);
    ym.push('kokushi');
    cands.push({ yakuman: ym.length, yaku: ym.map(y => ({ name: YAKUMAN_NAMES[y], han: 13, ym: true })), fu: 0, han: 0 });
  }
  // chuuren
  let chuuren = false;
  if (closedHand && meldCount === 0) {
    const s0 = suitOf(ctx.closed[0]);
    if (s0 < 3 && ctx.closed.every(t => suitOf(t) === s0)) {
      const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
      chuuren = need.every((n, i) => c[s0 * 9 + i] >= n);
    }
  }

  function baseYaku(list) {
    if (ctx.doubleRiichi) list.push({ name: 'ダブル立直', han: 2 });
    else if (ctx.riichi) list.push({ name: '立直', han: 1 });
    if (ctx.riichi && ctx.ippatsu) list.push({ name: '一発', han: 1 });
    if (closedHand && ctx.tsumo) list.push({ name: '門前清自摸和', han: 1 });
    if (ctx.haitei && ctx.tsumo && !ctx.rinshan) list.push({ name: '海底摸月', han: 1 });
    if (ctx.houtei && !ctx.tsumo) list.push({ name: '河底撈魚', han: 1 });
    if (ctx.rinshan) list.push({ name: '嶺上開花', han: 1 });
    if (ctx.chankan) list.push({ name: '槍槓', han: 1 });
    if (allTiles.every(isSimple)) list.push({ name: '断幺九', han: 1 });
    const suits = new Set(allTiles.filter(t => t < 27).map(suitOf));
    const hasHonor = allTiles.some(isHonor);
    if (suits.size === 1 && !hasHonor) list.push({ name: '清一色', han: closedHand ? 6 : 5 });
    else if (suits.size === 1 && hasHonor) list.push({ name: '混一色', han: closedHand ? 3 : 2 });
  }

  // chiitoi
  if (meldCount === 0 && shantenChiitoi(c) === -1) {
    const ym = commonYakuman(null);
    if (ym.length) cands.push({ yakuman: ym.length, yaku: ym.map(y => ({ name: YAKUMAN_NAMES[y], han: 13, ym: true })), fu: 25, han: 0 });
    else {
      const yaku = [{ name: '七対子', han: 2 }];
      baseYaku(yaku);
      if (allTiles.every(isTerm)) yaku.push({ name: '混老頭', han: 2 });
      cands.push({ yaku, fu: 25, chiitoi: true });
    }
  }

  // regular
  for (const dec of decompose(c.slice())) {
    // enumerate which closed set/pair the win tile belongs to
    const forms = [];
    if (dec.pair === ctx.winTile) forms.push({ idx: -1, wait: 'tanki' });
    dec.sets.forEach((s, i) => {
      if (s.type === 'kou' && s.t === ctx.winTile) forms.push({ idx: i, wait: 'shanpon' });
      if (s.type === 'shun' && ctx.winTile >= s.t && ctx.winTile <= s.t + 2) {
        const pos = ctx.winTile - s.t, n = s.t % 9;
        let w = 'ryanmen';
        if (pos === 1) w = 'kanchan';
        else if (pos === 0 && n === 6) w = 'penchan';
        else if (pos === 2 && n === 0) w = 'penchan';
        forms.push({ idx: i, wait: w });
      }
    });
    const seen = new Set();
    for (const f of forms) {
      const key = f.wait + ':' + (f.idx >= 0 ? dec.sets[f.idx].type + dec.sets[f.idx].t : 'p');
      if (seen.has(key)) continue; seen.add(key);
      const sets = dec.sets.map((s, i) => ({
        type: s.type, t: s.t, open: false,
        concealed: s.type === 'kou' && !(i === f.idx && !ctx.tsumo && f.wait === 'shanpon'),
      }));
      for (const m of melds) {
        if (m.type === 'chi') sets.push({ type: 'shun', t: Math.min(...m.tiles), open: true });
        else if (m.type === 'pon') sets.push({ type: 'kou', t: m.tiles[0], open: true, concealed: false });
        else sets.push({ type: 'kan', t: m.tiles[0], open: m.type !== 'ankan', concealed: m.type === 'ankan' });
      }
      const ym = commonYakuman(sets, dec.pair);
      if (chuuren) ym.push('chuuren');
      if (ym.length) {
        cands.push({ yakuman: ym.length, yaku: ym.map(y => ({ name: YAKUMAN_NAMES[y], han: 13, ym: true })), fu: 0 });
        continue;
      }
      const yaku = [];
      baseYaku(yaku);
      const shuns = sets.filter(s => s.type === 'shun');
      const kous = sets.filter(s => s.type !== 'shun');
      // pinfu
      const pinfu = closedHand && shuns.length === 4 && !yakuhaiKind(dec.pair) && f.wait === 'ryanmen';
      if (pinfu) yaku.push({ name: '平和', han: 1 });
      // peikou
      if (closedHand) {
        const sc = {}; for (const s of shuns) sc[s.t] = (sc[s.t] || 0) + 1;
        let pk = 0; for (const k in sc) pk += Math.floor(sc[k] / 2);
        if (pk === 2) yaku.push({ name: '二盃口', han: 3 });
        else if (pk === 1) yaku.push({ name: '一盃口', han: 1 });
      }
      // yakuhai
      for (const s of kous) {
        if (s.t === 31) yaku.push({ name: '役牌 白', han: 1 });
        if (s.t === 32) yaku.push({ name: '役牌 發', han: 1 });
        if (s.t === 33) yaku.push({ name: '役牌 中', han: 1 });
        if (s.t === seatW) yaku.push({ name: '自風 ' + HONOR[s.t - 27], han: 1 });
        if (s.t === roundW) yaku.push({ name: '場風 ' + HONOR[s.t - 27], han: 1 });
      }
      // sanshoku / ittsu
      for (let n = 0; n < 7; n++) if ([0, 1, 2].every(su => shuns.some(s => s.t === su * 9 + n))) { yaku.push({ name: '三色同順', han: closedHand ? 2 : 1 }); break; }
      for (let su = 0; su < 3; su++) if ([0, 3, 6].every(n => shuns.some(s => s.t === su * 9 + n))) { yaku.push({ name: '一気通貫', han: closedHand ? 2 : 1 }); break; }
      for (let n = 0; n < 9; n++) if ([0, 1, 2].every(su => kous.some(s => s.t === su * 9 + n))) { yaku.push({ name: '三色同刻', han: 2 }); break; }
      // chanta / junchan
      const setHasTerm = s => s.type === 'shun' ? (s.t % 9 === 0 || s.t % 9 === 6) : isTerm(s.t);
      if (shuns.length > 0 && sets.every(setHasTerm) && isTerm(dec.pair)) {
        const honorAny = sets.some(s => s.type !== 'shun' && isHonor(s.t)) || isHonor(dec.pair);
        if (honorAny) yaku.push({ name: '混全帯幺九', han: closedHand ? 2 : 1 });
        else yaku.push({ name: '純全帯幺九', han: closedHand ? 3 : 2 });
      }
      if (kous.length === 4) yaku.push({ name: '対々和', han: 2 });
      if (kous.filter(s => s.concealed).length === 3) yaku.push({ name: '三暗刻', han: 2 });
      if (kous.filter(s => s.type === 'kan').length === 3) yaku.push({ name: '三槓子', han: 2 });
      if (kous.filter(s => s.t >= 31).length === 2 && dec.pair >= 31) yaku.push({ name: '小三元', han: 2 });
      if (allTiles.every(isTerm) && kous.length === 4) yaku.push({ name: '混老頭', han: 2 });
      // fu
      let fu;
      if (pinfu && ctx.tsumo) fu = 20;
      else {
        fu = 20;
        if (closedHand && !ctx.tsumo) fu += 10;
        if (ctx.tsumo && !pinfu) fu += 2;
        for (const s of kous) {
          let v = 2;
          if (isTerm(s.t)) v *= 2;
          if (s.concealed) v *= 2;
          if (s.type === 'kan') v *= 4;
          fu += v;
        }
        if (dec.pair >= 31) fu += 2;
        if (dec.pair === seatW) fu += 2;
        if (dec.pair === roundW) fu += 2;
        if (f.wait === 'kanchan' || f.wait === 'penchan' || f.wait === 'tanki') fu += 2;
        if (!closedHand && fu === 20) fu = 30;
        fu = Math.ceil(fu / 10) * 10;
      }
      cands.push({ yaku, fu, wait: f.wait });
    }
  }

  let best = null;
  for (const cd of cands) {
    if (cd.yakuman) {
      const r = { yakuman: cd.yakuman, yaku: cd.yaku, han: 13 * cd.yakuman, fu: cd.fu || 0, dora: 0, ura: 0 };
      if (!best || (best.yakuman || 0) < r.yakuman) best = r;
      continue;
    }
    if (!cd.yaku.length) continue;
    // remove 混老頭 duplicates etc handled; compute
    let han = cd.yaku.reduce((a, y) => a + y.han, 0);
    const yaku = cd.yaku.slice();
    if (dora) yaku.push({ name: 'ドラ', han: dora, dora: true });
    if (ura) yaku.push({ name: '裏ドラ', han: ura, dora: true });
    han += dora + ura;
    if (ctx.bonus) for (const b of ctx.bonus) { yaku.push({ name: b.name, han: b.han, bonus: true }); han += b.han; }
    const r = { yaku, han, fu: cd.fu, dora, ura, yakuman: 0, wait: cd.wait };
    const pv = payments(r.han, r.fu, 0, false, false).total;
    const bv = best ? (best.yakuman ? Infinity : payments(best.han, best.fu, 0, false, false).total) : -1;
    if (pv > bv || (pv === bv && r.han > best.han)) best = r;
  }
  return best;
}

// ---------------------------------------------------------------- RNG
function rand(s) {
  let t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randInt(s, n) { return Math.floor(rand(s) * n); }
function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

// ---------------------------------------------------------------- characters
const CHARAS = [
  { id: 'mio', name: '春日 さくら', school: '私立桜ヶ丘女学院', ab: 'カン後の好ツモ', color: '#c2185b', desc: 'カンをすると、嶺上牌が有効牌になりやすい（70%）。' },
  { id: 'noa', name: '白鷺 リコ', school: '聖白鷺学園', ab: '最善手ナビ', color: '#3949ab', desc: '常に最善の切り方に★が出る。他の人の能力を受けない。' },
  { id: 'hikari', name: '朝比奈 ひなた', school: '朝陽高校', ab: '序盤ダッシュ', color: '#ef6c00', desc: '東1・東2局は配牌とツモが良い。東4局は勢いが落ちる。' },
  { id: 'yoru', name: '黒川 しずく', school: '黒羽学園', ab: 'ラス牌ツモ', color: '#4a148c', desc: '待ちが残り2枚以下のとき、あがり牌をツモりやすい（35%）。' },
  { id: 'miyako', name: '月城 かぐや', school: '月影女子高校', ab: '一向聴ストップ', color: '#283593', desc: '他の人が一向聴で止まりやすく、海底であがりやすい。' },
  { id: 'toka', name: '氷見 セツナ', school: '氷雪館高校', ab: 'リーチで能力封じ', color: '#0277bd', desc: '自分がリーチしている間、他の人の能力が止まる。' },
  { id: 'jun', name: '疾風 レン', school: '疾風学園', ab: '鳴いてツモ妨害', color: '#2e7d32', desc: '鳴くと、次の人のツモが悪くなる。' },
  { id: 'ai', name: '見月 ルカ', school: '天眼寺高校', ab: '手牌のぞき見', color: '#00838f', desc: '他の人の手牌が、一部見える。' },
  { id: 'tera', name: '星宮 レイナ', school: '煌星学院', ab: '連続あがりで加速', color: '#f9a825', desc: '一度あがると、連続であがるほどあがりやすくなる。8連続目は九蓮宝燈、9連続目は天和。' },
  { id: 'sumi', name: '鷹見 アズサ', school: '鏑矢高校', ab: 'トップ狙い撃ち', color: '#6d4c41', desc: 'いちばん点の高い相手からの直撃は+2翻。' },
  { id: 'awai', name: '夢野 ルナ', school: '星稜女学園', ab: '配牌くずし', color: '#7b1fa2', desc: '他の人の配牌がバラバラになりやすい。' },
  { id: 'coco', name: '金城 ミツキ', school: '宝珠院高校', ab: 'ドラ集め', color: '#a8470a', desc: 'ドラが手に集まる。ただしドラを切ると、その局は能力が消える。' },
  { id: 'yuu', name: '陽ノ下 ほのか', school: '紅葉ヶ丘高校', ab: '役牌集め', color: '#bf360c', desc: '役牌（白・發・中・自風）が手に集まる。' },
  { id: 'shino', name: '山吹 ミドリ', school: '奥嶺高校', ab: '終盤の能力封じ', color: '#3f6f1f', desc: '残り30枚以下では他の人の能力が消える。' },
  { id: 'satori', name: '先崎 カナメ', school: '千里学園', ab: '次のツモが見える', color: '#5e35b1', desc: '自分が次にツモる牌（一巡先）が見える。鳴きやカンが入るとずれることがある。' },
  { id: 'koharu', name: '神楽坂 ミコト', school: '神楽坂女学院', ab: 'ときどき神引き', color: '#ad1457', desc: '局のはじめに20%で神が降りる。ツモも配牌も大きく良くなり、あがり時+2翻。' },
  { id: 'shiro', name: '霞 ミオリ', school: '霧ヶ峰高校', ab: '長い河で打点UP', color: '#546e7a', desc: '河が長くなるほど打点が上がる（10枚で+1翻、14枚で+2翻）。' },
  { id: 'toyo', name: '早瀬 ツバサ', school: '御影学園', ab: '追っかけリーチ直撃', color: '#37474f', desc: '他の人のリーチを追いかけてリーチすると、そのリーチ者からの直撃が+2翻。' },
  { id: 'sae', name: '守屋 カエデ', school: '関ヶ原高校', ab: 'トップの能力封じ', color: '#00695c', desc: 'いちばん点の高い相手の能力を封じる。' },
  { id: 'kira', name: '不破 ユズ', school: '花丸学園', ab: '0点で踏みとどまる', color: '#e65100', desc: '持ち点が0点を下回らない。' },
  { id: 'sei', name: '三ツ矢 セイ', school: '三矢高校', ab: '3回鳴いて覚醒', color: '#1565c0', desc: '3回鳴いたあと、あがり牌とツモが良くなる（45%）。' },
];
const CHARA = {}; CHARAS.forEach(c => CHARA[c.id] = c);

// ---------------------------------------------------------------- game helpers
const clone = o => JSON.parse(JSON.stringify(o));
const seatWind = (s, i) => 27 + ((i - s.dealer + 4) % 4);
function meldTiles(p) { const a = []; for (const m of p.melds) a.push(...m.tiles); return a; }
function liveTotal(s) { return s.wall.length; }
function pushEvent(s, ev) { ev.n = ++s.evn; s.events.push(ev); if (s.events.length > 30) s.events.shift(); }
function log(s, msg) { s.log.push(msg); if (s.log.length > 60) s.log.shift(); }
function pname(s, i) { return s.players[i].name || ('席' + (i + 1)); }

function rawHas(s, seat, id) { return s.abilities && s.players[seat].chara === id; }
function abilityState(s, seat) {
  const p = s.players[seat];
  if (!s.abilities || !p.chara) return { on: false, reason: '' };
  if (p.chara === 'noa') return { on: true, reason: '' };
  if (p.chara === 'coco' && p.ab.cocoLost) return { on: false, reason: 'ドラを切ったため、この局は能力が消えています' };
  for (let o = 0; o < 4; o++) {
    if (o === seat) continue;
    if (rawHas(s, o, 'toka') && s.players[o].riichi) return { on: false, reason: CHARA.toka.name + 'のリーチ中（' + CHARA.toka.ab + '）' };
  }
  for (let o = 0; o < 4; o++) {
    if (o === seat) continue;
    if (rawHas(s, o, 'shino') && s.wall.length <= 30 && s.phase === 'play') return { on: false, reason: '残り30枚以下（' + CHARA.shino.name + '・' + CHARA.shino.ab + '）' };
  }
  for (let o = 0; o < 4; o++) {
    if (o === seat) continue;
    if (rawHas(s, o, 'sae') && s.saeTarget === seat) return { on: false, reason: 'いちばん点が高いため封じられています（' + CHARA.sae.name + '・' + CHARA.sae.ab + '）' };
  }
  return { on: true, reason: '' };
}
const active = (s, seat, id) => s.abilities && s.players[seat].chara === id && abilityState(s, seat).on;
const immune = (s, seat) => s.abilities && s.players[seat].chara === 'noa';

function visibleCounts(s, seat) {
  const v = new Array(34).fill(0);
  for (const t of s.players[seat].hand) v[t]++;
  for (let i = 0; i < 4; i++) {
    const p = s.players[i];
    for (const r of p.river) if (!r.called) v[r.t]++;
    for (const m of p.melds) for (const t of m.tiles) v[t]++;
  }
  for (let i = 0; i <= s.kanCount; i++) v[s.doraInd[i]]++;
  return v;
}

// ---- ability tile manipulation helpers (swaps only: tile totals are preserved)
function handShanten(p) { return shanten(counts(p.hand), p.melds.length); }
function swapWall(s, fromIdx, k) { // put a tile of kind k (searched in wall[1..]) at wall position fromIdx
  const idx = [];
  for (let i = 0; i < s.wall.length; i++) if (i !== fromIdx && s.wall[i] === k) idx.push(i);
  if (!idx.length) return false;
  const j = idx[randInt(s, idx.length)];
  const tmp = s.wall[fromIdx]; s.wall[fromIdx] = s.wall[j]; s.wall[j] = tmp;
  return true;
}
function effectiveKinds(p) {
  const c = counts(p.hand), base = shanten(c, p.melds.length), out = [];
  for (let k = 0; k < 34; k++) { if (c[k] >= 4) continue; c[k]++; if (shanten(c, p.melds.length) < base) out.push(k); c[k]--; }
  return out;
}
function improveHand(s, seat, n) {
  const p = s.players[seat];
  let done = 0;
  for (let it = 0; it < n; it++) {
    const c = counts(p.hand), mc = p.melds.length;
    const base = shanten(c, mc);
    if (base <= 0) break;
    // worst tile: removal keeps shanten lowest; prefer isolated honors/terminals
    let bestI = -1, bestV = -1e9;
    for (let i = 0; i < p.hand.length; i++) {
      const t = p.hand[i]; c[t]--; const sh = shanten(c, mc); c[t]++;
      const v = -sh * 100 + (isHonor(t) && c[t] === 1 ? 5 : 0) + (isTermNum(t) ? 2 : 0) + rand(s);
      if (v > bestV) { bestV = v; bestI = i; }
    }
    const out = p.hand[bestI]; c[out]--;
    const after = shanten(c, mc);
    const goodWallIdx = [];
    for (let j = 0; j < s.wall.length; j++) { const k = s.wall[j]; if (c[k] >= 4) continue; c[k]++; if (shanten(c, mc) < after && shanten(c, mc) < base) goodWallIdx.push(j); c[k]--; }
    if (!goodWallIdx.length) break;
    const j = goodWallIdx[randInt(s, goodWallIdx.length)];
    p.hand[bestI] = s.wall[j]; s.wall[j] = out; sortTiles(p.hand); done++;
  }
  return done;
}
function worsenHand(s, seat, n) {
  const p = s.players[seat]; let done = 0;
  for (let it = 0; it < n; it++) {
    const c = counts(p.hand), mc = p.melds.length, base = shanten(c, mc);
    const cand = [];
    for (let i = 0; i < p.hand.length; i++) { const t = p.hand[i]; c[t]--; if (shanten(c, mc) > base) cand.push(i); c[t]++; }
    if (!cand.length) break;
    const i = cand[randInt(s, cand.length)], out = p.hand[i];
    c[out]--;
    const badIdx = [];
    for (let j = 0; j < s.wall.length; j++) { const k = s.wall[j]; if (k === out) continue; c[k]++; if (shanten(c, mc) >= base + 1 && isTerm(k)) badIdx.push(j); c[k]--; }
    if (!badIdx.length) break;
    const j = badIdx[randInt(s, badIdx.length)];
    p.hand[i] = s.wall[j]; s.wall[j] = out; sortTiles(p.hand); done++;
  }
  return done;
}
function gatherKinds(s, seat, kinds, n) {
  const p = s.players[seat]; let done = 0;
  for (let it = 0; it < n; it++) {
    const c = counts(p.hand), mc = p.melds.length;
    // pick a tile to give away: not in kinds, removal hurts least
    let bi = -1, bv = 1e9;
    for (let i = 0; i < p.hand.length; i++) { const t = p.hand[i]; if (kinds.includes(t)) continue; c[t]--; const v = shanten(c, mc) + rand(s) * 0.5; c[t]++; if (v < bv) { bv = v; bi = i; } }
    if (bi < 0) break;
    const want = kinds.filter(k => c[k] < 4 && s.wall.includes(k));
    if (!want.length) break;
    // prefer kinds already held (pairing)
    want.sort((a, b) => c[b] - c[a]);
    const k = want[c[want[0]] > 0 && rand(s) < 0.7 ? 0 : randInt(s, want.length)];
    const j = s.wall.indexOf(k);
    const out = p.hand[bi]; p.hand[bi] = k; s.wall[j] = out; sortTiles(p.hand); done++;
  }
  return done;
}
function bigEvent(s, seat, text) { const p = s.players[seat]; pushEvent(s, { big: true, seat, chara: p.chara, text }); log(s, '【能力】' + CHARA[p.chara].name + '「' + CHARA[p.chara].ab + '」' + text); }
function smallEvent(s, seat, text) { const p = s.players[seat]; pushEvent(s, { big: false, seat, chara: p.chara, text }); }

function teruTenhou(s, seat) { const p = s.players[seat]; return s.abilities && p.chara === 'tera' && p.ab.teruMode === 'tenhou'; }
function dealTarget(s, seat, target) {
  const p = s.players[seat];
  const others = s.players.filter((q, i) => i !== seat);
  const avail = counts(p.hand.concat(s.wall, ...others.map(q => q.hand)));
  const need = counts(target);
  if (need.some((n, k) => n > avail[k])) return false;
  const extras = [];
  p.hand.forEach((t, i) => { if (need[t] > 0) need[t]--; else extras.push(i); });
  for (let k = 0; k < 34; k++) while (need[k] > 0) {
    const i = extras.pop(); const out = p.hand[i];
    const j = s.wall.indexOf(k);
    if (j >= 0) s.wall[j] = out;
    else { const q = others.find(q => q.hand.includes(k)); q.hand[q.hand.indexOf(k)] = out; sortTiles(q.hand); }
    p.hand[i] = k; need[k]--;
  }
  sortTiles(p.hand);
  return true;
}
function dealChuuren(s, seat) {
  const NEED = [3, 1, 1, 1, 1, 1, 1, 1, 3];
  for (const su of [0, 1, 2].sort(() => rand(s) - 0.5)) {
    const T = []; NEED.forEach((n, i) => { for (let r = 0; r < n; r++) T.push(su * 9 + i); });
    if (dealTarget(s, seat, T)) return true;
  }
  return false;
}
function dealTenpai(s, seat) {
  // 4面子＋単騎の聴牌形を作る（最初のツモで天和）
  const p = s.players[seat];
  for (let tries = 0; tries < 60; tries++) {
    const avail = counts(p.hand.concat(s.wall, ...s.players.filter((q, i) => i !== seat).map(q => q.hand)));
    const T = [];
    let ok = true;
    for (let m = 0; m < 4 && ok; m++) {
      if (rand(s) < 0.6) { const su = randInt(s, 3), n = randInt(s, 7), t = su * 9 + n; if (avail[t] && avail[t + 1] && avail[t + 2]) { avail[t]--; avail[t + 1]--; avail[t + 2]--; T.push(t, t + 1, t + 2); } else ok = false; }
      else { const t = randInt(s, 34); if (avail[t] >= 3) { avail[t] -= 3; T.push(t, t, t); } else ok = false; }
    }
    const w = randInt(s, 34);
    if (!ok || avail[w] < 2 || !s.wall.includes(w)) continue;
    T.push(w);
    if (dealTarget(s, seat, T) && s.wall.includes(w)) return true;
  }
  return false;
}
function abilityOnDeal(s) {
  if (!s.abilities) return;
  // sae target: top scorer excluding sae herself
  s.saeTarget = -1;
  for (let i = 0; i < 4; i++) if (s.players[i].chara === 'sae') {
    let top = -1; for (let o = 0; o < 4; o++) if (o !== i && !immune(s, o) && (top < 0 || s.scores[o] > s.scores[top])) top = o;
    s.saeTarget = top;
    if (top >= 0 && s.players[top].chara) { smallEvent(s, i, pname(s, top) + 'の能力を封じた'); }
  }
  for (let i = 0; i < 4; i++) if (active(s, i, 'awai')) {
    let any = 0;
    for (let o = 0; o < 4; o++) if (o !== i && !immune(s, o)) any += worsenHand(s, o, 2);
    if (any) bigEvent(s, i, '他家の配牌を乱した');
  }
  for (let i = 0; i < 4; i++) {
    const p = s.players[i];
    if (active(s, i, 'hikari') && s.round <= 1) { if (improveHand(s, i, 3)) bigEvent(s, i, '配牌を強化'); }
    if (active(s, i, 'tera')) {
      const k = p.ab.streak || 0; p.ab.teruMode = '';
      if (k === 7) { if (dealChuuren(s, i)) { p.ab.teruMode = 'chuuren'; bigEvent(s, i, '8連続目 ― 九蓮宝燈の構え'); } }
      else if (k >= 8) { if (!dealTenpai(s, i)) for (let t = 0; t < 6 && handShanten(p) > 0; t++) improveHand(s, i, 6); p.ab.teruMode = 'tenhou'; bigEvent(s, i, (k + 1) + '連続目 ― 天和の構え'); }
      else if (k >= 1) { improveHand(s, i, Math.min(k, 4)); bigEvent(s, i, k + '連続和了中 ― 配牌が冴える'); }
    }
    if (active(s, i, 'koharu') && rand(s) < 0.2) { p.ab.god = true; improveHand(s, i, 4); bigEvent(s, i, '神が降りた！'); }
    if (active(s, i, 'coco')) { const d = s.doraInd.slice(0, 1).map(doraOf); if (gatherKinds(s, i, d, 2)) bigEvent(s, i, 'ドラが集まった'); }
    if (active(s, i, 'yuu')) { if (gatherKinds(s, i, [31, 32, 33, seatWind(s, i)], 2)) bigEvent(s, i, '役牌が集まった'); }
  }
}

function abilityOnDraw(s, seat, rinshan) {
  if (!s.abilities) return;
  const p = s.players[seat];
  if (!rinshan && !s.wall.length) return;
  const curTile = () => rinshan ? s.rinshan[s.rinshan.length - 1] : s.wall[0];
  const setTileFromWall = (kinds) => {
    if (rinshan) {
      const idx = []; for (let i = 0; i < s.wall.length; i++) if (kinds.includes(s.wall[i])) idx.push(i);
      if (!idx.length) return false;
      const j = idx[randInt(s, idx.length)], r = s.rinshan.length - 1;
      const tmp = s.rinshan[r]; s.rinshan[r] = s.wall[j]; s.wall[j] = tmp; return true;
    }
    if (kinds.includes(s.wall[0])) return true;
    const idx = []; for (let i = 1; i < s.wall.length; i++) if (kinds.includes(s.wall[i])) idx.push(i);
    if (!idx.length) return false;
    const j = idx[randInt(s, idx.length)]; const tmp = s.wall[0]; s.wall[0] = s.wall[j]; s.wall[j] = tmp; return true;
  };
  const c = counts(p.hand), mc = p.melds.length, sh = shanten(c, mc);
  const eff = () => effectiveKinds(p);
  const useless = () => { const e = new Set(eff()); const out = []; for (let k = 0; k < 34; k++) if (!e.has(k)) out.push(k); return out; };
  // --- negative effects from others
  if (!immune(s, seat)) {
    if (s.junCurse === seat) {
      s.junCurse = -1;
      for (let o = 0; o < 4; o++) if (o !== seat && active(s, o, 'jun')) { if (setTileFromWall(useless())) smallEvent(s, o, '次の人のツモを悪くした'); }
    }
    for (let o = 0; o < 4; o++) if (o !== seat && active(s, o, 'miyako') && sh === 1 && rand(s) < 0.4) {
      const was = eff().includes(curTile());
      if (setTileFromWall(useless()) && was) smallEvent(s, o, '一向聴で足止めした');
    }
  }
  if (active(s, seat, 'hikari') && s.round === 3 && rand(s) < 0.2) setTileFromWall(useless());
  // --- positive self effects
  const agariKinds = sh === 0 ? waits(c, mc) : [];
  let boosted = false;
  const boost = (prob, preferAgari, text, big) => {
    if (boosted || rand(s) >= prob) return;
    const kinds = (preferAgari && agariKinds.length) ? agariKinds : eff();
    if (kinds.length && setTileFromWall(kinds)) { boosted = true; (big ? bigEvent : smallEvent)(s, seat, text); }
  };
  if (active(s, seat, 'tera')) {
    const k = p.ab.streak || 0;
    if (p.ab.teruMode === 'tenhou' && p.discards === 0 && !rinshan) boost(1, true, '天和', true);
    else if (p.ab.teruMode === 'chuuren' && sh === 0) boost(1, true, '九蓮宝燈', true);
    else if (k >= 1) boost(Math.min(0.12 * k, 0.75), true, '連続和了', false);
  }
  if (rinshan && active(s, seat, 'mio')) boost(0.7, true, '嶺上牌が有効牌に', true);
  if (active(s, seat, 'yoru') && sh === 0) {
    const v = visibleCounts(s, seat); let rem = 0; for (const k of agariKinds) rem += 4 - v[k];
    if (rem > 0 && rem <= 2) boost(0.35, true, '残り少ないあがり牌を引き寄せた', false);
  }
  if (active(s, seat, 'miyako') && sh === 0 && !rinshan) {
    if (s.wall.length === 1) boost(0.7, true, '海底であがり牌', true);
    else if (s.wall.length <= 4) boost(0.25, true, '海底が近い（ツモ強化）', false);
  }
  if (p.ab.god && active(s, seat, 'koharu')) boost(0.5, true, '神引きツモ', false);
  if (active(s, seat, 'sei') && p.calls >= 3) boost(0.45, true, '3回鳴いてツモ強化', false);
  if (active(s, seat, 'hikari') && s.round <= 1) boost(0.3, true, '序盤のツモ強化', false);
  if (active(s, seat, 'coco') && !boosted && rand(s) < 0.25) {
    const d = []; for (let i = 0; i <= s.kanCount; i++) d.push(doraOf(s.doraInd[i]));
    if (setTileFromWall(d)) { boosted = true; smallEvent(s, seat, 'ドラを引き寄せた'); }
  }
  if (active(s, seat, 'yuu') && !boosted && rand(s) < 0.2) {
    const want = [31, 32, 33, seatWind(s, seat)].filter(k => c[k] >= 1 && c[k] <= 2);
    if (want.length && setTileFromWall(want)) { boosted = true; smallEvent(s, seat, '役牌を引き寄せた'); }
  }
}

function abilityBonus(s, seat, ron, from) {
  const out = [];
  if (!s.abilities) return out;
  const p = s.players[seat];
  if (active(s, seat, 'sumi') && ron) {
    let top = -1; for (let o = 0; o < 4; o++) if (o !== seat && (top < 0 || s.scores[o] > s.scores[top])) top = o;
    if (from === top) out.push({ name: CHARA.sumi.ab, han: 2 });
  }
  if (active(s, seat, 'shiro')) { const n = p.river.length; if (n >= 14) out.push({ name: CHARA.shiro.ab, han: 2 }); else if (n >= 10) out.push({ name: CHARA.shiro.ab, han: 1 }); }
  if (active(s, seat, 'toyo') && ron && p.riichi && (p.ab.chased || []).includes(from)) out.push({ name: CHARA.toyo.ab, han: 2 });
  if (active(s, seat, 'koharu') && p.ab.god) out.push({ name: CHARA.koharu.ab, han: 2 });
  return out;
}

// ---------------------------------------------------------------- game core
function newPlayer(cfg) {
  return { name: cfg.name || '', nick: (cfg.nick || '').slice(0, 12), acct: cfg.acct || null, cpu: !!cfg.cpu, uid: cfg.uid || null, chara: cfg.chara || null, hand: [], melds: [], river: [], riichi: false, ab: { streak: 0 } };
}
function create(cfg) {
  const s = {
    v: 1, seed: cfg.seed | 0, rng: (cfg.seed | 0) ^ 0x5bd1e995, phase: 'play', abilities: !!cfg.abilities,
    round: 0, honba: 0, kyotaku: 0, dealer: 0, scores: [25000, 25000, 25000, 25000],
    players: cfg.players.map(newPlayer), events: [], evn: 0, log: [], ver: 0, results: [],
  };
  startRound(s);
  return s;
}
function startRound(s) {
  const wall = [];
  for (let k = 0; k < 34; k++) for (let i = 0; i < 4; i++) wall.push(k);
  for (let i = wall.length - 1; i > 0; i--) { const j = randInt(s, i + 1); const t = wall[i]; wall[i] = wall[j]; wall[j] = t; }
  s.rinshan = wall.splice(0, 4); s.doraInd = wall.splice(0, 5); s.uraInd = wall.splice(0, 5); s.deadPool = [];
  s.kanCount = 0;
  for (const p of s.players) {
    const keepStreak = p.ab.streak || 0, chased = [];
    Object.assign(p, { hand: wall.splice(0, 13), melds: [], river: [], riichi: false, riichiDecl: false, ippatsu: false, doubleRiichi: false, furitenTemp: false, furitenRiichi: false, calls: 0, discards: 0, kuikae: [], ab: { streak: keepStreak, chased } });
    sortTiles(p.hand);
  }
  s.wall = wall; // 70 tiles
  s.anyCall = false; s.junCurse = -1; s.pending = null; s.result = null; s.lastDiscard = null;
  s.phase = 'play';
  log(s, '東' + (s.round + 1) + '局 ' + s.honba + '本場 開始（親：' + pname(s, s.dealer) + '）');
  abilityOnDeal(s);
  draw(s, s.dealer, false);
}
function draw(s, seat, rinshan) {
  if (!rinshan && s.wall.length === 0) { ryukyoku(s); return; }
  abilityOnDraw(s, seat, rinshan);
  let t;
  if (rinshan) { t = s.rinshan.pop(); s.deadPool.push(s.wall.pop()); }
  else t = s.wall.shift();
  const p = s.players[seat];
  p.hand.push(t); sortTiles(p.hand);
  s.turn = seat; s.drawn = t; s.step = 'discard'; s.rinshanFlag = rinshan; s.chankanFlag = false;
  p.kuikae = [];
}

function closedKan(p) { return p.melds.every(m => m.type === 'ankan'); }
function furiten(s, seat) {
  const p = s.players[seat];
  if (p.furitenTemp || p.furitenRiichi) return true;
  const w = waits(counts(p.hand), p.melds.length);
  return p.river.some(r => w.includes(r.t));
}
function agariCtx(s, seat, winTile, tsumo, extra) {
  const p = s.players[seat];
  const closed = tsumo ? p.hand.slice() : p.hand.concat([winTile]);
  return Object.assign({
    closed, melds: p.melds, winTile, tsumo, seatWind: seatWind(s, seat), roundWind: 27,
    riichi: p.riichi, doubleRiichi: p.doubleRiichi, ippatsu: p.ippatsu,
    haitei: tsumo && s.wall.length === 0 && !s.rinshanFlag, houtei: !tsumo && s.wall.length === 0 && !extra?.chankan,
    rinshan: tsumo && s.rinshanFlag, tenhou: tsumo && (seat === s.dealer || teruTenhou(s, seat)) && !s.anyCall && p.discards === 0,
    chiihou: tsumo && seat !== s.dealer && !teruTenhou(s, seat) && !s.anyCall && p.discards === 0,
    doraInd: s.doraInd.slice(0, s.kanCount + 1), uraInd: s.uraInd.slice(0, s.kanCount + 1),
  }, extra || {});
}
function canTsumo(s, seat) {
  const p = s.players[seat];
  if (!isAgari(counts(p.hand), p.melds.length)) return false;
  return !!scoreHand(agariCtx(s, seat, s.drawn, true));
}
function canRon(s, seat, tile, chankan) {
  const p = s.players[seat];
  const c = counts(p.hand); c[tile]++;
  if (!isAgari(c, p.melds.length)) return false;
  if (furiten(s, seat)) return false;
  return !!scoreHand(agariCtx(s, seat, tile, false, { chankan: !!chankan }));
}

function kuikaeList(meld) {
  const t = meld.called; const out = [t];
  if (meld.type === 'chi') {
    const others = meld.tiles.filter((x, i) => !(x === t && i === meld.tiles.indexOf(t)));
    const lo = Math.min(...others), hi = Math.max(...others);
    if (lo === t + 1 && t % 9 <= 5) out.push(t + 3);
    if (hi === t - 1 && t % 9 >= 3) out.push(t - 3);
  }
  return out;
}

function legal(s, seat) {
  const p = s.players[seat];
  const L = { discards: [], riichi: [], tsumo: false, kans: [], ron: false, pon: false, minkan: false, chi: [], mustTsumogiri: false };
  if (s.phase !== 'play') return L;
  if (s.step === 'discard' && s.turn === seat) {
    const kinds = [...new Set(p.hand)];
    if (p.riichi) { L.discards = [s.drawn]; L.mustTsumogiri = true; }
    else L.discards = kinds.filter(k => !p.kuikae.includes(k));
    if (!L.discards.length) L.discards = kinds;
    L.tsumo = s.drawn != null && canTsumo(s, seat);
    if (closedKan(p) && !p.riichi && s.scores[seat] >= 1000 && s.wall.length >= 4 && s.drawn != null) {
      const c = counts(p.hand);
      for (const k of kinds) { c[k]--; if (shanten(c, p.melds.length) === 0) L.riichi.push(k); c[k]++; }
    }
    if (s.kanCount < 4 && s.wall.length > 0 && s.drawn != null) {
      const c = counts(p.hand);
      for (const k of kinds) {
        if (c[k] === 4) {
          if (p.riichi) {
            if (k !== s.drawn) continue;
            const c2 = c.slice(); c2[k] = 3; const w1 = waits(c2, p.melds.length).join();
            const c3 = c.slice(); c3[k] = 0; const w2 = waits(c3, p.melds.length + 1).join();
            if (w1 !== w2 || !w1) continue;
          }
          L.kans.push(k);
        } else if (!p.riichi && p.melds.some(m => m.type === 'pon' && m.tiles[0] === k)) L.kans.push(k);
      }
    }
  }
  if (s.step === 'call' && s.pending && s.pending.opts[seat] && !(seat in s.pending.resp)) Object.assign(L, s.pending.opts[seat]);
  return L;
}

function needs(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'end') return ['next'];
  if (s.step === 'discard') return [s.turn];
  if (s.step === 'call') return Object.keys(s.pending.opts).map(Number).filter(i => !(i in s.pending.resp));
  return [];
}

function computeCallOpts(s, tile, from, chankan) {
  const opts = {};
  for (let o = 0; o < 4; o++) {
    if (o === from) continue;
    const p = s.players[o];
    const op = { ron: canRon(s, o, tile, chankan), pon: false, minkan: false, chi: [] };
    if (!chankan && s.wall.length > 0 && !p.riichi) {
      const c = counts(p.hand);
      const leftOk = forb => p.hand.some(t => !forb.includes(t));
      if (c[tile] >= 2) {
        const rest = p.hand.slice(); rest.splice(rest.indexOf(tile), 1); rest.splice(rest.indexOf(tile), 1);
        if (rest.some(t => t !== tile)) op.pon = true;
      }
      if (c[tile] >= 3 && s.kanCount < 4) op.minkan = true;
      if (o === (from + 1) % 4 && tile < 27) {
        const n = tile % 9;
        const combos = [];
        if (n >= 2) combos.push([tile - 2, tile - 1]);
        if (n >= 1 && n <= 7) combos.push([tile - 1, tile + 1]);
        if (n <= 6) combos.push([tile + 1, tile + 2]);
        for (const cb of combos) {
          if (!(c[cb[0]] && c[cb[1]])) continue;
          const rest = p.hand.slice(); rest.splice(rest.indexOf(cb[0]), 1); rest.splice(rest.indexOf(cb[1]), 1);
          const forb = kuikaeList({ type: 'chi', called: tile, tiles: [tile, cb[0], cb[1]] });
          if (rest.some(t => !forb.includes(t))) op.chi.push(cb);
        }
      }
      void leftOk;
    }
    if (op.ron || op.pon || op.minkan || op.chi.length) opts[o] = op;
  }
  return opts;
}

function doDiscard(s, seat, tile, riichi, tg) {
  const p = s.players[seat];
  const L = legal(s, seat);
  if (riichi) { if (!L.riichi.includes(tile)) throw new Error('リーチできない打牌'); }
  else if (!L.discards.includes(tile)) throw new Error('切れない牌');
  p.hand.splice(p.hand.indexOf(tile), 1);
  const isTg = !!tg && tile === s.drawn;
  p.river.push({ t: tile, rc: !!riichi, tg: isTg });
  if (p.riichi) p.ippatsu = false;
  p.furitenTemp = false;
  if (riichi) {
    p.riichiDecl = true;
    p.doubleRiichi = p.discards === 0 && !s.anyCall;
    const chased = []; for (let o = 0; o < 4; o++) if (o !== seat && s.players[o].riichi) chased.push(o);
    p.ab.chased = chased;
  }
  p.discards++;
  p.kuikae = [];
  s.drawn = null; s.rinshanFlag = false;
  s.lastDiscard = { seat, tile, n: (s.lastDiscard ? s.lastDiscard.n : 0) + 1 };
  if (s.abilities && p.chara === 'coco' && !p.ab.cocoLost) {
    const d = []; for (let i = 0; i <= s.kanCount; i++) d.push(doraOf(s.doraInd[i]));
    if (d.includes(tile)) { p.ab.cocoLost = true; smallEvent(s, seat, 'ドラを切って能力が消えた'); }
  }
  if (riichi) log(s, pname(s, seat) + ' がリーチ（' + tileName(tile) + '）');
  const opts = computeCallOpts(s, tile, seat, false);
  if (Object.keys(opts).length) { s.step = 'call'; s.pending = { kind: 'discard', tile, from: seat, opts, resp: {} }; }
  else finishDiscard(s);
}
function finishDiscard(s) {
  const seat = s.lastDiscard.seat, p = s.players[seat];
  s.pending = null;
  if (p.riichiDecl) {
    p.riichiDecl = false; p.riichi = true; p.ippatsu = true;
    s.scores[seat] -= 1000; s.kyotaku++;
    if (s.abilities && p.chara === 'toka') smallEvent(s, seat, 'リーチで他の人の能力を封じた');
    if (s.abilities && p.chara === 'toyo' && p.ab.chased.length) smallEvent(s, seat, '追っかけリーチ');
  }
  if (s.wall.length === 0) { ryukyoku(s); return; }
  draw(s, (seat + 1) % 4, false);
}

function clearIppatsu(s) { for (const p of s.players) p.ippatsu = false; s.anyCall = true; }

function doKanOwn(s, seat, tile) {
  const L = legal(s, seat);
  if (!L.kans.includes(tile)) throw new Error('カンできない');
  const p = s.players[seat];
  const c = counts(p.hand);
  if (c[tile] === 4) {
    for (let i = 0; i < 4; i++) p.hand.splice(p.hand.indexOf(tile), 1);
    p.melds.push({ type: 'ankan', tiles: [tile, tile, tile, tile], from: seat, called: tile });
    s.kanCount++; clearIppatsu(s);
    log(s, pname(s, seat) + ' が暗槓（' + tileName(tile) + '）');
    s.drawn = null;
    draw(s, seat, true);
    return;
  }
  // kakan: chankan check
  p.hand.splice(p.hand.indexOf(tile), 1);
  s.drawn = null;
  s.kakanTile = { seat, tile };
  const opts = computeCallOpts(s, tile, seat, true);
  p.hand.push(tile); sortTiles(p.hand); // tile stays in hand until kan completes
  if (Object.keys(opts).length) { s.step = 'call'; s.pending = { kind: 'chankan', tile, from: seat, opts, resp: {} }; }
  else completeKakan(s);
}
function completeKakan(s) {
  const { seat, tile } = s.kakanTile; const p = s.players[seat];
  p.hand.splice(p.hand.indexOf(tile), 1);
  const m = p.melds.find(m => m.type === 'pon' && m.tiles[0] === tile);
  m.type = 'kakan'; m.tiles.push(tile);
  s.kanCount++; clearIppatsu(s); s.pending = null; s.kakanTile = null;
  log(s, pname(s, seat) + ' が加槓（' + tileName(tile) + '）');
  draw(s, seat, true);
}

function resolveCalls(s) {
  const pd = s.pending; const order = [1, 2, 3].map(d => (pd.from + d) % 4);
  // passes on ron -> furiten
  for (const o of order) {
    const op = pd.opts[o]; if (!op || !op.ron) continue;
    if (pd.resp[o].t !== 'ron') { const p = s.players[o]; p.furitenTemp = true; if (p.riichi) p.furitenRiichi = true; }
  }
  const ron = order.find(o => pd.resp[o] && pd.resp[o].t === 'ron');
  if (ron !== undefined) { agari(s, ron, false, pd.from, pd.tile, pd.kind === 'chankan'); return; }
  if (pd.kind === 'chankan') { completeKakan(s); return; }
  const pk = order.find(o => pd.resp[o] && (pd.resp[o].t === 'pon' || pd.resp[o].t === 'kan'));
  const ch = order.find(o => pd.resp[o] && pd.resp[o].t === 'chi');
  const who = pk !== undefined ? pk : ch;
  if (who === undefined) { finishDiscard(s); return; }
  // the discard stands; apply riichi deposit first if the discarder declared
  const discarder = s.players[pd.from];
  if (discarder.riichiDecl) { discarder.riichiDecl = false; discarder.riichi = true; discarder.ippatsu = false; s.scores[pd.from] -= 1000; s.kyotaku++; }
  const r = pd.resp[who]; const p = s.players[who]; const tile = pd.tile;
  discarder.river[discarder.river.length - 1].called = true;
  clearIppatsu(s); p.calls++;
  s.pending = null;
  if (r.t === 'pon') {
    p.hand.splice(p.hand.indexOf(tile), 1); p.hand.splice(p.hand.indexOf(tile), 1);
    const m = { type: 'pon', tiles: [tile, tile, tile], from: pd.from, called: tile }; p.melds.push(m);
    p.kuikae = kuikaeList(m); s.turn = who; s.drawn = null; s.step = 'discard';
    log(s, pname(s, who) + ' がポン（' + tileName(tile) + '）');
  } else if (r.t === 'kan') {
    for (let i = 0; i < 3; i++) p.hand.splice(p.hand.indexOf(tile), 1);
    p.melds.push({ type: 'minkan', tiles: [tile, tile, tile, tile], from: pd.from, called: tile });
    s.kanCount++; log(s, pname(s, who) + ' が大明槓（' + tileName(tile) + '）');
    draw(s, who, true);
  } else {
    const use = r.use;
    p.hand.splice(p.hand.indexOf(use[0]), 1); p.hand.splice(p.hand.indexOf(use[1]), 1);
    const m = { type: 'chi', tiles: sortTiles([tile, use[0], use[1]]), from: pd.from, called: tile }; p.melds.push(m);
    p.kuikae = kuikaeList(m); s.turn = who; s.drawn = null; s.step = 'discard';
    log(s, pname(s, who) + ' がチー（' + tileName(tile) + '）');
  }
  if (s.abilities && active(s, who, 'jun')) { s.junCurse = (who + 1) % 4; smallEvent(s, who, '鳴いて次の人のツモを妨害'); }
}

function applyPay(s, from, to, amount) {
  // returns actually paid (花丸 キラ: never below 0)
  let pay = amount;
  if (s.abilities && active(s, from, 'kira') && s.scores[from] - pay < 0) {
    pay = Math.max(0, s.scores[from]);
    if (pay < amount) smallEvent(s, from, '0点で踏みとどまった');
  }
  s.scores[from] -= pay; s.scores[to] += pay;
  return pay;
}

function agari(s, seat, tsumo, from, tile, chankan) {
  const p = s.players[seat];
  const bonus = abilityBonus(s, seat, !tsumo, from);
  const ctx = agariCtx(s, seat, tsumo ? s.drawn : tile, tsumo, { chankan: !!chankan, bonus });
  const sc = scoreHand(ctx);
  if (!sc) throw new Error('役がありません');
  const dealer = seat === s.dealer;
  const pay = payments(sc.han, sc.fu, sc.yakuman, dealer, tsumo);
  const before = s.scores.slice();
  if (tsumo) {
    for (let o = 0; o < 4; o++) if (o !== seat) {
      const a = dealer ? pay.all : (o === s.dealer ? pay.dealerPay : pay.otherPay);
      applyPay(s, o, seat, a + s.honba * 100);
    }
  } else applyPay(s, from, seat, pay.ron + s.honba * 300);
  s.scores[seat] += s.kyotaku * 1000; s.kyotaku = 0;
  const bonusUsed = sc.yaku.filter(y => y.bonus);
  if (bonusUsed.length) for (const b of bonusUsed) bigEvent(s, seat, b.name + ' +' + b.han + '翻');
  for (let o = 0; o < 4; o++) s.players[o].ab.streak = (o === seat) ? (s.players[o].ab.streak || 0) + 1 : 0;
  s.result = {
    type: tsumo ? 'tsumo' : 'ron', seat, from: tsumo ? -1 : from, tile: ctx.winTile, hand: p.hand.slice(), melds: clone(p.melds),
    yaku: sc.yaku, han: sc.han, fu: sc.fu, yakuman: sc.yakuman, limit: pay.limit, points: pay.total,
    delta: s.scores.map((v, i) => v - before[i]), ura: ctx.riichi ? ctx.uraInd : [], dora: ctx.doraInd,
  };
  log(s, pname(s, seat) + (tsumo ? ' ツモ ' : ' ロン ') + (sc.yakuman ? pay.limit : sc.han + '翻' + sc.fu + '符') + ' ' + pay.total + '点');
  endRound(s, dealer, false);
}
function ryukyoku(s) {
  const tenpai = s.players.map(p => shanten(counts(p.hand), p.melds.length) === 0);
  const n = tenpai.filter(Boolean).length;
  const before = s.scores.slice();
  if (n > 0 && n < 4) {
    const get = 3000 / n, give = 3000 / (4 - n);
    // pay from each noten to pool, distribute
    const pool = [];
    for (let o = 0; o < 4; o++) if (!tenpai[o]) {
      let paid = give;
      if (s.abilities && active(s, o, 'kira') && s.scores[o] - give < 0) { paid = Math.max(0, s.scores[o]); smallEvent(s, o, '0点で踏みとどまった'); }
      s.scores[o] -= paid; pool.push(paid);
    }
    const total = pool.reduce((a, b) => a + b, 0);
    for (let o = 0; o < 4; o++) if (tenpai[o]) s.scores[o] += Math.round(total / n);
    void get;
  }
  for (const p of s.players) p.ab.streak = 0;
  s.result = { type: 'ryukyoku', tenpai, hands: s.players.map(p => p.hand.slice()), delta: s.scores.map((v, i) => v - before[i]) };
  log(s, '流局（テンパイ：' + (n ? s.players.map((p, i) => tenpai[i] ? pname(s, i) : null).filter(Boolean).join('・') : 'なし') + '）');
  endRound(s, tenpai[s.dealer], true);
}
function endRound(s, renchan, draw) {
  s.phase = 'end'; s.step = 'end'; s.pending = null;
  s.result.renchan = renchan; s.result.draw = draw;
  s.result.round = s.round; s.result.honba = s.honba;
  let over = false;
  if (s.scores.some(v => v < 0)) over = true;
  else if (s.round === 3) {
    if (!renchan) over = true;
    else {
      const d = s.dealer, top = s.scores.every((v, i) => i === d || s.scores[d] >= v);
      if (top && s.scores[d] >= 30000) { over = true; s.result.agariYame = true; }
    }
  }
  s.result.over = over;
  s.results.push({ round: s.round, honba: s.honba, type: s.result.type, seat: s.result.seat, delta: s.result.delta });
  if (s.results.length > 20) s.results.shift();
}
function nextRound(s) {
  const r = s.result;
  if (r.over) {
    // final: kyotaku to top
    const rank = [0, 1, 2, 3].sort((a, b) => s.scores[b] - s.scores[a] || a - b);
    s.scores[rank[0]] += s.kyotaku * 1000; s.kyotaku = 0;
    s.phase = 'over'; s.step = 'over'; s.final = { rank };
    log(s, '対局終了');
    return;
  }
  if (r.renchan) s.honba++;
  else { s.round++; s.dealer = s.round % 4; s.honba = r.draw ? s.honba + 1 : 0; }
  startRound(s);
}

// ---- public reducer
function act(state, a) {
  const s = clone(state);
  if (s.phase === 'over') throw new Error('対局は終了しています');
  if (a.t === 'next') { if (s.phase !== 'end') throw new Error('まだ局の途中です'); nextRound(s); s.ver++; return s; }
  if (s.phase !== 'play') throw new Error('局が終わっています');
  const seat = a.seat;
  if (s.step === 'discard') {
    if (seat !== s.turn) throw new Error('手番ではありません');
    if (a.t === 'discard') doDiscard(s, seat, a.tile, !!a.riichi, a.tg);
    else if (a.t === 'tsumo') { if (!legal(s, seat).tsumo) throw new Error('ツモできません'); agari(s, seat, true, -1, s.drawn, false); }
    else if (a.t === 'kan') doKanOwn(s, seat, a.tile);
    else throw new Error('不正な操作');
  } else if (s.step === 'call') {
    const op = s.pending.opts[seat];
    if (!op || seat in s.pending.resp) throw new Error('応答できません');
    if (a.t === 'ron' && !op.ron) throw new Error('ロンできません');
    if (a.t === 'pon' && !op.pon) throw new Error('ポンできません');
    if (a.t === 'kan' && !op.minkan) throw new Error('カンできません');
    if (a.t === 'chi' && !(a.use && op.chi.some(c => c[0] === a.use[0] && c[1] === a.use[1]))) throw new Error('チーできません');
    if (!['ron', 'pon', 'kan', 'chi', 'pass'].includes(a.t)) throw new Error('不正な操作');
    s.pending.resp[seat] = { t: a.t, use: a.use };
    // early resolve: if someone rons, lower priority answers don't matter but we wait for all ron-capable seats
    const left = Object.keys(s.pending.opts).map(Number).filter(i => !(i in s.pending.resp));
    const rest = left.filter(i => s.pending.opts[i].ron);
    if (!left.length || (a.t === 'ron' && !rest.length && false)) resolveCalls(s);
  }
  s.ver++;
  return s;
}

// ---------------------------------------------------------------- evaluation (CPU / assist / quiz)
function unseen(s, seat) { const v = visibleCounts(s, seat); return v.map(x => Math.max(0, 4 - x)); }
function evalHand(hand, meldCount, un) {
  // hand: 3n+2 tiles. returns candidates per unique kind
  const c = counts(hand); const out = [];
  for (const d of [...new Set(hand)]) {
    c[d]--;
    const sh = shanten(c, meldCount);
    let uk = 0, kinds = [];
    for (let k = 0; k < 34; k++) {
      if (c[k] >= 4 || !un[k]) continue;
      c[k]++; if (shanten(c, meldCount) < sh) { uk += un[k]; kinds.push(k); } c[k]--;
    }
    c[d]++;
    out.push({ tile: d, shanten: sh, ukeire: uk, kinds });
  }
  return out;
}
function safety(s, seat, tile) {
  // 0 dangerous .. 3 genbutsu, against riichi players
  let best = 3, any = false;
  for (let o = 0; o < 4; o++) {
    if (o === seat || !s.players[o].riichi) continue;
    any = true;
    const q = s.players[o];
    let v = 0;
    const idx = q.river.findIndex(r => r.rc);
    const after = [];
    for (let i = 0; i < 4; i++) { if (i === o) continue; } // (simplified)
    if (q.river.some(r => r.t === tile)) v = 3;
    else if (isHonor(tile)) { const vis = visibleCounts(s, seat)[tile]; v = vis >= 3 ? 3 : vis === 2 ? 2 : 1; }
    else {
      const n = tile % 9, base = tile - n;
      const suji = [];
      if (n >= 3) suji.push(base + n - 3);
      if (n <= 5) suji.push(base + n + 3);
      if (suji.length && suji.every(x => q.river.some(r => r.t === x))) v = 2;
      else if (suji.some(x => q.river.some(r => r.t === x)) || isTermNum(tile)) v = 1;
    }
    void idx; void after;
    best = Math.min(best, v);
  }
  return any ? best : -1;
}
function evalDiscards(s, seat) {
  const p = s.players[seat];
  const un = unseen(s, seat);
  const L = legal(s, seat);
  const cands = evalHand(p.hand, p.melds.length, un).filter(c => L.discards.includes(c.tile));
  const doras = []; for (let i = 0; i <= s.kanCount; i++) doras.push(doraOf(s.doraInd[i]));
  const c = counts(p.hand);
  for (const cd of cands) {
    cd.safe = safety(s, seat, cd.tile);
    let v = -cd.shanten * 10000 + cd.ukeire * 10;
    if (doras.includes(cd.tile)) v -= 15;
    if (isHonor(cd.tile)) { const y = cd.tile >= 31 || cd.tile === seatWind(s, seat) || cd.tile === 27; v += (c[cd.tile] === 1 ? (y ? 3 : 6) : 0); }
    else if (isTermNum(cd.tile)) v += 2;
    cd.score = v;
    cd.dora = doras.includes(cd.tile);
  }
  cands.sort((a, b) => b.score - a.score);
  const minSh = Math.min(...cands.map(c => c.shanten));
  const threat = cands.length && cands[0].safe >= 0;
  let best = cands[0];
  let defend = false;
  if (threat) {
    const cur = minSh;
    if (cur >= 1) {
      defend = true;
      const sorted = cands.slice().sort((a, b) => (b.safe - a.safe) || (b.score - a.score));
      best = sorted[0];
    }
  }
  return { cands, best, defend, minShanten: minSh };
}
function reasonText(cd, ev) {
  const sh = cd.shanten === 0 ? 'テンパイ' : cd.shanten === -1 ? 'あがり' : cd.shanten + '向聴';
  let t = '切ると' + sh;
  if (cd.shanten === 0) t += '・待ち ' + cd.kinds.map(tileName).join(' ') + '（残り' + cd.ukeire + '枚）';
  else t += '・受け入れ ' + cd.kinds.length + '種' + cd.ukeire + '枚';
  if (cd.shanten > ev.minShanten) t += '。向聴数が戻ります';
  if (cd.dora) t += '。ドラなので手放すのは惜しい';
  if (cd.safe === 3) t += '。リーチ者の現物（安全）';
  else if (cd.safe === 2) t += '。比較的安全（スジ・字牌）';
  else if (cd.safe === 0) t += '。リーチ者に危険';
  if (ev.best && cd.tile === ev.best.tile) t = '★最善：' + t + (ev.defend ? '（守備を優先）' : '');
  return t;
}
function yakuhaiFor(s, seat, k) { return k >= 31 || k === seatWind(s, seat) || k === 27; }
function callAdvice(s, seat) {
  // returns {act, text, use?}
  const L = legal(s, seat); const pd = s.pending; if (!pd) return null;
  const p = s.players[seat], tile = pd.tile;
  if (L.ron) return { act: 'ron', text: 'ロンできます！ あがりましょう' };
  const threat = s.players.some((q, i) => i !== seat && q.riichi);
  const cur = shanten(counts(p.hand), p.melds.length);
  const un = unseen(s, seat);
  const after = (rest, meldN) => { const ev = evalHand(rest, meldN, un); return Math.min(...ev.map(e => e.shanten)); };
  const hasYakuhaiMeld = p.melds.some(m => m.type !== 'chi' && yakuhaiFor(s, seat, m.tiles[0]));
  const handAll = p.hand.concat(meldTiles(p));
  if (L.pon) {
    const rest = p.hand.slice(); rest.splice(rest.indexOf(tile), 1); rest.splice(rest.indexOf(tile), 1);
    const sh = after(rest, p.melds.length + 1);
    if (yakuhaiFor(s, seat, tile) && !threat && sh <= cur) return { act: 'pon', text: 'ポン推奨：' + tileName(tile) + 'は役牌なので1翻が確定。' + (cur) + '→' + sh + '向聴' };
    const tanyao = isSimple(tile) && handAll.every(isSimple) && rest.every(isSimple);
    if ((hasYakuhaiMeld || tanyao) && !threat && sh < cur) return { act: 'pon', text: 'ポン推奨：' + (hasYakuhaiMeld ? '役牌があるので' : '断幺九で') + '役があり、' + cur + '→' + sh + '向聴に進みます' };
  }
  for (const use of L.chi || []) {
    const rest = p.hand.slice(); rest.splice(rest.indexOf(use[0]), 1); rest.splice(rest.indexOf(use[1]), 1);
    const sh = after(rest, p.melds.length + 1);
    const tanyao = isSimple(tile) && use.every(isSimple) && handAll.every(isSimple);
    if ((hasYakuhaiMeld || tanyao) && !threat && sh < cur) return { act: 'chi', use, text: 'チー推奨：' + (hasYakuhaiMeld ? '役牌があるので' : '断幺九で') + '役があり、' + cur + '→' + sh + '向聴に進みます' };
  }
  let why = '見送り推奨：';
  if (threat) why += 'リーチ者がいるので、鳴かずに守りましょう';
  else if (!hasYakuhaiMeld && !handAll.every(isSimple)) why += '鳴くと役がなくなりやすい（門前ならリーチで役が作れます）';
  else why += '鳴いても手が進みません';
  return { act: 'pass', text: why };
}
function nextOwnDraw(s, seat) {
  // 鳴き・カンがなければ、自分が次にツモる牌
  if (s.phase !== 'play') return null;
  let next;
  if (s.step === 'call' && s.pending) next = (s.pending.from + 1) % 4;
  else next = (s.turn + 1) % 4;
  const off = (seat - next + 4) % 4;
  if (off >= s.wall.length) return null;
  return { tile: s.wall[off], ahead: off };
}
function cpuAction(s, seat) {
  if (s.phase === 'end') return { t: 'next' };
  const p = s.players[seat]; const L = legal(s, seat);
  if (s.step === 'discard') {
    if (L.tsumo) return { t: 'tsumo', seat };
    if (p.riichi) {
      if (L.kans.length) return { t: 'kan', seat, tile: L.kans[0] };
      return { t: 'discard', seat, tile: s.drawn, tg: true };
    }
    const ev = evalDiscards(s, seat);
    // ankan if it doesn't hurt
    for (const k of L.kans) {
      const c = counts(p.hand); const isAn = c[k] === 4;
      if (isAn && !ev.defend) { const c2 = c.slice(); c2[k] = 0; const before = Math.min(...ev.cands.map(x => x.shanten)); if (shanten(c2, p.melds.length + 1) <= before) return { t: 'kan', seat, tile: k }; }
    }
    if (L.riichi.length && !ev.defend) {
      const un = unseen(s, seat);
      let bestR = null;
      for (const k of L.riichi) {
        const c = counts(p.hand); c[k]--; const w = waits(c, p.melds.length); const rem = w.reduce((a, x) => a + un[x], 0);
        if (!bestR || rem > bestR.rem) bestR = { k, rem };
      }
      if (bestR && bestR.rem > 0) return { t: 'discard', seat, tile: bestR.k, riichi: true };
    }
    return { t: 'discard', seat, tile: ev.best.tile, tg: ev.best.tile === s.drawn };
  }
  if (s.step === 'call') {
    const adv = callAdvice(s, seat);
    if (adv.act === 'ron') return { t: 'ron', seat };
    if (adv.act === 'pon') return { t: 'pon', seat };
    if (adv.act === 'chi') return { t: 'chi', seat, use: adv.use };
    return { t: 'pass', seat };
  }
  return null;
}

// ---- tile conservation check
function tileCensus(s) {
  const c = new Array(34).fill(0);
  const add = a => { for (const t of a) c[t]++; };
  add(s.wall); add(s.rinshan); add(s.doraInd); add(s.uraInd); add(s.deadPool);
  for (const p of s.players) { add(p.hand); for (const m of p.melds) { const mt = m.tiles.slice(); add(mt); } for (const r of p.river) if (!r.called) c[r.t]++; }
  // called tiles live in melds (meld includes the called tile)
  return c;
}
function checkTiles(s) { const c = tileCensus(s); return c.every(x => x === 4); }

const MJ = {
  tileName, tileShort, parseTiles, counts, shanten, shantenNormal, waits, isAgari, decompose, scoreHand, payments, doraOf,
  isHonor, isTerm, isSimple, CHARAS, CHARA, create, act, legal, needs, cpuAction, evalDiscards, evalHand, reasonText, callAdvice,
  abilityState, seatWind, nextOwnDraw, checkTiles, tileCensus, unseen, rand, hashStr, clone, furiten, KANJI_NUM, HONOR, improveHand,
};
if (typeof module !== 'undefined' && module.exports) module.exports = MJ; else root.MJ = MJ;
})(typeof window !== 'undefined' ? window : globalThis);
