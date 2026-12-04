/* 麻雀手帖 app: 設定・タブ・ロビー・対局画面・演出・ルーム */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { const v = localStorage.getItem('mjt.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mjt.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
};
let prm = false; try { prm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* */ }
const settings = { level: store.get('level', 'basic'), theme: store.get('theme', 'auto'), reduce: store.get('reduce', prm), assist: store.get('assist', true), view: store.get('view', 'dual') };

// ------------------------------------------------ settings
function applySettings() {
  document.body.classList.toggle('pro', settings.level === 'pro');
  let dark = settings.theme === 'dark';
  if (settings.theme === 'auto') { try { dark = matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { /* */ } }
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.body.classList.toggle('reduce', !!settings.reduce);
  $$('[data-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === settings.level)));
  $('#themeBtn').textContent = dark ? '☀ ライト' : '☾ ダーク';
  $('#motionBtn').setAttribute('aria-pressed', String(!!settings.reduce));
}
function setSetting(k, v) { settings[k] = v; store.set(k, v); applySettings(); }

// ------------------------------------------------ tabs
const TABS = [['basics', 'あがり方'], ['yaku', '役'], ['score', '点数'], ['quiz', '何切る'], ['play', '対局']];
function showTab(id) {
  if (!TABS.some(t => t[0] === id)) id = 'basics';
  $$('nav.tabs button').forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $$('section.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));
  if (id === 'quiz' && !$('#p-quiz').innerHTML) Content.renderQuiz();
  if (location.hash !== '#' + id) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* */ } }
}
function initTabs() {
  const nav = $('nav.tabs');
  nav.innerHTML = TABS.map(t => `<button role="tab" data-tab="${t[0]}" aria-controls="p-${t[0]}" id="t-${t[0]}">${t[1]}</button>`).join('');
  nav.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
  nav.addEventListener('keydown', e => {
    const i = TABS.findIndex(t => t[0] === document.activeElement.dataset.tab); if (i < 0) return;
    let j = i; if (e.key === 'ArrowRight') j = (i + 1) % TABS.length; else if (e.key === 'ArrowLeft') j = (i + TABS.length - 1) % TABS.length; else return;
    showTab(TABS[j][0]); $('#t-' + TABS[j][0]).focus();
  });
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));
  showTab(location.hash.slice(1) || 'basics');
}

