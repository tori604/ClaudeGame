/* 3Dの卓（Three.js r128） */
(function () {
'use strict';
const W = 1, H = 1.36, D = 0.78;
let THREE, renderer, scene, camTop, camHand, camSingle, canvas, host;
let mode = 'dual'; // dual | single | narrow
const tiles = new Map(); // key -> obj
let faceMats = [], blankMat, bodyGeo, backGeo, faceGeo, bodyMat, backMat;
let plateTex, plateCtx, plateMesh;
let hoverCb = null, clickCb = null, handSlots = []; // [{key, slot}]
let hoverSlot = -1, selSlot = -1, raf = 0, running = false;
let seatCb = null;
let shakeT = 0, focus = null, anchorCb = null, lastMark = null, doraKinds = [], haloGeo = null, haloMat = null;
const sticks = [null, null, null, null];
function makeStick() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.4 })); g.add(body);
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0xd0202c, roughness: 0.4 })); dot.position.y = 0.055; g.add(dot);
  scene.add(g); return g;
}
const anims = [];

function ok() { return !!renderer; }
function init(cv, hostEl) {
  THREE = window.THREE;
  if (!THREE) return false;
  canvas = cv; host = hostEl;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (e) { renderer = null; return false; }
  if (!renderer.getContext()) { renderer = null; return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.74;
  renderer.setClearColor(0xf1edef, 1);
  scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xfff1e6, 0.22));
  scene.add(new THREE.HemisphereLight(0xfff4ee, 0x2a0a10, 0.28));
  const dl = new THREE.DirectionalLight(0xfff6ee, 0.6); dl.position.set(5, 20, 9); scene.add(dl);
  const dl2 = new THREE.DirectionalLight(0xffe2cc, 0.14); dl2.position.set(-8, 10, -6); scene.add(dl2);
  camTop = new THREE.PerspectiveCamera(30, 1, 1, 200); camTop.up.set(0, 0, -1);
  camHand = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  camSingle = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
  buildTable();
  buildTileAssets();
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', () => setHover(-1));
  canvas.addEventListener('pointerup', onUp);
  return true;
}

