import { Chess } from './vendor/chess.js';
import { PIECES } from './pieces.js?v=9';
import { Engine } from './engine.js?v=9';
import * as L from './logic.js?v=9';
import { createLearn } from './learn.js?v=9';
import { createReview } from './review.js?v=9';
import { gameFacts } from './mistakes.js?v=9';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('schach.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('schach.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};
const SAMPLE = `[Event "Beispielpartie: Paris 1858"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Herzog Karl und Graf Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;
const RESULT = { win: 'Sieg', loss: 'Verlust', draw: 'Remis' };

const engine = new Engine(window.ENGINES || [
  { name: 'wasm', make: () => new Worker('engine/stockfish-19-lite-single.js') },
  { name: 'js', slow: true, make: () => new Worker('engine/stockfish-19-asm.js') },
]);

let book = new Map();
let name = store.get('name', '');            // Spielername, dessen Partien gezeigt werden
let games = store.get('games', []);          // [{id,pgn,white,black,result,date,tc,url,opening,color}]
let results = store.get('results', {});      // id -> kompakte Bewertungen
let nodes = store.get('nodes', 150000);
const FIRST = 10;                            // so viele Partien stehen zuerst auf der Startseite
let months = [], shown = FIRST, batch = null;
let todo = [];                               // Partien, die noch im Hintergrund ausgewertet werden
let G = null;                                // geöffnete Partie: {id,game,evals,judged,opening,me}
let cur = 0, vari = null, flip = false, sel = null, train = null, run = 0;

/* ---------- Startseite und Partieansicht ---------- */
let view = 'home', homeY = 0, from = 'home', reviewY = 0;
const hist = (fn, state, hash) => { try { history[fn](state, '', hash); return true; } catch { return false; } }; // eingebettet nicht überall erlaubt
function show(v, push) {
  if (view === 'home' && v !== 'home') homeY = scrollY;
  if (view === 'review' && v === 'game') reviewY = scrollY;
  const changed = v !== view;
  if (changed && v === 'game') from = view === 'review' ? 'review' : 'home';
  if (changed && view === 'game' && train) { train = null; vari = null; }
  view = v; document.body.dataset.view = v;
  if (v === 'game') $('home').textContent = from === 'review' ? '‹ Analyse' : '‹ Partien';
  if (v === 'review') $('home').textContent = '‹ Start';
  if (push && changed && v === 'game') hist('pushState', { pushed: true }, '#partie');
  if (v === 'home') { drawLibrary(); learn.teaser(); }
  if (v === 'review') review.draw();
  if (changed) scrollTo(0, v === 'home' ? homeY : v === 'review' ? reviewY : 0);
}
function goHome() {
  if (view === 'learn') return learn.back();
  if (history.state?.pushed && location.hash === '#partie') return history.back();
  if (view === 'review' && history.state?.pushed && location.hash === '#analyse') return history.back();
  if (view === 'game' && from === 'review') { hist('replaceState', null, '#analyse'); return show('review'); }
  hist('replaceState', null, '#'); show('home');
}
$('home').addEventListener('click', goHome);
// Logo und Name: immer ganz nach oben auf die Startseite
$('brand').addEventListener('click', e => {
  e.preventDefault(); homeY = 0;
  if (view === 'game' && from === 'home') goHome(); else if (view !== 'home') { hist('pushState', null, '#'); show('home'); } else scrollTo({ top: 0, behavior: 'smooth' });
});
addEventListener('popstate', () => {
  if (location.hash.startsWith('#lernen')) return learn.route(location.hash);
  if (location.hash === '#analyse') return show('review');
  if (location.hash !== '#partie') return show('home');
  const last = store.get('open', null);
  if (G) { show('game'); drawAll(); } else if (last?.pgn) open(last.id, last.pgn, false);
});

/* ---------- Eröffnungen lernen (learn.js) ---------- */
const learn = createLearn({ store, hist, show, book: () => book, games: () => games.map(g => [g.family, colorIn(g)]) });
$('teach-open').addEventListener('click', () => learn.nav('#lernen'));

/* ---------- Häufige Fehler (review.js) ---------- */
const review = createReview({
  esc, seen, stop: () => stopBatch(), phases: L.PHASE, learn: () => learn.nav('#lernen'), home: () => { hist('replaceState', null, '#'); show('home'); $('player').focus(); },
  data: () => { const mine = games.filter(colorIn); return { mine, batch, done: mine.map(g => ({ g, facts: stats(g)?.facts, outcome: outcome(g) })).filter(x => x.facts) }; },
  start: n => { todo = games.filter(g => colorIn(g) && !results[g.id]).slice(0, n); runBatch(); },
  openAt: (id, ply) => { const g = games.find(x => x.id === id); if (g) { open(g.id, g.pgn); go(ply); } },
  practise: list => { const l = list.filter(x => results[x.id]); if (!l.length) return; const g = games.find(x => x.id === l[0].id); open(g.id, g.pgn); train = { list: l, n: 0, many: true }; trainAt(0); },
});
function openReview() { reviewY = 0; review.reset(); hist('pushState', { pushed: true }, '#analyse'); show('review'); }
for (const id of ['review-open', 'review-top']) $(id).addEventListener('click', openReview);

/* ---------- Partie öffnen und analysieren ---------- */
const uci = (g, i) => g.plies.slice(0, i).map(p => p.uci);
const myColor = h => (name && h.White?.toLowerCase() === name.toLowerCase() ? 'w' : name && h.Black?.toLowerCase() === name.toLowerCase() ? 'b' : null);

function load(id, pgn) {
  const game = L.parseGame(pgn);
  G = { id, pgn, game, evals: [], judged: [], opening: L.openingOf(game, book), me: myColor(game.headers) };
  store.set('open', { id, pgn });
  const saved = results[id];
  if (saved?.length !== game.fens.length) return false;
  G.evals = saved.map(unpack); judgeAll();
  return true;
}
function open(id, pgn, push = true) {
  let known;
  try { known = load(id, pgn); } catch { return note('Diese Partie konnte nicht gelesen werden.'); }
  flip = G.me === 'b'; cur = 0; vari = null; sel = null; train = null;
  show('game', push);
  if (!known) analyse();
  drawAll();
}
const pack = e => [e.mate ?? null, e.cp ?? null, (e.pv || []).slice(0, 8).join(' '), e.won ?? 0];
const unpack = a => ({ ...(a[0] != null ? { mate: a[0] } : { cp: a[1] }), pv: a[2] ? a[2].split(' ') : [], ...(a[3] ? { won: a[3] } : {}) });

function judgeAll() {
  const { game, evals, opening } = G;
  G.judged = game.plies.map((p, i) => evals[i] && evals[i + 1] && L.judge(p, i, evals[i], evals[i + 1], opening?.ply || 0));
}
async function analyse() {
  const my = ++run, g = G, limit = nodes;
  engine.clear();
  batch = null;
  try {
    await engine.ready;
    if (my !== run) return;
    await Promise.all(g.game.fens.map((f, i) => engine.analyse(g.game.start, uci(g.game, i), f, limit).then(e => {
      g.evals[i] = e;
      if (g !== G) return;
      judgeAll(); drawProgress(); drawGraph();
      if (Math.abs(i - cur) < 2) { drawBoard(); drawSay(); }
      markMoves();
    })));
    save(g.id, g.evals);
    if (g === G) { judgeAll(); drawAll(); }
    if (my === run && todo.length) runBatch(); // unterbrochene Auswertung fortsetzen
  } catch (e) {
    if (my === run && engine.failed) $('progress').textContent = 'Stockfish konnte in diesem Browser nicht starten. Bitte lade die Seite neu oder öffne sie in einem aktuellen Chrome, Edge, Firefox oder Safari.';
  }
}
function save(id, evals) {
  results[id] = evals.map(pack);
  while (!store.set('results', results)) { const k = Object.keys(results)[0]; if (!k || k === id) break; delete results[k]; }
}

/* ---------- Brett ---------- */
const baseFen = () => G.game.fens[cur];
const fenNow = () => (vari?.moves.length ? vari.moves.at(-1).fen : baseFen());
const evalNow = () => (vari?.moves.length ? vari.evals[vari.moves.length] : G.evals[cur]);

function drawBoard() {
  const fen = fenNow(), c = new Chess(fen), ev = evalNow();
  const lastMove = vari?.moves.at(-1) || (cur ? G.game.plies[cur - 1] : null), j = judgeNow();
  const targets = sel ? c.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  let h = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const F = flip ? 7 - f : f, R = flip ? r : 7 - r, s = 'abcdefgh'[F] + (R + 1), p = c.get(s);
    const cls = ['sq', (F + R) % 2 ? '' : 'd', lastMove && (s === lastMove.from || s === lastMove.to) ? 'hl ' + (j?.cls || '') : '', s === sel ? 'sel' : '', targets.includes(s) ? 'dot' : ''].join(' ');
    h += `<button class="${cls}" data-s="${s}" aria-label="${s}${p ? ' ' + { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' }[p.type] + (p.color === 'w' ? ' weiß' : ' schwarz') : ''}">`
      + (p ? `<img alt="" draggable="false" src="${PIECES[p.color + p.type.toUpperCase()]}">` : '')
      + (r === 7 ? `<small class="f">${s[0]}</small>` : '') + (f === 0 ? `<small class="r">${s[1]}</small>` : '')
      + (j && s === lastMove.to ? `<span class="badge ic ${j.cls}">${L.CLASS[j.cls].icon}</span>` : '') + '</button>';
  }
  // Pfeil: immer der bessere Zug anstelle des gespielten, nie der nächste
  let arrow = '';
  if (!train) {
    const n = vari?.moves.length, before = !n ? G.evals[cur - 1] : n === 1 ? G.evals[cur] : vari.evals[n - 1];
    const alt = j && j.cls !== 'book' ? before.pv[0] : null, better = alt !== lastMove?.uci ? alt : null;
    if (better) arrow = drawArrow(better);
  }
  $('board').innerHTML = h + arrow;
  const w = ev ? L.winW(ev) : 50, b = $('bar'), hide = !!train && !train.done;
  b.className = flip ? 'flip' : '';
  b.firstElementChild.style.height = (hide ? 50 : w) + '%';
  const t = b.lastElementChild, whiteAhead = w >= 50;
  t.textContent = hide || !ev ? '' : L.evalText(ev).replace(/[+−]/, '');
  t.className = (whiteAhead === flip ? 'up' : '') + (whiteAhead ? '' : ' inv');
  b.setAttribute('aria-label', ev && !hide ? 'Bewertung ' + L.evalText(ev) : 'Bewertung');
  const names = { w: G.game.headers.White || 'Weiß', b: G.game.headers.Black || 'Schwarz' }, elo = { w: G.game.headers.WhiteElo, b: G.game.headers.BlackElo };
  const clk = col => { for (let i = cur - 1; i >= 0; i--) { const p = G.game.plies[i]; if (p.color === col) return p.clk == null ? '' : `${Math.floor(p.clk / 60)}:${String(Math.floor(p.clk % 60)).padStart(2, '0')}`; } return ''; };
  for (const [id, col] of [['top', flip ? 'w' : 'b'], ['bottom', flip ? 'b' : 'w']])
    $(id).innerHTML = `<div>${esc(names[col])} ${/^\d+$/.test(elo[col]) ? `<span>${elo[col]}</span>` : ''}</div><span>${clk(col)}</span>`;
}
function drawArrow(u) {
  const at = s => { const f = s.charCodeAt(0) - 97, r = +s[1] - 1; return [(flip ? 7 - f : f) + 0.5, (flip ? r : 7 - r) + 0.5]; };
  const [x1, y1] = at(u.slice(0, 2)), [x2, y2] = at(u.slice(2, 4)), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
  const ex = x2 - ux * 0.42, ey = y2 - uy * 0.42;
  return `<svg viewBox="0 0 8 8" aria-hidden="true"><g opacity=".82" fill="#152e20" stroke="#152e20"><line x1="${x1 + ux * 0.25}" y1="${y1 + uy * 0.25}" x2="${ex}" y2="${ey}" stroke-width=".15"/><path stroke="none" d="M${x2 - ux * 0.05} ${y2 - uy * 0.05}L${ex - uy * 0.24} ${ey + ux * 0.24}L${ex + uy * 0.24} ${ey - ux * 0.24}Z"/></g></svg>`;
}

// Figuren bewegen: antippen oder ziehen
let drag = null;
$('board').addEventListener('pointerdown', e => {
  const b = e.target.closest('.sq'); if (!b || e.button) return;
  const s = b.dataset.s, c = new Chess(fenNow()), p = c.get(s);
  if (sel && sel !== s && tryMove(sel, s)) return e.preventDefault();
  if (p && p.color === c.turn() && !(train && train.done)) {
    drag = { s, x: e.clientX, y: e.clientY, was: sel === s }; sel = s; drawBoard();
    drag.img = document.querySelector(`[data-s="${s}"] img`);
  } else if (sel) { sel = null; drawBoard(); }
});
addEventListener('pointermove', e => { if (drag?.img) { drag.img.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y}px)`; drag.img.style.zIndex = 9; drag.img.parentNode.style.zIndex = 9; } });
addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag; drag = null;
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.sq')?.dataset.s;
  if (t && t !== d.s) { if (tryMove(d.s, t)) return; sel = null; } else if (d.was) sel = null;
  drawBoard();
});
addEventListener('pointercancel', () => { if (drag) { drag = null; drawBoard(); } });
$('board').addEventListener('click', e => { // Tastatur
  if (e.detail) return;
  const s = e.target.closest('.sq')?.dataset.s; if (!s) return;
  const c = new Chess(fenNow());
  if (sel && sel !== s && tryMove(sel, s)) return;
  sel = sel !== s && c.get(s)?.color === c.turn() ? s : null; drawBoard();
  document.querySelector(`[data-s="${s}"]`).focus();
});

