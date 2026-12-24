import { Chess } from './vendor/chess.js';
import { PIECES } from './pieces.js';
import { Engine } from './engine.js';
import * as L from './logic.js';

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
let months = [], shown = 25, batch = null;
let G = null;                                // geöffnete Partie: {id,game,evals,judged,opening,me}
let cur = 0, vari = null, flip = false, sel = null, train = null, run = 0;

/* ---------- Partie öffnen und analysieren ---------- */
const uci = (g, i) => g.plies.slice(0, i).map(p => p.uci);
const myColor = h => (name && h.White?.toLowerCase() === name.toLowerCase() ? 'w' : name && h.Black?.toLowerCase() === name.toLowerCase() ? 'b' : null);

function open(id, pgn, scroll) {
  let game;
  try { game = L.parseGame(pgn); } catch { return note('Diese Partie konnte nicht gelesen werden.'); }
  G = { id, pgn, game, evals: [], judged: [], opening: L.openingOf(game, book), me: myColor(game.headers) };
  flip = G.me === 'b'; cur = 0; vari = null; sel = null; train = null;
  store.set('open', { id, pgn });
  const saved = results[id];
  if (saved?.length === game.fens.length) { G.evals = saved.map(unpack); judgeAll(); } else analyse();
  drawAll();
  if (scroll) $('stage').scrollIntoView({ behavior: 'smooth' });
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
  const lastMove = vari?.moves.at(-1) || (cur ? G.game.plies[cur - 1] : null), j = !vari && cur && !train ? G.judged[cur - 1] : null;
  const targets = sel ? c.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  let h = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const F = flip ? 7 - f : f, R = flip ? r : 7 - r, s = 'abcdefgh'[F] + (R + 1), p = c.get(s);
    const cls = ['sq', (F + R) % 2 ? '' : 'd', lastMove && (s === lastMove.from || s === lastMove.to) ? 'hl' : '', s === sel ? 'sel' : '', targets.includes(s) ? 'dot' : ''].join(' ');
    h += `<button class="${cls}" data-s="${s}" aria-label="${s}${p ? ' ' + { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' }[p.type] + (p.color === 'w' ? ' weiß' : ' schwarz') : ''}">`
      + (p ? `<img alt="" draggable="false" src="${PIECES[p.color + p.type.toUpperCase()]}">` : '')
      + (r === 7 ? `<small class="f">${s[0]}</small>` : '') + (f === 0 ? `<small class="r">${s[1]}</small>` : '')
      + (j && L.isError(j.cls) && s === lastMove.to ? `<span class="badge ${j.cls}">${L.CLASS[j.cls].mark}</span>` : '') + '</button>';
  }
  // Pfeil: bei einem Fehler der bessere Zug, sonst der beste nächste Zug
  let arrow = '';
  if (!train) {
    const better = j && L.isError(j.cls) ? G.evals[cur - 1]?.pv[0] : ev?.pv?.[0];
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
  const step = { san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, fen: m.after, color: m.color };
  if (train) { answer(step); return true; }
  if (!vari && G.game.plies[cur]?.uci === step.uci) { go(cur + 1); return true; }
  playLine([...(vari?.moves || []), step]);
  return true;
}
function playLine(moves) {
  const evals = vari ? { ...vari.evals } : {};
  vari = moves.length ? { moves, evals } : null;
  if (vari) {
    const v = vari, n = moves.length, base = cur, g = G;
    for (const k of Object.keys(evals)) if (k >= n) delete evals[k];
    engine.analyse(g.game.start, [...uci(g.game, base), ...moves.map(m => m.uci)], moves.at(-1).fen, 300000, true)
      .then(e => { v.evals[n] = e; if (vari === v) { drawBoard(); drawSay(); } }).catch(() => {});
  }
  drawBoard(); drawSay();
}