// ------------------------------------------------ helpers
function lumi(hex) { const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function badgeFg(bg) { const L = lumi(bg); return (1.05 / (L + 0.05)) >= ((L + 0.05) / (lumi('#1b1214') + 0.05)) ? '#ffffff' : '#1b1214'; }
function badge(name, color) { const ch = (name || '？').replace(/\s/g, '')[0]; color = color || '#8a5566'; const fg = badgeFg(color); return `<span class="badge" style="background:${color};color:${fg};${fg !== '#ffffff' ? 'text-shadow:none' : ''}" aria-hidden="true">${esc(ch)}</span>`; }
const CPU_COLORS = ['#a8133b', '#2e5d9f', '#2e7d4f', '#8a5a00'];
const TAGS = {
  mio: ['ツモ強化', 'カン'], noa: ['アシスト', '防御'], hikari: ['配牌強化', 'ツモ強化'], yoru: ['ツモ強化'], miyako: ['妨害', 'ツモ強化'],
  toka: ['封印'], jun: ['妨害', '鳴き'], ai: ['情報'], tera: ['打点UP'], sumi: ['打点UP'], awai: ['妨害'], coco: ['配牌強化', 'ドラ'],
  yuu: ['配牌強化', '役牌'], shino: ['封印'], satori: ['情報'], koharu: ['配牌強化', '打点UP'], shiro: ['打点UP'], toyo: ['打点UP', 'リーチ'],
  sae: ['封印'], kira: ['防御'], sei: ['鳴き', 'ツモ強化'],
};
const EASY = ['noa', 'hikari', 'koharu', 'kira', 'yuu'];
const FILTERS = ['すべて', '初心者向け', '打点UP', 'ツモ強化', '配牌強化', '妨害', '封印', '情報', '防御', '鳴き'];
let charaFilter = 'すべて';
const OMAKASE = { id: '', name: 'おまかせ', school: 'ランダム', ab: 'おまかせ', desc: '対局のたびに、空いているキャラから自動で選びます。', color: '#7a6a70' };
function charaInfo(id) { return id ? MJ.CHARA[id] : OMAKASE; }
function tagChips(id) { return (id ? (EASY.includes(id) ? ['初心者向け'] : []).concat(TAGS[id] || []) : ['ランダム']).map(t => `<span class="tag${t === '初心者向け' ? ' easy' : ''}">${esc(t)}</span>`).join(''); }
function charaCards(sel, taken) {
  const list = [OMAKASE].concat(MJ.CHARAS).filter(c => charaFilter === 'すべて' || !c.id || (charaFilter === '初心者向け' ? EASY.includes(c.id) : (TAGS[c.id] || []).includes(charaFilter)));
  return list.map(c => `<button class="chara" data-chara="${c.id}" aria-pressed="${sel === c.id}" ${taken && taken.includes(c.id) && c.id ? 'disabled' : ''}>
    <span class="chk" aria-hidden="true">✓ 選択中</span>
    <span class="chead">${badge(c.name, c.color)}<span><b class="cname">${esc(c.name)}</b><small>${esc(c.school)}</small></span></span>
    <span class="cab">「${esc(c.ab)}」</span><span class="cdesc">${esc(c.desc)}</span><span class="tags">${tagChips(c.id)}</span></button>`).join('');
}
function pickBar() { const c = charaInfo(localPick); return `選択中：${badge(c.name, c.color)} <b>${esc(c.name)}</b> <span class="pab">「${esc(c.ab)}」</span>`; }
function pickSummary() {
  const c = charaInfo(localPick);
  return `${badge(c.name, c.color).replace('class="badge"', 'class="badge big"')}<div><div class="muted" style="font-size:13px">${esc(c.school)}</div><div class="pname">${esc(c.name)}</div><div class="pab">「${esc(c.ab)}」</div><div style="font-size:14px">${esc(c.desc)}</div><div class="tags">${tagChips(c.id)}</div></div>`;
}

// ------------------------------------------------ lobby
let localPick = store.get('chara', '');
function myNick() { return String(store.get('nick', '') || '').trim().slice(0, 12); }
function renderLobby() {
  const ab = store.get('abOn', true);
  $('#p-play').innerHTML = `<h2>対局</h2>
  <div class="card nickcard"><label for="nickIn"><b>対局ネーム</b></label>
    <div class="row"><input type="text" id="nickIn" maxlength="12" placeholder="例：まろん" value="${esc(myNick())}" autocomplete="nickname"><span class="muted" style="font-size:13px">12文字まで。対局中の名前欄と手牌の上に出ます（ひとり練習・ルーム共通）。</span></div></div>
  <div class="card setup"><h3>ひとり練習</h3>
    <p class="muted" style="margin-top:0">CPU 3人と東風戦で対局します（ネットワークは使いません）。</p>
    <div class="step"><span class="num">1</span><div><b>能力を使う？</b>
      <div class="seg" role="group" aria-label="能力" style="margin-top:4px"><button data-ab="1" aria-pressed="${ab}">能力あり（超能力麻雀）</button><button data-ab="0" aria-pressed="${!ab}">能力なし（ふつうの麻雀）</button></div></div></div>
    <div class="step ${ab ? '' : 'off'}" id="stepChara"><span class="num">2</span><div style="flex:1;min-width:0"><b>あなたのキャラ</b>
      <div class="picked" id="picked">${pickSummary()}</div>
      <p class="muted" style="font-size:13px;margin:4px 0 0">${ab ? '下の一覧から選んで変えられます。CPUには別のキャラが入ります。' : '能力なしでは、キャラは使いません。'}</p></div></div>
    <div class="step"><span class="num">3</span><div><button class="btn big" id="startLocal">対局をはじめる</button>
      <p class="muted lv-basic" style="font-size:13px;margin:4px 0 0">🔰アシストをオンにすると、切る牌のおすすめ（★）と理由が出ます。</p></div></div>
  </div>
  <div class="card ${ab ? '' : 'dim'}" id="pickCard"><h3>キャラを選ぶ</h3>
    <p class="muted" style="margin-top:0">能力は対局中だけ働きます。迷ったら「初心者向け」から選ぶのがおすすめです。</p>
    <div class="row filters" role="group" aria-label="能力の種類で絞り込み">${FILTERS.map(f => `<button data-filter="${f}" aria-pressed="${charaFilter === f}">${f}</button>`).join('')}</div>
    <div class="charas" id="charaPick">${charaCards(localPick)}</div>
    <div class="pickbar" ${ab ? '' : 'hidden'}><span id="pickbarTxt">${pickBar()}</span><button class="btn" id="startLocal2">このキャラではじめる</button></div></div>
  <div class="card"><h3>ルームマッチ</h3><div id="roomBox"><p class="muted">接続を確認しています…</p></div></div>`;
  $('#charaPick').addEventListener('click', e => {
    const b = e.target.closest('[data-chara]'); if (!b) return;
    localPick = b.dataset.chara; store.set('chara', localPick);
    $$('#charaPick .chara').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.chara === localPick)));
    $('#picked').innerHTML = pickSummary(); $('#pickbarTxt').innerHTML = pickBar();
    const pk = $('#picked'); pk.classList.remove('flash2'); void pk.offsetWidth; pk.classList.add('flash2');
    if (Net.code) Net.setChara(localPick);
  });
  $$('#pickCard [data-filter]').forEach(b => b.onclick = () => { charaFilter = b.dataset.filter; $$('#pickCard [data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === charaFilter))); $('#charaPick').innerHTML = charaCards(localPick); });
  $$('[data-ab]').forEach(b => b.onclick = () => { store.set('abOn', b.dataset.ab === '1'); const y = scrollY; renderLobby(); scrollTo(0, y); });
  $('#nickIn').addEventListener('input', e => { store.set('nick', e.target.value.trim().slice(0, 12)); clearTimeout(G.nickT); G.nickT = setTimeout(() => { if (Net.code) Net.setNick(myNick()); }, 600); });
  $('#startLocal').onclick = () => startLocal();
  $('#startLocal2').onclick = () => startLocal();
  renderRoomBox();
}

// ------------------------------------------------ game state controller
const G = { s: null, me: 0, mode: 'local', lastEv: 0, hover: -1, sel: -1, riichi: false, timer: 0, fx: [], fxBusy: false, cfg: null, clicked: null, evCache: null, lastRiichiCount: 0, names: {}, waitSince: 0, resultShownVer: -1 };
let gl = false;
function startLocal() {
  const abilities = store.get('abOn', true);
  const ids = MJ.CHARAS.map(c => c.id);
  const seed = (Date.now() ^ (Math.random() * 1e9)) | 0;
  const st = { rng: seed };
  let mine = abilities ? (localPick || ids[MJ.rand(st) * ids.length | 0]) : null;
  const pool = ids.filter(i => i !== mine);
  const me = MJ.rand(st) * 4 | 0;
  const players = [];
  let cpuN = 0;
  for (let i = 0; i < 4; i++) {
    if (i === me) players.push({ name: abilities ? MJ.CHARA[mine].name : (myNick() || 'あなた'), nick: myNick(), cpu: false, chara: mine, uid: 'me' });
    else {
      const c = abilities ? pool.splice(MJ.rand(st) * pool.length | 0, 1)[0] : null;
      players.push({ name: c ? MJ.CHARA[c].name : ['CPU 桜', 'CPU 椿', 'CPU 菫'][cpuN], cpu: true, chara: c });
      cpuN++;
    }
  }
  G.cfg = { abilities, mine };
  G.mode = 'local'; G.me = me; G.names = { me: 'あなた' };
  const s = MJ.create({ seed, abilities, players });
  openGame();
  G.lastEv = 0; G.resultShownVer = -1;
  setState(s);
}
function setState(s) {
  const prev = G.s;
  G.s = s; G.evCache = null;
  if (!prev || prev.ver !== s.ver) { G.sel = -1; if (s.step !== 'discard' || s.turn !== G.me) G.riichi = false; }
  // riichi shake
  const rc = s.players.reduce((a, p) => a + p.river.filter(r => r.rc).length, 0);
  if (prev && rc > G.lastRiichiCount && !settings.reduce) { V3.shake(); $('#game').classList.remove('shake'); void $('#game').offsetWidth; $('#game').classList.add('shake'); }
  G.lastRiichiCount = rc;
  if (prev && prev.ver !== s.ver) detectCalls(prev, s);
  // ability events
  for (const e of s.events) if (e.n > G.lastEv) { G.lastEv = e.n; G.fx.push(e); }
  runFx();
  render();
  schedule();
}
function apply(a) {
  if (G.mode === 'room' && !Net.isHost) {
    if (a.t !== 'next') a.seat = G.me;
    Net.send(a);
    G.pendingLocal = true; render(); return;
  }
  let s;
  try { s = MJ.act(G.s, a); } catch (e) { console.warn(e.message, a); return; }
  if (G.mode === 'room') Net.pushState(s);
  setState(s);
}
function schedule() {
  clearTimeout(G.timer);
  const s = G.s; if (!s) return;
  if (G.mode === 'room' && !Net.isHost) { autoTsumogiri(); return; }
  const need = MJ.needs(s);
  if (!need.length) return;
  if (need[0] === 'next') {
    if (G.mode === 'room') G.timer = setTimeout(() => { if (G.s === s && Net.isHost) apply({ t: 'next' }); }, 9000 + ((s.result && s.result.yaku) ? s.result.yaku.length * 650 + 4000 : 0));
    return;
  }
  const cpuSeat = need.find(i => s.players[i].cpu);
  const base = settings.reduce ? 320 : (s.step === 'call' ? 1000 : (s.lastDiscard && s.step === 'discard' ? 1150 : 800));
  const delay = Math.max(base, (G.holdUntil || 0) - Date.now());
  if (cpuSeat !== undefined) {
    G.timer = setTimeout(() => { if (G.s !== s || (G.mode === 'room' && !Net.isHost)) return; const a = MJ.cpuAction(s, cpuSeat); if (a) apply(a); }, delay);
    return;
  }
  if (G.mode === 'room') {
    // a human (maybe disconnected) — host substitutes after 45s
    const human = need.find(i => s.players[i].uid !== Net.uid);
    if (human !== undefined) G.timer = setTimeout(() => { if (G.s === s && Net.isHost) { const a = MJ.cpuAction(s, human); if (a) apply(a); } }, 45000);
  }
  autoTsumogiri();
}
function autoTsumogiri() {
  const s = G.s, me = G.me;
  if (s.phase !== 'play' || s.step !== 'discard' || s.turn !== me || !s.players[me].riichi) return;
  const L = MJ.legal(s, me);
  if (L.tsumo || L.kans.length) return;
  setTimeout(() => { if (G.s === s) { G.clicked = handList().list.length - 1; apply({ t: 'discard', seat: me, tile: s.drawn, tg: true }); } }, 550);
}

// ------------------------------------------------ game screen
function openGame() {
  const game = $('#game');
  game.hidden = false; document.body.classList.add('in-game');
  if (!G.inited) {
    G.inited = true;
    gl = V3.init($('#gl'), $('.g-table'));
    V3.onHover((slot, ev) => { G.hover = slot; showTipForSlot(slot, ev); render3d(); });
    V3.onClick((slot, type, ev) => onTileTap(slot, type, ev));
    V3.onSeats((pts, mode) => {
      const tags = $$('.seat-tag'); if (tags.length !== 4) return;
      const host = tags[0].parentElement; const W = host.clientWidth, Hh = host.clientHeight; pts.forEach((p, rel) => { p = [Math.min(W - 60, Math.max(60, p[0])), Math.min(Hh - 4, Math.max(36, p[1])), p[2]]; const hud = $('.dora-hud'); if (hud && p[1] - 30 < hud.offsetTop + hud.offsetHeight && p[0] - 60 < hud.offsetLeft + hud.offsetWidth) p[0] = hud.offsetLeft + hud.offsetWidth + 64; const t = tags[rel]; const key = Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + p[2]; if (t.dataset.pos === key) return; t.dataset.pos = key; t.style.left = Math.round(p[0]) + 'px'; t.style.top = Math.round(p[1]) + 'px'; t.classList.toggle('off', !p[2] || mode === 'narrow' && rel === 0); });
    });
    V3.onAnchor((x, y, mode, hx, hy) => { const ga = $('.g-actions'); if (mode === 'single') { const hh = ga.parentElement.clientHeight; const b = Math.max(8, Math.round(hh - hy + 10)); if (ga.dataset.x !== String(Math.round(hx))) { ga.dataset.x = Math.round(hx); ga.style.left = Math.round(hx) + 'px'; } if (ga.dataset.b !== String(b)) { ga.dataset.b = b; ga.style.bottom = b + 'px'; } } else if (ga.dataset.b) { ga.dataset.b = ''; ga.style.bottom = ''; } const f = $('#foresee'); if (f.hidden || mode !== 'single') return; const W = f.parentElement.clientWidth; f.style.left = Math.round(Math.min(W - 40, Math.max(40, x))) + 'px'; f.style.top = Math.round(Math.max(90, y)) + 'px'; });
    window.addEventListener('resize', () => { applyView(); render(); });
    
    $('#gm-assist').onclick = () => { setSetting('assist', !settings.assist); render(); };
    $('#gm-exit').onclick = () => confirmExit();
    $('.g-hand').addEventListener('click', e => { const b = e.target.closest('button[data-slot]'); if (b) onTileTap(+b.dataset.slot, e.pointerType || (G.touch ? 'touch' : 'mouse'), e); });
    $('.g-hand').addEventListener('pointerdown', e => { G.touch = e.pointerType === 'touch'; });
    $('.g-hand').addEventListener('pointerover', e => { const b = e.target.closest('button[data-slot]'); if (b && e.pointerType !== 'touch') { G.hover = +b.dataset.slot; showTipForSlot(G.hover, e, b); } });
    $('.g-hand').addEventListener('pointerout', e => { if (e.pointerType !== 'touch') { G.hover = -1; hideTip(); } });
    $('.g-actions').addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b) onAction(b.dataset.act, b.dataset.arg); });
  }
  applyView();
  if (gl) V3.start();
}
function closeGame() {
  clearTimeout(G.timer); G.s = null; G.fx = [];
  $('#game').hidden = true; document.body.classList.remove('in-game');
  if (gl) V3.stop();
  $('#dlg').hidden = true; hideTip();
}
function confirmExit() {
  showDialog(`<h3>対局をやめますか？</h3><p>${G.mode === 'room' ? 'ルームから抜けます。あなたの席はCPU（または他の人）が引き継ぎます。' : '今の対局は保存されません。'}</p>
  <div class="row"><button class="btn" data-dlg="exit">やめる</button><button class="btn sub" data-dlg="close">続ける</button></div>`, a => {
    if (a === 'exit') { if (G.mode === 'room') Net.leave(); closeGame(); showTab('play'); }
  });
}
function applyView() {
  const tbl = $('.g-table'), game = $('#game');
  const narrow = innerWidth <= 520;
  let m;
  if (!gl) m = 'nogl'; else if (narrow) m = 'narrow'; else m = 'single';
  tbl.classList.toggle('nogl', m === 'nogl'); tbl.classList.toggle('narrow', m === 'narrow');
  tbl.classList.toggle('dual', m === 'dual'); tbl.classList.toggle('single', m === 'single');
  game.classList.toggle('html-hand', m === 'nogl' || m === 'narrow');
  
  G.viewMode = m;
  if (gl) V3.setMode(m === 'narrow' ? 'narrow' : m);
}
function handList() {
  const s = G.s, p = s.players[G.me];
  const hand = p.hand.slice(); let drawn = null;
  if (s.phase === 'play' && s.turn === G.me && s.drawn != null && s.step !== 'call') { hand.splice(hand.lastIndexOf(s.drawn), 1); drawn = s.drawn; }
  return { list: drawn != null ? hand.concat([drawn]) : hand, drawnIdx: drawn != null ? hand.length : -1 };
}
function isMyDiscard() { const s = G.s; return s && s.phase === 'play' && s.step === 'discard' && s.turn === G.me && !G.pendingLocal; }
function starOn() { const s = G.s; return settings.assist || (s.abilities && s.players[G.me].chara === 'noa' && MJ.abilityState(s, G.me).on); }
function evalNow() {
  if (!isMyDiscard()) return null;
  if (G.evCache && G.evCache.ver === G.s.ver) return G.evCache.ev;
  const ev = MJ.evalDiscards(G.s, G.me); G.evCache = { ver: G.s.ver, ev }; return ev;
}
function onTileTap(slot, type, ev) {
  if (!isMyDiscard()) return;
  const { list, drawnIdx } = handList();
  const k = list[slot]; if (k == null) return;
  const L = MJ.legal(G.s, G.me);
  const allowed = G.riichi ? L.riichi.includes(k) : L.discards.includes(k);
  if (!allowed) return;
  if (type === 'touch' && G.sel !== slot) { G.sel = slot; showTipForSlot(slot, ev); render(); return; }
  hideTip();
  G.clicked = slot;
  apply({ t: 'discard', seat: G.me, tile: k, riichi: G.riichi, tg: slot === drawnIdx });
}
function onAction(act, arg) {
  const s = G.s, me = G.me;
  if (act === 'cut') { if (G.sel >= 0) onTileTap(G.sel, 'mouse'); return; }
  if (act === 'riichi') { G.riichi = !G.riichi; G.sel = -1; render(); return; }
  if (act === 'tsumo') return apply({ t: 'tsumo', seat: me });
  if (act === 'back') { G.choose = null; render(); return; }
  if (act === 'kan') { const L = MJ.legal(s, me); if (s.step === 'call') return apply({ t: 'kan', seat: me }); if (arg == null && L.kans.length > 1) { G.choose = { kind: 'kan', ver: s.ver }; render(); return; } G.choose = null; return apply({ t: 'kan', seat: me, tile: arg != null ? +arg : L.kans[0] }); }
  if (act === 'ron') return apply({ t: 'ron', seat: me });
  if (act === 'pon') return apply({ t: 'pon', seat: me });
  if (act === 'chi') { if (arg === 'pick') { G.choose = { kind: 'chi', ver: s.ver }; render(); return; } G.choose = null; const use = arg.split(',').map(Number); return apply({ t: 'chi', seat: me, use }); }
  if (act === 'pass') return apply({ t: 'pass', seat: me });
}