function tryMove(from, to) {
  const c = new Chess(fenNow()); let m;
  try { m = c.move({ from, to, promotion: 'q' }); } catch { return false; }
  sel = null;
  const step = { san: m.san, before: m.before, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, fen: m.after, color: m.color };
  if (train) { answer(step); return true; }
  if (!vari && G.game.plies[cur]?.uci === step.uci) { go(cur + 1); return true; }
  playLine([...(vari?.moves || []), step]);
  return true;
}
// ret: Zug der Partie, zu dem „Zur Partie“ zurückführt
function playLine(moves, ret = vari?.ret ?? cur) {
  const evals = vari ? { ...vari.evals } : {};
  vari = moves.length ? { moves, evals, ret } : null;
  if (vari) {
    const v = vari, n = moves.length, base = cur, g = G;
    for (const k of Object.keys(evals)) if (k >= n) delete evals[k];
    engine.analyse(g.game.start, [...uci(g.game, base), ...moves.map(m => m.uci)], moves.at(-1).fen, 300000, true)
      .then(e => { v.evals[n] = e; if (vari === v) { drawBoard(); drawSay(); } }).catch(() => {});
  }
  drawPos();
}

/* ---------- Erklärung zum Zug ---------- */
const chips = (fen, pv, tag) => {
  const line = L.sanLine(fen, pv, 8);
  return line.map((m, i) => { const f = i ? line[i - 1].fen : fen; return `<button data-line="${tag}" data-n="${i + 1}">${m.color === 'w' || !i ? L.moveNo(f) + ' ' : ''}${m.san}</button>`; }).join('');
};
// Karte über dem Brett: Urteil zum aktuellen Zug
function coach({ cls, title, text, ev, row = '' }) {
  const el = $('coach');
  el.className = cls || '';
  el.innerHTML = `<div class="head">${cls ? `<span class="ic ${cls}">${L.CLASS[cls].icon}</span>` : ''}<h3>${title}</h3>${ev ? `<b>${L.evalText(ev)}</b>` : ''}</div><p>${text}</p>${row ? `<div class="row">${row}</div>` : ''}`;
}
// Urteil zum letzten Zug auf dem Brett, auch bei selbst ausprobierten Zügen
function judgeNow() {
  if (train) return null;
  if (!vari) return cur ? G.judged[cur - 1] : null;
  const n = vari.moves.length, a = n === 1 ? G.evals[cur] : vari.evals[n - 1], b = vari.evals[n];
  return a?.pv && b ? L.judge(vari.moves[n - 1], cur + n - 1, a, b, 0) : null;
}
function summary() {
  if (!complete()) return 'Stockfish prüft gerade alle Züge. Du kannst schon losklicken.';
  const { evals, judged, me } = G, ps = G.game.plies, acc = c => Math.round(L.accuracy(evals, judged, ps, c) ?? 100);
  const elo = c => L.gameElo(G.game, judged, c)?.elo, ew = elo('w'), eb = elo('b');
  if (!me) return `Genauigkeit: Weiß ${acc('w')} %, Schwarz ${acc('b')} %.${ew && eb ? ` Gespielt wie etwa ${ew} und ${eb} Elo.` : ''}`;
  const n = k => judged.filter((j, i) => j.cls === k && ps[i].color === me).length;
  const list = ['blunder', 'mistake', 'inacc'].filter(n).map(k => `${n(k)} ${n(k) === 1 ? L.CLASS[k].name : L.CLASS[k].many}`);
  const mine = me === 'w' ? ew : eb;
  return `${mine ? `Du hast wie etwa <strong>${mine} Elo</strong> gespielt. ` : ''}Deine Genauigkeit: ${acc(me)} %. ${list.length ? list.join(', ') : 'Keine Fehler'}.`;
}
// Alles zum nächsten Zug steht unter dem Brett und nennt immer, wer dran ist
function nextMove(fen, pv, tag) {
  const m = pv?.length ? L.sanLine(fen, pv, 1)[0] : null;
  return m ? `<h3 class="next">Nächster Zug</h3><p>${L.SIDE[m.color]} ist dran und spielt am besten <strong>${m.san}</strong>.</p><div class="pv">So könnte es weitergehen: ${chips(fen, pv, tag)}</div>` : '';
}
function drawSay() {
  const el = $('say');
  if (train) { el.innerHTML = ''; return drawTrain(); }
  if (vari) {
    const n = vari.moves.length, e = vari.evals[n], last = vari.moves.at(-1), j = judgeNow();
    const row = '<button data-act="undo">Zurücknehmen</button><button data-act="back" class="main">Zur Partie</button>';
    const x = j && L.brief(last, j, n === 1 ? G.evals[cur] : vari.evals[n - 1], e);
    coach({ cls: j?.cls, title: `${L.moveNo(last.before)} ${last.san} ${j ? L.CLASS[j.cls].is : ''}`, ev: e, row,
      text: x ? x.text + (x.best ? ` Besser war ${x.best.san}.` : '') : e ? `Gewinnchance für Weiß: ${Math.round(L.winW(e))} %.` : 'Stockfish rechnet …' });
    el.innerHTML = nextMove(last.fen, e?.pv, 'vari');
    return;
  }
  if (!cur) {
    const h = G.game.headers, o = G.opening;
    coach({ title: `${esc(h.White || 'Weiß')} gegen ${esc(h.Black || 'Schwarz')}`, text: summary(), row: '<button class="main" data-act="first">Ersten Zug ansehen</button>' });
    el.innerHTML = `<p>${[G.id === 'sample' ? 'Beispielpartie, Paris 1858' : esc(h.Date?.replace(/\?/g, '').split('.').filter(Boolean).reverse().join('.')), o && esc(o.name), esc(h.Result)].filter(Boolean).join(' · ')}</p>`
      + '<p style="margin-top:12px">Du kannst auf dem Brett auch eigene Züge ausprobieren, Stockfish bewertet sie sofort.</p>';
    return;
  }
  const p = G.game.plies[cur - 1], j = G.judged[cur - 1], a = G.evals[cur - 1], b = G.evals[cur];
  const title = `${L.moveNo(p.before)} ${p.san}`;
  if (!j) { coach({ title, text: 'Stockfish rechnet an diesem Zug …' }); el.innerHTML = ''; return; }
  const s = L.brief(p, j, a, b), x = L.explain(p, j, a, b);
  coach({ cls: j.cls, title: `${title} ${L.CLASS[j.cls].is}`, text: s.text, ev: b,
    row: s.best ? `<button data-line="before" data-n="1">Besser für ${L.SIDE[p.color]}: <strong>${s.best.san}</strong> ansehen</button>` : '' });
  el.innerHTML = `<h3>Warum?</h3><p>${esc(x.text)}</p>`
    + (s.best ? `<div class="pv">Besser für ${L.SIDE[p.color]}: ${chips(p.before, a.pv, 'before')}</div>` : '')
    + nextMove(p.fen, b.pv, 'after');
}
for (const id of ['coach', 'say']) $(id).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { line, n, act } = b.dataset;
  if (line === 'vari') playLine([...vari.moves, ...L.sanLine(fenNow(), evalNow().pv, +n)]);
  if (line === 'after') playLine(L.sanLine(baseFen(), G.evals[cur].pv, +n));
  if (line === 'before') { const ret = cur--; playLine(L.sanLine(baseFen(), G.evals[cur].pv, +n), ret); }
  if (act === 'first') go(1);
  if (act === 'undo') playLine(vari.moves.slice(0, -1));
  if (act === 'back') go(vari.ret ?? cur);
  if (act === 'solve') { train.done = 'shown'; vari = null; drawPos(); }
  if (act === 'again') { train.done = null; train.msg = ''; vari = null; drawPos(); }
  if (act === 'nextq') trainAt(train.n + 1);
  if (act === 'quit') { const { i } = train.list[train.n], many = train.many; train = null; vari = null; if (many) goHome(); else go(i + 1); }
});