/* ---------- Erklärung zum Zug ---------- */
const chips = (fen, pv, tag) => {
  const line = L.sanLine(fen, pv, 8);
  return line.map((m, i) => { const f = i ? line[i - 1].fen : fen; return `<button data-line="${tag}" data-n="${i + 1}">${m.color === 'w' || !i ? L.moveNo(f) + ' ' : ''}${L.deSan(m.san)}</button>`; }).join('');
};
function drawSay() {
  const el = $('say');
  if (train) return drawTrain();
  if (vari) {
    const e = vari.evals[vari.moves.length], last = vari.moves.at(-1), prev = vari.moves.at(-2)?.fen || baseFen();
    el.innerHTML = `<h3>Variante: ${L.moveNo(prev)} ${L.deSan(last.san)}</h3><p>${e ? `Bewertung ${L.evalText(e)}. Gewinnchance für Weiß ${Math.round(L.winW(e))} %.` : 'Stockfish rechnet …'}</p>`
      + (e?.pv?.length ? `<div class="pv">Beste Fortsetzung: ${chips(last.fen, e.pv, 'vari')}</div>` : '')
      + '<div class="row"><button data-act="undo">Zug zurücknehmen</button><button data-act="back" class="main">Zurück zur Partie</button></div>';
    return;
  }
  if (!cur) {
    const h = G.game.headers, o = G.opening;
    el.innerHTML = `<h3>${esc(h.White || 'Weiß')} gegen ${esc(h.Black || 'Schwarz')}</h3><p>${[G.id === 'sample' ? 'Beispielpartie, Paris 1858' : esc(h.Date?.replace(/\?/g, '').split('.').filter(Boolean).reverse().join('.')), o && esc(o.name), esc(h.Result)].filter(Boolean).join(' · ')}</p>`
      + `<p style="margin-top:12px">Geh mit den Pfeiltasten durch die Partie. Du kannst auf dem Brett auch eigene Züge ausprobieren, Stockfish bewertet sie sofort.</p>`;
    return;
  }
  const p = G.game.plies[cur - 1], j = G.judged[cur - 1], a = G.evals[cur - 1], b = G.evals[cur];
  const title = `${L.moveNo(p.before)} ${L.deSan(p.san)}`;
  if (!j) { el.innerHTML = `<h3>${title}</h3><p>Stockfish rechnet an diesem Zug …</p>`; return; }
  const x = L.explain(p, j, a, b), err = L.isError(j.cls);
  el.innerHTML = `<h3>${title}${L.CLASS[j.cls].mark} <span class="${j.cls}">${L.CLASS[j.cls].name}</span></h3><p>${esc(x.text)}</p>`
    + (a.pv.length && a.pv[0] !== p.uci && j.cls !== 'book' ? `<div class="pv">Besser: ${chips(p.before, a.pv, 'before')}</div>` : '')
    + (b.pv.length ? `<div class="pv">${err ? 'Die Folge' : 'Beste Fortsetzung'}: ${chips(p.fen, b.pv, 'after')}</div>` : '');
}
$('say').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { line, n, act } = b.dataset;
  if (line === 'vari') playLine([...vari.moves, ...L.sanLine(fenNow(), evalNow().pv, +n)]);
  if (line === 'after') playLine(L.sanLine(baseFen(), G.evals[cur].pv, +n));
  if (line === 'before') { cur--; drawPos(); playLine(L.sanLine(baseFen(), G.evals[cur].pv, +n)); }
  if (act === 'undo') playLine(vari.moves.slice(0, -1));
  if (act === 'back') { vari = null; drawPos(); }
  if (act === 'solve') { train.done = 'shown'; vari = null; drawPos(); }
  if (act === 'again') { train.done = null; train.msg = ''; vari = null; drawPos(); }
  if (act === 'nextq') trainAt(train.n + 1);
  if (act === 'quit') { const i = train.list[train.n]; train = null; vari = null; go(i + 1); }
});

