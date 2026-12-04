const MJ = require('../src/engine.js');
const N = +process.argv[2] || 160;
const t0 = Date.now();
let games = 0, actions = 0, errors = 0, tileBad = 0, sizeBad = 0, sumBad = 0, rounds = 0, wins = 0, draws = 0, stuck = 0;
const yakuCount = {}, evCount = {}, limits = {};
for (let g = 0; g < N; g++) {
  const abilities = g % 2 === 1;
  const ids = MJ.CHARAS.map(c => c.id);
  const pick = [0, 1, 2, 3].map(i => ids[(g * 4 + i) % ids.length]);
  let s = MJ.create({ seed: 1000 + g, abilities, players: pick.map((c, i) => ({ name: 'CPU' + i, cpu: true, chara: c })) });
  let guard = 0, lastEv = 0;
  while (s.phase !== 'over' && guard++ < 6000) {
    const need = MJ.needs(s);
    if (!need.length) { stuck++; break; }
    const seat = need[0] === 'next' ? 0 : need[0];
    const a = MJ.cpuAction(s, seat);
    try { s = MJ.act(s, a); } catch (e) { errors++; console.log('ERR', g, e.message, JSON.stringify(a)); break; }
    actions++;
    if (!MJ.checkTiles(s)) { tileBad++; console.log('tiles!', g); break; }
    for (const p of s.players) { const n = p.hand.length + p.melds.length * 3; if (n !== 13 && n !== 14) { sizeBad++; break; } }
    if (!abilities && s.scores.reduce((a, b) => a + b, 0) + s.kyotaku * 1000 !== 100000) { sumBad++; console.log('sum', g, s.scores, s.kyotaku); break; }
    for (const e of s.events) if (e.n > lastEv) { lastEv = e.n; const k = e.chara + (e.big ? '*' : ''); evCount[k] = (evCount[k] || 0) + 1; }
    if (s.phase === 'end' && s.result && !s.result._c) {
      s.result._c = 1; rounds++;
      if (s.result.type === 'ryukyoku') draws++; else { wins++; for (const y of s.result.yaku) yakuCount[y.name] = (yakuCount[y.name] || 0) + 1; if (s.result.limit) limits[s.result.limit] = (limits[s.result.limit] || 0) + 1; }
    }
  }
  if (s.phase !== 'over') stuck++;
  games++;
}
const ms = Date.now() - t0;
console.log(JSON.stringify({ games, actions, rounds, wins, draws, errors, tileBad, sizeBad, sumBad, stuck, sec: ms / 1000 }));
console.log('yaku', JSON.stringify(Object.entries(yakuCount).sort((a, b) => b[1] - a[1])));
console.log('limits', JSON.stringify(limits));
console.log('ability events', JSON.stringify(evCount));