/* ---------- Fehler üben ---------- */
const errorList = () => G.judged.map((j, i) => (j && (j.cls === 'mistake' || j.cls === 'blunder' || j.cls === 'inacc') && (!G.me || G.game.plies[i].color === G.me) ? i : -1)).filter(i => i >= 0);
$('train').addEventListener('click', () => { train = { list: errorList().map(i => ({ id: G.id, i })), n: 0 }; trainAt(0); scrollTo(0, 0); });
function trainAt(n) {
  const { list, many } = train, x = list[n];
  if (x.id !== G.id) { const g = games.find(y => y.id === x.id); if (!g || !load(g.id, g.pgn)) return; }
  train = { list, n, many, done: null, msg: '' }; vari = null; sel = null;
  cur = x.i; flip = G.game.plies[cur].color === 'b'; if (many) drawAll(); else drawPos();
}
async function answer(step) {
  const t = train, before = G.evals[cur], color = step.color;
  vari = { moves: [step], evals: {} }; t.done = 'wait'; drawPos();
  let good = before.pv[0] === step.uci, e = null;
  if (!good) {
    try { e = await engine.analyse(G.game.start, [...uci(G.game, cur), step.uci], step.fen, 300000, true); } catch { e = null; }
    if (train !== t) return;
    if (e) { good = L.winFor(before, color) - L.winFor(e, color) < 3; vari && (vari.evals[1] = e); }
  }
  t.done = good ? 'right' : 'wrong';
  t.msg = good ? (before.pv[0] === step.uci ? `${step.san} ist der beste Zug.` : `${step.san} ist praktisch genauso gut wie der beste Zug.`)
    : e ? `${step.san} senkt die Gewinnchance von ${Math.round(L.winFor(before, color))} % auf ${Math.round(L.winFor(e, color))} %.` : 'Das konnte Stockfish gerade nicht bewerten.';
  drawPos();
}
function drawTrain() {
  const t = train, { i } = t.list[t.n], p = G.game.plies[i], best = G.evals[i].pv, more = t.n + 1 < t.list.length;
  const x = L.explain(p, G.judged[i], G.evals[i], G.evals[i + 1]);
  const next = more ? '<button class="main" data-act="nextq">Nächste Aufgabe</button>' : '', quit = '<button data-act="quit">Übung beenden</button>';
  const head = { wait: 'Stockfish prüft …', right: 'Richtig', wrong: 'Noch nicht', shown: 'Lösung' }[t.done] || `${p.color === 'w' ? 'Weiß' : 'Schwarz'} am Zug`;
  let body = `<p>In der Partie kam hier ${p.san}${L.CLASS[G.judged[i].cls].mark}. Finde einen besseren Zug.</p>`;
  if (t.done === 'right' || t.done === 'shown') body = `<p>${t.msg ? t.msg + ' ' : ''}${x.missed ? esc(x.missed.text) + '.' : ''}</p><div class="pv">Lösung: ${L.sanLine(p.before, best, 6).map(m => m.san).join(' ')}</div>`;
  if (t.done === 'wrong') body = `<p>${t.msg}</p>`;
  const act = t.done === 'wrong' ? '<button class="main" data-act="again">Nochmal versuchen</button><button data-act="solve">Lösung zeigen</button>' : t.done === 'wait' ? '' : t.done ? next : '<button data-act="solve">Lösung zeigen</button>';
  $('coach').className = '';
  $('coach').innerHTML = `<div class="head"><h3>${head}</h3><span>Aufgabe ${t.n + 1} von ${t.list.length}</span></div>${body}<div class="row">${act}${quit}</div>`;
}