// ------------------------------------------------ assets
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
function roundedShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function buildTileAssets() {
  const b = 0.035;
  const shape = roundedShape(W - 2 * b, H - 2 * b, 0.13);
  const d1 = D * 0.68 - 2 * b, d2 = D * 0.32 - 2 * b;
  bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: d1, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
  bodyGeo.translate(0, 0, D / 2 - b - d1);
  backGeo = new THREE.ExtrudeGeometry(shape, { depth: d2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
  backGeo.translate(0, 0, -D / 2 + b);
  faceGeo = new THREE.PlaneGeometry(W * 0.95, H * 0.95);
  bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8dfca, roughness: 0.5, metalness: 0 });
  backMat = new THREE.MeshStandardMaterial({ color: 0xd2b47a, roughness: 0.5, metalness: 0.05 });
  blankMat = new THREE.MeshStandardMaterial({ color: 0xe8dfca, roughness: 0.5 });
  for (let k = 0; k < 34; k++) {
    const m = new THREE.MeshStandardMaterial({ color: 0xe6ded0, roughness: 0.5, transparent: true });
    faceMats.push(m);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 240; c.height = 326;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, 240, 326);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
      m.map = t; m.needsUpdate = true; kick();
    };
    img.src = MJT.faceURL(k);
  }
}
function buildTable() {
  const felt = canvasTex(1024, 1024, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.72);
    gr.addColorStop(0, '#2a7a55'); gr.addColorStop(1, '#14503a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const im = g.getImageData(0, 0, w, h);
    for (let i = 0; i < im.data.length; i += 4) { const n = (Math.random() - 0.5) * 10; im.data[i] += n * 0.6; im.data[i + 1] += n; im.data[i + 2] += n * 0.7; }
    g.putImageData(im, 0, 0);
    g.strokeStyle = 'rgba(214,176,90,.55)'; g.lineWidth = 3; g.strokeRect(28, 28, w - 56, h - 56);
    // small seigaiha in corners
    g.strokeStyle = 'rgba(220,255,230,.12)'; g.lineWidth = 2;
    const corner = (cx, cy) => { for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 4; xx++) for (let r = 18; r > 4; r -= 6) { g.beginPath(); g.arc(cx + xx * 36 + (yy % 2) * 18, cy + yy * 16, r, Math.PI, 0); g.stroke(); } };
    corner(50, 70); corner(w - 190, 70); corner(50, h - 40); corner(w - 190, h - 40);
  });
  const feltMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: felt, roughness: 0.96 }));
  feltMesh.rotation.x = -Math.PI / 2; scene.add(feltMesh);
  const wood = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#5b2f1c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${30 + Math.random() * 40},${12 + Math.random() * 20},6,.35)`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6, w * .7, y - 6, w, y + Math.random() * 4); g.stroke(); }
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.32, metalness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.7, 1.2), woodMat); bar.position.set(0, 0.35, 12.6); g.add(bar);
    const inl = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.04, 0.12), goldMat); inl.position.set(0, 0.72, 12.1); g.add(inl);
    g.rotation.y = i * Math.PI / 2; scene.add(g);
  }
  // center plate
  const plateGeo = new THREE.BoxGeometry(6.3, 0.26, 6.3);
  const metal = new THREE.MeshStandardMaterial({ color: 0x8e939a, roughness: 0.38, metalness: 0.75 });
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 512; plateCtx = pc.getContext('2d');
  plateTex = new THREE.CanvasTexture(pc); plateTex.encoding = THREE.sRGBEncoding; plateTex.anisotropy = 4;
  const topMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45, metalness: 0.35 });
  plateMesh = new THREE.Mesh(plateGeo, [metal, metal, topMat, metal, metal, metal]);
  plateMesh.position.y = 0.13; scene.add(plateMesh);
}
function drawPlate(s, me) {
  const g = plateCtx, w = 512;
  const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#8a8f96'); gr.addColorStop(.5, '#5f656c'); gr.addColorStop(1, '#7f848b');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
  g.strokeStyle = '#d8dbe0'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, w - 28);
  g.fillStyle = '#4d5259'; g.fillRect(118, 118, 276, 276);
  g.fillStyle = '#0f1317'; g.fillRect(128, 128, 256, 256);
  g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; g.strokeRect(132, 132, 248, 248);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = '900 46px "Zen Old Mincho","Noto Serif CJK JP",serif';
  g.fillText('東' + ['一', '二', '三', '四'][s.round] + '局', 256, 200);
  g.font = '700 24px "Zen Kaku Gothic New","Noto Sans CJK JP",sans-serif';
  g.fillStyle = '#9fe0ff'; g.fillText('残り ' + s.wall.length, 256, 262);
  g.fillStyle = '#ffe08a'; g.fillText(s.honba + '本場 ・ 供託 ' + s.kyotaku, 256, 302);
  for (let rel = 0; rel < 4; rel++) {
    const seat = (me + rel) % 4;
    g.save(); g.translate(256, 256); g.rotate(-rel * Math.PI / 2);
    const turn = s.phase === 'play' && s.turn === seat;
    if (turn) { g.fillStyle = 'rgba(255,214,74,.95)'; g.shadowColor = '#ffd24a'; g.shadowBlur = 18; g.fillRect(-130, 196, 260, 8); g.shadowBlur = 0; }
    g.fillStyle = turn ? '#fff2a8' : '#ffffff'; g.font = '900 40px "Zen Kaku Gothic New","Noto Sans CJK JP",sans-serif';
    g.fillText(String(s.scores[seat]), 0, 160);
    if (s.players[seat].riichi) { g.fillStyle = '#fff'; g.fillRect(-60, 104, 120, 12); g.fillStyle = '#c3202c'; g.beginPath(); g.arc(0, 110, 5, 0, 7); g.fill(); }
    // wind tag at corner
    const wd = MJ.HONOR[MJ.seatWind(s, seat) - 27];
    const dealer = seat === s.dealer;
    g.fillStyle = dealer ? '#c3202c' : '#f3e6c8';
    if (turn) { g.shadowColor = '#ffd24a'; g.shadowBlur = 22; }
    g.fillRect(-236, 180, 56, 56); g.shadowBlur = 0;
    g.fillStyle = dealer ? '#ffffff' : '#1b1214'; g.font = '900 40px "Zen Old Mincho","Noto Serif CJK JP",serif'; g.fillText(wd, -208, 210);
    g.restore();
  }
  plateTex.needsUpdate = true;
}

// ------------------------------------------------ tile objects
function makeTile(kind) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(bodyGeo, bodyMat));
  g.add(new THREE.Mesh(backGeo, backMat));
  const f = new THREE.Mesh(faceGeo, kind >= 0 ? faceMats[kind] : blankMat); f.position.z = D / 2 + 0.004; g.add(f);
  g.userData = { face: f, kind };
  scene.add(g);
  return { g, kind, tp: new THREE.Vector3(), tq: new THREE.Quaternion(), ts: 1, seen: true };
}
function setKind(o, kind) { if (o.kind !== kind) { o.kind = kind; o.g.userData.face.material = kind >= 0 ? faceMats[kind] : blankMat; } }
function quat(x, y, z) { const e = new window.THREE.Euler(x, y, z, 'YXZ'); return new window.THREE.Quaternion().setFromEuler(e); }

