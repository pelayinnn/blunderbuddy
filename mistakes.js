// Häufige Fehler über viele Partien: Fehler einordnen, zählen, erklären und Lösungen vorschlagen. Ohne Oberfläche.
import { Chess } from './vendor/chess.js';
import { VAL, winFor, explain, findTactic, PHASE } from './logic.js?v=9';

const BAD = new Set(['mistake', 'blunder']);
const TACTIC = new Set(['fork', 'pin', 'skewer', 'discover', 'win']);

// why: Erklärung, fix: Schritte zur Lösung, rule: Merksatz
export const KINDS = {
  hangMoved: { title: 'Figuren auf bedrohte Felder gestellt', why: 'Du ziehst eine Figur dorthin, wo der Gegner sie mit Gewinn schlagen kann.',
    fix: ['Schau vor dem Loslassen auf das Zielfeld: Welche gegnerischen Figuren und Bauern greifen es an?', 'Zähle Angreifer und Verteidiger. Greifen mehr an, als du deckst, suche einen anderen Zug.', 'Prüfe auch den billigsten Angreifer. Ein Bauer, der deine Dame schlagen darf, reicht schon.'], rule: 'Erst das Feld prüfen, dann ziehen.' },
  hangLeft: { title: 'Material ungeschützt gelassen', why: 'Dein Zug lässt an anderer Stelle eine Figur oder einen Bauern stehen, den der Gegner schlagen kann. Oft war die Drohung schon da oder dein Zug hat die Deckung aufgehoben.',
    fix: ['Frag nach jedem gegnerischen Zug zuerst: Was greift er jetzt an?', 'Prüfe, was deine Figur bisher gedeckt hat, bevor du sie wegziehst.', 'Bei einer Drohung hast du vier Antworten: wegziehen, decken, dazwischenziehen oder den Angreifer schlagen.'], rule: 'Jeder Zug des Gegners hat einen Grund. Finde ihn zuerst.' },
  tacticIn: { title: 'In Gabeln, Fesselungen und Co. gelaufen', why: 'Nach deinem Zug hat der Gegner eine Taktik, die zwei Ziele gleichzeitig trifft oder eine Figur festnagelt.',
    fix: ['Suche vor deinem Zug alle Schachgebote und Schlagzüge, die der Gegner danach hat.', 'Achte auf ungedeckte Figuren und auf König und Dame auf einer Linie oder Diagonale. Dort entstehen Taktiken.', 'Behalte gegnerische Springer im Auge: Von welchem Feld aus greifen sie zwei Figuren an?'], rule: 'Ungedeckte Figuren laden zu Taktiken ein.' },
  mateIn: { title: 'Matt zugelassen', why: 'Dein Zug erlaubt dem Gegner ein erzwungenes Matt in wenigen Zügen.',
    fix: ['Geh vor jedem Zug die möglichen Schachgebote des Gegners durch, besonders die mit der Dame.', 'Halte die Bauern vor deinem König zusammen und lass einen Verteidiger in der Nähe.', 'Gib deinem König mit h3 oder h6 ein Fluchtfeld, wenn schwere Figuren auf die Grundreihe kommen können.'], rule: 'Königssicherheit geht vor Materialgewinn.' },
  missMate: { title: 'Matt übersehen', why: 'Du hattest ein erzwungenes Matt in wenigen Zügen und hast etwas anderes gespielt.',
    fix: ['Steht der gegnerische König offen, prüfe zuerst jedes Schachgebot, auch Opfer.', 'Zähle nach jedem Schach die Fluchtfelder des Königs. Sind es null oder eins, rechne weiter.', 'Übe täglich einige Aufgaben mit Matt in einem und in zwei Zügen.'], rule: 'Erst Schachgebote, dann Schlagzüge, dann Drohungen.' },
  missFree: { title: 'Geschenktes Material liegen gelassen', why: 'Der Gegner hat etwas eingestellt oder ein Schlagzug hätte Material gewonnen, du hast aber anders gezogen.',
    fix: ['Geh in jeder Stellung einmal alle deine Schlagzüge durch, auch die ungewohnten.', 'Prüfe nach jedem gegnerischen Zug, welche seiner Figuren jetzt nicht mehr gedeckt ist.', 'Zähle vor dem Schlagen nach, ob der Gegner zurückschlagen kann und wer dabei mehr verliert.'], rule: 'Auch der Gegner macht Fehler. Schau jedes Mal nach.' },
  missTactic: { title: 'Eigene Taktiken übersehen', why: 'Eine Gabel, Fesselung, ein Spieß oder ein Abzug hätte dir Vorteil gebracht.',
    fix: ['Suche nach Zügen, die zwei Dinge gleichzeitig angreifen.', 'Achte auf ungedeckte gegnerische Figuren und auf Figuren, die auf einer Linie mit König oder Dame stehen.', 'Löse regelmäßig Aufgaben zu Gabel und Fesselung, damit du die Muster schneller erkennst.'], rule: 'Zwei Ziele mit einem Zug.' },
  opening: { title: 'Ungenau in der Eröffnung', why: 'In den ersten zehn Zügen verlierst du deutlich an Boden, ohne dass sofort Material weg ist. Meist fehlt Entwicklung, Einfluss im Zentrum oder Sicherheit für den König.',
    fix: ['Bring zuerst Springer und Läufer heraus und stelle einen Bauern ins Zentrum.', 'Zieh in der Eröffnung möglichst jede Figur nur einmal und lass die Dame anfangs zu Hause.', 'Lerne eine Eröffnung für Weiß und eine für Schwarz und bleib eine Weile dabei.'], rule: 'Entwickeln, Zentrum, Rochade.', learn: true },
  middle: { title: 'Stellung im Mittelspiel verschlechtert', why: 'Deine Stellung wird deutlich schlechter, ohne dass sofort Material verloren geht. Oft sind es passive Züge oder Bauernzüge, die Felder schwächen.',
    fix: ['Such deine Figur, die am wenigsten tut, und verbessere sie.', 'Stell Türme auf offene Linien und Springer auf geschützte Felder in der Mitte.', 'Überlege vor jedem Bauernzug, welche Felder er dauerhaft schwächt. Bauern können nicht zurück.'], rule: 'Keine Drohung, keine Taktik? Dann die schlechteste Figur verbessern.' },
  endgame: { title: 'Fehler mit Freibauern und im Endspiel', why: 'Du verlierst Vorteil, wenn nur noch wenige Figuren auf dem Brett sind oder ein Bauer kurz vor der Umwandlung steht.',
    fix: ['Bring den König im Endspiel in die Mitte, dort ist er eine starke Figur.', 'Schieb eigene Freibauern vor und halte gegnerische früh auf, am besten mit dem König oder einem Turm von hinten.', 'Übe die Grundlagen: Matt mit Dame, Matt mit Turm und König mit Bauer gegen König.'], rule: 'Im Endspiel wird der König zum Angreifer.' },
};