/* ---------- Zugliste, Kurve, Fazit ---------- */
function drawMoves() {
  const ps = G.game.plies; let h = '';
  for (let i = 0; i < ps.length;) {
    const no = parseInt(ps[i].before.split(' ')[5]);
    h += `<li><span>${no}</span>`;
    if (ps[i].color === 'b') h += '<span>…</span>';
    do { h += `<button data-i="${i + 1}">${ps[i].san}<em></em></button>`; i++; } while (i < ps.length && ps[i].color === 'b');
    h += '</li>';
  }
  $('moves').innerHTML = h; markMoves();
}
function markMoves() {
  for (const b of $('moves').querySelectorAll('button')) {
    const i = +b.dataset.i, j = G.judged[i - 1], em = b.lastElementChild;
    em.className = j?.cls || ''; em.innerHTML = j ? L.CLASS[j.cls].icon : '';
    if (i === cur && !train) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
  const a = $('moves').querySelector('[aria-current]'), box = $('moves');
  if (a && (a.offsetTop < box.scrollTop || a.offsetTop + 44 > box.scrollTop + box.clientHeight)) box.scrollTop = a.offsetTop - box.clientHeight / 2;
}
$('moves').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });

function drawGraph() {
  const s = $('graph'), W = s.clientWidth, H = s.clientHeight, n = G.game.fens.length - 1;
  if (!W) return;
  const X = i => (i / n) * W, Y = e => H - (L.winW(e) / 100) * H, pts = G.evals.map((e, i) => e && [X(i), Y(e)]).filter(Boolean);
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = (pts.length > 1 ? `<path fill="#faf4e6" d="M${pts[0][0]} ${H}L${pts.map(p => p.join(' ')).join('L')}L${pts.at(-1)[0]} ${H}Z"/>` : '')
    + `<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#234532" stroke-opacity=".45"/>`
    + G.judged.map((j, i) => (j && (j.cls === 'blunder' || j.cls === 'mistake') ? `<circle cx="${X(i + 1)}" cy="${Math.max(5, Math.min(H - 5, Y(G.evals[i + 1])))}" r="4.5" fill="${j.cls === 'blunder' ? '#e23a1f' : '#ef8420'}" stroke="#fff"/>` : '')).join('')
    + (train ? '' : `<line x1="${X(cur)}" x2="${X(cur)}" y1="0" y2="${H}" stroke="#234532" stroke-width="2"/>`);
}
$('graph').addEventListener('click', e => { const r = $('graph').getBoundingClientRect(); go(Math.round(((e.clientX - r.left) / r.width) * (G.game.fens.length - 1))); });
new ResizeObserver(() => G && drawGraph()).observe($('graph'));

