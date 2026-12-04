/* 説明タブ（あがり方・役・点数・何切る） */
(function () {
'use strict';
const T = s => `<div class="tiles">${MJT.row(s)}</div>`;
const TS = s => `<div class="tiles sm">${MJT.row(s)}</div>`;
const $ = (s, r) => (r || document).querySelector(s);

// ---------------------------------------------------------------- あがり方
function renderBasics() {
  $('#p-basics').innerHTML = `
<h2>あがり方</h2>
<div class="card lv-basic">
  <p><b>麻雀は、14枚の牌で「決まった形」を先に作った人が勝つゲーム</b>です。形ができることを「あがり（和了）」と言います。</p>
  <p>基本の形は <span class="pill">まとまり×4</span>＋<span class="pill">ペア×1</span> です。</p>
  ${T('123m456p789s111z22z')}
  <p class="muted">↑ 3枚のまとまりが4つ（一二三萬・四五六筒・七八九索・東東東）と、同じ牌2枚のペア（南南）。</p>
</div>
<div class="grid2">
  <div class="card"><h3>牌の種類</h3>
    <p class="lv-basic">数字の牌が3種類（1〜9）と、文字の牌（字牌）があります。同じ牌は4枚ずつ、全部で136枚です。</p>
    <p class="lv-pro">数牌27種×4、字牌7種×4の計136枚（本アプリは赤ドラなし）。</p>
    <p><b>萬子（マンズ）</b></p>${TS('123456789m')}
    <p><b>筒子（ピンズ）</b></p>${TS('123456789p')}
    <p><b>索子（ソーズ）</b></p>${TS('123456789s')}
    <p><b>字牌（ツーパイ）</b> 東南西北・白發中</p>${TS('1234567z')}
  </div>
  <div class="card"><h3>まとまり（面子）の種類</h3>
    <p><b>順子（シュンツ）</b>：同じ種類で数字が続く3枚</p>${TS('345p')}
    <p><b>刻子（コーツ）</b>：まったく同じ牌3枚</p>${TS('777s')}
    <p><b>槓子（カンツ）</b>：同じ牌4枚。「カン」と宣言して使います</p>${TS('5555z')}
    <p><b>雀頭（ジャントウ）</b>：同じ牌2枚のペア</p>${TS('99m')}
    <p class="lv-basic muted">字牌は数字ではないので、順子にはなりません。</p>
  </div>
</div>
<div class="card"><h3>1回の手番でやること</h3>
  <ol class="lv-basic"><li>山から1枚とる（ツモ）→ 手牌が14枚になる</li><li>いらない牌を1枚すてる（打牌）→ 13枚に戻る</li><li>これをくり返して、形を完成させます</li></ol>
  <p class="lv-basic">あと1枚であがれる状態を<b>テンパイ（聴牌）</b>、あがれる牌を<b>待ち</b>と言います。</p>
  <p class="lv-pro">手番は反時計回り。流れ：配牌13枚 → ツモ → 打牌。あがりに必要な残り枚数を「向聴（シャンテン）数」で表し、テンパイは0向聴です。</p>
</div>
<div class="grid2">
  <div class="card"><h3>ツモとロン</h3>
    <p><b>ツモ</b>：自分で引いた牌であがる。点数はほかの3人が分けて払います。</p>
    <p><b>ロン</b>：ほかの人が捨てた牌であがる。点数は捨てた人が1人で払います。</p>
    <p class="lv-basic">あがるには<b>役（やく）</b>が1つ以上必要です（「役」タブを見てね）。</p>
    <p class="lv-pro">複数人のロンは「頭ハネ」：放銃者から見て下家側に近い1人だけがあがります（ダブロンなし）。</p>
  </div>
  <div class="card"><h3>リーチ</h3>
    <p class="lv-basic">鳴かずにテンパイしたら「リーチ」と宣言できます。1000点を場に出す代わりに、それだけで役が1つ付きます。リーチ後は手牌を変えられません。</p>
    <p class="lv-pro">条件：門前・テンパイ・持ち点1000点以上・山が4枚以上。一発（1巡以内のあがり）と裏ドラが付きます。リーチ後の暗槓は待ちが変わらない場合だけ可能です。</p>
  </div>
  <div class="card"><h3>鳴き（ポン・チー・カン）</h3>
    <p><b>ポン</b>：誰かが捨てた牌で、同じ牌3枚を作る。</p>
    <p><b>チー</b>：左隣（上家）が捨てた牌で、順子を作る。</p>
    <p><b>カン</b>：同じ牌4枚を作る。補充の牌（嶺上牌）を1枚とります。</p>
    <p class="lv-basic muted">鳴くと早く形ができますが、使えなくなる役があります。</p>
    <p class="lv-pro">本アプリは「食い替え禁止」：鳴いた牌と同じ牌や、チーで両側にあたる牌はその巡に切れません。大明槓・暗槓・加槓に対応。加槓の牌は槍槓でロンできます。</p>
  </div>
  <div class="card"><h3>フリテン</h3>
    <p class="lv-basic">自分が捨てた牌が待ちに入っていると、<b>ロンできません</b>（ツモならOK）。待ちを確かめてから捨てましょう。</p>
    <div class="lv-pro"><p>3種類あります。</p><ul><li>捨て牌フリテン：自分の河に待ち牌がある</li><li>同巡内フリテン：ロンを見逃すと、次に自分が打牌するまでロン不可</li><li>リーチ後フリテン：リーチ後に見逃すと、その局はずっとロン不可</li></ul></div>
  </div>
</div>
<div class="card lv-pro"><h3>待ちの種類</h3>
  <div class="grid2">
    <div><b>両面（リャンメン）</b> 2面待ち ${TS('23m')} 1萬・4萬</div>
    <div><b>嵌張（カンチャン）</b> 真ん中待ち ${TS('46p')} 5筒</div>
    <div><b>辺張（ペンチャン）</b> 端待ち ${TS('89s')} 7索</div>
    <div><b>単騎（タンキ）</b> 雀頭待ち ${TS('5z')} 白</div>
    <div><b>双碰（シャンポン）</b> 対子2組 ${TS('22m77p')} 2萬・7筒</div>
    <div><b>多面待ち</b> ${TS('2345678s')} 2・5・8索</div>
  </div>
  <p class="muted">嵌張・辺張・単騎は符が+2されます（平和にはならない）。</p>
</div>
<div class="grid2">
  <div class="card"><h3>特別な形</h3><p><b>七対子</b>：ペア7組。</p>${TS('1199m3377p55s2266z')}<p><b>国士無双</b>：1・9・字牌を全種類（1つはペア）。役満です。</p>${TS('19m19p19s12345677z')}</div>
  <div class="card"><h3>このアプリの対局ルール</h3>
    <ul><li>東風戦（東1〜東4局）、25,000点持ち</li><li>30,000点以上でトップの親はあがりやめ／マイナスで終了</li><li>流局時はテンパイ料3,000点、親テンパイで連荘</li><li>本場は1本につき300点、供託はあがった人へ</li><li>赤ドラ・途中流局・ダブロン・パオ・ウマオカはなし</li></ul>
  </div>
</div>`;
}

// ---------------------------------------------------------------- 役
const YAKU = [
  { n: '立直', r: 'リーチ', h: 1, o: 0, ex: '234m567p34588s22z', b: '鳴かずにテンパイして宣言する。いちばん基本の役。', p: '供託1000点。一発・裏ドラの権利が付く。' },
  { n: '一発', r: 'イッパツ', h: 1, o: 0, ex: '', b: 'リーチ後、1巡以内（次の自分の打牌まで）にあがる。', p: '途中に誰かが鳴くと消える。' },
  { n: '門前清自摸和', r: 'メンゼンツモ', h: 1, o: 0, ex: '', b: '鳴かずに、自分で引いてあがる。', p: '平和と複合可（ツモ平和は20符）。' },
  { n: '断幺九', r: 'タンヤオ', h: 1, o: 1, ex: '234m456p678s345s66p', b: '2〜8の数牌だけで作る。字牌・1・9を使わない。', p: '鳴いてもOK（喰いタン）。' },
  { n: '平和', r: 'ピンフ', h: 1, o: 0, ex: '234m456p678s34s99p', b: '順子4つ＋役牌でない雀頭で、両面待ち。', p: '符のつかない形。ロン30符、ツモ20符。' },
  { n: '一盃口', r: 'イーペーコー', h: 1, o: 0, ex: '223344m567p789s11z', b: '同じ順子を2つ作る（鳴かずに）。', p: '' },
  { n: '役牌', r: 'ヤクハイ', h: 1, o: 1, ex: '555z', b: '白・發・中、自分の風、場の風（東）を3枚そろえる。', p: '東場の親の東はダブ東で2翻。' },
  { n: '海底摸月', r: 'ハイテイ', h: 1, o: 1, ex: '', b: '山の最後の牌をツモってあがる。', p: '嶺上牌は対象外。' },
  { n: '河底撈魚', r: 'ホウテイ', h: 1, o: 1, ex: '', b: '最後に捨てられた牌でロンする。', p: '' },
  { n: '嶺上開花', r: 'リンシャンカイホウ', h: 1, o: 1, ex: '', b: 'カンのあとの補充牌であがる。', p: '' },
  { n: '槍槓', r: 'チャンカン', h: 1, o: 1, ex: '', b: 'ほかの人の加槓した牌でロンする。', p: '' },
  { n: 'ダブル立直', r: 'ダブルリーチ', h: 2, o: 0, ex: '', b: '最初の打牌でリーチする（誰も鳴いていないとき）。', p: '' },
  { n: '七対子', r: 'チートイツ', h: 2, o: 0, ex: '1199m3377p55s2266z', b: 'ペアを7組作る。', p: '25符固定。同じ牌4枚は2組と数えない。' },
  { n: '三色同順', r: 'サンショク', h: 2, o: 1, ex: '123m123p123s', b: '萬子・筒子・索子で同じ数字の順子を作る。', p: '鳴くと1翻（食い下がり）。' },
  { n: '一気通貫', r: 'イッツー', h: 2, o: 1, ex: '123456789s', b: '同じ種類で1〜9をつなげる。', p: '鳴くと1翻。' },
  { n: '混全帯幺九', r: 'チャンタ', h: 2, o: 1, ex: '123m789p999s11z', b: 'すべてのまとまりと雀頭に、1・9・字牌が入っている。', p: '鳴くと1翻。' },
  { n: '対々和', r: 'トイトイ', h: 2, o: 2, ex: '222m555p888s666z', b: 'まとまりを全部、刻子（同じ牌3枚）にする。', p: '' },
  { n: '三暗刻', r: 'サンアンコー', h: 2, o: 2, ex: '222m555p888s', b: '鳴かずに作った刻子を3つ。', p: 'ロンで完成した刻子は暗刻に数えない。' },
  { n: '三色同刻', r: 'サンショクドーコー', h: 2, o: 2, ex: '444m444p444s', b: '3種類で同じ数字の刻子。', p: '' },
  { n: '三槓子', r: 'サンカンツ', h: 2, o: 2, ex: '', b: 'カンを3回する。', p: '' },
  { n: '小三元', r: 'ショウサンゲン', h: 2, o: 2, ex: '555666z77z', b: '白發中のうち2つを刻子、1つを雀頭。', p: '役牌2つと合わせて実質4翻。' },
  { n: '混老頭', r: 'ホンロウトウ', h: 2, o: 2, ex: '111m999p11z', b: '1・9・字牌だけで作る。', p: '対々和か七対子と必ず複合。' },
  { n: '二盃口', r: 'リャンペーコー', h: 3, o: 0, ex: '223344m667788p', b: '一盃口を2つ作る。', p: '七対子より優先。' },
  { n: '純全帯幺九', r: 'ジュンチャン', h: 3, o: 2, ex: '123m789p999s11p', b: 'すべてのまとまりと雀頭に1か9が入る（字牌なし）。', p: '鳴くと2翻。' },
  { n: '混一色', r: 'ホンイツ', h: 3, o: 2, ex: '123456m99m111z', b: '1種類の数牌と字牌だけで作る。', p: '鳴くと2翻。' },
  { n: '清一色', r: 'チンイツ', h: 6, o: 5, ex: '1123456789p99p', b: '1種類の数牌だけで作る。', p: '鳴くと5翻。' },
  { n: '国士無双', r: 'コクシムソウ', h: 13, o: 0, ex: '19m19p19s12345677z', b: '1・9・字牌13種類をそろえ、1つをペアに。', p: '役満。' },
  { n: '四暗刻', r: 'スーアンコー', h: 13, o: 0, ex: '222m555p888s666z', b: '鳴かずに刻子を4つ。', p: 'シャンポン待ちのロンは三暗刻＋対々和になる。' },
  { n: '大三元', r: 'ダイサンゲン', h: 13, o: 13, ex: '555666777z', b: '白・發・中をすべて刻子に。', p: '役満。' },
  { n: '小四喜・大四喜', r: 'スーシー', h: 13, o: 13, ex: '111222333z44z', b: '東南西北のうち3つ刻子＋1つ雀頭（小四喜）、4つ刻子（大四喜）。', p: '本アプリはどちらも役満1倍。' },
  { n: '字一色', r: 'ツーイーソー', h: 13, o: 13, ex: '', b: '字牌だけで作る。', p: '' },
  { n: '緑一色', r: 'リューイーソー', h: 13, o: 13, ex: '234666888s66z', b: '2・3・4・6・8索と發だけで作る。', p: '' },
  { n: '清老頭', r: 'チンロウトウ', h: 13, o: 13, ex: '', b: '1と9だけで作る。', p: '' },
  { n: '九蓮宝燈', r: 'チューレン', h: 13, o: 0, ex: '1112345678999m', b: '1種類で 1112345678999 ＋もう1枚。', p: '' },
  { n: '四槓子', r: 'スーカンツ', h: 13, o: 13, ex: '', b: 'カンを4回する。', p: '' },
  { n: '天和・地和', r: 'テンホー・チーホー', h: 13, o: 0, ex: '', b: '最初のツモであがる（親は天和、子は地和）。', p: '誰かが鳴いた後は不成立。' },
];
let yakuFilter = 0;
function renderYaku() {
  const groups = [[0, 'すべて'], [1, '1翻'], [2, '2翻'], [3, '3翻〜6翻'], [13, '役満']];
  const list = YAKU.filter(y => !yakuFilter || (yakuFilter === 3 ? y.h >= 3 && y.h <= 6 : y.h === yakuFilter));
  $('#p-yaku').innerHTML = `<h2>役</h2>
  <div class="card"><p class="lv-basic">あがるためには、役が<b>最低1つ</b>必要です。まずは<span class="pill">立直</span><span class="pill">断幺九</span><span class="pill">役牌</span>の3つを覚えると、ほとんどの手であがれます。</p>
  <p class="lv-pro">翻数は「門前／鳴き」。鳴くと成立しない役は「鳴き×」。役満は複合可（本アプリは13翻×個数）。ドラ・裏ドラは役ではありません。</p></div>
  <div class="row filters" role="group" aria-label="翻数で絞り込み">${groups.map(g => `<button data-f="${g[0]}" aria-pressed="${yakuFilter === g[0]}">${g[1]}</button>`).join('')}</div>
  <div class="yaku-list">${list.map(y => `<div class="yaku"><h4><span>${y.n} <small class="muted">${y.r}</small></span><span class="han">${y.h >= 13 ? '役満' : y.h + '翻'}${y.h < 13 ? (y.o ? '（鳴き' + y.o + '翻）' : '（鳴き×）') : (y.o ? '' : '（鳴き×）')}</span></h4>${y.ex ? TS(y.ex) : ''}<p>${y.b}</p>${y.p ? `<p class="lv-pro muted">${y.p}</p>` : ''}</div>`).join('')}</div>`;
  $('#p-yaku').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { yakuFilter = +b.dataset.f; renderYaku(); });
}

// ---------------------------------------------------------------- 点数
function renderScore() {
  const fus = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];
  const cell = (h, f, dealer) => {
    if (f === 20 && h === 1) return '—';
    if (f === 25 && h === 1) return '—';
    const r = MJ.payments(h, f, 0, dealer, false).ron;
    const t = MJ.payments(h, f, 0, dealer, true);
    const tt = dealer ? t.all + '∀' : t.otherPay + '/' + t.dealerPay;
    return (f === 20 ? '' : r) + (f === 25 && h < 2 ? '' : '<br><small>' + tt + '</small>');
  };
  const table = dealer => `<div class="tbl-wrap"><table><tr><th>符＼翻</th>${[1, 2, 3, 4].map(h => `<th>${h}翻</th>`).join('')}</tr>${fus.map(f => `<tr><th>${f}符</th>${[1, 2, 3, 4].map(h => `<td>${cell(h, f, dealer)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  $('#p-score').innerHTML = `<h2>点数</h2>
  <div class="card lv-basic"><p>点数は<b>翻（ハン）</b>と<b>符（フ）</b>で決まります。最初は「翻が多いほど高い」と覚えればOKです。</p>
  <div class="tbl-wrap"><table><tr><th></th><th>1翻</th><th>2翻</th><th>3翻</th><th>4翻</th><th>5翻</th><th>6〜7翻</th><th>8〜10翻</th><th>11〜12翻</th><th>役満</th></tr>
  <tr><th>子のロン（30符）</th><td>1000</td><td>2000</td><td>3900</td><td>7700</td><td>8000</td><td>12000</td><td>16000</td><td>24000</td><td>32000</td></tr>
  <tr><th>親のロン（30符）</th><td>1500</td><td>2900</td><td>5800</td><td>11600</td><td>12000</td><td>18000</td><td>24000</td><td>36000</td><td>48000</td></tr></table></div>
  <p class="muted">親は子の1.5倍。5翻以上は名前つき（満貫・跳満・倍満・三倍満・役満）。</p></div>
  <div class="card"><h3>点数計算機</h3>
    <div class="row"><label>翻 <select id="calcH">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(h => `<option>${h}</option>`).join('')}</select></label>
    <label>符 <select id="calcF">${fus.map(f => `<option ${f === 30 ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
    <label><input type="checkbox" id="calcD"> 親</label><label><input type="checkbox" id="calcT"> ツモ</label></div>
    <p id="calcOut" aria-live="polite" style="font-size:20px;font-weight:700"></p></div>
  <div class="card lv-pro"><h3>符の数え方</h3>
    <div class="tbl-wrap"><table><tr><th>項目</th><th>符</th></tr>
    <tr><td>副底</td><td>20</td></tr><tr><td>門前ロン</td><td>+10</td></tr><tr><td>ツモ（平和以外）</td><td>+2</td></tr>
    <tr><td>明刻 中張／幺九</td><td>2／4</td></tr><tr><td>暗刻 中張／幺九</td><td>4／8</td></tr>
    <tr><td>明槓 中張／幺九</td><td>8／16</td></tr><tr><td>暗槓 中張／幺九</td><td>16／32</td></tr>
    <tr><td>役牌の雀頭（連風牌は+4）</td><td>+2</td></tr><tr><td>嵌張・辺張・単騎</td><td>+2</td></tr>
    <tr><td>七対子</td><td>25（固定）</td></tr><tr><td>鳴き平和形のロン</td><td>30</td></tr></table></div>
    <p class="muted">合計は10符単位に切り上げ。基本点＝符×2<sup>(翻+2)</sup>。子ロン×4、親ロン×6、100点単位で切り上げ。</p></div>
  <div class="grid2 lv-pro"><div class="card"><h3>子の点数表</h3><p class="muted">上段ロン／下段ツモ（子/親）</p>${table(false)}</div>
  <div class="card"><h3>親の点数表</h3><p class="muted">上段ロン／下段ツモ（∀＝オール）</p>${table(true)}</div></div>
  <div class="card"><h3>本場と供託</h3><p>本場1本につき、ロンは+300点、ツモは1人+100点。リーチ棒（供託）は次にあがった人がもらえます。</p></div>`;
  const upd = () => {
    const h = +$('#calcH').value, f = +$('#calcF').value, d = $('#calcD').checked, t = $('#calcT').checked;
    if (h === 1 && f <= 25) { $('#calcOut').textContent = '1翻で' + f + '符はありません'; return; }
    const p = MJ.payments(h, f, 0, d, t);
    $('#calcOut').textContent = (p.limit ? p.limit + '　' : '') + (t ? (d ? p.all + '点オール' : p.otherPay + '・' + p.dealerPay + '点') : p.ron + '点') + '（合計 ' + p.total + '点）';
  };
  ['#calcH', '#calcF', '#calcD', '#calcT'].forEach(s => $(s).onchange = upd); upd();
}

// ---------------------------------------------------------------- 何切る
const quiz = { n: 0, ok: 0, cur: null };
function makeProblem() {
  const st = { rng: (Date.now() & 0xffffff) ^ (quiz.n * 7919) };
  const pro = document.body.classList.contains('pro');
  for (let tries = 0; tries < 200; tries++) {
    const wall = []; for (let k = 0; k < 34; k++) for (let i = 0; i < 4; i++) wall.push(k);
    for (let i = wall.length - 1; i > 0; i--) { const j = MJ.rand(st) * (i + 1) | 0; const t = wall[i]; wall[i] = wall[j]; wall[j] = t; }
    const fake = { wall: wall.slice(14), players: [{ hand: wall.slice(0, 13), melds: [] }], rng: st.rng };
    MJ.improveHand(fake, 0, pro ? 3 : 4);
    st.rng = fake.rng;
    const hand = fake.players[0].hand.concat([fake.wall[0]]);
    const ev = MJ.evalHand(hand, 0, MJ.counts([]).map((_, k) => 4 - hand.filter(t => t === k).length));
    const minSh = Math.min(...ev.map(e => e.shanten));
    if (minSh < 0 || minSh > (pro ? 2 : 1)) continue;
    ev.forEach(e => e.v = -e.shanten * 1000 + e.ukeire);
    ev.sort((a, b) => b.v - a.v);
    const best = ev[0].v;
    if (ev.filter(e => e.v === best).length > 2) continue;
    if (ev.length > 1 && ev[1].v === best && !pro) continue;
    return { hand: MJ.counts([]) && fake.players[0].hand.slice().sort((a, b) => a - b), drawn: fake.wall[0], ev, best };
  }
  return null;
}
function renderQuiz() {
  const q = quiz.cur = makeProblem();
  const box = $('#p-quiz');
  if (!q) { box.innerHTML = '<p>問題を作れませんでした。もう一度お試しください。</p>'; return; }
  box.innerHTML = `<h2>何切る（クイズ）</h2>
  <div class="card"><p class="lv-basic">14枚から<b>1枚切る</b>なら、どれがいちばん良い？ テンパイに近づき、待ちが広くなる牌を選びましょう。</p>
  <p class="lv-pro">向聴数を落とさず、有効牌（受け入れ枚数）が最大になる打牌が正解です。見えている牌は手牌のみとして数えます。</p>
  <p class="muted">正解 ${quiz.ok} ／ ${quiz.n} 問</p>
  <div class="qhand" role="group" aria-label="切る牌を選ぶ">${q.hand.map(k => `<button data-k="${k}" aria-label="${MJ.tileName(k)}を切る">${MJT.img(k)}</button>`).join('')}<button class="drawn" data-k="${q.drawn}" aria-label="ツモ牌 ${MJ.tileName(q.drawn)}を切る">${MJT.img(q.drawn)}</button></div>
  <div class="qres" id="qres" aria-live="polite"></div>
  <div class="row"><button class="btn sub" id="qnext">次の問題</button></div></div>`;
  box.querySelectorAll('.qhand button').forEach(b => b.onclick = () => answerQuiz(+b.dataset.k));
  $('#qnext').onclick = renderQuiz;
}
function answerQuiz(k) {
  const q = quiz.cur; if (!q || q.done) return; q.done = true;
  const pick = q.ev.find(e => e.tile === k);
  const right = pick.v === q.best;
  quiz.n++; if (right) quiz.ok++;
  const label = e => e.shanten === 0 ? 'テンパイ' : e.shanten + '向聴';
  const rows = q.ev.slice(0, 6).map(e => `<tr${e.tile === k ? ' style="font-weight:700"' : ''}><td>${MJT.img(e.tile, '', MJ.tileName(e.tile))}${e.v === q.best ? '★' : ''}</td><td>${label(e)}</td><td>${e.kinds.length}種${e.ukeire}枚</td><td class="tiles sm" style="justify-content:flex-start">${e.kinds.map(x => MJT.img(x)).join('')}</td></tr>`).join('');
  $('#qres').innerHTML = `<p class="${right ? 'ok' : 'ng'}">${right ? '正解！' : '惜しい！'} ${MJ.tileName(k)}切りは ${label(pick)}・受け入れ${pick.ukeire}枚。</p>
  <div class="tbl-wrap"><table><tr><th>打牌</th><th>向聴</th><th>受け入れ</th><th>有効牌</th></tr>${rows}</table></div>`;
  document.querySelectorAll('.qhand button').forEach(b => { if (+b.dataset.k === k) b.style.transform = 'translateY(-10px)'; b.disabled = true; });
}

window.Content = { renderBasics, renderYaku, renderScore, renderQuiz };
})();