// layout in seat-relative frame, then rotate by rel*90°
function layout(s, me, opt) {
  const out = [];
  const ext = [99, -99];
  const reveal = s.phase !== 'play';
  for (let rel = 0; rel < 4; rel++) {
    const seat = (me + rel) % 4, p = s.players[seat];
    const ang = rel * Math.PI / 2;
    const put = (key, kind, x, y, z, rx, ry, sc) => {
      const c = Math.cos(ang), sn = Math.sin(ang);
      out.push({ key, kind, p: [x * c + z * sn, y, -x * sn + z * c], r: [rx, ry + ang], s: sc || 1, seat, rel });
    };
    // river
    const f = rel === 0 ? 1 : 1.1;
    let col = 0, row = 0, x = -3 * f;
    const ri = p.river.findIndex(r => r.rc);
    let sideI = ri;
    if (ri >= 0 && p.river[ri].called) sideI = p.river.findIndex((r, i) => i > ri && !r.called);
    p.river.forEach((r, i) => {
      if (r.called) return;
      if (col === 6 && row < 2) { col = 0; row++; x = -3 * f; }
      const side = i === sideI;
      const wdt = side ? H * f : W * f;
      const z = 3.85 + row * (H * f + 0.02) + H * f / 2 + (side ? (H - W) * f / 2 : 0);
      put('r' + seat + '_' + i, r.t, x + wdt / 2, D * f / 2, z, -Math.PI / 2, side ? Math.PI / 2 : 0, f);
      x += wdt + 0.02 * f; col++;
    });
    // melds (flat) from right edge
    let mx = 10.9;
    p.melds.forEach((m, mi) => {
      const ts = m.tiles.slice();
      const fromRel = (m.from - seat + 4) % 4; // 1 shimocha 2 toimen 3 kamicha
      let sideIdx = m.type === 'ankan' ? -1 : fromRel === 3 ? 0 : fromRel === 2 ? 1 : ts.length - 1;
      if (m.type === 'kakan' || m.type === 'minkan') sideIdx = fromRel === 3 ? 0 : fromRel === 2 ? 1 : 3;
      for (let j = ts.length - 1; j >= 0; j--) {
        const side = j === sideIdx;
        const wdt = side ? H * 0.9 : W * 0.9;
        const hidden = m.type === 'ankan' && (j === 0 || j === 3);
        put('m' + seat + '_' + mi + '_' + j, ts[j], mx - wdt / 2, D * 0.9 / 2, 11.15 + (side ? (H - W) * 0.45 : 0), hidden ? Math.PI / 2 : -Math.PI / 2, side ? Math.PI / 2 : 0, 0.9);
        mx -= wdt + 0.02;
      }
      mx -= 0.25;
    });
    // hand
    const self = rel === 0;
    if (self && p.melds.length) ext[1] = Math.max(ext[1], 10.9);
    const showFace = self || reveal && (s.result && (s.result.type !== 'ryukyoku' ? s.result.seat === seat : s.result.tenpai[seat])) || (opt.revealAll && reveal);
    let hand = p.hand.slice();
    let drawn = null;
    if (s.phase === 'play' && s.turn === seat && s.drawn != null && s.step !== 'call') { const i = hand.lastIndexOf(s.drawn); hand.splice(i, 1); drawn = s.drawn; }
    const n = hand.length + (drawn != null ? 1 : 0);
    const gap = drawn != null ? 0.35 : 0;
    let hx = -(n * 1.02 + gap) / 2 - (p.melds.length ? 1.6 : 0.4);
    const list = drawn != null ? hand.concat([drawn]) : hand;
    list.forEach((k, i) => {
      if (drawn != null && i === list.length - 1) hx += gap;
      const key = 'h' + seat + '_' + i;
      if (showFace && reveal && !self) put(key, k, hx + 0.5, D / 2, 10.5, -Math.PI / 2, 0, 1);
      else if (self) {
        const lift = (i === opt.hover || i === opt.sel) ? 0.24 : 0;
        const tilt = mode === 'dual' ? -0.3 : -0.52;
        put(key, k, hx + 0.5, H / 2 + lift + 0.02, 10.75, tilt, 0, 1);
        ext[0] = Math.min(ext[0], hx); ext[1] = Math.max(ext[1], hx + 1);
        out[out.length - 1].slot = i;
      } else put(key, -1, hx + 0.5, H / 2, 10.75, 0, 0, 1);
      hx += 1.02;
    });
  }
  if (ext[0] < ext[1]) handExt = ext;
  return out;
}