function drawProgress() {
  const n = G.game.fens.length, k = G.evals.filter(Boolean).length;
  $('progress').innerHTML = k < n ? `Stockfish analysiert: ${k} von ${n} Stellungen<i style="--p:${(k / n) * 100}%"></i>` : '';
  $('train').disabled = k < n || !errorList().length;
}
const complete = () => G.evals.filter(Boolean).length === G.game.fens.length;
function drawVerdict() {
  if (!complete()) { document.querySelector('#verdict h2').textContent = 'Fazit der Partie'; $('scores').innerHTML = '<p>Das Fazit erscheint, sobald Stockfish alle Züge geprüft hat.</p>'; $('lessons').innerHTML = ''; return; }
  const { game, evals, judged, opening, me } = G, h = game.headers, acc = c => L.accuracy(evals, judged, game.plies, c);
  const ew = L.gameElo(game, judged, 'w'), eb = L.gameElo(game, judged, 'b');
  const count = (c, k) => judged.filter((j, i) => j.cls === k && game.plies[i].color === c).length, pc = x => (x == null ? '–' : x.toFixed(1).replace('.', ','));
  $('scores').innerHTML = `<table><thead><tr><th></th><th>${esc(h.White || 'Weiß')}</th><th>${esc(h.Black || 'Schwarz')}</th></tr></thead><tbody><tr class="big"><th>Genauigkeit in %</th><td>${pc(acc('w'))}</td><td>${pc(acc('b'))}</td></tr>`
    + `<tr class="big elo"><th>Geschätzte Elo</th>${[ew, eb].map(e => `<td>${e ? e.elo : '–'}</td>`).join('')}</tr>`
    + (ew?.own || eb?.own ? `<tr><th>Wertung des Spielers</th><td>${ew?.own ?? '–'}</td><td>${eb?.own ?? '–'}</td></tr>` : '')
    + Object.entries(L.CLASS).map(([k, v]) => `<tr><th class="${k}"><span class="ic ${k}">${v.icon}</span>${v.many}</th><td>${count('w', k)}</td><td>${count('b', k)}</td></tr>`).join('') + '</tbody></table>';
  $('scores').innerHTML += `<p class="hint">${ew || eb ? `Die Elo ist eine grobe Schätzung für diese eine Partie. ${ew?.own || eb?.own ? 'Sie geht von der Wertung des Spielers aus und steigt oder fällt, je nachdem, wie genau die Züge für diese Wertung waren.' : 'Sie beruht nur auf den Zügen, weil in der Partie keine Wertung steht.'}` : 'Für eine Elo-Schätzung hat diese Partie zu wenige Züge.'}</p>`;
  const side = me || (h.Result === '1-0' ? 'b' : 'w'), who = side === 'w' ? h.White || 'Weiß' : h.Black || 'Schwarz';
  G.lessons = L.lessons(game, evals, judged, opening, side, who);
  $('lessons').innerHTML = G.lessons.map(l => `<li><h3>${esc(l.head)}</h3><p>${esc(l.text)}</p>${l.ply ? `<button data-i="${l.ply}">Stellung ansehen</button>` : ''}</li>`).join('');
  document.querySelector('#verdict h2').textContent = 'Fazit für ' + who;
}
$('lessons').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { go(+b.dataset.i); $('stage').scrollIntoView({ behavior: 'smooth' }); } });