/* ---------- Fehler üben ---------- */
const errorList = () => G.judged.map((j, i) => (j && (j.cls === 'mistake' || j.cls === 'blunder' || j.cls === 'inacc') && (!G.me || G.game.plies[i].color === G.me) ? i : -1)).filter(i => i >= 0);
$('train').addEventListener('click', () => { train = { list: errorList(), n: 0 }; trainAt(0); $('stage').scrollIntoView({ block: 'nearest' }); });
function trainAt(n) {
  train = { list: train.list, n, done: null, msg: '' }; vari = null; sel = null;
  cur = train.list[n]; flip = G.game.plies[cur].color === 'b'; drawPos();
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
  t.msg = good ? (before.pv[0] === step.uci ? `${L.deSan(step.san)} ist der beste Zug.` : `${L.deSan(step.san)} ist praktisch genauso gut wie der beste Zug.`)
    : e ? `${L.deSan(step.san)} senkt die Gewinnchance von ${Math.round(L.winFor(before, color))} % auf ${Math.round(L.winFor(e, color))} %.` : 'Das konnte Stockfish gerade nicht bewerten.';
  drawPos();
}
function drawTrain() {
  const t = train, i = t.list[t.n], p = G.game.plies[i], best = G.evals[i].pv, more = t.n + 1 < t.list.length;
  const x = L.explain(p, G.judged[i], G.evals[i], G.evals[i + 1]);
  const next = more ? '<button class="main" data-act="nextq">Nächste Aufgabe</button>' : '', quit = '<button data-act="quit">Übung beenden</button>';
  const head = { wait: 'Stockfish prüft …', right: 'Richtig', wrong: 'Noch nicht', shown: 'Lösung' }[t.done] || `${p.color === 'w' ? 'Weiß' : 'Schwarz'} am Zug`;
  let body = `<p>In der Partie kam hier ${L.deSan(p.san)}${L.CLASS[G.judged[i].cls].mark}. Finde einen besseren Zug.</p>`;
  if (t.done === 'right' || t.done === 'shown') body = `<p>${t.msg ? t.msg + ' ' : ''}${x.missed ? esc(x.missed.text) + '.' : ''}</p><div class="pv">Lösung: ${L.sanLine(p.before, best, 6).map(m => L.deSan(m.san)).join(' ')}</div>`;
  if (t.done === 'wrong') body = `<p>${t.msg}</p>`;
  const act = t.done === 'wrong' ? '<button class="main" data-act="again">Nochmal versuchen</button><button data-act="solve">Lösung zeigen</button>' : t.done === 'wait' ? '' : t.done ? next : '<button data-act="solve">Lösung zeigen</button>';
  $('say').innerHTML = `<p>Aufgabe ${t.n + 1} von ${t.list.length}</p><h3>${head}</h3>${body}<div class="row">${act}${quit}</div>`;
}

/* ---------- Zugliste, Kurve, Fazit ---------- */
function drawMoves() {
  const ps = G.game.plies; let h = '';
  for (let i = 0; i < ps.length;) {
    const no = parseInt(ps[i].before.split(' ')[5]);
    h += `<li><span>${no}</span>`;
    if (ps[i].color === 'b') h += '<span>…</span>';
    do { h += `<button data-i="${i + 1}">${L.deSan(ps[i].san)}<em></em></button>`; i++; } while (i < ps.length && ps[i].color === 'b');
    h += '</li>';
  }
  $('moves').innerHTML = h; markMoves();
}
function markMoves() {
  for (const b of $('moves').querySelectorAll('button')) {
    const i = +b.dataset.i, j = G.judged[i - 1], em = b.lastElementChild;
    em.className = j?.cls || ''; em.textContent = j ? L.CLASS[j.cls].mark : '';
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
  const count = (c, k) => judged.filter((j, i) => j.cls === k && game.plies[i].color === c).length, pc = x => (x == null ? '–' : x.toFixed(1).replace('.', ','));
  $('scores').innerHTML = `<table><thead><tr><th></th><th>${esc(h.White || 'Weiß')}</th><th>${esc(h.Black || 'Schwarz')}</th></tr></thead><tbody><tr class="big"><th>Genauigkeit in %</th><td>${pc(acc('w'))}</td><td>${pc(acc('b'))}</td></tr>`
    + Object.entries(L.CLASS).map(([k, v]) => `<tr><th class="${k}">${v.many} ${v.mark}</th><td>${count('w', k)}</td><td>${count('b', k)}</td></tr>`).join('') + '</tbody></table>';
  const side = me || (h.Result === '1-0' ? 'b' : 'w'), who = side === 'w' ? h.White || 'Weiß' : h.Black || 'Schwarz';
  G.lessons = L.lessons(game, evals, judged, opening, side, who);
  $('lessons').innerHTML = G.lessons.map(l => `<li><h3>${esc(l.head)}</h3><p>${esc(l.text)}</p>${l.ply ? `<button data-i="${l.ply}">Stellung ansehen</button>` : ''}</li>`).join('');
  document.querySelector('#verdict h2').textContent = 'Fazit für ' + who;
}
$('lessons').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { go(+b.dataset.i); $('stage').scrollIntoView({ behavior: 'smooth' }); } });