let lastState = null, lastMe = 0, handExt = [-8, 8];
function update(s, me, opt) {
  if (!renderer) return;
  opt = opt || {};
  const prevHand = {}; // seat -> list of transforms by slot
  for (const [k, o] of tiles) if (k[0] === 'h') prevHand[k] = { p: o.g.position.clone(), q: o.g.quaternion.clone() };
  const L = layout(s, me, opt);
  const seen = new Set();
  handSlots = [];
  const now = performance.now();
  for (const it of L) {
    seen.add(it.key);
    let o = tiles.get(it.key);
    const q = quat(it.r[0], it.r[1], 0);
    const pv = new THREE.Vector3(it.p[0], it.p[1], it.p[2]);
    if (!o) {
      o = makeTile(it.kind); tiles.set(it.key, o);
      let from = null;
      if (it.key[0] === 'r' && s.lastDiscard && lastState) {
        const seat = it.seat; const pr = lastState.players[seat];
        const slot = seat === me && opt.clickedSlot != null ? opt.clickedSlot : pr.hand.length - 1;
        from = prevHand['h' + seat + '_' + slot];
      }
      if (it.key[0] === 'm' && lastState) from = null;
      if (from) { o.g.position.copy(from.p); o.g.quaternion.copy(from.q); o.g.scale.setScalar(1); addAnim(o, pv, q, it.s, 950, now, true, it.rel * Math.PI / 2); }
      else { o.g.position.copy(pv); o.g.quaternion.copy(q); o.g.scale.setScalar(it.s); }
    } else {
      setKind(o, it.kind);
      if (!o.tp.equals(pv) || !o.tq.equals(q)) addAnim(o, pv, q, it.s, it.key[0] === 'h' ? 120 : 180, now);
    }
    o.tp.copy(pv); o.tq.copy(q); o.ts = it.s;
    if (it.slot != null) handSlots.push({ g: o.g, slot: it.slot });
  }
  for (const [k, o] of tiles) if (!seen.has(k)) { scene.remove(o.g); tiles.delete(k); }
  // リーチ棒（落ちてくる）
  for (let rel = 0; rel < 4; rel++) {
    const seat = (me + rel) % 4, on = s.phase === 'play' && s.players[seat].riichi;
    let st = sticks[seat];
    if (on && !st) {
      st = sticks[seat] = makeStick();
      const ang = rel * Math.PI / 2, x = 0, z = 3.5;
      st.position.set(x * Math.cos(ang) + z * Math.sin(ang), 3.2, -x * Math.sin(ang) + z * Math.cos(ang));
      st.rotation.set(0, ang + 0.9, 0.6);
      st.userData = { t0: now, ang, target: st.position.clone().setY(0.05) };
      shakeT = now + 300;
    } else if (!on && st) { scene.remove(st); sticks[seat] = null; }
  }
  // 直前の捨て牌に光る枠
  if (!lastMark) { const sh = roundedShape(W + 0.26, H + 0.26, 0.2); sh.holes.push(roundedShape(W + 0.06, H + 0.06, 0.14)); lastMark = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, depthWrite: false })); scene.add(lastMark); }
  const ld = s.lastDiscard, lp = ld && s.players[ld.seat];
  const lo = ld && lp.river.length && !lp.river[lp.river.length - 1].called ? tiles.get('r' + ld.seat + '_' + (lp.river.length - 1)) : null;
  lastMark.userData.obj = s.phase === 'play' ? lo : null; lastMark.visible = false;
  if (lo) { lastMark.position.set(lo.tp.x, 0.015, lo.tp.z); lastMark.quaternion.copy(lo.tq); lastMark.scale.setScalar(lo.ts); }
  doraKinds = []; for (let i = 0; i <= s.kanCount; i++) doraKinds.push(MJ.doraOf(s.doraInd[i]));
  faceMats.forEach((m, k) => { if (!doraKinds.includes(k)) { m.emissive.setHex(0); m.emissiveIntensity = 0; } });
  if (!haloGeo) { const sh = roundedShape(W + 0.12, H + 0.12, 0.18); sh.holes.push(roundedShape(W - 0.02, H - 0.02, 0.13)); haloGeo = new THREE.ShapeGeometry(sh, 6); haloMat = new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }); }
  for (const [, o] of tiles) {
    const want = o.kind >= 0 && doraKinds.includes(o.kind);
    if (want && !o.halo) { o.halo = new THREE.Mesh(haloGeo, haloMat); o.halo.position.z = D / 2 + 0.008; o.g.add(o.halo); }
    else if (!want && o.halo) { o.g.remove(o.halo); o.halo = null; }
  }
  drawPlate(s, me);
  lastState = s; lastMe = me;
  kick();
}
const ripples = [];
// 動物（ねこ）の腕：席ごとに毛の色を変える
const FURS = [
  { fur: 0xfff3e2, stripe: 0xf0d8bc, name: 'しろねこ' },
  { fur: 0xe07a22, stripe: 0xa8500e, name: 'ちゃとら' },
  { fur: 0x878b96, stripe: 0x55596a, name: 'さばとら' },
  { fur: 0x6b3d20, stripe: 0x442410, name: 'こげちゃ' },
];
const pawMatCache = {};
function pawMats(i) {
  if (!pawMatCache[i]) pawMatCache[i] = {
    fur: new THREE.MeshStandardMaterial({ color: FURS[i].fur, roughness: 0.95 }),
    stripe: new THREE.MeshStandardMaterial({ color: FURS[i].stripe, roughness: 0.95 }),
    pad: new THREE.MeshStandardMaterial({ color: 0xff9db5, roughness: 0.55 }),
  };
  if (!pawMatCache[i].lin) { pawMatCache[i].lin = 1; ['fur', 'stripe', 'pad'].forEach(k => pawMatCache[i][k].color.convertSRGBToLinear()); }
  return pawMatCache[i];
}
function makeHand(rel) {
  const M = pawMats(rel || 0);
  const g = new THREE.Group();
  // まるい手（グー）
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 18), M.fur); paw.scale.set(1.0, 0.62, 1.0); paw.position.set(0, 0.08, 0.05); g.add(paw);
  // 指（4つのふくらみ）と肉球
  const fingers = [];
  [-0.36, -0.12, 0.12, 0.36].forEach((x, k) => {
    const f = new THREE.Group(); f.position.set(x, 0.12, -0.4);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), M.fur); toe.scale.set(0.95, 0.85, 1.05); toe.position.z = -0.08; f.add(toe);
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), M.pad); bean.scale.set(1, 0.6, 1); bean.position.set(0, -0.12, -0.12); f.add(bean);
    g.add(f); fingers.push(f);
  });
  const big = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), M.pad); big.scale.set(1.3, 0.45, 1); big.position.set(0, -0.2, 0.08); g.add(big);
  const thumb = new THREE.Group(); g.add(thumb);
  // ふわふわの腕としま模様
  const tilt = Math.PI / 2 - 0.25;
  const armG = new THREE.Group(); armG.position.set(0, 0.6, 2.05); armG.rotation.x = tilt; g.add(armG);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 2.2, 24), M.fur); arm.position.y = -0.8; armG.add(arm);
  const end = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), M.fur); end.scale.set(1, 0.55, 1); end.position.y = 0.3; armG.add(end);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 12), M.fur); tip.position.y = -1.9; armG.add(tip);
  if (rel === 1 || rel === 2) for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.08, 8, 26), M.stripe); st.rotation.x = Math.PI / 2; st.position.y = -1.25 + k * 0.6; armG.add(st); }
  // 毛のふさ
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), M.fur); tuft.position.set(Math.cos(a) * 0.6, -1.55, Math.sin(a) * 0.6); armG.add(tuft); }
  g.userData = { fingers, thumb };
  g.scale.setScalar(1.1);
  scene.add(g);
  return g;
}
function ripple(p) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.55, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z); scene.add(m); ripples.push({ m, t0: performance.now() });
}
function addAnim(o, p, q, sc, dur, now, toss, ang) {
  for (let i = anims.length - 1; i >= 0; i--) if (anims[i].o === o) { if (anims[i].hand) scene.remove(anims[i].hand); anims.splice(i, 1); }
  const red = document.body.classList.contains('reduce');
  anims.push({ o, p0: o.g.position.clone(), q0: o.g.quaternion.clone(), s0: o.g.scale.x, p, q, s: sc, t0: now, dur: red ? 1 : dur, toss: toss && !red, ang: ang || 0, hand: toss && !red ? makeHand(Math.round((ang || 0) / (Math.PI / 2)) % 4) : null });
}

