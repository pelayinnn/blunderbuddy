// Eröffnungen lernen: Übersicht, Durchgehen mit Erklärungen, Testen am Brett und Eröffnungen erkennen.
import { Chess } from './vendor/chess.js';
import { PIECES } from './pieces.js?v=6';
import { deSan, moveNo, SIDE, epd } from './logic.js?v=6';
import { OPENINGS, EXTRA, MARK } from './learn-data.js?v=6';

const PIECE = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const at = (s, flip) => { const f = s.charCodeAt(0) - 97, r = +s[1] - 1; return [flip ? 7 - f : f, flip ? r : 7 - r]; };

// Züge einmal durchspielen; fehlende Erklärungen kommen aus der Variante, in der die Stellung zuerst vorkam
function build(o) {
  const notes = {};
  return o.lines.map((l, n) => {
    const c = new Chess(), start = c.fen();
    const plies = l.moves.map(x => {
      const i = x.indexOf(' '), m = c.move(i < 0 ? x : x.slice(0, i));
      if (i > 0) notes[m.after] = x.slice(i + 1);
      return { san: deSan(m.san), from: m.from, to: m.to, color: m.color, before: m.before, fen: m.after, note: notes[m.after] || '' };
    });
    return { id: `${o.id}/${n + 1}`, o, n, name: l.name, plan: l.plan, plies, fens: [start, ...plies.map(p => p.fen)] };
  });
}