const valueAt = (fen, s) => { const p = new Chess(fen).get(s); return p ? VAL[p.type] : 0; };
const mateFor = (e, c) => (e.mate && (e.mate > 0 ? 'w' : 'b') === c ? Math.abs(e.mate) : 0);
const NEAR = 4; // längere Matts sind keine Frage des Hinsehens mehr
const motif = (fen, e) => findTactic(fen, e.pv, mateFor(e, fen.split(' ')[1]) > NEAR ? { cp: 0 } : e);

// Ordnet einen Fehler genau einer Art zu: Was hat er zugelassen, sonst was hat er ausgelassen, sonst in welcher Phase fiel er
export function classify(p, j, before, after) {
  const foe = p.color === 'w' ? 'b' : 'w';
  const ownMate = mateFor(before, p.color), foeMate = mateFor(after, foe);
  if (foeMate && foeMate <= NEAR) return 'mateIn';
  if (ownMate && ownMate <= NEAR) return 'missMate';
  const won = valueAt(p.before, p.to); // was der Zug selbst geschlagen hat
  const punish = motif(p.fen, after), missed = before.pv[0] !== p.uci ? motif(p.before, before) : null;
  const cost = punish ? punish.gain - won : 0, gift = missed ? missed.gain - won : 0;
  if (cost >= 1 && cost >= gift) {
    if (punish.key === 'promo') return 'endgame';
    const to = after.pv[0].slice(2, 4), took = valueAt(p.fen, to);
    if (took >= punish.gain || !TACTIC.has(punish.key)) return to === p.to ? 'hangMoved' : 'hangLeft';
    return 'tacticIn';
  }
  if (gift >= 1) {
    if (missed.key === 'promo') return 'endgame';
    return !TACTIC.has(missed.key) || valueAt(p.before, before.pv[0].slice(2, 4)) >= missed.gain ? 'missFree' : 'missTactic';
  }
  return { open: 'opening', middle: 'middle', end: 'endgame' }[j.phase];
}