// ------------------------------------------------ cameras & render
function rectOf(el) { const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, cb: b }; }
function setMode(m) { mode = m; if (lastState) update(lastState, lastMe, {}); }
function fitCams(rm, rh) {
  const fov = 30, t = Math.tan(fov * Math.PI / 360);
  const aT = rm.w / Math.max(1, rm.h);
  const R = 10.9;
  const hgt = R / t / Math.min(1, aT);
  camTop.aspect = aT; camTop.fov = fov; camTop.position.set(0, hgt, 0); camTop.lookAt(0, 0, 0); camTop.near = 1; camTop.far = hgt + 40; camTop.updateProjectionMatrix();
  if (rh) {
    const aH = rh.w / Math.max(1, rh.h);
    const cx = (handExt[0] + handExt[1]) / 2, hw = (handExt[1] - handExt[0]) / 2 + 0.7;
    const dist = Math.max(hw / (t * aH), 1.45 / t);
    const dir = new THREE.Vector3(0, 0.5, 1).normalize();
    camHand.aspect = aH; camHand.position.set(cx, 0.62, 10.8).addScaledVector(dir, dist); camHand.lookAt(cx, 0.62, 10.8); camHand.updateProjectionMatrix();
  }
  fitSingle(aT);
}
let singleKey = '';
const singlePos = new window.THREE.Vector3(), singleTarget = new window.THREE.Vector3();
function fitSingle(aS) {
  const ext = '';
  const key = aS.toFixed(3);
  if (key === singleKey) { camSingle.aspect = aS; camSingle.position.copy(singlePos); camSingle.lookAt(singleTarget); camSingle.updateProjectionMatrix(); return; }
  singleKey = key;
  const target = new THREE.Vector3(0, 0, 2.6);
  const dir = new THREE.Vector3(0, 1.3, 0.85).normalize();
  const sx = aS < 1 ? 7.0 : 8.6;
  const hx0 = aS < 1 ? -6.4 : -9.6, hx1 = aS < 1 ? 6.4 : 11.4, hz = aS < 1 ? 9.2 : 11.6;
  const pts = [[-4.2, 0, -7.4], [4.2, 0, -7.4], [hx0, 1.4, hz], [hx1, 1.4, hz], [hx0, 0, hz + 0.3], [hx1, 0, hz + 0.3], [-sx, 0, 1], [sx, 0, 1]].map(a => new THREE.Vector3(a[0], a[1], a[2]));
  camSingle.aspect = aS; camSingle.fov = 40;
  let lo = 4, hi = 60;
  for (let it = 0; it < 22; it++) {
    const d = (lo + hi) / 2;
    camSingle.position.copy(target).addScaledVector(dir, d); camSingle.lookAt(target); camSingle.updateMatrixWorld(); camSingle.updateProjectionMatrix();
    const ok = pts.every(p => { const v = p.clone().project(camSingle); return Math.abs(v.x) <= 0.97 && Math.abs(v.y) <= 0.96 && v.z < 1; });
    if (ok) hi = d; else lo = d;
  }
  camSingle.position.copy(target).addScaledVector(dir, hi); camSingle.lookAt(target); camSingle.updateProjectionMatrix();
  singlePos.copy(camSingle.position); singleTarget.copy(target);
}
function kick() { if (!raf && running) raf = requestAnimationFrame(frame); }
function start() { running = true; kick(); }
function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
function frame(now) {
  raf = 0; if (!running) return;
  const cb = canvas.getBoundingClientRect();
  const w = Math.round(cb.width), h = Math.round(cb.height);
  if (w < 2 || h < 2) { raf = requestAnimationFrame(frame); return; }
  const sz = renderer.getSize(new THREE.Vector2());
  if (sz.x !== w || sz.y !== h) renderer.setSize(w, h, false);
  // anims
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]; let t = Math.min(1, (now - a.t0) / a.dur);
    if (a.toss) {
      // 打牌：手が伸びて牌をつまみ、河へ運んで置き、手を戻す
      const R = 0.2, C = 0.84, P = 0.9;
      const sn = Math.sin(a.ang), cs = Math.cos(a.ang);
      const off = (lx, ly, lz) => new THREE.Vector3(lx * cs + lz * sn, ly, -lx * sn + lz * cs);
      const tp = new THREE.Vector3(); let rot = 0, sc = a.s0, y = 0;
      if (t < R) { tp.copy(a.p0); }
      else if (t < C) {
        const u = (t - R) / (C - R);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        tp.lerpVectors(a.p0, a.p, e); y = Math.sin(Math.PI * u) * 1.1;
        rot = Math.min(1, u / 0.35); rot = rot * rot * (3 - 2 * rot);
        sc = a.s0 + (a.s - a.s0) * e;
      } else {
        const b = Math.min(1, (t - C) / (P - C));
        tp.copy(a.p); y = t < P ? Math.sin(Math.PI * b) * 0.08 : 0; rot = 1; sc = a.s;
        if (!a.landed) { a.landed = true; ripple(a.p); }
      }
      a.o.g.position.copy(tp); a.o.g.position.y += y;
      a.o.g.quaternion.copy(a.q0).slerp(a.q, rot);
      a.o.g.scale.setScalar(sc);
      if (a.hand) {
        const grip = a.o.g.position.clone().add(off(0, 0.55 + (1 - rot) * 0.45, 0.42 + (1 - rot) * 0.1));
        const rest = a.p0.clone().add(off(0.6, 2.6, 4.2));
        const hp = new THREE.Vector3();
        let pinch = 1;
        if (t < R) { const u = t / R, e = 1 - Math.pow(1 - u, 2.5); hp.lerpVectors(rest, grip, e); pinch = e; }
        else if (t < P) hp.copy(grip);
        else { const u = (t - P) / (1 - P), e = u * u; hp.lerpVectors(grip, a.p.clone().add(off(0.6, 2.6, 4.2)), e); pinch = 1 - e; }
        a.hand.position.copy(hp);
        a.hand.rotation.set(0, a.ang, 0);
        a.hand.userData.fingers.forEach(f => { f.rotation.x = -0.1 - 0.5 * pinch; });
      }
    } else {
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      a.o.g.position.lerpVectors(a.p0, a.p, e); a.o.g.quaternion.copy(a.q0).slerp(a.q, e); a.o.g.scale.setScalar(a.s0 + (a.s - a.s0) * e);
    }
    if (t >= 1) { if (a.hand) { scene.remove(a.hand); } anims.splice(i, 1); }
  }
  if (haloMat) haloMat.opacity = 0.28 + 0.12 * Math.sin(now / 420);
  if (doraKinds.length) { const k = 0.12 + 0.06 * Math.sin(now / 420); for (const d of doraKinds) { const m = faceMats[d]; m.emissive.setHex(0xffc23a); m.emissiveIntensity = k; } }
  for (const st of sticks) if (st && st.userData.t0 != null) {
    const u = Math.min(1, (now - st.userData.t0) / (document.body.classList.contains('reduce') ? 1 : 520));
    const e = u * u; st.position.y = 3.2 + (0.05 - 3.2) * e + (u >= 1 ? 0 : 0);
    st.rotation.set(0, st.userData.ang + 0.9 * (1 - e), 0.6 * (1 - e));
    if (u >= 1) { st.userData.t0 = null; st.rotation.set(0, st.userData.ang, 0); st.position.y = 0.05; ripple(st.position); shakeT = now + 250; }
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i], t = (now - r.t0) / 380;
    if (t >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); ripples.splice(i, 1); continue; }
    r.m.scale.setScalar(0.6 + t * 1.6); r.m.material.opacity = 0.55 * (1 - t);
  }
  const vm = host.querySelector('#viewMain'), vh = host.querySelector('#viewHand');
  const rm = rectOf(vm), rh = mode === 'dual' ? rectOf(vh) : null;
  fitCams(rm, rh);
  // shake & focus
  let busy = anims.length > 0;
  const main = mode === 'dual' ? camTop : camSingle;
  if (shakeT > now) { const k = (shakeT - now) / 380 * 0.18; main.position.x += (Math.random() - .5) * k; main.position.z += (Math.random() - .5) * k; busy = true; }
  if (focus && focus.until > now) {
    const p = Math.sin(Math.min(1, (now - focus.t0) / (focus.until - focus.t0)) * Math.PI);
    const ang = focus.rel * Math.PI / 2; const tx = Math.sin(ang) * 6, tz = Math.cos(ang) * 6;
    const base = mode === 'dual' ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, 3.2);
    const look = base.clone().lerp(new THREE.Vector3(tx, 0, tz), p * 0.35);
    main.position.lerp(look.clone().add(main.position.clone().sub(base).multiplyScalar(0.8)), p * 0.6);
    main.lookAt(look);
    busy = true;
  }
  if (lastMark) { const lo = lastMark.userData.obj; lastMark.visible = !!lo && !anims.some(a => a.o === lo && a.toss && !a.landed); }
  if (seatCb && lastState) {
    const pts = [];
    for (let rel = 0; rel < 4; rel++) {
      const ang = rel * Math.PI / 2;
      const lx = rel === 0 ? handExt[0] + 1.2 : 0, lz = rel === 0 ? 10.75 : 10.75, ly = rel === 0 ? H + 0.6 : H + 0.7;
      const wx = lx * Math.cos(ang) + lz * Math.sin(ang), wz = -lx * Math.sin(ang) + lz * Math.cos(ang);
      const q = new THREE.Vector3(wx, ly, wz).project(main);
      pts.push([rm.x + (q.x + 1) / 2 * rm.w, rm.y + (1 - q.y) / 2 * rm.h, q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05]);
    }
    seatCb(pts, mode);
  }
  if (anchorCb && lastState) {
    const v = new THREE.Vector3(handExt[1] - 0.5, H + 0.75, 10.75).project(main);
    const pr = (x, y, z) => { const q = new THREE.Vector3(x, y, z).project(main); return [rm.x + (q.x + 1) / 2 * rm.w, rm.y + (1 - q.y) / 2 * rm.h]; };
    const a1 = pr(handExt[0], H + 0.45, 10.4), a2 = pr(handExt[1], H + 0.45, 10.4);
    anchorCb(rm.x + (v.x + 1) / 2 * rm.w, rm.y + (1 - v.y) / 2 * rm.h, mode, (a1[0] + a2[0]) / 2, Math.min(a1[1], a2[1]));
  }
  renderer.setScissorTest(true);
  renderer.setClearColor(0xf1edef, 1);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.clear();
  const draw = (r, cam) => { const y = h - r.y - r.h; renderer.setViewport(r.x, y, r.w, r.h); renderer.setScissor(r.x, y, r.w, r.h); renderer.render(scene, cam); };
  draw(rm, main);
  if (rh) { renderer.setClearColor(0xf1edef, 1); const y = h - rh.y - rh.h; renderer.setScissor(rh.x, y, rh.w, rh.h); renderer.clear(); draw(rh, camHand); }
  renderer.setScissorTest(false);
  if (busy || running) raf = requestAnimationFrame(frame);
}