// tooltip
function showTipForSlot(slot, ev, el) {
  const tip = $('#tip');
  if (slot < 0 || !starOn()) { hideTip(); return; }
  const e = evalNow(); if (!e) { hideTip(); return; }
  const k = handList().list[slot]; const cd = e.cands.find(c => c.tile === k);
  if (!cd) { hideTip(); return; }
  tip.innerHTML = `<b>${MJ.tileName(k)}</b>：${esc(MJ.reasonText(cd, e))}`;
  tip.hidden = false;
  const host = $('#game').getBoundingClientRect();
  let x, y;
  if (el) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
  else if (ev && ev.clientX != null) { x = ev.clientX; y = ev.clientY - 14; }
  else { const b = $(`.g-hand [data-slot="${slot}"]`); if (b) { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; } else { x = host.width / 2; y = host.height * 0.6; } }
  const tw = Math.min(260, host.width - 16);
  tip.style.maxWidth = tw + 'px';
  const left = Math.max(8, Math.min(host.width - tw - 8, x - tw / 2));
  tip.style.left = left + 'px';
  tip.style.top = Math.max(8, y - tip.offsetHeight - 10) + 'px';
}
function hideTip() { const t = $('#tip'); if (t) t.hidden = true; }

function userName(p) {
  if (p.cpu) return 'CPU';
  return p.nick || (G.mode === 'local' ? 'あなた' : (G.names[p.acct] || 'プレイヤー'));
}
function nameOf(seat) {
  const s = G.s, p = s.players[seat];
  if (p.cpu) return p.name;
  const u = userName(p);
  return s.abilities && p.chara ? MJ.CHARA[p.chara].name + '（' + u + '）' : u;
}
function render() {
  const s = G.s; if (!s) return;
  const me = G.me;
  // nameplates
  const ranks = [0, 1, 2, 3].sort((a, b) => s.scores[b] - s.scores[a] || a - b);
  $('.nps').innerHTML = [0, 1, 2, 3].map(rel => {
    const seat = (me + rel) % 4, p = s.players[seat];
    const ch = p.chara && MJ.CHARA[p.chara];
    const st = s.abilities && ch ? MJ.abilityState(s, seat) : null;
    const wd = MJ.HONOR[MJ.seatWind(s, seat) - 27];
    const nm = nameOf(seat);
    const peek = rel && s.abilities && s.players[me].chara === 'ai' && MJ.abilityState(s, me).on && s.phase === 'play' ? peekTiles(seat) : '';
    return `<div class="np ${s.phase === 'play' && s.turn === seat ? 'turn' : ''}" data-seat="${seat}" aria-label="${['自分', '下家', '対面', '上家'][rel]} ${esc(nm)} ${s.scores[seat]}点">
      <span class="wind ${seat === s.dealer ? 'dealer' : ''}" title="${seat === s.dealer ? '親' : '子'}">${wd}</span>${badge(ch ? ch.name : nm, ch ? ch.color : CPU_COLORS[seat])}
      <span class="who"><span class="nm">${['', '下家 ', '対面 ', '上家 '][rel]}${esc(nm)}</span><span class="sc">${s.scores[seat]}</span> <span class="rk">${p.riichi ? 'リーチ' : ''}${ranks[0] === seat ? ' ◆1位' : ''}</span>
      ${ch ? `<span class="ab ${st.on ? '' : 'off'}" title="${esc(st.on ? ch.desc : st.reason)}">「${esc(ch.ab)}」${st.on ? '' : '：' + esc(st.reason)}</span>` : ''}</span>${peek}</div>`;
  }).join('');
  // HTML hand
  const { list, drawnIdx } = handList();
  const L = MJ.legal(s, me);
  const my = isMyDiscard();
  const ev = evalNow();
  const star = ev && starOn() ? ev.best.tile : null;
  let starPlaced = false;
  const pme = s.players[me];
  $('.g-hand').innerHTML = list.map((k, i) => {
    const allowed = my && (G.riichi ? L.riichi.includes(k) : L.discards.includes(k));
    let st = '';
    if (star === k && !starPlaced && (i === drawnIdx || list.lastIndexOf(k) === i)) { st = '<span class="star" aria-hidden="true">★</span>'; starPlaced = true; }
    return `<button data-slot="${i}" class="${i === drawnIdx ? 'drawn' : ''} ${G.sel === i ? 'sel' : ''} ${isDora(k) ? 'dora' : ''}" ${my && !allowed ? 'disabled' : ''} aria-label="${MJ.tileName(k)}${st ? '（おすすめ）' : ''}">${st}${MJT.img(k)}</button>`;
  }).join('') + (pme.melds.length ? `<span class="melds">${pme.melds.map(m => `<span class="tiles" style="margin:0">${m.tiles.map((t, j) => MJT.img(m.type === 'ankan' && (j === 0 || j === 3) ? -1 : t)).join('')}</span>`).join('')}</span>` : '');
  renderActions(L, my);
  renderAssist(L, ev);
  $('.g-log').innerHTML = s.log.slice(-40).reverse().map(l => `<div>${esc(l)}</div>`).join('');
  render3d();
  renderCss3d();
  renderForesee();
  renderDoraHud();
  renderSeatTags();
  if ((s.phase === 'end' || s.phase === 'over') && G.resultShownVer !== s.ver) { G.resultShownVer = s.ver; setTimeout(() => showResult(), settings.reduce ? 300 : (s.result && s.result.type !== 'ryukyoku' ? 2100 : 1100)); }
  if (s.phase === 'play' && !$('#dlg').hidden && $('#dlg').dataset.kind === 'result') $('#dlg').hidden = true;
}
function isDora(k) { const s = G.s; for (let i = 0; i <= s.kanCount; i++) if (MJ.doraOf(s.doraInd[i]) === k) return true; return false; }
function peekTiles(seat) {
  const p = G.s.players[seat]; const h = MJ.hashStr(G.s.seed + ':' + G.s.round + ':' + seat);
  const idx = [0, 1, 2].map(i => Math.abs(h >> (i * 5)) % p.hand.length);
  const ks = [...new Set(idx)].map(i => p.hand[i]);
  return `<span class="peek" title="見通す右目で見えている牌">${ks.map(k => MJT.img(k)).join('')}</span>`;
}
function render3d() {
  if (!gl || !G.s) return;
  V3.update(G.s, G.me, { hover: G.hover, sel: G.sel, clickedSlot: G.clicked });
  G.clicked = null;
}
function renderActions(L, my) {
  const s = G.s, me = G.me, box = $('.g-actions');
  const btn = (act, label, cls, arg, extra) => `<button data-act="${act}" ${arg != null ? `data-arg="${arg}"` : ''} class="${act} ${cls || ''}">${extra || ''}${label}</button>`;
  let h = '';
  const showRec = settings.assist;
  const choosing = G.choose && G.choose.ver === s.ver ? G.choose : null;
  if (my) {
    if (choosing && choosing.kind === 'kan') {
      h += `<span class="pick-hd">どれでカン？</span>` + L.kans.map(k => btn('kan', '', 'opt', k, `<span class="tiles">${MJT.img(k)}${MJT.img(k)}${MJT.img(k)}${MJT.img(k)}</span>`)).join('') + btn('back', '戻る', 'pass');
    } else {
      if (L.kans.length) h += btn('kan', 'カン', '', L.kans.length === 1 ? L.kans[0] : null);
      if (L.riichi.length) h += btn('riichi', G.riichi ? 'リーチ取消' : 'リーチ', '');
      if (L.tsumo) h += btn('tsumo', 'ツモ');
      if (G.sel >= 0) h += btn('cut', '切る', 'pass');
    }
  } else if (s.phase === 'play' && s.step === 'call' && MJ.needs(s).includes(me) && !G.pendingLocal) {
    const adv = MJ.callAdvice(s, me);
    const rec = a => showRec && adv && adv.act === a ? 'rec' : '';
    if (choosing && choosing.kind === 'chi') {
      const t = s.pending.tile;
      h += `<span class="pick-hd">どれでチー？</span>` + L.chi.map(u => {
        const tiles = [u[0], u[1], t].sort((a, b) => a - b).map(k => MJT.img(k, k === t ? 'called' : '')).join('');
        return btn('chi', '', 'opt ' + (showRec && adv && adv.act === 'chi' && adv.use + '' === u + '' ? 'rec' : ''), u.join(','), `<span class="tiles">${tiles}</span>`);
      }).join('') + btn('back', '戻る', 'pass');
    } else {
      if (L.chi && L.chi.length) h += btn('chi', 'チー', rec('chi'), L.chi.length === 1 ? L.chi[0].join(',') : 'pick');
      if (L.pon) h += btn('pon', 'ポン', rec('pon'));
      if (L.minkan) h += btn('kan', 'カン');
      if (L.ron) h += btn('ron', 'ロン', rec('ron'));
      h += btn('pass', '見送り', rec('pass'));
    }
  }
  box.innerHTML = h;
}
function renderAssist(L, ev) {
  const s = G.s, me = G.me, p = s.players[me];
  const out = [];
  const ch = s.abilities && p.chara ? MJ.CHARA[p.chara] : null;
  if (ch) { const st = MJ.abilityState(s, me); out.push(`<div class="hd">${esc(ch.name)}「${esc(ch.ab)}」${st.on ? '' : '<span class="sub">（封印中：' + esc(st.reason) + '）</span>'}</div>`); }
  if (s.abilities && p.chara === 'satori' && MJ.abilityState(s, me).on && s.phase === 'play') {
    const nd = MJ.nextOwnDraw(s, me);
    out.push(nd ? `<div>🔮 一巡先：あなたの次のツモは <b>${MJ.tileName(nd.tile)}</b> ${MJT.img(nd.tile, 'sm')}<span class="sub">（${nd.ahead ? 'あと' + nd.ahead + '人のツモのあと' : 'このあとすぐ'}・鳴きやカンでずれることがあります）</span></div>` : '<div>🔮 一巡先：あなたのツモはもうありません（海底を過ぎます）</div>');
  }
  if (G.mode === 'room' && !Net.isHost && G.pendingLocal) out.push('<div>送信中…</div>');
  const assist = starOn();
  if (s.phase === 'play') {
    if (isMyDiscard()) {
      if (L.tsumo) out.push('<div><b>ツモであがれます！</b></div>');
      if (G.riichi) out.push('<div><b>リーチする牌を選んでください</b>（光っていない牌は選べません）</div>');
      if (assist && ev) {
        out.push(`<div>🔰 おすすめ：<b>★ ${MJ.tileName(ev.best.tile)}</b> ― ${esc(MJ.reasonText(ev.best, ev).replace(/^★最善：/, ''))}</div>`);
        if (L.riichi.length && !G.riichi) out.push('<div>テンパイします。<b>リーチ</b>で役がつきます。</div>');
        out.push('<div class="sub">牌にカーソルを乗せる（スマホはタップ）と理由が出ます。</div>');
      }
    } else if (s.step === 'call' && MJ.needs(s).includes(me)) {
      const adv = MJ.callAdvice(s, me);
      out.push(`<div><b>${MJ.tileName(s.pending.tile)}</b> が捨てられました。</div>`);
      if (assist && adv) out.push(`<div>🔰 ${esc(adv.text)}</div>`);
    } else {
      out.push(`<div>${esc(nameOf(s.turn))} の番です</div>`);
    }
    const c = MJ.counts(p.hand);
    if (p.hand.length % 3 === 1) {
      const sh = MJ.shanten(c, p.melds.length);
      if (sh === 0) { const w = MJ.waits(c, p.melds.length); out.push(`<div>テンパイ：待ち <b>${w.map(MJ.tileName).join('・')}</b>${MJ.furiten(s, me) ? ' <b class="warn">フリテン（ロン不可）</b>' : ''}</div>`); }
      else if (assist) out.push(`<div>いまは ${sh}向聴です</div>`);
    }
  }
  if (!assist && !out.length) out.push('<div>🔰アシストはオフです</div>');
  $('.g-assist').innerHTML = out.join('');
  $('#gm-assist').setAttribute('aria-pressed', String(settings.assist));
}
function renderCss3d() {
  if (gl) return;
  const s = G.s, me = G.me;
  const box = $('.css3d');
  const S = Math.max(160, Math.min(box.clientWidth, box.clientHeight) * 0.94);
  box.style.setProperty('--tw', (S * 0.32 / 6.3) + 'px');
  let h = `<div class="tbl" style="width:${S}px;height:${S}px">`;
  h += `<div class="plate"><div class="win">東${['一', '二', '三', '四'][s.round]}局<br>残り${s.wall.length}<br>${s.honba}本場・供託${s.kyotaku}<div class="dora">${[0, 1, 2, 3, 4].map(i => MJT.img(i <= s.kanCount ? s.doraInd[i] : -1, '', i <= s.kanCount ? 'ドラ表示 ' + MJ.tileName(s.doraInd[i]) : '裏')).join('')}</div></div></div>`;
  for (let rel = 0; rel < 4; rel++) {
    const seat = (me + rel) % 4, p = s.players[seat];
    const tiles = p.river.map((r, i) => r.called ? '' : `<span class="${r.rc ? 'rc' : ''}">${MJT.img(r.t)}</span>`).join('');
    h += `<div class="river" style="transform-origin:50% ${-0.18 * S}px;transform:rotate(${-rel * 90}deg)">${tiles}</div>`;
    const turn = s.turn === seat && s.phase === 'play';
    const pos = [['50%', '62%'], ['62%', '50%'], ['50%', '38%'], ['38%', '50%']][rel];
    h += `<div class="ps" style="left:${pos[0]};top:${pos[1]};transform:translate(-50%,-50%) rotate(${-rel * 90}deg);color:${turn ? '#ffe08a' : '#fff'}">${MJ.HONOR[MJ.seatWind(s, seat) - 27]} ${s.scores[seat]}</div>`;
  }
  h += '</div>';
  box.innerHTML = h;
}