export function createLearn({ store, hist, show, book, games }) {
  const root = document.getElementById('learn'), $ = s => root.querySelector(s);
  const ALL = OPENINGS.map(o => { const x = { ...o }; x.lines = build(x); return x; }), LINES = ALL.flatMap(o => o.lines);
  let done = store.get('learn', {});         // Variante -> { seen, ok, best, of }
  let S = null;                              // offene Übung: { mode, line, i, flip, … }
  let sel = null, drag = null, timer = 0;

  /* ---------- Navigation ---------- */
  const nav = hash => { hist('pushState', { pushed: true }, hash); route(hash); };
  function route(hash) {
    const [, id, n] = hash.split('/'), o = ALL.find(x => x.id === id);
    stop();
    show('learn');
    document.getElementById('home').textContent = id ? '‹ Eröffnungen' : '‹ Start';
    if (o) openLine(o.lines[n - 1] || o.lines[0], 'learn');
    else if (id === 'mix') { frame(); nextMix(); }
    else if (id === 'erkennen') startQuiz();
    else list();
    scrollTo(0, 0);
  }
  function back() {
    if (history.state?.pushed) return history.back();
    if (S) { hist('replaceState', null, '#lernen'); route('#lernen'); } else { hist('replaceState', null, '#'); show('home'); }
  }
  function stop() { clearTimeout(timer); S = null; sel = null; drag = null; }
  const mark = (line, d) => { done = { ...done, [line.id]: { ...done[line.id], ...d } }; store.set('learn', done); };

  /* ---------- Übersicht ---------- */
  const mastered = o => o.lines.filter(l => done[l.id]?.ok).length;
  function teaser() {
    const k = LINES.filter(l => done[l.id]?.ok).length;
    document.getElementById('teach-text').textContent = k ? `${k} von ${LINES.length} Varianten sitzen schon. Lern weiter oder teste dich.`
      : `${ALL.length} Eröffnungen Zug für Zug erklärt. Danach spielst du sie im Test selbst.`;
  }
  const mini = (fen, flip) => '<span class="mini" aria-hidden="true">' + new Chess(fen).board().flat().filter(Boolean).map(p => {
    const [x, y] = at(p.square, flip); return `<img alt="" src="${PIECES[p.color + p.type.toUpperCase()]}" style="left:${x * 12.5}%;top:${y * 12.5}%">`; }).join('') + '</span>';
  function list() {
    const own = games(), count = o => own.filter(([f, c]) => c === o.side && o.fam.includes(f)).length;
    const group = (side, title) => `<h3 class="lh">${title}</h3><ul class="olist">` + ALL.filter(o => o.side === side).map(o => {
      const k = mastered(o), n = count(o);
      return `<li><button data-open="${o.id}">${mini(o.lines[0].fens[o.key], side === 'b')}<span class="ot"><strong>${o.name}</strong><span>${o.idea}</span>`
        + `<span class="os">${k ? `<b>${k} von ${o.lines.length} Varianten sitzen</b>` : `${o.lines.length} Varianten`}${n ? `, in ${n} deiner Partien gespielt` : ''}</span></span></button></li>`;
    }).join('') + '</ul>';
    root.innerHTML = `<div class="lwrap"><h2>Eröffnungen lernen</h2><p class="lead">Wähle eine Eröffnung, geh die Züge mit Erklärungen durch und spiele sie danach im Test selbst.</p>`
      + `<div class="row"><button class="main" data-go="mix">Gemischter Test</button><button data-go="erkennen">Eröffnungen erkennen</button></div>`
      + group('w', 'Mit Weiß') + group('b', 'Mit Schwarz') + '</div>';
  }

  /* ---------- Übungsseite ---------- */
  function frame() {
    root.innerHTML = `<div class="lgrid"><div class="lstage"><div class="seg" role="group" aria-label="Modus"></div><article class="lcoach" aria-live="polite"></article><div class="brd"></div><div class="lnav"></div></div><div class="lside"></div></div>`;
  }
  function openLine(line, mode, mix = false) {
    clearTimeout(timer); sel = null; drag = null;
    S = { mode, line, mix, i: 0, flip: line.o.side === 'b', msg: null, slips: 0, tries: 0, hint: 0 };
    root.classList.remove('quiz');
    if (!$('.brd')) frame();
    draw();
    if (mode === 'test') reply();
  }
  const mine = () => S.line.plies[S.i]?.color === S.line.o.side;
  const ownMoves = l => l.plies.filter(p => p.color === l.o.side).length;

  function draw() { drawSeg(); drawCoach(); drawBoard(); drawNav(); drawSide(); }
  function drawSeg() {
    $('.seg').hidden = S.mode === 'quiz' || S.mix;
    $('.seg').innerHTML = [['learn', 'Lernen'], ['test', 'Testen']].map(([m, t]) => `<button data-mode="${m}" aria-pressed="${S.mode === m}">${t}</button>`).join('');
  }
  const card = (title, text, right = '', row = '', tone = '') => {
    $('.lcoach').className = 'lcoach ' + tone;
    $('.lcoach').innerHTML = `<div class="head"><h3>${title}</h3>${right ? `<span>${right}</span>` : ''}</div><p>${text}</p>${row ? `<div class="row">${row}</div>` : ''}`;
  };
  function drawCoach() {
    if (S.mode === 'quiz') return drawQuiz();
    const { line, i, msg } = S, o = line.o, p = line.plies[i - 1], end = i === line.plies.length;
    if (S.mode === 'learn') {
      if (msg) return card(msg.title, msg.text, '', '', 'bad');
      if (!i) return card(line.name, `${line.n ? o.name + '.' : o.idea} Tippe unten auf den Pfeil oder spiele den ersten Zug.`);
      return card(`${moveNo(p.before)} ${p.san}`, p.note, `Zug ${i} von ${line.plies.length}`, end ? '<button class="main" data-mode="test">Jetzt testen</button>' : '');
    }
    const total = ownMoves(line), k = line.plies.slice(0, i).filter(x => x.color === o.side).length, count = `${Math.min(k + 1, total)} von ${total}`;
    if (S.finished) {
      const right = total - S.slips, next = S.mix ? '<button class="main" data-do="mix">Nächste Aufgabe</button>' : nextLine() ? '<button class="main" data-do="line">Nächste Variante</button>' : '<button class="main" data-do="list">Andere Eröffnung</button>';
      return card(S.slips ? `${right} von ${total} Zügen gewusst` : 'Fehlerfrei', S.slips ? 'Geh die Variante noch einmal durch, dann sitzt sie.' : 'Diese Variante sitzt.', '', S.slips ? `<button class="main" data-do="again">Nochmal testen</button>${next.replace(' class="main"', '')}` : next + '<button data-do="again">Nochmal</button>', S.slips ? '' : 'ok');
    }
    if (msg) return card(msg.title, msg.text, count, '', msg.tone);
    const intro = `${o.name}, ${line.name}`;
    if (!mine()) return card(i ? 'Richtig' : intro, i ? p.note : `${SIDE[line.plies[0].color]} beginnt.`, count, '', i ? 'ok' : '');
    card(i ? `${p.san}. Was spielst du?` : 'Was spielst du?', i ? `${intro}.` : `${intro}. Du spielst ${SIDE[o.side]}.`, count);
  }
  const helpButton = () => (S.hint < 2 && !S.finished ? `<button data-do="hint" ${mine() ? '' : 'disabled'}>${S.hint ? 'Lösung zeigen' : 'Tipp'}</button>` : '');
  function drawNav() {
    if (S.mode === 'quiz') return drawOptions();
    const test = S.mode !== 'learn';
    $('.lnav').className = 'lnav';
    $('.lnav').hidden = false;
    if (test) $('.lnav').innerHTML = helpButton();
    else $('.lnav').innerHTML = `<button data-do="start" aria-label="Zum Anfang" ${S.i ? '' : 'disabled'}>⏮&#xFE0E;</button><button data-do="prev" aria-label="Zug zurück" ${S.i ? '' : 'disabled'}>◀&#xFE0E;</button><button class="main" data-do="next" aria-label="Zug vor" ${S.i < S.line.plies.length ? '' : 'disabled'}>▶&#xFE0E;</button>`;
  }
  function drawSide() {
    if (S.mode === 'quiz') { $('.lside').innerHTML = ''; return; }
    const { line, i, mode } = S, open = mode === 'learn' || S.finished;
    const status = l => (done[l.id]?.ok ? 'Sitzt' : done[l.id]?.best != null ? `${done[l.id].best} von ${ownMoves(l)} gewusst` : done[l.id]?.seen ? 'Angesehen' : 'Neu');
    const moves = line.plies.slice(0, open ? undefined : i).map((p, n) => `${p.color === 'w' ? `<span>${n / 2 + 1}.</span>` : ''}<button data-ply="${n + 1}" ${mode === 'learn' ? '' : 'disabled'} ${n + 1 === i ? 'aria-current="true"' : ''}>${p.san}</button>`).join('');
    $('.lside').innerHTML = `<h2>${line.o.name}</h2>` + (S.mix ? '' : `<ul class="vars">${line.o.lines.map(l => `<li><button data-line="${l.n}" ${l === line ? 'aria-current="true"' : ''}><strong>${l.name}</strong><span class="${done[l.id]?.ok ? 'good' : ''}">${status(l)}</span></button></li>`).join('')}</ul>`)
      + (moves ? `<div class="lmoves">${moves}</div>` : '') + (open ? `<h3>So geht es weiter</h3><p>${line.plan}</p>` : '');
  }

  /* ---------- Brett ---------- */
  const fenNow = () => (S.mode === 'quiz' ? S.q.fen : S.line.fens[S.i]);
  const canMove = () => S && S.mode !== 'quiz' && !S.finished && S.i < S.line.plies.length && (S.mode === 'learn' || mine());
  function drawBoard() {
    const c = new Chess(fenNow()), last = S.mode === 'quiz' ? S.q.last : S.line.plies[S.i - 1], next = S.mode === 'test' && !S.finished && mine() ? S.line.plies[S.i] : null;
    const targets = sel ? c.moves({ square: sel, verbose: true }).map(m => m.to) : [];
    let h = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const F = S.flip ? 7 - f : f, R = S.flip ? r : 7 - r, s = 'abcdefgh'[F] + (R + 1), p = c.get(s);
      const cls = ['sq', (F + R) % 2 ? '' : 'd', last && (s === last.from || s === last.to) ? 'hl' : '', next && S.hint && s === next.from ? 'hint' : '', s === sel ? 'sel' : '', targets.includes(s) ? 'dot' : ''].join(' ');
      h += `<button class="${cls}" data-s="${s}" aria-label="${s}${p ? ` ${PIECE[p.type]} ${p.color === 'w' ? 'weiß' : 'schwarz'}` : ''}">${p ? `<img alt="" draggable="false" src="${PIECES[p.color + p.type.toUpperCase()]}">` : ''}`
        + (r === 7 ? `<small class="f">${s[0]}</small>` : '') + (f === 0 ? `<small class="r">${s[1]}</small>` : '') + '</button>';
    }
    if (next && S.hint > 1) h += arrow(next.from, next.to);
    $('.brd').innerHTML = h;
  }
  function arrow(a, b) {
    const [x1, y1] = at(a, S.flip).map(v => v + 0.5), [x2, y2] = at(b, S.flip).map(v => v + 0.5), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, ex = x2 - ux * 0.42, ey = y2 - uy * 0.42;
    return `<svg viewBox="0 0 8 8" aria-hidden="true"><g opacity=".82" fill="#152e20" stroke="#152e20"><line x1="${x1 + ux * 0.25}" y1="${y1 + uy * 0.25}" x2="${ex}" y2="${ey}" stroke-width=".15"/><path stroke="none" d="M${x2 - ux * 0.05} ${y2 - uy * 0.05}L${ex - uy * 0.24} ${ey + ux * 0.24}L${ex + uy * 0.24} ${ey - ux * 0.24}Z"/></g></svg>`;
  }
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('.sq'); if (!b || e.button || !canMove()) return;
    const s = b.dataset.s, c = new Chess(fenNow()), p = c.get(s);
    if (sel && sel !== s && tryMove(sel, s)) return e.preventDefault();
    if (p && p.color === c.turn()) {
      drag = { s, x: e.clientX, y: e.clientY, was: sel === s }; sel = s; drawBoard();
      drag.img = $(`[data-s="${s}"] img`);
    } else if (sel) { sel = null; drawBoard(); }
  });
  addEventListener('pointermove', e => { if (drag?.img) { drag.img.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y}px)`; drag.img.style.zIndex = 9; drag.img.parentNode.style.zIndex = 9; } });
  addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!canMove()) return;
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#learn .sq')?.dataset.s;
    if (t && t !== d.s) { if (tryMove(d.s, t)) return; sel = null; } else if (d.was) sel = null;
    drawBoard();
  });
  addEventListener('pointercancel', () => { if (drag) { drag = null; if (S) drawBoard(); } });

  function tryMove(from, to) {
    const c = new Chess(fenNow()); let m;
    try { m = c.move({ from, to, promotion: 'q' }); } catch { return false; }
    sel = null;
    const want = S.line.plies[S.i], san = deSan(m.san);
    if (m.after === want.fen) { if (S.mode === 'learn') go(S.i + 1); else right(); return true; }
    // Ein anderer Zug kann trotzdem gut sein: Bekannte Eröffnungszüge gelten nicht als Fehler
    const sibling = S.line.o.lines.find(l => l !== S.line && l.fens[S.i + 1] && epd(l.fens[S.i + 1]) === epd(m.after)), known = sibling || book().get(epd(m.after));
    const alt = sibling ? `${san} gehört zur Variante „${sibling.name}“.` : `${san} führt in eine andere bekannte Variante.`;
    if (S.mode === 'learn') S.msg = { title: `Hier kommt ${want.san}`, text: `${known ? alt : `${san} gehört nicht zu dieser Variante.`} Spiel ${want.san} oder tippe auf den Pfeil.` };
    else {
      if (!known && !S.tries++) S.slips++;
      S.msg = known ? { title: 'Andere Variante', text: `${alt} Hier ist ein anderer Zug gesucht.`, tone: '' }
        : { title: 'Noch nicht', text: `${san} ist hier nicht der gesuchte Zug. Versuch es noch einmal.`, tone: 'bad' };
    }
    draw();
    return true;
  }

  /* ---------- Lernen und Testen ---------- */
  function go(i) {
    const n = S.line.plies.length;
    S.i = Math.max(0, Math.min(n, i)); S.msg = null; sel = null;
    if (S.i === n && !done[S.line.id]?.seen) mark(S.line, { seen: 1 });
    draw();
  }
  function right() {
    const p = S.line.plies[S.i];
    S.i++; S.tries = 0; S.hint = 0;
    S.msg = { title: `Richtig, ${p.san}`, text: p.note, tone: 'ok' };
    if (S.i === S.line.plies.length) return finish();
    draw(); reply();
  }
  // Der Gegner antwortet von selbst; seine Antwort und die Erklärung des eigenen Zuges bleiben zusammen stehen
  function reply() {
    if (mine()) return;
    const s = S;
    timer = setTimeout(() => {
      if (S !== s) return;
      const p = S.line.plies[S.i], said = S.msg;
      S.i++; sel = null;
      if (S.i === S.line.plies.length) return finish();
      S.msg = said ? { ...said, text: `${said.text} <strong>${SIDE[p.color]} antwortet ${p.san}. Dein Zug?</strong>` } : null;
      draw();
    }, S.i ? 650 : 900);
  }
  function finish() {
    const total = ownMoves(S.line), got = total - S.slips, old = done[S.line.id];
    S.finished = true; S.msg = null;
    mark(S.line, { seen: 1, best: Math.max(got, old?.best ?? 0), ok: old?.ok || !S.slips });
    draw();
  }
  const nextLine = () => S.line.o.lines[S.line.n + 1];
  function nextMix() {
    const open = LINES.filter(l => !done[l.id]?.ok && done[l.id]?.seen), rest = LINES.filter(l => l !== S?.line);
    const pool = open.filter(l => l !== S?.line);
    openLine(pick(pool.length && Math.random() < 0.6 ? pool : rest), 'test', true);
  }
  function hint() {
    if (!S.hint && !S.tries) S.slips++; // Tipp zählt wie ein Fehlversuch
    S.tries++; S.hint++;
    const p = S.line.plies[S.i], piece = PIECE[new Chess(p.before).get(p.from).type];
    S.msg = S.hint === 1 ? { title: 'Tipp', text: `Zieh ${piece === 'Dame' ? 'die Dame' : 'den ' + piece + (piece === 'Bauer' ? 'n' : '')} auf ${p.from}.`, tone: '' }
      : { title: `Gesucht ist ${p.san}`, text: `${p.note} Spiel den Zug jetzt auf dem Brett.`, tone: '' };
    draw();
  }

  /* ---------- Eröffnungen erkennen ---------- */
  const QUIZ = [...OPENINGS.map(o => ({ name: o.name, moves: o.lines[0].moves.slice(0, o.key).map(x => x.split(' ')[0]), why: MARK[o.id] })), ...EXTRA.map(([name, m, why]) => ({ name, moves: m.split(' '), why }))];
  const ROUND = 10;
  function startQuiz() {
    S = { mode: 'quiz', list: shuffle(QUIZ).slice(0, ROUND), n: 0, score: 0, flip: false };
    frame(); ask();
  }
  function ask() {
    const q = S.list[S.n], c = new Chess(); let last;
    q.moves.forEach(m => { last = c.move(m); });
    const same = QUIZ.filter(x => x !== q && x.moves[0] === q.moves[0] && !q.moves.join(' ').startsWith(x.moves.join(' '))), others = QUIZ.filter(x => x !== q && x.moves[0] !== q.moves[0]);
    S.q = { ...q, fen: c.fen(), last, options: shuffle([q, ...[...shuffle(same), ...shuffle(others)].slice(0, 3)]).map(x => x.name) };
    S.answer = null; draw();
  }
  function drawQuiz() {
    root.classList.toggle('quiz', !S.over);
    if (S.over) {
      card(`${S.score} von ${ROUND} erkannt`, S.score === ROUND ? 'Alle richtig.' : 'Jede Runde mischt die Eröffnungen neu.', '', '<button class="main" data-do="quiz">Neue Runde</button><button data-do="list">Zur Übersicht</button>', S.score === ROUND ? 'ok' : '');
      return;
    }
    const a = S.answer, q = S.q, ok = a === q.name;
    if (!a) card('Welche Eröffnung ist das?', 'Sieh dir die Stellung an und wähle unten den Namen.', `${S.n + 1} von ${ROUND}`);
    else card(ok ? 'Richtig' : `Es ist: ${q.name}`, q.why, `${S.n + 1} von ${ROUND}`, `<button class="main" data-do="ask">${S.n + 1 < ROUND ? 'Weiter' : 'Ergebnis ansehen'}</button>`, ok ? 'ok' : 'bad');
  }
  function drawOptions() {
    const a = S.answer;
    $('.lnav').hidden = !!S.over;
    $('.lnav').className = 'lnav opts';
    $('.lnav').innerHTML = S.q.options.map(n => `<button data-name="${n}" class="${a && n === S.q.name ? 'yes' : a === n ? 'no' : ''}" ${a ? 'disabled' : ''}>${n}</button>`).join('');
  }

  /* ---------- Bedienung ---------- */
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.s) { // Tastatur
      if (e.detail || !canMove()) return;
      const c = new Chess(fenNow());
      if (!(sel && sel !== d.s && tryMove(sel, d.s))) { sel = sel !== d.s && c.get(d.s)?.color === c.turn() ? d.s : null; drawBoard(); }
      return $(`[data-s="${d.s}"]`)?.focus();
    }
    if (d.open) return nav('#lernen/' + d.open);
    if (d.go) return nav('#lernen/' + d.go);
    if (d.mode) { if (d.mode !== S.mode) { openLine(S.line, d.mode); scrollTo(0, 0); } return; }
    if (d.line) { openLine(S.line.o.lines[+d.line], S.mode); return scrollTo(0, 0); }
    if (d.ply) return go(+d.ply);
    if (d.name) { S.answer = d.name; if (d.name === S.q.name) S.score++; return draw(); }
    switch (d.do) {
      case 'start': return go(0);
      case 'prev': return go(S.i - 1);
      case 'next': return go(S.i + 1);
      case 'hint': return hint();
      case 'again': return openLine(S.line, 'test', S.mix);
      case 'line': return openLine(nextLine(), 'learn');
      case 'mix': return nextMix();
      case 'quiz': return startQuiz();
      case 'list': return back();
      case 'ask': if (++S.n < ROUND) return ask(); S.n--; S.over = true; return draw();
    }
  });
  addEventListener('keydown', e => {
    if (document.body.dataset.view !== 'learn' || S?.mode !== 'learn' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') go(S.i - 1); else if (e.key === 'ArrowRight') go(S.i + 1); else return;
    e.preventDefault();
  });

  return { nav, route, back, teaser };
}