// ------------------------------------------------ picking
const ray = window.THREE ? new window.THREE.Raycaster() : null;
function pick(ev) {
  if (!renderer) return -1;
  const vm = host.querySelector('#viewMain'), vh = host.querySelector('#viewHand');
  const r = mode === 'dual' ? rectOf(vh) : mode === 'single' ? rectOf(vm) : null;
  if (!r) return -1;
  const x = ev.clientX - r.cb.left - r.x, y = ev.clientY - r.cb.top - r.y;
  if (x < 0 || y < 0 || x > r.w || y > r.h) return -1;
  const cam = mode === 'dual' ? camHand : camSingle;
  ray.setFromCamera(new THREE.Vector2(x / r.w * 2 - 1, -(y / r.h) * 2 + 1), cam);
  const hits = ray.intersectObjects(handSlots.map(h => h.g), true);
  if (!hits.length) return -1;
  let o = hits[0].object; while (o.parent && !handSlots.some(h => h.g === o)) o = o.parent;
  const hs = handSlots.find(h => h.g === o);
  return hs ? hs.slot : -1;
}
function setHover(slot, ev) { if (slot !== hoverSlot) { hoverSlot = slot; hoverCb && hoverCb(slot, ev); } else if (ev && hoverCb && slot >= 0) hoverCb(slot, ev, true); }
function onMove(ev) { if (ev.pointerType === 'touch') return; setHover(pick(ev), ev); canvas.style.cursor = hoverSlot >= 0 ? 'pointer' : 'default'; }
function onUp(ev) { const s = pick(ev); if (s >= 0 && clickCb) clickCb(s, ev.pointerType, ev); }
function shake() { shakeT = performance.now() + 380; kick(); }
function focusSeat(rel, ms) { if (document.body.classList.contains('reduce')) return; const t = performance.now(); focus = { rel, t0: t, until: t + (ms || 1400) }; kick(); }

window.V3 = { onSeats: f => seatCb = f, demoHand: (x, z, r) => { const h = makeHand(r || 0); h.position.set(x, 1.0, z); h.userData.fingers.forEach(f => f.rotation.x = -0.8); kick(); return 1; }, onAnchor: f => anchorCb = f, debug: () => [...tiles].map(([k, o]) => k + ':' + o.g.position.toArray().map(v => v.toFixed(1)).join(',')), init, ok, update, setMode, start, stop, shake, focusSeat, onHover: f => hoverCb = f, onClick: f => clickCb = f, kick };
})();