// ------------------------------------------------ 鳴き・あがりの宣言表示
const CALL_STYLE = { 'ポン': '#1f5fa8', 'チー': '#1d7a46', 'カン': '#6a3aa8', 'リーチ': '#c78a00', 'ロン': '#c3202c', 'ツモ': '#c3202c' };
function detectCalls(prev, s) {
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = prev.players[i], b = s.players[i];
    if (b.melds.length > a.melds.length) { const m = b.melds[b.melds.length - 1]; out.push([i, m.type === 'chi' ? 'チー' : m.type === 'pon' ? 'ポン' : 'カン']); }
    else if (b.melds.some((m, j) => m.type === 'kakan' && a.melds[j] && a.melds[j].type === 'pon')) out.push([i, 'カン']);
    if (b.river.filter(r => r.rc).length > a.river.filter(r => r.rc).length) out.push([i, 'リーチ']);
  }
  if (s.phase === 'end' && prev.phase === 'play' && s.result && s.result.type !== 'ryukyoku') out.push([s.result.seat, s.result.type === 'tsumo' ? 'ツモ' : 'ロン']);
  for (const [seat, word] of out) callout(seat, word);
}
function callout(seat, word) {
  const layer = $('.callouts'); if (!layer || !G.s) return;
  const rel = (seat - G.me + 4) % 4;
  const win = word === 'ロン' || word === 'ツモ';
  const el = document.createElement('div');
  el.className = 'callout ' + (win ? 'win' : 'r' + rel) + (word === 'リーチ' ? ' riichi' : '') + (word === 'カン' ? ' kan' : '');
  el.style.setProperty('--cc', CALL_STYLE[word] || '#a8133b');
  let sparks = '';
  if (!settings.reduce) for (let k = 0; k < (win ? 28 : 14); k++) { const a = Math.random() * Math.PI * 2, d = (win ? 160 : 90) + Math.random() * (win ? 260 : 120); sparks += `<i class="sp" style="--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * 0.15}s;${k % 3 === 0 ? 'background:#fff' : ''}"></i>`; }
  el.innerHTML = `<i class="burst"></i><i class="ring"></i><i class="ring r2"></i>${sparks}<span class="cw">${word}</span><span class="cn">${esc(nameOf(seat))}</span>`;
  el.setAttribute('role', 'status');
  layer.appendChild(el);
  if (!settings.reduce) {
    const fl = document.createElement('div'); fl.className = 'cflash' + (win ? ' win' : ''); fl.style.setProperty('--cc', CALL_STYLE[word] || '#a8133b'); layer.appendChild(fl); setTimeout(() => fl.remove(), 900);
    if (win || word === 'カン' || word === 'リーチ') { const g = $('#game'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); if (gl) { V3.shake(); if (win) V3.focusSeat(rel, 1600); } }
  }
  const dur = settings.reduce ? 1100 : (win ? 1900 : 1500);
  G.holdUntil = Math.max(G.holdUntil || 0, Date.now() + (win ? 1900 : 1150));
  setTimeout(() => el.remove(), dur);
}
function renderSeatTags() {
  const layer = $('.seat-tags'); const s = G.s; if (!layer || !s) return;
  if (!layer.children.length) layer.innerHTML = '<div class="seat-tag" tabindex="0"></div>'.repeat(4);
  const tags = $$('.seat-tag', layer);
  for (let rel = 0; rel < 4; rel++) {
    const seat = (G.me + rel) % 4, p = s.players[seat], t = tags[rel];
    const ch = s.abilities && p.chara ? MJ.CHARA[p.chara] : null;
    const st = ch ? MJ.abilityState(s, seat) : null;
    const user = userName(p);
    const html = `${badge(ch ? ch.name : user, ch ? ch.color : CPU_COLORS[seat])}<span class="st-txt"><b>${esc(user)}</b>${ch ? `<small>${esc(ch.name)}</small>` : ''}</span>` +
      (ch ? `<span class="st-tip"><b>${esc(ch.name)}</b>（${esc(ch.school)}）<br><span class="ab">「${esc(ch.ab)}」</span>${esc(ch.desc)}${st.on ? '' : `<br><span class="sealed">封印中：${esc(st.reason)}</span>`}</span>` : '');
    if (t.dataset.h !== html) { t.dataset.h = html; t.innerHTML = html; }
    t.classList.toggle('sealed', !!ch && !st.on);
    t.classList.toggle('turn', s.phase === 'play' && s.turn === seat);
    t.classList.toggle('me', rel === 0);
    t.classList.toggle('tipdown', rel === 2);
    t.setAttribute('aria-label', user + (ch ? '、' + ch.name + '「' + ch.ab + '」' + ch.desc : ''));
  }
}
function renderDoraHud() {
  const box = $('.dora-hud'); const s = G.s; if (!box || !s) return;
  const ind = [0, 1, 2, 3, 4].map(i => i <= s.kanCount ? MJT.img(s.doraInd[i], '', 'ドラ表示 ' + MJ.tileName(s.doraInd[i])) : MJT.img(-1, 'back', '裏'));
  const doras = []; for (let i = 0; i <= s.kanCount; i++) doras.push(MJ.doraOf(s.doraInd[i]));
  box.innerHTML = `<div class="dh-l">ドラ表示</div><div class="dh-t">${ind.join('')}</div><div class="dh-l">ドラ</div><div class="dh-t dora">${doras.map(k => MJT.img(k, 'glow', 'ドラ ' + MJ.tileName(k))).join('')}</div>`;
}
function renderForesee() {
  const f = $('#foresee'); const s = G.s; if (!f || !s) return;
  const me = G.me, p = s.players[me];
  const on = s.abilities && p.chara === 'satori' && MJ.abilityState(s, me).on && s.phase === 'play';
  const nd = on ? MJ.nextOwnDraw(s, me) : null;
  if (!nd) { f.hidden = true; return; }
  f.hidden = false;
  f.classList.toggle('fixed', G.viewMode !== 'single');
  f.innerHTML = `<span class="fl">一巡先</span>${MJT.img(nd.tile, '', '次のツモ ' + MJ.tileName(nd.tile))}<span class="fs">${nd.ahead ? 'あと' + nd.ahead + '人' : '次'}</span>`;
}