function drawPos() { drawBoard(); drawSay(); drawGraph(); markMoves(); }
function drawAll() { drawBoard(); drawSay(); drawMoves(); drawGraph(); drawProgress(); drawVerdict(); drawLibrary(); }
function go(i) { train = null; vari = null; sel = null; cur = Math.max(0, Math.min(G.game.fens.length - 1, i)); drawPos(); }
const step = d => (vari && !train && d < 0 ? playLine(vari.moves.slice(0, -1)) : go(cur + d));
$('nav').addEventListener('click', e => { const g = e.target.closest('button')?.dataset.go; if (g === 'start') go(0); if (g === 'prev') step(-1); if (g === 'next') step(1); if (g === 'end') go(1e4); });
$('flip').addEventListener('click', () => { flip = !flip; drawBoard(); });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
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
    if (quiet) return G.id === 'sample' ? open(games[0].id, games[0].pgn) : drawLibrary();
    $('import').hidden = true;
    open(games[0].id, games[0].pgn);
    $('library').scrollIntoView({ behavior: 'smooth' });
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
  if (n.toLowerCase() !== name.toLowerCase()) { games = []; store.set('games', games); }
  months = []; pending = []; name = n; store.set('name', n); shown = 25;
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
  open(first.id, first.pgn, true);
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
function stats(g) {
  const r = results[g.id]; if (!r) return null;
  if (cache.has(r)) return cache.get(r);
  const game = L.parseGame(g.pgn), evals = r.map(unpack), o = L.openingOf(game, book);
  if (evals.length !== game.fens.length) return null;
  const judged = game.plies.map((p, i) => L.judge(p, i, evals[i], evals[i + 1], o?.ply || 0)), c = colorIn(g), s = { acc: {}, phase: {}, motifs: [] };
  for (const k of 'wb') s.acc[k] = L.accuracy(evals, judged, game.plies, k);
  judged.forEach((j, i) => {
    if (game.plies[i].color !== c) return;
    const p = (s.phase[j.phase] ||= [0, 0]); p[0] += j.loss; p[1]++;
    if (L.isError(j.cls)) { const x = L.explain(game.plies[i], j, evals[i], evals[i + 1]); if (x.missed) s.motifs.push(x.missed.key); }
  });
  cache.set(r, s); return s;
}
function drawLibrary() {
  $('lib-title').textContent = name ? `Partien von ${name}` : 'Eigene Partien';
  if (!games.length) { $('trend').innerHTML = ''; $('games').innerHTML = ''; $('lib-tools').innerHTML = '<p>Gib oben einen Chess.com-Spielernamen ein. Hier erscheinen dann alle Partien mit Eröffnungsbilanz und den häufigsten Fehlern.</p>'; return; }
  const mine = games.filter(colorIn), done = mine.map(g => [g, stats(g)]).filter(x => x[1]);
  let t = '';
  for (const [c, label] of [['w', 'Eröffnungen mit Weiß'], ['b', 'Eröffnungen mit Schwarz']]) {
    const by = {}; mine.filter(g => colorIn(g) === c && g.family).forEach(g => { const b = (by[g.family] ||= { n: 0, win: 0, draw: 0, loss: 0 }); b.n++; const o = outcome(g); if (o) b[o]++; });
    const top = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 5);
    if (top.length) t += `<div class="bars"><h3>${label}</h3>${top.map(([f, b]) => `<div><span>${esc(f)}</span><u><i style="width:${(b.win / b.n) * 100}%"></i><i style="width:${(b.draw / b.n) * 100}%"></i><i class="h" style="width:${(b.loss / b.n) * 100}%"></i></u><span>${b.win} S, ${b.draw} R, ${b.loss} V</span></div>`).join('')}</div>`;
  }
  if (done.length) {
    const ph = {}, mo = {}; done.forEach(([, s]) => { Object.entries(s.phase).forEach(([k, [l, n]]) => { const p = (ph[k] ||= [0, 0]); p[0] += l; p[1] += n; }); s.motifs.forEach(m => (mo[m] = (mo[m] || 0) + 1)); });
    const avg = Object.keys(L.PHASE).filter(k => ph[k]).map(k => [L.PHASE[k], ph[k][0] / ph[k][1]]), mx = Math.max(...avg.map(a => a[1]), 0.1);
    const ms = Object.entries(mo).sort((a, b) => b[1] - a[1]).slice(0, 5), word = `${done.length} analysierte${done.length === 1 ? ' Partie' : ' Partien'}`;
    t += `<div class="bars"><h3>Verlorene Gewinnchance pro Zug (${word})</h3>${avg.map(([k, v]) => `<div><span>${k}</span><u><i class="h" style="width:${(v / mx) * 100}%"></i></u><span>${v.toFixed(1).replace('.', ',')} %</span></div>`).join('')}</div>`;
    if (ms.length) t += `<div class="bars"><h3>Übersehen (${word})</h3>${ms.map(([k, n]) => `<div><span>${L.MOTIF[k][0].toUpperCase() + L.MOTIF[k].slice(1)}</span><u><i class="h" style="width:${(n / ms[0][1]) * 100}%"></i></u><span>${n}-mal</span></div>`).join('')}</div>`;
  }
  $('trend').innerHTML = t;
  const open5 = games.filter(g => !results[g.id]).length;
  $('lib-tools').innerHTML = (batch ? `<span>${esc(batch)}</span><button data-act="stop">Anhalten</button>` : open5 ? `<button class="main" data-act="batch">${Math.min(5, open5) === 1 ? 'Letzte offene Partie' : `Nächste ${Math.min(5, open5)} Partien`} analysieren</button>` : '')
    + (months.length || pending.length ? '<button data-act="older">Ältere Partien laden</button>' : '') + `<span>${games.length} ${games.length === 1 ? 'Partie' : 'Partien'}</span>`;
  $('games').innerHTML = games.slice(0, shown).map(g => {
    const c = colorIn(g), o = outcome(g), s = stats(g), d = g.date.split('.').reverse().join('.');
    return `<li><button data-id="${g.id}" ${g.id === G?.id ? 'aria-current="true"' : ''}><span>${esc(d)}</span><div>${c ? 'gegen ' + esc(c === 'w' ? g.black : g.white) : esc(g.white) + ' – ' + esc(g.black)}</div><span>${esc(g.opening)}${s && c && s.acc[c] != null ? `. Genauigkeit ${Math.round(s.acc[c])} %` : ''}</span><div class="${o}">${RESULT[o] || esc(g.result)}</div></button></li>`;
  }).join('') + (games.length > shown ? '<li><button data-more="1">Mehr anzeigen</button></li>' : '');
}
$('games').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.more) { shown += 25; return drawLibrary(); } const g = games.find(x => x.id === b.dataset.id); if (g) open(g.id, g.pgn, true); });
$('lib-tools').addEventListener('click', async e => {
  const act = e.target.closest('button')?.dataset.act;
  if (act === 'older') { e.target.disabled = true; try { await loadMore(job, 25); } catch { note('Ältere Partien konnten nicht geladen werden.'); } drawLibrary(); }
  if (act === 'stop') { run++; engine.clear(); batch = null; if (!complete()) analyse(); drawLibrary(); }
  if (act === 'batch') {
    if (!complete()) return note('Bitte warte kurz, bis die geöffnete Partie fertig analysiert ist.');
    const todo = games.filter(g => !results[g.id]).slice(0, 5), my = ++run;
    try {
      for (const [k, g] of todo.entries()) {
        batch = `Partie ${k + 1} von ${todo.length} wird analysiert …`; drawLibrary();
        const game = L.parseGame(g.pgn);
        const ev = await Promise.all(game.fens.map((f, i) => engine.analyse(game.start, uci(game, i), f, Math.min(nodes, 150000))));
        if (my !== run) return;
        save(g.id, ev);
      }
    } catch { if (my !== run) return; }
    batch = null; drawLibrary();
  }
});

/* ---------- Start ---------- */
const start = async () => {
  try { const list = window.OPENINGS || await (await fetch('openings.json')).json(); book = new Map(list.map(([k, ...v]) => [k, v])); } catch { /* ohne Eröffnungsnamen weiter */ }
  const last = store.get('open', null);
  last?.pgn && last.id !== 'sample' ? open(last.id, last.pgn) : open('sample', SAMPLE);
  if (name) fetchPlayer(name, true);
};
start();