// Alles, was die Auswertung aus einer Partie braucht. color: Farbe des Spielers
export function gameFacts(game, evals, judged, color, bookPly = 0) {
  const [base, inc] = /^\d+(\+\d+)?$/.test(game.headers.TimeControl || '') ? game.headers.TimeControl.split('+').map(Number) : [0, 0];
  const f = { moves: 0, loss: 0, phase: {}, errs: [], pace: { fast: [0, 0], calm: [0, 0], low: [0, 0] }, top: 0, turn: null, castled: null };
  let best = 0, drop = 0;
  game.plies.forEach((p, i) => {
    if (p.color !== color) return;
    const j = judged[i], bad = BAD.has(j.cls);
    f.moves++; f.loss += j.loss;
    const ph = (f.phase[j.phase] ||= [0, 0]); ph[0] += j.loss; ph[1]++;
    if (/^O-O/.test(p.san)) f.castled ??= f.moves;
    if (bad) f.errs.push({ i, kind: classify(p, j, evals[i], evals[i + 1]), loss: j.loss });
    // Bedenkzeit, erst nach dem Buch
    const prev = game.plies[i - 2]?.clk;
    if (base >= 60 && p.clk != null && prev != null && i >= bookPly && i >= 8) {
      const used = prev - p.clk + (inc || 0), low = p.clk < Math.max(15, base * 0.1);
      const k = low ? 'low' : used < 3 ? 'fast' : 'calm';
      f.pace[k][0]++; if (bad) f.pace[k][1]++;
    }
    best = Math.max(best, winFor(evals[i], color));
    if (best >= 90 && j.loss > drop && winFor(evals[i], color) >= 60) { drop = j.loss; f.turn = i; }
  });
  f.top = best;
  return f;
}
export const explainError = (game, evals, judged, i) => explain(game.plies[i], judged[i], evals[i], evals[i + 1]).text;

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// list: [{ g, facts, outcome }], neueste zuerst. Ergebnis: Fehlerarten nach verlorener Gewinnchance und auffällige Gewohnheiten
export function summarize(list) {
  const n = list.length, total = { errs: 0, loss: 0, moves: 0 }, by = {}, phase = {};
  const pace = { fast: [0, 0], calm: [0, 0], low: [0, 0] };
  list.forEach(({ g, facts: f }, at) => {
    total.errs += f.errs.length; total.moves += f.moves;
    for (const [k, v] of Object.entries(f.phase)) { const p = (phase[k] ||= [0, 0]); p[0] += v[0]; p[1] += v[1]; }
    for (const k in pace) { pace[k][0] += f.pace[k][0]; pace[k][1] += f.pace[k][1]; }
    for (const e of f.errs) {
      const k = (by[e.kind] ||= { key: e.kind, n: 0, loss: 0, games: new Set(), fresh: 0, items: [] });
      k.n++; k.loss += e.loss; k.games.add(g.id); total.loss += e.loss;
      if (at < n / 2) k.fresh++;
      k.items.push({ id: g.id, i: e.i, loss: e.loss });
    }
  });
  const kinds = Object.values(by).sort((a, b) => b.loss - a.loss).map(k => {
    const per = k.games.size / n, newer = Math.ceil(n / 2), a = k.fresh / newer, b = (k.n - k.fresh) / (n - newer || 1);
    return { ...k, games: k.games.size, share: pct(k.loss, total.loss),
      level: per >= 0.5 ? 'Sehr häufig' : per >= 0.25 ? 'Häufig' : per >= 0.1 ? 'Gelegentlich' : 'Selten',
      // Eine Richtung nur nennen, wenn genug Partien da sind und der Unterschied deutlich ist
      trend: n >= 10 && k.n >= 6 ? (a <= b * 0.6 ? 'better' : b <= a * 0.6 ? 'worse' : '') : '',
      items: k.items.sort((x, y) => y.loss - x.loss) };
  });
  return { n, total, kinds, habits: habits(list, pace), phase: Object.keys(PHASE).filter(k => phase[k]?.[1]).map(k => ({ key: k, avg: phase[k][0] / phase[k][1] })) };
}