// ------------------------------------------------ dialogs
function showDialog(html, cb, kind) {
  const d = $('#dlg'); d.dataset.kind = kind || '';
  d.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; d.hidden = false;
  d.onclick = e => { const b = e.target.closest('[data-dlg]'); if (!b) return; const a = b.dataset.dlg; d.hidden = true; cb && cb(a); };
  const f = d.querySelector('button'); if (f) f.focus();
}
function showResult() {
  const s = G.s; if (!s || (s.phase !== 'end' && s.phase !== 'over')) return;
  if (s.phase === 'over') return showFinal();
  const r = s.result;
  const deltaRow = `<table class="rv" data-k="delta"><tr>${[0, 1, 2, 3].map(i => `<th>${esc(nameOf(i))}</th>`).join('')}</tr><tr>${r.delta.map((d, i) => `<td>${s.scores[i]}<br><span class="${d > 0 ? 'plus' : d < 0 ? 'minus' : ''}">${d > 0 ? '+' : ''}${d}</span></td>`).join('')}</tr></table>`;
  const nextBtn = `<div class="row" style="margin-top:10px"><button class="btn" data-dlg="next" id="resNext">${r.over ? '最終結果へ' : '次の局へ'}</button>${G.mode === 'room' ? '<span class="muted" style="color:#6a4652">（しばらくすると自動で進みます）</span>' : ''}</div>`;
  if (r.type === 'ryukyoku') {
    let h = `<h3>流局</h3><p>テンパイ：${r.tenpai.map((t, i) => t ? esc(nameOf(i)) : null).filter(Boolean).join('・') || 'なし'}</p>${deltaRow.replace('class="rv"', '')}`;
    if (r.agariYame) h += '<p>親がトップのため、あがりやめで終了します。</p>';
    showDialog(h + nextBtn, a => { if (a === 'next' && G.s && G.s.phase === 'end') apply({ t: 'next' }); }, 'result');
    return;
  }
  const yaku = r.yaku;
  const rows = yaku.map((y, i) => `<div class="yk rv" data-k="y${i}"><span class="yn">${esc(y.name)}</span><span class="yh">${y.ym ? '役満' : y.han + '翻'}</span></div>`).join('');
  const h = `<div class="agari"><h3>${esc(nameOf(r.seat))} の${r.type === 'tsumo' ? 'ツモ' : 'ロン'}${r.type === 'ron' ? '（' + esc(nameOf(r.from)) + 'から）' : ''}</h3>
    <div class="tiles">${r.hand.filter((t, i) => !(r.type === 'tsumo' && i === r.hand.lastIndexOf(r.tile))).map(t => MJT.img(t)).join('')}<span class="gap"></span>${MJT.img(r.tile, 'win')}${r.melds.map(m => '<span class="gap"></span>' + m.tiles.map(t => MJT.img(t)).join('')).join('')}</div>
    <div class="doras rv" data-k="dora"><span>ドラ表示</span> ${r.dora.map(t => MJT.img(t)).join('')}${r.ura.length ? `<span class="ura rv" data-k="ura">　裏ドラ ${r.ura.map(t => MJT.img(t)).join('')}</span>` : ''}</div>
    <div class="yklist">${rows}</div>
    <div class="total rv" data-k="total"><span id="hanCnt">${r.yakuman ? (r.yakuman > 1 ? r.yakuman + '倍' : '') + '役満' : '0翻'}</span>${r.yakuman ? '' : ` <span>${r.fu}符</span>`}${r.limit ? `<span class="stamp rv" data-k="stamp">${esc(r.limit)}</span>` : ''}</div>
    <div class="pts rv" data-k="pts"><span id="ptsCnt">0</span><small>点</small></div>
    ${deltaRow}${r.agariYame ? '<p class="rv" data-k="yame">親がトップのため、あがりやめで終了します。</p>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="resNext">${'スキップ'}</button>${G.mode === 'room' ? '<span class="muted" style="color:#6a4652">（しばらくすると自動で進みます）</span>' : ''}</div></div>`;
  showDialog(h, null, 'result');
  const box = $('#dlg');
  const timers = [];
  let done = false;
  const show = k => { const el = box.querySelector(`[data-k="${k}"]`); if (el) el.classList.add('on'); };
  let han = 0;
  const finish = () => {
    if (done) return; done = true; timers.forEach(clearTimeout);
    box.querySelectorAll('.rv').forEach(e => e.classList.add('on'));
    const hc = box.querySelector('#hanCnt'); if (hc && !r.yakuman) hc.textContent = r.han + '翻';
    const pc = box.querySelector('#ptsCnt'); if (pc) pc.textContent = r.points;
    const b = box.querySelector('#resNext'); b.textContent = r.over ? '最終結果へ' : '次の局へ'; b.dataset.ready = '1';
  };
  box.querySelector('#resNext').onclick = e => {
    e.stopPropagation();
    if (!done) { finish(); return; }
    box.hidden = true; if (G.s && G.s.phase === 'end') apply({ t: 'next' });
  };
  if (settings.reduce) { finish(); return; }
  let t = 450;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  at(t, () => show('dora'));
  if (r.ura.length) { t += 700; at(t, () => show('ura')); }
  t += 600;
  at(t, () => show('total'));
  yaku.forEach((y, i) => {
    t += 650;
    at(t, () => { show('y' + i); if (!r.yakuman) { han += y.han; const hc = box.querySelector('#hanCnt'); hc.textContent = han + '翻'; hc.classList.remove('bump'); void hc.offsetWidth; hc.classList.add('bump'); } });
  });
  if (r.limit) { t += 800; at(t, () => { show('stamp'); confetti(box.querySelector('.box'), r.yakuman ? 90 : 50); }); }
  t += 700;
  at(t, () => {
    show('pts');
    const pc = box.querySelector('#ptsCnt'); const t0 = performance.now(), D = 900;
    const step = now => { if (done) return; const u = Math.min(1, (now - t0) / D); pc.textContent = Math.round(r.points * (1 - Math.pow(1 - u, 3)) / 100) * 100; if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  t += 1300;
  at(t, () => { show('delta'); show('yame'); });
  t += 400;
  at(t, finish);
}
function confetti(host, n) {
  if (!host || settings.reduce) return;
  const cols = ['#c3202c', '#ffd24a', '#1f5fa8', '#1d7a46', '#ff8fab', '#ffffff'];
  const layer = document.createElement('div'); layer.className = 'confetti';
  for (let k = 0; k < n; k++) { const c = document.createElement('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = cols[k % cols.length]; c.style.animationDelay = Math.random() * 0.5 + 's'; c.style.animationDuration = 1.6 + Math.random() * 1.4 + 's'; c.style.setProperty('--rx', (Math.random() * 720 - 360) + 'deg'); c.style.setProperty('--sx', (Math.random() * 120 - 60) + 'px'); layer.appendChild(c); }
  host.appendChild(layer); setTimeout(() => layer.remove(), 3600);
}
function showFinal() {
  const s = G.s; const rank = s.final.rank;
  const h = `<h3>対局終了</h3><table><tr><th>順位</th><th>名前</th><th>点数</th></tr>${rank.map((seat, i) => `<tr${seat === G.me ? ' style="font-weight:900"' : ''}><td>${i + 1}位</td><td>${esc(nameOf(seat))}</td><td>${s.scores[seat]}</td></tr>`).join('')}</table>
  <p>${rank[0] === G.me ? 'おめでとうございます！ トップです。' : 'おつかれさまでした。'}</p>
  <div class="row">${G.mode === 'local' ? '<button class="btn" data-dlg="again">もう一度</button>' : ''}<button class="btn sub" data-dlg="lobby">ロビーへ</button></div>`;
  showDialog(h, a => { if (a === 'again') { closeGame(); startLocal(); } else { if (G.mode === 'room') Net.leave(); closeGame(); showTab('play'); } }, 'final');
}

// ------------------------------------------------ ability FX
function runFx() {
  if (G.fxBusy || !G.fx.length || !G.s) return;
  const e = G.fx.shift();
  if (e.n < G.lastEv - 6) { runFx(); return; }
  G.fxBusy = true;
  const s = G.s, ch = MJ.CHARA[e.chara]; if (!ch) { G.fxBusy = false; runFx(); return; }
  const fx = $('.fx'); const rel = (e.seat - G.me + 4) % 4;
  const np = $(`.np[data-seat="${e.seat}"]`);
  if (np) { np.classList.remove('jump'); void np.offsetWidth; np.classList.add('jump'); }
  let dur;
  if (e.big) {
    dur = 1900;
    let stars = '';
    if (!settings.reduce) for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260; stars += `<i class="star" style="left:50%;top:48%;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * 0.3}s"></i>`; }
    fx.innerHTML = `${settings.reduce ? '' : '<div class="flash"></div>'}<div class="band" role="status">${badge(ch.name, ch.color).replace('class="badge"', 'class="badge bd"')}<div class="tx"><div class="sch">${esc(ch.school)}</div><div class="nm">${esc(ch.name)}</div><div class="abn">${esc(ch.ab)}</div><div class="ef">${esc(e.text)}</div></div></div>${stars}`;
    if (!settings.reduce) { const g = $('#game'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); if (gl) V3.focusSeat(rel, 1500); }
  } else {
    dur = 1500;
    fx.innerHTML = `<div class="mini" role="status"><em>発動！</em>${esc(ch.name)}「${esc(ch.ab)}」<span style="font-weight:400">${esc(e.text)}</span></div>`;
  }
  void s;
  setTimeout(() => { fx.innerHTML = ''; G.fxBusy = false; runFx(); }, dur);
}

// ------------------------------------------------ room match (db + user)
// ---- Firebase（GitHub Pages などで使う場合）: claude の db と同じ形のアダプタ
function loadScript(src) { return new Promise((ok, ng) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => ng(new Error('読み込み失敗: ' + src)); document.head.appendChild(sc); }); }
async function firebaseBackend(cfg) {
  const V = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
  if (!window.firebase) { await loadScript(base + 'firebase-app-compat.js'); }
  if (!firebase.auth) await loadScript(base + 'firebase-auth-compat.js');
  if (!firebase.firestore) await loadScript(base + 'firebase-firestore-compat.js');
  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
  const auth = firebase.auth(app), fs = firebase.firestore(app);
  if (!auth.currentUser) await auth.signInAnonymously();
  const uid = auth.currentUser.uid;
  const snap = d => ({ id: d.id, exists: d.exists, data: () => d.exists ? d.data() : undefined, metadata: { fromCache: d.metadata.fromCache, hasPendingWrites: d.metadata.hasPendingWrites } });
  const wrapErr = e => ({ code: (e && e.code === 'permission-denied') ? 'invalid_argument' : 'unavailable', message: String(e && e.message) });
  function doc(p) {
    const ref = fs.doc(p);
    return {
      id: ref.id, path: p,
      get: async () => snap(await ref.get()),
      set: d => ref.set(d), update: d => ref.update(d), delete: () => ref.delete(),
      onSnapshot: (n, e) => ref.onSnapshot(d => n(snap(d)), err => e && e(wrapErr(err))),
      acquire: o => fs.runTransaction(async tx => {
        const d = await tx.get(ref), now = Date.now(), L = d.exists ? d.data() : null;
        if (L && L.exp > now && L.holder !== o.holder) return { acquired: false, expiresAt: new Date(L.exp).toISOString() };
        tx.set(ref, Object.assign({}, L || {}, o.data || {}, { holder: o.holder, exp: now + (o.ttlMs || 30000) }));
        return { acquired: true, holder: o.holder };
      }),
      collection: c => col(p + '/' + c),
    };
  }
  function col(c) {
    const ref = fs.collection(c);
    return { path: c, doc: id => doc(c + '/' + id), onSnapshot: (n, e) => ref.onSnapshot(q => { const docs = q.docs.map(snap); n({ docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: q.metadata.fromCache } }); }, err => e && e(wrapErr(err))) };
  }
  return { db: { doc, collection: col }, user: { id: async () => uid, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: '' }])) } };
}
const Net = {
  ready: false, db: null, user: null, uid: null, code: null, room: null, unsubs: [], isHost: false, seqs: {}, mySeq: 0, hostState: null,
  writing: false, pending: null, leaseTimer: 0, lastStateVer: -1, err: '',
  async init() {
    // 1) Claudeのページ（artifact）なら db/user capability、2) それ以外は firebase-config.js があれば Firebase
    const fb = window.MJ_FIREBASE_CONFIG;
    if (!('MJ_FIREBASE_CONFIG' in window)) for (let i = 0; i < 40 && !(window.claude && window.claude.use); i++) await sleep(250);
    try {
      let db, user, backend;
      if (window.claude && window.claude.use) {
        [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        backend = 'claude';
      } else if (fb) {
        ({ db, user } = await firebaseBackend(fb));
        backend = 'firebase';
      }
      if (!db || !user) throw 0;
      const acct = await user.id();
      if (!acct) throw 0;
      let pid = null; try { pid = sessionStorage.getItem('mjt.pid'); } catch (e) { /* */ }
      if (!pid) { pid = 'p' + Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem('mjt.pid', pid); } catch (e) { /* */ } }
      Object.assign(Net, { db, user, acct, uid: pid, ready: true, backend });
    } catch (e) { Net.ready = false; Net.initErr = (e && e.message) || ''; }
    Net.checked = true;
    renderRoomBox();
  },
  genCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.random() * A.length | 0]; return c; },
  async create(abilities) {
    let code = null;
    for (let i = 0; i < 8; i++) { const c = Net.genCode(); const g = await Net.db.doc('rooms/' + c).get(); if (!g.exists) { code = c; break; } }
    if (!code) throw new Error('部屋を作れませんでした');
    await Net.db.doc('rooms/' + code).set({ code, host: Net.uid, status: 'lobby', abilities: !!abilities, seats: [{ uid: Net.uid, acct: Net.acct, nick: myNick(), chara: localPick || '' }, null, null, null], created: Date.now() });
    await Net.enter(code);
  },
  async withLock(fn) {
    for (let t = 0; t < 8; t++) {
      const r = await Net.db.doc('rooms/' + Net.code + '/lock/seat').acquire({ holder: Net.uid, ttlMs: 4000 });
      if (r.acquired) return fn();
      await sleep(500 + Math.random() * 700);
    }
    throw new Error('混み合っています。もう一度お試しください');
  },
  async join(code) {
    code = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) throw new Error('部屋番号は4文字です');
    const ref = Net.db.doc('rooms/' + code);
    const g = await ref.get(); if (!g.exists) throw new Error('部屋が見つかりません');
    const d = g.data();
    if (!d.seats.some(x => x && x.uid === Net.uid)) {
      if (d.status !== 'lobby') throw new Error('すでに対局が始まっています');
      Net.code = code;
      await Net.withLock(async () => {
        const d2 = JSON.parse(JSON.stringify((await ref.get()).data()));
        const i = d2.seats.findIndex(x => !x); if (i < 0) throw new Error('満席です');
        d2.seats[i] = { uid: Net.uid, acct: Net.acct, nick: myNick(), chara: localPick || '' }; await ref.set(d2);
      });
    }
    await Net.enter(code);
  },
  async setNick(n) {
    if (!Net.code || !Net.room || Net.room.status !== 'lobby') return;
    try { await Net.withLock(async () => { const ref = Net.db.doc('rooms/' + Net.code); const d = JSON.parse(JSON.stringify((await ref.get()).data())); const i = d.seats.findIndex(x => x && x.uid === Net.uid); if (i >= 0) { d.seats[i].nick = n; await ref.set(d); } }); } catch (e) { /* */ }
  },
  async setChara(c) {
    if (!Net.code || !Net.room || Net.room.status !== 'lobby') return;
    try { await Net.withLock(async () => { const ref = Net.db.doc('rooms/' + Net.code); const d = JSON.parse(JSON.stringify((await ref.get()).data())); const i = d.seats.findIndex(x => x && x.uid === Net.uid); if (i >= 0) { d.seats[i].chara = c; await ref.set(d); } }); } catch (e) { /* */ }
  },
  async enter(code) {
    Net.code = code; Net.isHost = false; Net.lastStateVer = -1;
    try { const a = await Net.db.doc(`rooms/${code}/acts/${Net.uid}`).get(); Net.mySeq = a.exists ? (a.data().seq || 0) : 0; } catch (e) { Net.mySeq = 0; }
    Net.unsubs.push(Net.db.doc('rooms/' + code).onSnapshot(sn => { Net.room = sn.exists ? sn.data() : null; Net.loadNames(); renderRoomBox(); }, () => { Net.err = '部屋の情報を読み込めません'; renderRoomBox(); }));
    Net.unsubs.push(Net.db.doc(`rooms/${code}/game/state`).onSnapshot(sn => Net.onState(sn), () => { }));
    Net.leaseTick(); Net.leaseTimer = setInterval(() => Net.leaseTick(), 5000);
    renderRoomBox();
  },
  async leaseTick() {
    if (!Net.code) return;
    try {
      const r = await Net.db.doc(`rooms/${Net.code}/game/lease`).acquire({ holder: Net.uid, ttlMs: 14000 });
      if (r.acquired && !Net.isHost) Net.becomeHost();
      else if (!r.acquired && Net.isHost) { Net.isHost = false; renderRoomBox(); }
    } catch (e) { /* transient */ }
  },
  becomeHost() {
    Net.isHost = true;
    if (Net.room && Net.room.host !== Net.uid) Net.db.doc('rooms/' + Net.code).update({ host: Net.uid }).catch(() => { });
    if (!Net.actsUnsub) Net.actsUnsub = Net.db.collection(`rooms/${Net.code}/acts`).onSnapshot(q => Net.onActs(q), () => { });
    if (G.s && G.mode === 'room') { Net.hostState = G.s; schedule(); }
    renderRoomBox();
  },
  onActs(q) {
    if (!Net.isHost) return;
    for (const d of q.docs) {
      const v = d.data(); const uid = d.id;
      if (!v || !(v.seq > (Net.seqs[uid] || 0))) continue;
      Net.seqs[uid] = v.seq;
      const s = Net.hostState || G.s; if (!s) continue;
      const a = Object.assign({}, v.a);
      const seat = s.players.findIndex(p => p.uid === uid);
      if (a.t !== 'next') { if (seat < 0) continue; a.seat = seat; }
      try { const ns = MJ.act(s, a); Net.pushState(ns); setState(ns); } catch (e) { /* stale or illegal: ignore */ }
    }
  },
  onState(sn) {
    if (!sn.exists) return;
    const d = sn.data();
    if (d.ver <= Net.lastStateVer && G.s) return;
    if (Net.isHost && Net.hostState && d.ver <= Net.hostState.ver) return;
    let s; try { s = JSON.parse(d.json); } catch (e) { return; }
    Net.lastStateVer = d.ver;
    if (Net.isHost) { Net.seqs = Object.assign({}, d.seqs || {}, Net.seqs); }
    Net.adopt(s);
  },
  adopt(s) {
    const me = s.players.findIndex(p => p.uid === Net.uid);
    if (me < 0) return;
    if (!G.s || G.mode !== 'room') {
      G.mode = 'room'; G.me = me; G.lastEv = Math.max(0, ...s.events.map(e => e.n)); G.resultShownVer = -1;
      openGame();
    }
    G.pendingLocal = false;
    if (Net.isHost) Net.hostState = s;
    Net.loadNames(s.players.map(p => p.acct).filter(Boolean));
    setState(s);
  },
  pushState(s) {
    Net.hostState = s; Net.lastStateVer = s.ver;
    Net.pending = { ver: s.ver, json: JSON.stringify(s), seqs: Object.assign({}, Net.seqs), t: Date.now() };
    Net.flush();
  },
  async flush() {
    if (Net.writing || !Net.pending) return;
    Net.writing = true; const w = Net.pending; Net.pending = null;
    try { await Net.db.doc(`rooms/${Net.code}/game/state`).set(w); }
    catch (e) { if (e && e.code === 'unavailable') { await sleep(400 + Math.random() * 400); try { await Net.db.doc(`rooms/${Net.code}/game/state`).set(w); } catch (e2) { /* */ } } }
    Net.writing = false; if (Net.pending) Net.flush();
  },
  async send(a) {
    Net.mySeq++;
    try { await Net.db.doc(`rooms/${Net.code}/acts/${Net.uid}`).set({ seq: Net.mySeq, a, ver: G.s ? G.s.ver : 0 }); }
    catch (e) { G.pendingLocal = false; render(); }
  },
  async start() {
    const r = Net.room; if (!r || !Net.isHost) return;
    const ids = MJ.CHARAS.map(c => c.id);
    const used = new Set(); const seats = r.seats.map(x => x ? Object.assign({}, x) : null);
    // resolve duplicates / empty picks
    for (const x of seats) if (x && x.chara && !used.has(x.chara)) used.add(x.chara); else if (x) x.chara = '';
    const free = () => { const f = ids.filter(i => !used.has(i)); const c = f[Math.random() * f.length | 0]; used.add(c); return c; };
    const players = seats.map((x, i) => {
      if (x) { const c = r.abilities ? (x.chara || free()) : null; return { uid: x.uid, acct: x.acct || null, nick: x.nick || '', cpu: false, chara: c, name: c ? MJ.CHARA[c].name : (x.nick || 'プレイヤー' + (i + 1)) }; }
      const c = r.abilities ? free() : null; return { cpu: true, chara: c, name: c ? MJ.CHARA[c].name : 'CPU ' + (i + 1) };
    });
    const s = MJ.create({ seed: (Date.now() ^ (Math.random() * 1e9)) | 0, abilities: r.abilities, players });
    await Net.db.doc('rooms/' + Net.code).update({ status: 'playing' });
    Net.seqs = {}; Net.pushState(s); Net.adopt(s);
  },
  async loadNames(ids) {
    if (!Net.user) return;
    ids = (ids || (Net.room ? Net.room.seats.filter(Boolean).map(x => x.acct) : [])).filter(Boolean);
    ids = [...new Set(ids)];
    if (!ids.length) return;
    try { const ps = await Net.user.profiles(ids); let ch = false; for (const id of ids) { const n = (ps[id] && ps[id].name) || ''; if (G.names[id] !== n) { G.names[id] = n; ch = true; } } if (ch) { renderRoomBox(); if (G.s) render(); } } catch (e) { /* */ }
  },
  async leave() {
    const code = Net.code; if (!code) return;
    clearInterval(Net.leaseTimer); Net.unsubs.forEach(u => u()); Net.unsubs = []; if (Net.actsUnsub) { Net.actsUnsub(); Net.actsUnsub = null; }
    const wasLobby = Net.room && Net.room.status === 'lobby';
    if (wasLobby) { try { await Net.withLock(async () => { const ref = Net.db.doc('rooms/' + code); const d = JSON.parse(JSON.stringify((await ref.get()).data())); d.seats = d.seats.map(x => x && x.uid === Net.uid ? null : x); await ref.set(d); }); } catch (e) { /* */ } }
    Object.assign(Net, { code: null, room: null, isHost: false, hostState: null, seqs: {} });
    renderRoomBox();
  },
};
function renderRoomBox() {
  const box = $('#roomBox'); if (!box) return;
  if (!Net.checked) { box.innerHTML = '<p class="muted">接続を確認しています…</p>'; return; }
  if (!Net.ready) { box.innerHTML = window.MJ_FIREBASE_CONFIG ? `<p class="notice">ルームマッチの接続に失敗しました。firebase-config.js の設定と、Firebase の匿名ログイン・Firestore が有効か確認してください。${Net.initErr ? '<br><small>' + esc(Net.initErr) + '</small>' : ''}</p>` : (window.claude ? '<p class="notice">ルームマッチは、サインインした状態でこのページを開いたときに使えます。いまは利用できないため、ひとり練習をお楽しみください。</p>' : '<p class="notice">ルームマッチを使うには、firebase-config.js に Firebase の設定を書いてください（README を参照）。ひとり練習はこのまま遊べます。</p>'); return; }
  if (!Net.code) {
    box.innerHTML = `<p>4文字の部屋番号で、別のPCやスマホの人と対局します。足りない席はCPUが入ります。</p>
    <details class="howto"><summary>別のPCとつなぐには</summary><ol>
      <li>${Net.backend === 'firebase' ? 'このページのURLを相手に送り、開いてもらいます。' : 'このページ右上の「共有」から、相手を<b>編集できる人</b>（または参加者）として招待します。自分の別のPCなら、同じアカウントでこのページを開くだけでOKです。'}</li>
      <li>どちらか1人が「部屋を作る」を押し、表示された4文字の部屋番号を相手に伝えます。</li>
      <li>相手は部屋番号を入れて「入る」。そろったら作った人（ホスト）が「対局開始」を押します。</li>
      <li>ホストが抜けても、残った人が自動で進行を引き継ぎます。</li></ol></details>
    <label class="row"><input type="checkbox" id="rAb" checked> 能力あり</label>
    <div class="row" style="margin:6px 0"><button class="btn" id="rCreate">部屋を作る</button></div>
    <div class="row"><label for="rCode">部屋番号</label><input type="text" id="rCode" maxlength="4" size="6" autocomplete="off" style="text-transform:uppercase"><button class="btn sub" id="rJoin">入る</button></div>
    <p id="rErr" role="alert" style="color:var(--bad)">${esc(Net.err || '')}</p>`;
    $('#rCreate').onclick = async () => { Net.err = ''; $('#rCreate').disabled = true; try { await Net.create($('#rAb').checked); } catch (e) { Net.err = e.message || '作成に失敗しました'; renderRoomBox(); } };
    $('#rJoin').onclick = async () => { Net.err = ''; try { await Net.join($('#rCode').value); } catch (e) { Net.code = null; Net.err = e.message || '入室に失敗しました'; renderRoomBox(); } };
    return;
  }
  const r = Net.room;
  if (!r) { box.innerHTML = '<p>読み込み中…</p>'; return; }
  const seatHtml = r.seats.map((x, i) => {
    if (!x) return `<div class="seat">${badge('C', '#7a6a70')}<span>席${i + 1}：空き（CPU）</span></div>`;
    const c = x.chara && MJ.CHARA[x.chara];
    const nm = x.nick || G.names[x.acct] || (x.uid === Net.uid ? 'あなた' : '参加者');
    return `<div class="seat">${badge(c ? c.name : nm, c ? c.color : CPU_COLORS[i])}<span>席${i + 1}：${esc(nm)}${x.uid === r.host ? '（ホスト）' : ''}<br><small class="muted">${r.abilities ? (c ? esc(c.name) + '「' + esc(c.ab) + '」' : 'おまかせ') : ''}</small></span></div>`;
  }).join('');
  box.innerHTML = `<p>部屋番号 <span class="code">${esc(Net.code)}</span></p><p class="muted">この番号を相手に伝えてください。${r.abilities ? 'キャラは下の一覧から選べます（被ったら別のキャラになります）。' : '能力なし'}</p>
  <div class="seatlist">${seatHtml}</div>
  <div class="row" style="margin-top:8px">${r.status === 'lobby' ? (Net.isHost ? '<button class="btn" id="rStart">対局開始</button>' : '<span class="muted">ホストの開始を待っています…</span>') : '<button class="btn" id="rOpen">対局画面へ</button>'}<button class="btn sub" id="rLeave">退出</button></div>`;
  const st = $('#rStart'); if (st) st.onclick = () => { st.disabled = true; Net.start().catch(() => { st.disabled = false; }); };
  const op = $('#rOpen'); if (op) op.onclick = () => { if (G.s) openGame(); };
  $('#rLeave').onclick = () => Net.leave();
}

// ------------------------------------------------ boot
function boot() {
  $$('[data-level]').forEach(b => b.onclick = () => { setSetting('level', b.dataset.level); if ($('#p-quiz').innerHTML) Content.renderQuiz(); });
  $('#themeBtn').onclick = () => setSetting('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('#motionBtn').onclick = () => setSetting('reduce', !settings.reduce);
  applySettings();
  Content.renderBasics(); Content.renderYaku(); Content.renderScore();
  renderLobby();
  initTabs();
  // petals
  const pt = $('.petals'); let ph = '';
  for (let i = 0; i < 10; i++) ph += `<i style="left:${Math.random() * 100}%;animation-duration:${9 + Math.random() * 8}s;animation-delay:${-Math.random() * 12}s;transform:scale(${0.6 + Math.random() * 0.6})"></i>`;
  pt.innerHTML = ph;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg').hidden && $('#dlg').dataset.kind !== 'result') $('#dlg').hidden = true; });
  Net.init();
}
window.App = { G, Net, startLocal, settings, runFx, setState, callout };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