function drawPos() { drawBoard(); drawSay(); drawGraph(); markMoves(); }
function drawAll() { drawBoard(); drawSay(); drawMoves(); drawGraph(); drawProgress(); drawVerdict(); drawLibrary(); }
function go(i) { train = null; vari = null; sel = null; cur = Math.max(0, Math.min(G.game.fens.length - 1, i)); engine.first(G.game.fens.slice(Math.max(0, cur - 1), cur + 2)); drawPos(); }
const step = d => (vari && !train && d < 0 ? playLine(vari.moves.slice(0, -1)) : go(cur + d));
$('nav').addEventListener('click', e => { const g = e.target.closest('button')?.dataset.go; if (g === 'start') go(0); if (g === 'prev') step(-1); if (g === 'next') step(1); if (g === 'end') go(1e4); });
$('flip').addEventListener('click', () => { flip = !flip; drawBoard(); });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || view !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(1e4); else if (e.key === 'f') $('flip').click(); else return;
  e.preventDefault();
});
$('depth').value = String(nodes); if (!$('depth').value) $('depth').value = '150000';
$('depth').addEventListener('change', e => { nodes = +e.target.value; store.set('nodes', nodes); G.evals = []; G.judged = []; train = null; vari = null; analyse(); drawAll(); });

/* ---------- Partien holen ---------- */
const note = html => { $('import').hidden = false; $('import-msg').innerHTML = `<p>${html}</p>`; };
$('player').value = name;
$('open-pgn').addEventListener('click', () => { $('import').hidden = !$('import').hidden; $('import-msg').innerHTML = ''; if (!$('import').hidden) $('pgn').focus(); });
$('close-import').addEventListener('click', () => { $('import').hidden = true; });

const BATCH = 50;                            // so viele neue Partien auf einmal lesen
let pending = [], job = 0;                   // geladene, noch nicht gelesene PGNs; laufender Abruf
$('player-form').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('player').value.trim().replace(/^.*\/member\//, '').replace(/^@/, '');
  if (!/^[\w-]{2,40}$/.test(n)) return note('Bitte gib einen Chess.com-Spielernamen ein, zum Beispiel aus der Adresse chess.com/member/name.');
  $('player').blur();
  fetchPlayer(n);
});
// quiet: beim Öffnen der Seite im Hintergrund nach neuen Partien schauen
async function fetchPlayer(n, quiet) {
  const my = ++job, say = quiet ? () => {} : note;
  const api = `https://api.chess.com/pub/player/${n.toLowerCase()}/games/`;
  say(`Partien von ${esc(n)} werden geholt …`);
  try {
    const r = await fetch(api + 'archives');
    if (my !== job) return;
    if (r.status === 404) return say(`Chess.com kennt keinen Spieler „${esc(n)}“. Bitte prüfe die Schreibweise.`);
    if (!r.ok) return say(`Chess.com antwortet gerade nicht (Fehler ${r.status}). Bitte versuche es in ein paar Minuten noch einmal.`);
    const list = (await r.json()).archives || [];
    if (my !== job) return;
    if (!list.length) return say(`${esc(n)} hat auf Chess.com noch keine Partien gespielt.`);
    setPlayer(n);
    months = list.filter(u => u.startsWith('https://api.chess.com/')).reverse(); pending = [];
    try { await loadMore(my, games.length ? 1 : 15); } catch (err) { if (!games.length) throw err; }
    if (my !== job) return;
    if (!games.length) return say(`Keine normalen Schachpartien von ${esc(n)} gefunden.`);
    if (!quiet) { $('import').hidden = true; scrollTo(0, 0); }
    drawLibrary(); if (view === 'review') review.draw();
  } catch (err) {
    if (my !== job || quiet) return;
    if (!(err instanceof TypeError)) return note('Beim Lesen der Partien ist etwas schiefgegangen. Bitte versuche es noch einmal.');
    // Diese Umgebung erlaubt keine Verbindung zu Chess.com: Monatsdateien von Hand laden
    setPlayer(n);
    const now = new Date(), links = [0, 1, 2, 3, 4, 5].map(k => { const d = new Date(now.getFullYear(), now.getMonth() - k, 1), m = String(d.getMonth() + 1).padStart(2, '0');
      return `<a class="btn" href="${api}${d.getFullYear()}/${m}/pgn" target="_blank" rel="noopener">${d.toLocaleDateString('de', { month: 'long', year: 'numeric' })}</a>`; }).join('');
    $('import-msg').innerHTML = `<h3>Partien von ${esc(n)} in zwei Schritten</h3><p>Von hier aus ist Chess.com nicht direkt erreichbar. Tippe auf einen Monat, dann lädt Chess.com alle Partien als Datei herunter. Zieh die Datei danach auf diese Seite oder wähle sie unten aus.</p><div class="row">${links}</div>`;
    drawLibrary();
  }
}
function setPlayer(n) {
  if (n.toLowerCase() !== name.toLowerCase()) { games = []; store.set('games', games); todo = []; review.reset(); }
  months = []; pending = []; name = n; store.set('name', n); shown = FIRST;
}
// Neueste zuerst nachladen, bis mindestens `want` neue Partien da sind. want 1: nur das neueste Paket prüfen
async function loadMore(my, want) {
  let got = 0;
  do {
    if (!pending.length) await loadMonth(my);
    if (my !== job) return;
    got += (await addGames(pending.splice(0, BATCH), my)).fresh.length;
  } while (my === job && got < want && want > 1 && (pending.length || months.length));
}
async function loadMonth(my) {
  if (!months.length) return;
  const url = months[0];
  let pgns;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Status ' + r.status);
    pgns = ((await r.json()).games || []).filter(g => g.rules === 'chess' && g.pgn).map(g => g.pgn);
  } catch { // Ersatzweg: derselbe Monat als PGN-Datei
    const r = await fetch(url + '/pgn');
    if (!r.ok) throw new TypeError('Status ' + r.status);
    pgns = L.splitPgn(await r.text());
  }
  if (my !== job) return;
  months.shift(); // erst nach Erfolg, damit ein Fehler keinen Monat überspringt
  const at = p => (/\[UTCDate "([^"]*)"/.exec(p)?.[1] || '') + (/\[UTCTime "([^"]*)"/.exec(p)?.[1] || '');
  pending = pgns.map(p => [at(p), p]).sort((a, b) => b[0].localeCompare(a[0])).map(x => x[1]);
}