function habits(list, pace) {
  const out = [], rate = k => pct(pace[k][1], pace[k][0]);
  if (pace.fast[0] >= 30 && pace.calm[0] >= 30 && pace.fast[1] >= 5 && rate('fast') >= rate('calm') * 1.2)
    out.push({ key: 'fast', title: 'Zu schnell gezogen', stat: `${rate('fast')} % deiner Züge unter 3 Sekunden sind Fehler oder Patzer. Nimmst du dir mehr Zeit, sind es ${rate('calm')} %.`,
      fix: ['Nimm dir vor jedem Zug einen Atemzug und frag dich: Was droht der Gegner, was ist ungedeckt?', 'Spiel öfter Partien mit 10 oder 15 Minuten, dort bleibt Zeit für diese Prüfung.'] });
  if (pace.low[0] >= 20 && pace.low[1] >= 5 && rate('low') >= rate('calm') * 1.2)
    out.push({ key: 'low', title: 'Fehler in Zeitnot', stat: `Mit wenig Zeit auf der Uhr sind ${rate('low')} % deiner Züge Fehler oder Patzer. Mit genug Zeit und in Ruhe gespielt sind es ${rate('calm')} %.`,
      fix: ['Spiel bekannte Eröffnungszüge zügig und spare die Zeit für das Mittelspiel.', 'Wähle Partien mit Zeitzuschlag pro Zug, zum Beispiel 10 Minuten plus 5 Sekunden.', 'Vereinfache mit wenig Zeit die Stellung und tausche Figuren, wenn du vorne liegst.'] });
  const ahead = list.filter(x => x.facts.top >= 90 && x.outcome), lost = ahead.filter(x => x.outcome !== 'win');
  if (lost.length >= 2 && lost.length >= ahead.length * 0.2)
    out.push({ key: 'thrown', title: 'Gewonnene Stellungen noch verspielt', stat: `In ${ahead.length} Partien standest du klar auf Gewinn, ${lost.length} davon hast du nicht gewonnen.`,
      fix: ['Tausche Figuren, wenn du mehr Material hast. Mit jedem Tausch hat der Gegner weniger Drohungen.', 'Prüfe gerade in guter Stellung jeden Zug auf Schachgebote und Schlagzüge des Gegners.', 'Lass dem König des Gegners immer ein Feld, solange du noch nicht matt setzt. Sonst droht Patt.'],
      items: lost.filter(x => x.facts.turn != null).map(x => ({ id: x.g.id, i: x.facts.turn, loss: 0 })) });
  const long = list.filter(x => x.facts.moves >= 12), open = long.filter(x => !x.facts.castled || x.facts.castled > 12);
  if (long.length >= 5 && open.length >= long.length * 0.5)
    out.push({ key: 'castle', title: 'Spät oder gar nicht rochiert', stat: `In ${open.length} von ${long.length} Partien stand dein König nach zwölf Zügen noch ohne Rochade.`,
      fix: ['Entwickle zuerst den Springer und den Läufer am Königsflügel, dann kannst du nach vier bis sechs Zügen rochieren.', 'Zieh den König und den Turm vorher nicht, sonst ist die Rochade verloren.', 'Sind die Damen früh getauscht, darf der König auch in der Mitte bleiben.'] });
  return out;
}
