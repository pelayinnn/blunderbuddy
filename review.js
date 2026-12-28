// Ansicht „Analyse“: häufige Fehler über viele Partien, mit Erklärung, Lösung, Beispielen und Übung.
import { Chess } from './vendor/chess.js';
import { PIECES } from './pieces.js?v=9';
import { sanLine, moveNo, CLASS } from './logic.js?v=9';
import { KINDS, summarize, explainError } from './mistakes.js?v=9';

const SPAN = 20; // so viele Partien nimmt eine Auswertung dazu
const LEVEL = { 'Sehr häufig': 'l3', Häufig: 'l2', Gelegentlich: 'l1', Selten: 'l0' };
const TREND = { better: 'Zuletzt seltener', worse: 'Zuletzt häufiger' };
const one = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const dec = x => x.toFixed(1).replace('.', ',');

// data(): { name, mine, done: [{ g, facts, outcome }], batch }; seen(g): Partie mit Bewertungen
export function createReview({ esc, data, seen, start, stop, openAt, practise, learn, home, phases }) {
  const root = document.getElementById('review');
  let sum = null, unfolded = null, tapped = false; // aufgeklappte Fehlerarten, null: nur die erste

  const at = (s, flip) => { const f = s.charCodeAt(0) - 97, r = +s[1] - 1; return [flip ? 7 - f : f, flip ? r : 7 - r]; };
  function arrow(u, flip, color) {
    const [x1, y1] = at(u.slice(0, 2), flip).map(v => v + 0.5), [x2, y2] = at(u.slice(2, 4), flip).map(v => v + 0.5), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, ex = x2 - ux * 0.4, ey = y2 - uy * 0.4;
    return `<g fill="${color}" stroke="${color}"><line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke-width=".17"/><path stroke="none" d="M${x2} ${y2}L${ex - uy * 0.27} ${ey + ux * 0.27}L${ex + uy * 0.27} ${ey - ux * 0.27}Z"/></g>`;
  }
  const board = (fen, flip, bad, good) => '<span class="mini" aria-hidden="true">' + new Chess(fen).board().flat().filter(Boolean).map(p => {
    const [x, y] = at(p.square, flip); return `<img alt="" src="${PIECES[p.color + p.type.toUpperCase()]}" style="left:${x * 12.5}%;top:${y * 12.5}%">`; }).join('')
    + `<svg viewBox="0 0 8 8">${good ? arrow(good, flip, '#1f6b3c') : ''}${arrow(bad, flip, '#c0260f')}</svg></span>`;

  function example({ id, i }) {
    const x = data().done.find(d => d.g.id === id); if (!x) return '';
    const { game, evals, judged } = seen(x.g), p = game.plies[i], j = judged[i], best = evals[i].pv[0] !== p.uci ? sanLine(p.before, evals[i].pv, 1)[0] : null;
    return `<li>${board(p.before, p.color === 'b', p.uci, best?.uci)}<div><h4>${moveNo(p.before)} ${p.san}${CLASS[j.cls].mark} gegen ${esc(p.color === 'w' ? x.g.black : x.g.white)}</h4><p>${esc(explainError(game, evals, judged, i))}</p>`
      + `<button data-open="${id}" data-i="${i}">Partie ansehen</button></div></li>`;
  }
  // Drei teure Beispiele, möglichst aus verschiedenen Partien
  const pickExamples = items => { const ids = new Set(), a = items.filter(x => !ids.has(x.id) && ids.add(x.id)); return [...a, ...items.filter(x => !a.includes(x))].slice(0, 3); };
  const fixes = f => `<h4>So löst du das</h4><ol class="fix">${f.map(t => `<li>${t}</li>`).join('')}</ol>`;

  function kindBody(k) {
    const t = KINDS[k.key], n = Math.min(10, k.items.length);
    return `<p>${t.why}</p>${fixes(t.fix)}<p class="rule">Merksatz: ${t.rule}</p>`
      + `<div class="row"><button class="main" data-train="${k.key}">${n === 1 ? 'Diese Stellung üben' : `${n} eigene Stellungen üben`}</button>${t.learn ? '<button data-act="learn">Eröffnungen lernen</button>' : ''}</div>`
      + `<h4>Aus deinen Partien</h4><p class="key"><i class="bad"></i>dein Zug <i class="ok"></i>besser</p><ul class="examples">${pickExamples(k.items).map(example).join('')}</ul>`;
  }
  const isOpen = (k, n) => (unfolded ? unfolded.has(k.key) : !n);

  function status(d) {
    const open = d.mine.length - d.done.length, next = Math.min(open, SPAN);
    if (d.batch) return `<div class="work"><p id="review-run" role="status">${esc(d.batch)}</p><button data-act="stop">Anhalten</button></div><p class="hint">Lass die Seite dabei offen. Fertige Partien bleiben gespeichert, das Ergebnis wächst mit jeder Partie.</p>`;
    if (!open) return '';
    return `<div class="row"><button class="${d.done.length >= 5 ? '' : 'main'}" data-act="start">${d.done.length ? (next === 1 ? 'Eine weitere Partie auswerten' : `${next} weitere Partien auswerten`) : next === 1 ? 'Partie auswerten' : `Letzte ${next} Partien auswerten`}</button></div>`
      + (d.done.length ? '' : '<p class="hint">Stockfish prüft jeden Zug direkt auf deinem Gerät. Das kann einige Minuten dauern, die ersten Ergebnisse siehst du schon nach der ersten Partie.</p>');
  }
  function draw() {
    const d = data(); let h = '<h2>Deine häufigsten Fehler</h2>';
    if (!d.mine.length) {
      root.innerHTML = `<div class="lwrap">${h}<p class="lead">Gib auf der Startseite zuerst deinen Chess.com-Spielernamen ein. Danach wertet die Analyse deine Partien aus.</p><button class="main" data-act="home">Zur Startseite</button></div>`; return;
    }
    sum = d.done.length ? summarize(d.done) : null;
    if (!sum) h += '<p class="lead">Die Analyse sucht in deinen letzten Partien nach Fehlern, die sich wiederholen. Du siehst, was sie dich kosten, warum sie passieren und wie du sie abstellst.</p>';
    else {
      const top = sum.kinds[0], few = sum.n < 5;
      h += `<p class="lead">${sum.total.errs ? `${one(sum.n, 'Partie', 'Partien')} ausgewertet, darin ${one(sum.total.errs, 'Fehler oder Patzer', 'Fehler und Patzer')}, also ${dec(sum.total.errs / sum.n)} pro Partie. Am meisten kostet dich: <strong>${KINDS[top.key].title}</strong>.` : `In ${one(sum.n, 'ausgewerteten Partie', 'ausgewerteten Partien')} gab es keine Fehler oder Patzer.`}${few ? ' Mit mehr Partien wird das Bild verlässlicher.' : ''}</p>`;
    }
    h += status(d);
    if (sum?.kinds.length) {
      h += '<p class="hint">Sortiert nach verlorener Gewinnchance. Der Balken zeigt den Anteil an allem, was dich Fehler und Patzer gekostet haben.</p><div class="kinds">' + sum.kinds.map((k, n) => `<details data-key="${k.key}" ${isOpen(k, n) ? 'open' : ''}><summary><span class="no">${n + 1}</span><span class="kt"><strong>${KINDS[k.key].title}</strong><span>${k.n}-mal in ${k.games} von ${one(sum.n, 'Partie', 'Partien')}</span><u><i style="width:${k.share}%"></i></u></span>`
        + `<span class="kr">${sum.n < 5 ? '' : `<b class="${LEVEL[k.level]}">${k.level}</b>`}<span>${k.share} %</span>${k.trend ? `<span class="${k.trend}">${TREND[k.trend]}</span>` : ''}</span></summary><div class="kb">${isOpen(k, n) ? kindBody(k) : ''}</div></details>`).join('') + '</div>';
    }
    if (sum?.habits.length && sum.n >= 5) h += `<h3 class="lh">Gewohnheiten, die dich Punkte kosten</h3><div class="habits">${sum.habits.map(x => `<article><h3>${x.title}</h3><p>${x.stat}</p>${fixes(x.fix)}${x.items?.length ? `<button data-open="${x.items[0].id}" data-i="${x.items[0].i}">Letztes Beispiel ansehen</button>` : ''}</article>`).join('')}</div>`;
    if (sum?.phase.length) {
      const mx = Math.max(...sum.phase.map(p => p.avg), 0.1);
      h += `<div class="bars"><h3>Verlorene Gewinnchance pro Zug</h3>${sum.phase.map(p => `<div><span>${phases[p.key]}</span><u><i class="h" style="width:${(p.avg / mx) * 100}%"></i></u><span>${dec(p.avg)} %</span></div>`).join('')}</div>`;
    }
    // Wächst das Ergebnis während des Lesens, bleibt die gelesene Fehlerart an ihrem Platz
    const held = [...root.querySelectorAll('details')].find(x => { const r = x.getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > 0; }), was = held?.getBoundingClientRect().top;
    root.innerHTML = `<div class="lwrap">${h}</div>`;
    const now = held && was < 120 && root.querySelector(`[data-key="${held.dataset.key}"]`);
    if (now) scrollBy(0, now.getBoundingClientRect().top - was);
  }
  // Inhalt erst beim Aufklappen bauen
  root.addEventListener('toggle', e => {
    const el = e.target; if (!el.dataset?.key || !sum) return;
    if (tapped) { tapped = false; unfolded = new Set([...root.querySelectorAll('details[open]')].map(x => x.dataset.key)); }
    const body = el.querySelector('.kb');
    if (el.open && !body.innerHTML) body.innerHTML = kindBody(sum.kinds.find(k => k.key === el.dataset.key));
  }, true);
  root.addEventListener('click', e => {
    if (e.target.closest('summary')) { tapped = true; return; }
    const b = e.target.closest('button'); if (!b) return;
    const { act, open, i, train } = b.dataset;
    if (act === 'start') start(SPAN);
    if (act === 'stop') stop();
    if (act === 'learn') learn();
    if (act === 'home') home();
    if (open) openAt(open, +i + 1);
    if (train) practise(sum.kinds.find(k => k.key === train).items.slice(0, 10));
  });
  const progress = text => { const el = document.getElementById('review-run'); if (el) el.textContent = text; };
  function teaser() {
    const d = data(), s = d.done.length ? summarize(d.done) : null;
    document.getElementById('review-text').textContent = s?.kinds.length ? `Kostet dich gerade am meisten: ${KINDS[s.kinds[0].key].title}. Sieh dir an, wie du das abstellst.`
      : 'Findet Fehler, die sich in deinen Partien wiederholen, erklärt sie und zeigt dir Lösungen.';
  }
  return { draw, teaser, progress, reset: () => { unfolded = null; } };
}