async function addGames(pgns, my = job) {
  const have = new Set(games.map(g => g.id)), fresh = []; let bad = 0;
  for (const [k, pgn] of pgns.entries()) {
    const id = L.gameId(pgn); if (have.has(id)) continue;
    try {
      if (/\[Variant "(?!Standard)/i.test(pgn)) throw 0;
      const g = L.parseGame(pgn), h = g.headers, o = L.openingOf(g, book);
      have.add(id);
      fresh.push({ id, pgn, white: h.White, black: h.Black, result: h.Result, date: h.UTCDate || h.Date || '', time: h.UTCTime || '', tc: h.TimeControl || '', opening: o?.name || '', family: o?.family || '' });
    } catch { bad++; }
    if (k % 15 === 14) await new Promise(r => setTimeout(r));
  }
  if (my !== job) return { fresh: [], bad: 0 }; // inzwischen wurde ein anderer Name eingegeben
  games = [...games, ...fresh].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  // Höchstens 3 Mio. Zeichen speichern, damit im Browser Platz für die Analysen bleibt
  let keep = 0, size = 0; while (keep < games.length && (size += games[keep].pgn.length + 300) < 3e6) keep++;
  while (keep && !store.set('games', games.slice(0, keep))) keep = Math.floor(keep * 0.7);
  return { fresh, bad };
}
async function importText(text) {
  if (view !== 'home') { hist('replaceState', null, '#'); show('home'); }
  let pgns;
  try { const j = JSON.parse(text); pgns = (j.games || []).filter(g => g.rules === 'chess').map(g => g.pgn); } catch { pgns = L.splitPgn(text); }
  if (!pgns.length) return note('In diesem Text stecken keine Schachzüge im PGN-Format.');
  note(`${pgns.length} ${pgns.length === 1 ? 'Partie wird' : 'Partien werden'} gelesen …`);
  // Ohne Namen: Wer in allen Partien vorkommt, ist der Spieler
  if (!name && pgns.length > 2) {
    const n = {}; pgns.forEach(p => [...p.matchAll(/\[(?:White|Black) "([^"]+)"/g)].forEach(m => (n[m[1]] = (n[m[1]] || 0) + 1)));
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (top?.[1] === pgns.length) { name = top[0]; $('player').value = name; store.set('name', name); }
  }
  const { fresh, bad } = await addGames(pgns);
  const first = fresh.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0] || games.find(g => g.id === L.gameId(pgns[0]));
  if (!first) return note('Diese Partien konnten nicht gelesen werden. Varianten wie Chess960 werden nicht unterstützt.');
  $('pgn').value = '';
  if (bad) note(`${fresh.length} Partien übernommen, ${bad} nicht lesbar oder Schachvarianten.`); else $('import').hidden = true;
  if (pgns.length === 1) open(first.id, first.pgn); else drawLibrary();
}
$('load-pgn').addEventListener('click', () => importText($('pgn').value));
const readFiles = async fs => importText((await Promise.all([...fs].map(f => f.text()))).join('\n\n'));
$('file').addEventListener('change', async e => { await readFiles(e.target.files); e.target.value = ''; });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) readFiles(e.dataTransfer.files); });

/* ---------- Übersicht über alle Partien ---------- */
const colorIn = g => (name && g.white?.toLowerCase() === name.toLowerCase() ? 'w' : name && g.black?.toLowerCase() === name.toLowerCase() ? 'b' : null);
const outcome = g => { const c = colorIn(g); return g.result === '1/2-1/2' ? 'draw' : !c || g.result === '*' ? '' : (g.result === '1-0') === (c === 'w') ? 'win' : 'loss'; };
const cache = new Map();
// Gespeicherte Partie mit Bewertungen und Urteilen
function seen(g) {
  const game = L.parseGame(g.pgn), evals = results[g.id].map(unpack), bookPly = L.openingOf(game, book)?.ply || 0;
  if (evals.length !== game.fens.length) return null;
  return { game, evals, bookPly, judged: game.plies.map((p, i) => L.judge(p, i, evals[i], evals[i + 1], bookPly)) };
}
function stats(g) {
  const r = results[g.id], c = colorIn(g); if (!r) return null;
  if (cache.get(r)?.c === c) return cache.get(r);
  const x = seen(g); if (!x) return null;
  const { game, evals, judged } = x, s = { c, acc: {}, elo: c && L.gameElo(game, judged, c)?.elo, facts: c && gameFacts(game, evals, judged, c, x.bookPly) };
  for (const k of 'wb') s.acc[k] = L.accuracy(evals, judged, game.plies, k);
  cache.set(r, s); return s;
}
function drawLibrary() {
  const mine = games.filter(colorIn);
  $('lib-title').textContent = name ? `Partien von ${name}` : 'Eigene Partien';
  document.body.classList.toggle('has-games', !!games.length);
  $('review-top').hidden = !mine.length;
  if (view === 'home') review.teaser();
  if (!games.length) { $('trend').innerHTML = ''; $('games').innerHTML = ''; $('lib-tools').innerHTML = '<p>Gib oben einen Chess.com-Spielernamen ein. Hier erscheinen dann sofort die letzten Partien.</p><button data-act="sample">Beispielpartie ansehen</button>'; return; }
  let t = '';
  for (const [c, label] of [['w', 'Eröffnungen mit Weiß'], ['b', 'Eröffnungen mit Schwarz']]) {
    const by = {}; mine.filter(g => colorIn(g) === c && g.family).forEach(g => { const b = (by[g.family] ||= { n: 0, win: 0, draw: 0, loss: 0 }); b.n++; const o = outcome(g); if (o) b[o]++; });
    const top = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 5);
    if (top.length) t += `<div class="bars"><h3>${label}</h3>${top.map(([f, b]) => `<div><span>${esc(f)}</span><u><i style="width:${(b.win / b.n) * 100}%"></i><i style="width:${(b.draw / b.n) * 100}%"></i><i class="h" style="width:${(b.loss / b.n) * 100}%"></i></u><span>${b.win} S, ${b.draw} R, ${b.loss} V</span></div>`).join('')}</div>`;
  }
  $('trend').innerHTML = t;
  const open5 = games.filter(g => !results[g.id]).length;
  $('lib-tools').innerHTML = (batch ? `<span>${esc(batch)}</span><button data-act="stop">Anhalten</button>` : open5 ? `<button data-act="batch">${Math.min(5, open5) === 1 ? 'Letzte offene Partie' : `Nächste ${Math.min(5, open5)} Partien`} analysieren</button>` : '')
    + (months.length || pending.length ? '<button data-act="older">Ältere Partien laden</button>' : '') + `<span>${games.length} ${games.length === 1 ? 'Partie' : 'Partien'}</span>`;
  $('games').innerHTML = games.slice(0, shown).map(g => {
    const c = colorIn(g), o = outcome(g), s = stats(g), d = g.date.split('.').reverse().join('.');
    return `<li><button data-id="${g.id}" ${g.id === G?.id ? 'aria-current="true"' : ''}><span>${esc(d)}</span><div>${c ? 'gegen ' + esc(c === 'w' ? g.black : g.white) : esc(g.white) + ' – ' + esc(g.black)}</div><span>${esc(g.opening)}${s && c && s.acc[c] != null ? `. Genauigkeit ${Math.round(s.acc[c])} %${s.elo ? `, etwa ${s.elo}\u00a0Elo` : ''}` : ''}</span><div class="${o}">${RESULT[o] || esc(g.result)}</div></button></li>`;
  }).join('') + (games.length > shown ? '<li><button data-more="1"><strong>Mehr anzeigen</strong></button></li>' : '');
}
$('games').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.more) { shown += 25; return drawLibrary(); } const g = games.find(x => x.id === b.dataset.id); if (g) open(g.id, g.pgn); });
$('lib-tools').addEventListener('click', async e => {
  const act = e.target.closest('button')?.dataset.act;
  if (act === 'sample') open('sample', SAMPLE);
  if (act === 'older') { e.target.disabled = true; try { await loadMore(job, 25); } catch { note('Ältere Partien konnten nicht geladen werden.'); } drawLibrary(); }
  if (act === 'stop') stopBatch();
  if (act === 'batch') { todo = games.filter(g => !results[g.id]).slice(0, 5); runBatch(); }
});
// Partien im Hintergrund auswerten, neueste zuerst. Öffnet man dabei eine neue Partie, hat sie Vorrang
const drawBatch = () => { if (view === 'review') review.draw(); else if (view === 'home') drawLibrary(); };
function stopBatch() { run++; todo = []; engine.clear(); batch = null; if (G && !complete()) analyse(); drawBatch(); }
async function runBatch() {
  todo = todo.filter(g => !results[g.id] && !(g.id === G?.id && !complete()));
  const my = ++run, all = todo.length; let lock;
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* Bildschirm darf ausgehen */ }
  try {
    await engine.ready;
    while (my === run && todo.length) {
      const g = todo[0], game = L.parseGame(g.pgn), at = all - todo.length + 1; let k = 0;
      batch = `Partie ${at} von ${all} wird ausgewertet …`; drawBatch();
      const ev = await Promise.all(game.fens.map((f, i) => engine.analyse(game.start, uci(game, i), f, Math.min(nodes, 150000)).then(e => {
        if (my === run) review.progress(`Partie ${at} von ${all}: ${++k} von ${game.fens.length} Stellungen geprüft`);
        return e;
      })));
      if (my !== run) break;
      save(g.id, ev); todo = todo.filter(x => x !== g);
    }
  } catch { if (my === run) { todo = []; if (engine.failed) note('Stockfish konnte in diesem Browser nicht starten. Bitte lade die Seite neu.'); } }
  lock?.release().catch(() => {});
  if (my !== run) return;
  batch = null; drawBatch();
}

/* ---------- Start ---------- */
const start = async () => {
  try { const list = window.OPENINGS || await (await fetch('openings.json')).json(); book = new Map(list.map(([k, ...v]) => [k, v])); } catch { /* ohne Eröffnungsnamen weiter */ }
  const last = store.get('open', null);
  if (location.hash.startsWith('#lernen')) learn.route(location.hash);
  else if (location.hash === '#analyse') show('review');
  else if (location.hash === '#partie' && last?.pgn) open(last.id, last.pgn, false); else show('home');
  if (name) fetchPlayer(name, true);
};
start();
