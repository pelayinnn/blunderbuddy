// Reine Schachlogik ohne Oberfläche: PGN lesen, Züge bewerten, Taktiken erkennen, Feedback formulieren.
import { Chess } from './vendor/chess.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const der = t => (t === 'q' ? 'die Dame' : 'der ' + NAME[t]);
const den = t => (t === 'q' ? 'die Dame' : 'den ' + NAME[t]);
const cap = s => s[0].toUpperCase() + s.slice(1);
export const SIDE = { w: 'Weiß', b: 'Schwarz' };
export const other = c => (c === 'w' ? 'b' : 'w');
export const deSan = s => s.replace(/[QRBN]/g, c => ({ Q: 'D', R: 'T', B: 'L', N: 'S' })[c]);
export const epd = fen => fen.split(' ').slice(0, 4).join(' ');

/* ---------- Partien lesen ---------- */
export const splitPgn = text =>
  text.replace(/\r/g, '').replace(/^\uFEFF/, '').split(/\n(?=\[Event\s)/).map(s => s.trim()).filter(s => /[a-h][1-8]/.test(s));

export function parseGame(pgn) {
  const c = new Chess();
  c.loadPgn(pgn);
  const h = c.getHeaders();
  const comments = new Map(c.getComments().map(x => [x.fen, x.comment]));
  const plies = c.history({ verbose: true }).map(m => {
    const k = /\[%clk (\d+):(\d+):([\d.]+)\]/.exec(comments.get(m.after) || '');
    return { san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, color: m.color, piece: m.piece,
      before: m.before, fen: m.after, clk: k ? +k[1] * 3600 + +k[2] * 60 + +k[3] : null };
  });
  if (!plies.length) throw new Error('Keine Züge gefunden');
  const start = plies[0].before;
  return { headers: h, plies, start, fens: [start, ...plies.map(p => p.fen)] };
}

// Kennung einer Partie, damit derselbe Import nicht doppelt erscheint
export function gameId(pgn) {
  let h = 5381;
  const s = (/\[Link "([^"]+)"/.exec(pgn) || [, pgn])[1];
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'g' + h.toString(36);
}

/* ---------- Eröffnungen ---------- */
// [Name in der Datenbank, deutscher Name, Plan Weiß, Plan Schwarz]
const FAMILIES = [
  ['Sicilian Defense', 'Sizilianische Verteidigung', 'Weiß nutzt den Entwicklungsvorsprung und greift meist am Königsflügel an.', 'Schwarz spielt auf der halboffenen c-Linie und bereitet d5 oder b5 vor.'],
  ['French Defense', 'Französische Verteidigung', 'Weiß hält den Raumvorteil im Zentrum und spielt am Königsflügel.', 'Schwarz greift die Bauernkette mit c5 und später f6 an. Problemfigur ist der Läufer auf c8.'],
  ['Caro-Kann Defense', 'Caro-Kann-Verteidigung', 'Weiß nutzt den Raum im Zentrum und entwickelt schnell.', 'Schwarz bringt den Läufer nach f5 oder g4, bevor e6 kommt, und steht sehr stabil.'],
  ['Italian Game', 'Italienische Partie', 'Weiß zielt mit Lc4 auf f7 und bereitet c3 mit d4 vor.', 'Schwarz entwickelt mit Sf6 und Lc5, rochiert früh und sucht den Vorstoß d5.'],
  ['Ruy Lopez', 'Spanische Partie', 'Weiß drückt auf den Springer c6 und den Bauern e5 und baut mit c3 und d4 ein Zentrum.', 'Schwarz vertreibt den Läufer mit a6 und b5 und hält e5.'],
  ['Scotch Game', 'Schottische Partie', 'Weiß öffnet mit d4 sofort das Zentrum und bekommt freies Figurenspiel.', 'Schwarz greift den Springer d4 und den Bauern e4 mit Lc5 und Sf6 an.'],
  ['Four Knights Game', 'Vierspringerspiel', 'Weiß entwickelt ruhig und öffnet später mit d4.', 'Schwarz kann symmetrisch bleiben oder mit Sd4 aktiv werden.'],
  ['Petrov', 'Russische Verteidigung', 'Weiß holt nach dem Bauerntausch auf e5 und e4 Entwicklungstempi heraus.', 'Schwarz spielt erst d6, dann Sxe4. Sofort zurückschlagen verliert Material.'],
  ['Philidor Defense', 'Philidor-Verteidigung', 'Weiß nimmt mit d4 das Zentrum und hat mehr Raum.', 'Schwarz steht fest, muss aber auf Enge und auf das Feld f7 achten.'],
  ["King's Gambit", 'Königsgambit', 'Weiß opfert den f-Bauern für die offene f-Linie und das Zentrum.', 'Schwarz nimmt an und gibt den Bauern im richtigen Moment mit d5 zurück.'],
  ['Vienna Game', 'Wiener Partie', 'Weiß bereitet mit Sc3 den Vorstoß f4 vor.', 'Schwarz antwortet auf f4 meistens am besten mit d5.'],
  ["Bishop's Opening", 'Läuferspiel', 'Weiß zielt früh auf f7 und behält f4 in Reserve.', 'Schwarz entwickelt mit Sf6 und bereitet c6 mit d5 vor.'],
  ['Scandinavian Defense', 'Skandinavische Verteidigung', 'Weiß gewinnt mit Sc3 ein Tempo gegen die Dame.', 'Schwarz entwickelt den Läufer c8 vor e6 und baut mit c6 auf.'],
  ['Pirc Defense', 'Pirc-Verteidigung', 'Weiß besetzt das Zentrum und kann mit Le3, Dd2 und Lh6 angreifen.', 'Schwarz lässt das Zentrum zu und greift es später mit e5 oder c5 an.'],
  ['Modern Defense', 'Moderne Verteidigung', 'Weiß baut ein breites Zentrum und entwickelt schnell.', 'Schwarz drückt mit dem Läufer g7 auf d4 und spielt c5 oder e5.'],
  ['Alekhine Defense', 'Aljechin-Verteidigung', 'Weiß gewinnt Raum, indem der Springer vertrieben wird.', 'Schwarz lockt die Bauern vor und greift sie dann mit d6 und c5 an.'],
  ["Queen's Gambit Declined", 'Abgelehntes Damengambit', 'Weiß übt mit Lg5 und dem Tausch auf d5 Druck aus und spielt am Damenflügel.', 'Schwarz hält d5 und befreit sich mit c5.'],
  ["Queen's Gambit Accepted", 'Angenommenes Damengambit', 'Weiß holt den Bauern mit Lxc4 zurück und nutzt das Zentrum.', 'Schwarz versucht nicht, den Bauern zu halten, sondern spielt c5.'],
  ["Queen's Gambit", 'Damengambit', 'Weiß bietet den c-Bauern an, um das Zentrum zu gewinnen.', 'Schwarz stützt d5 mit e6 oder c6 oder nimmt auf c4.'],
  ['Semi-Slav Defense', 'Halbslawische Verteidigung', 'Weiß strebt den Vorstoß e4 an.', 'Schwarz nimmt auf c4 und gewinnt mit b5 und c5 Raum.'],
  ['Slav Defense', 'Slawische Verteidigung', 'Weiß spielt gegen d5 und bereitet e4 vor.', 'Schwarz stützt d5 mit c6 und hält den Läufer c8 frei.'],
  ["King's Indian Defense", 'Königsindische Verteidigung', 'Weiß spielt mit c5 am Damenflügel.', 'Schwarz spielt e5 und greift mit f5 am Königsflügel an.'],
  ['Nimzo-Indian Defense', 'Nimzoindische Verteidigung', 'Weiß bekommt oft das Läuferpaar und will e4 durchsetzen.', 'Schwarz verhindert e4 und spielt gegen Doppelbauern auf der c-Linie.'],
  ["Queen's Indian Defense", 'Damenindische Verteidigung', 'Weiß kämpft mit g3 und Lg2 um die lange Diagonale.', 'Schwarz kontrolliert e4 mit dem Läufer auf b7.'],
  ['Grünfeld Defense', 'Grünfeld-Verteidigung', 'Weiß baut ein großes Zentrum.', 'Schwarz greift dieses Zentrum mit c5 und Lg7 an.'],
  ['Benoni Defense', 'Benoni-Verteidigung', 'Weiß nutzt den Raum und stößt mit e5 vor.', 'Schwarz spielt mit b5 am Damenflügel und auf der e-Linie.'],
  ['Benko Gambit', 'Wolga-Gambit', 'Weiß nimmt den Bauern und muss danach genau verteidigen.', 'Schwarz bekommt für den Bauern Druck auf der a- und b-Linie.'],
  ['Dutch Defense', 'Holländische Verteidigung', 'Weiß spielt g3 und Lg2 und sucht den Vorstoß e4.', 'Schwarz kontrolliert e4 und greift am Königsflügel an. Der König steht dabei etwas offen.'],
  ['London System', 'Londoner System', 'Weiß baut mit Lf4, e3 und c3 auf und besetzt oft e5.', 'Schwarz spielt früh c5 und Db6 gegen den Bauern b2.'],
  ['English Opening', 'Englische Eröffnung', 'Weiß kontrolliert d5 von der Seite und spielt am Damenflügel.', 'Schwarz nimmt mit e5 Raum oder spielt symmetrisch c5.'],
  ['Catalan Opening', 'Katalanische Eröffnung', 'Weiß drückt mit dem Läufer g2 auf die lange Diagonale.', 'Schwarz nimmt auf c4 oder befreit sich mit c5.'],
  ['Englund Gambit', 'Englund-Gambit', 'Weiß nimmt auf e5 und entwickelt sauber. Vorsicht vor Fallen mit Db4+.', 'Schwarz hofft auf Fallen, das Gambit gilt als nicht ganz korrekt.'],
  ["King's Pawn Game", 'Königsbauernspiel', 'Weiß entwickelt schnell und sichert das Zentrum.', 'Schwarz entwickelt schnell und achtet auf f7.'],
  ["Queen's Pawn Game", 'Damenbauernspiel', 'Weiß baut ruhig auf und bereitet c4 oder e4 vor.', 'Schwarz fordert das Zentrum mit c5 heraus.'],
  ['Zukertort Opening', 'Zukertort-Eröffnung', 'Weiß bleibt flexibel und kann in viele Systeme übergehen.', 'Schwarz nimmt mit d5 Platz im Zentrum.'],
];
const MORE = [['Indian Defense', 'Indische Verteidigung'], ['Polish Opening', 'Sokolski-Eröffnung'], ['Bird Opening', 'Bird-Eröffnung'],
  ["Van't Kruijs Opening", "Van-'t-Kruijs-Eröffnung"], ['Center Game', 'Mittelgambit'], ['Nimzo-Larsen Attack', 'Larsen-Eröffnung'],
  ["King's Knight Opening", 'Königsspringerspiel'], ['Elephant Gambit', 'Elefantengambit'], ['Latvian Gambit', 'Lettisches Gambit'],
  ['Danish Gambit', 'Nordisches Gambit'], ['Ponziani Opening', 'Ponziani-Eröffnung'], ['Trompowsky Attack', 'Trompowsky-Angriff'], ["Queen's Pawn", 'Damenbauernspiel']];

export function openingOf(game, book) {
  let hit = null;
  game.fens.forEach((f, i) => { const o = book.get(epd(f)); if (o) hit = { eco: o[0], en: o[1], ply: i }; });
  if (!hit) return null;
  const f = FAMILIES.find(x => hit.en.startsWith(x[0])) || MORE.find(x => hit.en.startsWith(x[0]));
  const rest = f ? hit.en.slice(f[0].length) : '';
  return { ...hit, family: f ? f[1] : hit.en.split(':')[0], name: f ? f[1] + (/^[:,]/.test(rest) ? rest : '') : hit.en, white: f?.[2], black: f?.[3] };
}

/* ---------- Bewerten ---------- */
// Bewertung immer aus Sicht von Weiß: {cp} oder {mate}; mate 0 heißt: matt gesetzt, side = Gewinner
export const cpOf = e => (e.mate != null ? (e.mate > 0 || (e.mate === 0 && e.won === 'w') ? 1000 : -1000) : Math.max(-1000, Math.min(1000, e.cp)));
export const winW = e => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cpOf(e))) - 1); // Formel von Lichess
export const winFor = (e, c) => (c === 'w' ? winW(e) : 100 - winW(e));
export const evalText = e => (e.mate != null ? (e.mate === 0 ? 'Matt' : 'M' + Math.abs(e.mate)) : (e.cp > 0 ? '+' : e.cp < 0 ? '−' : '') + (Math.abs(e.cp) / 100).toFixed(1).replace('.', ','));
export function terminal(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { mate: 0, won: other(c.turn()), pv: [] };
  if (c.isStalemate() || c.isInsufficientMaterial()) return { cp: 0, pv: [] };
  return null;
}

const BOOK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 3c3-1 5-.6 6.5.7v9.5C6 12 4 11.7 1 12.5zM15 3c-3-1-5-.6-6.5.7v9.5C10 12 12 11.7 15 12.5z"/></svg>';
// mark: Schachzeichen hinter dem Zug, icon: Zeichen in der Plakette, is: „Sf3 ist …“
export const CLASS = {
  book: { name: 'Buchzug', many: 'Buchzüge', mark: '', icon: BOOK, is: 'ist ein Buchzug' },
  best: { name: 'Bester Zug', many: 'Beste Züge', mark: '', icon: '★\uFE0E', is: 'ist der beste Zug' },
  excellent: { name: 'Sehr guter Zug', many: 'Sehr gute Züge', mark: '', icon: '!', is: 'ist sehr gut' },
  good: { name: 'Guter Zug', many: 'Gute Züge', mark: '', icon: '✓\uFE0E', is: 'ist gut' },
  inacc: { name: 'Ungenauigkeit', many: 'Ungenauigkeiten', mark: '?!', icon: '?!', is: 'ist ungenau' },
  mistake: { name: 'Fehler', many: 'Fehler', mark: '?', icon: '?', is: 'ist ein Fehler' },
  blunder: { name: 'Patzer', many: 'Patzer', mark: '??', icon: '??', is: 'ist ein Patzer' },
};
export const isError = c => c === 'inacc' || c === 'mistake' || c === 'blunder';

const nonPawns = fen => (fen.split(' ')[0].match(/[nbrqNBRQ]/g) || []).length;
export const phaseOf = (fen, ply) => (nonPawns(fen) <= 6 ? 'end' : ply < 20 ? 'open' : 'middle');
export const PHASE = { open: 'Eröffnung', middle: 'Mittelspiel', end: 'Endspiel' };

export function judge(ply, i, before, after, bookPly) {
  const loss = Math.max(0, winFor(before, ply.color) - winFor(after, ply.color));
  const isBest = before.pv[0] === ply.uci;
  let cls = isBest ? 'best' : loss >= 15 ? 'blunder' : loss >= 10 ? 'mistake' : loss >= 5 ? 'inacc' : loss < 2 ? 'excellent' : 'good';
  if (i < bookPly && loss < 10) cls = 'book';
  const acc = Math.max(0, Math.min(100, 103.1668100711649 * Math.exp(-0.04354415386753951 * loss) - 3.166924740191411 + 1));
  return { cls, loss: isBest ? 0 : loss, acc: isBest ? 100 : acc, phase: phaseOf(ply.before, i) };
}

// Genauigkeit einer Partie: Mittel aus gewichtetem und harmonischem Mittel, wie bei Lichess
export function accuracy(evals, judged, plies, color) {
  const w = evals.map(winW), size = Math.max(2, Math.min(8, Math.round(plies.length / 10)));
  let sum = 0, ws = 0, inv = 0, n = 0;
  judged.forEach((j, i) => {
    if (plies[i].color !== color) return;
    const a = Math.max(0, i + 2 - size), win = w.slice(a, a + size), m = win.reduce((x, y) => x + y, 0) / win.length;
    const g = Math.max(0.5, Math.min(12, Math.sqrt(win.reduce((x, y) => x + (y - m) ** 2, 0) / win.length)));
    sum += j.acc * g; ws += g; inv += 1 / Math.max(1, j.acc); n++;
  });
  return n ? (sum / ws + n / inv) / 2 : null;
}

// Elo einer einzelnen Partie, als Schätzung. Maßstab ist die mittlere Wurzel der verlorenen Gewinnchance pro Zug.
// Geeicht an 420 gewerteten Lichess-Partien (838 Spielerseiten, Wertung 900 bis 2300). Ausgangspunkt ist die Wertung des Spielers, falls sie in der Partie steht:
// Wer genauer spielt, als es für seine Wertung üblich ist, landet darüber, sonst darunter.
const ELO = { at1500: 1.24, per100: -0.058, spread: 0.42 };
const toLichess = r => 500 + 0.8 * r; // grobe Umrechnung von Chess.com auf Lichess, bei 2500 gleich
export function gameElo(game, judged, color) {
  const mine = judged.filter((j, i) => game.plies[i].color === color);
  if (mine.filter(j => j.cls !== 'book').length < 8) return null; // zu wenig eigene Züge
  const x = mine.reduce((s, j) => s + Math.sqrt(j.loss), 0) / mine.length;
  const h = game.headers, r = parseInt(h[color === 'w' ? 'WhiteElo' : 'BlackElo']), own = r >= 100 && r <= 3500 ? r : null;
  const lichess = /lichess\.org/.test((h.Site || '') + (h.Link || '')), base = own ?? 1500;
  const usual = Math.max(0.2, ELO.at1500 + ((lichess ? base : toLichess(base)) - 1500) / 100 * ELO.per100);
  const z = Math.max(-2, Math.min(2, (usual - x) / ELO.spread));
  const elo = base + z * (own ? 150 + 0.1 * base : 500); // ohne Wertung zählen nur die Züge
  return { elo: Math.max(100, Math.min(3200, Math.round(elo / 50) * 50)), own };
}

/* ---------- Taktiken ---------- */
const sq = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? 'abcdefgh'[f] + (r + 1) : null);
const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const DIRS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = [...DIRS.b, ...DIRS.r];
const ray = (c, from, [dx, dy]) => {
  const out = []; let [f, r] = xy(from);
  for (let s; (s = sq((f += dx), (r += dy)));) { const p = c.get(s); if (p) { out.push({ s, ...p }); if (out.length === 2) break; } }
  return out;
};
const move = (c, u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const material = (c, side) => c.board().flat().reduce((n, p) => n + (p && p.type !== 'k' ? (p.color === side ? 1 : -1) * VAL[p.type] : 0), 0);
const safe = (c, s, me) => {
  const v = VAL[c.get(s).type], hits = c.attackers(s, other(me)).filter(a => c.get(a).type !== 'k' || !c.attackers(s, me).length);
  return !hits.length || (c.attackers(s, me).length > 0 && hits.every(a => VAL[c.get(a).type] >= v));
};

// Welche Taktik steckt in der Variante pv ab fen? Behauptet wird nur, was sich in der Variante auch auszahlt.
export function findTactic(fen, pv, ev) {
  if (!pv?.length) return null;
  const c = new Chess(fen), me = c.turn(), foe = other(me), base = material(c, me);
  const u = pv[0], from = u.slice(0, 2), to = u.slice(2, 4);
  const early = Object.fromEntries(c.board().flat().filter(p => p && p.color === me && DIRS[p.type]).map(p => [p.square, DIRS[p.type].map(d => ray(c, p.square, d)[0]?.s)]));
  const taken = c.get(to), takenLoose = taken && !c.attackers(to, foe).length;
  let mv; try { mv = move(c, u); } catch { return null; }
  const after = new Chess(c.fen()), piece = after.get(to);
  // Variante bis zu einer ruhigen Stellung durchspielen
  let gain = -99, last = mv, line = [base];
  line.push(material(c, me));
  for (const x of pv.slice(1, 9)) { try { last = move(c, x); } catch { break; } line.push(material(c, me)); }
  // nur Stellungen werten, in denen der Gegner schon antworten konnte
  for (let i = 2; i < line.length; i += 2) gain = Math.max(gain, Math.min(...line.slice(i, i + 3)) - base);
  if (line.length === 2) gain = line[1] - base;
  const m = ev?.mate != null && (ev.mate > 0 ? 'w' : 'b') === me && ev.mate !== 0 ? Math.abs(ev.mate) : 0;
  if (m) {
    let back = false;
    if (c.isCheckmate()) {
      const k = c.board().flat().find(p => p && p.type === 'k' && p.color === foe).square;
      back = 'rq'.includes(last.piece) && k[1] === (foe === 'w' ? '1' : '8') && last.to[1] === k[1];
    }
    return { key: back ? 'backrank' : 'mate', n: m, gain: 99, text: back ? (m === 1 ? 'Grundreihenmatt im nächsten Zug' : `Grundreihenmatt in ${m} Zügen`) : m === 1 ? 'Matt im nächsten Zug' : `erzwungenes Matt in ${m} Zügen` };
  }
  if (gain < 1) return null;
  const got = gain >= 2 ? 'gewinnt Material' : 'gewinnt einen Bauern';
  const targets = after.board().flat().filter(p => p && p.color === foe);
  const worth = p => p.type === 'k' || VAL[p.type] > VAL[piece.type] || (p.type !== 'p' && !after.attackers(p.square, foe).length);
  const isSafe = safe(after, to, me);
  if (mv.promotion) return { key: 'promo', gain, text: `Umwandlung auf ${to}` };
  if (isSafe) {
    const hit = targets.filter(p => after.attackers(p.square, me).includes(to) && worth(p)).sort((a, b) => VAL[b.type] - VAL[a.type]);
    if (hit.length > 1) return { key: 'fork', gain, text: `Gabel: ${cap(der(piece.type))} auf ${to} greift ${den(hit[0].type)} auf ${hit[0].square} und ${den(hit[1].type)} auf ${hit[1].square} an` };
  }
  // Abzug: eine andere Linienfigur wird durch den Zug frei
  for (const [s, was] of Object.entries(early)) {
    if (s === from) continue;
    const p = after.get(s);
    if (!p || p.color !== me || !DIRS[p.type]) continue;
    for (const [i, d] of DIRS[p.type].entries()) {
      const now = ray(after, s, d)[0];
      if (now && was[i] === from && now.color === foe && (now.type === 'k' || VAL[now.type] > VAL[p.type] || (now.type !== 'p' && !after.attackers(now.s, foe).length)))
        return { key: 'discover', gain, text: now.type === 'k' ? `Abzugsschach durch ${den(p.type)} auf ${s}` : `Abzugsangriff: ${cap(der(p.type))} auf ${s} greift ${den(now.type)} auf ${now.s} an` };
    }
  }
  if (DIRS[piece.type] && isSafe) for (const d of DIRS[piece.type]) {
    const [a, b] = ray(after, to, d);
    if (!a || !b || a.color !== foe || b.color !== foe || a.type === 'p') continue;
    if (VAL[a.type] > VAL[b.type] && (a.type === 'k' || VAL[a.type] > VAL[piece.type]) && b.type !== 'p')
      return { key: 'skewer', gain, text: `Spieß: ${cap(der(a.type))} auf ${a.s} muss weichen, dahinter steht ${der(b.type)} auf ${b.s}` };
    if (VAL[b.type] > VAL[a.type] && VAL[b.type] > VAL[piece.type])
      return { key: 'pin', gain, text: `Fesselung: ${cap(der(a.type))} auf ${a.s} ist an ${den(b.type)} auf ${b.s} gefesselt` };
  }
  if (taken && takenLoose) return { key: 'hanging', gain, text: `${cap(der(taken.type))} auf ${to} ist ungedeckt` };
  if (taken) return { key: 'capture', gain, text: `Schlagen auf ${to} ${got}` };
  return gain >= 2 ? { key: 'win', gain, text: `der Zug ${got}` } : null;
}
export const MOTIF = { mate: 'Mattangriffe', backrank: 'Grundreihenmatt', fork: 'Gabeln', pin: 'Fesselungen', skewer: 'Spieße', discover: 'Abzugsangriffe', hanging: 'ungedeckte Figuren', promo: 'Umwandlungen', capture: 'Abtausche und Schlagzüge', win: 'Materialgewinne' };

export function sanLine(fen, pv, max = 8) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, max)) { try { const m = move(c, u); out.push({ san: m.san, uci: u, before: m.before, fen: m.after, from: m.from, to: m.to, color: m.color }); } catch { break; } }
  return out;
}
export const moveNo = fen => { const p = fen.split(' '); return p[5] + (p[1] === 'w' ? '.' : '…'); };

const SHARP = new Set(['mate', 'backrank', 'fork', 'pin', 'skewer', 'discover', 'promo']);
// Text zu einem Zug
export function explain(ply, j, before, after) {
  const pct = x => Math.round(x) + ' %', parts = [];
  const best = before.pv[0] && before.pv[0] !== ply.uci ? sanLine(ply.before, before.pv, 1)[0] : null;
  const missed = findTactic(ply.before, before.pv, before), punish = isError(j.cls) ? findTactic(ply.fen, after.pv, after) : null;
  if (isError(j.cls)) {
    parts.push(`Die Gewinnchance fällt von ${pct(winFor(before, ply.color))} auf ${pct(winFor(after, ply.color))}.`);
    if (best) parts.push(`Besser für ${SIDE[ply.color]} war ${deSan(best.san)}.` + (missed ? ` ${cap(missed.text)}.` : ''));
    if (punish) { const r = sanLine(ply.fen, after.pv, 1)[0]; parts.push(`Danach kann ${SIDE[other(ply.color)]} ${deSan(r.san)} spielen. ${cap(punish.text)}.`); }
  } else if (j.cls === 'book') parts.push('Bekannter Eröffnungszug.');
  else if (j.cls === 'best') parts.push(missed && !best && SHARP.has(missed.key) ? `Stark gesehen. ${cap(missed.text)}.` : 'Auch Stockfish spielt hier so.');
  else if (best) {
    parts.push(j.cls === 'excellent' ? `Fast gleichwertig mit ${deSan(best.san)}, dem Vorschlag von Stockfish.` : `Solide. Noch etwas genauer war ${deSan(best.san)}.`);
    if (missed && SHARP.has(missed.key)) parts.push(`${cap(missed.text)}.`);
  }
  return { text: parts.join(' '), missed: best ? missed : null, punish };
}

// Kurzfassung direkt am Brett, nur zum gespielten Zug, nie zum nächsten: ein Satz zum Zug und, falls es ihn gab, der bessere Zug
export function brief(ply, j, before, after) {
  const best = j.cls !== 'book' && before.pv[0] && before.pv[0] !== ply.uci ? sanLine(ply.before, before.pv, 1)[0] : null;
  let text;
  if (isError(j.cls)) {
    text = `Die Gewinnchance von ${SIDE[ply.color]} fällt von ${Math.round(winFor(before, ply.color))} % auf ${Math.round(winFor(after, ply.color))} %.`;
  } else if (j.cls === 'book') text = 'Ein bekannter Eröffnungszug.';
  else if (after.mate === 0) text = 'Schachmatt.';
  else if (new Chess(ply.before).moves().length === 1) text = 'Es war der einzige erlaubte Zug.';
  else if (j.cls === 'best') { const t = findTactic(ply.before, before.pv, before); text = t && SHARP.has(t.key) ? `Stark gesehen: ${t.text}.` : 'Etwas Besseres gab es hier nicht.'; }
  else text = j.cls === 'excellent' ? 'Fast so stark wie der beste Zug.' : 'Solide, es gab aber einen genaueren Zug.';
  return { text, best };
}

/* ---------- Fazit einer Partie ---------- */
export function lessons(game, evals, judged, opening, color, who) {
  const out = [], mine = judged.map((j, i) => ({ ...j, i, p: game.plies[i] })).filter(x => x.p.color === color);
  const errs = mine.filter(x => isError(x.cls)), no = x => moveNo(x.p.before) + ' ' + deSan(x.p.san);
  const worst = [...errs].sort((a, b) => b.loss - a.loss)[0];
  if (worst) {
    const e = explain(worst.p, worst, evals[worst.i], evals[worst.i + 1]);
    out.push({ head: 'Der teuerste Moment', text: `${no(worst)} kostet ${Math.round(worst.loss)} Prozentpunkte Gewinnchance. ${e.text.split('. ').slice(1).join('. ')}`, ply: worst.i + 1 });
  } else out.push({ head: 'Saubere Partie', text: `${who} hat keinen Zug gespielt, der die Gewinnchance um 5 Prozentpunkte oder mehr senkt.` });
  if (opening) {
    const x = game.plies[opening.ply], ev = evals[Math.min(opening.ply + 1, evals.length - 1)];
    const dev = x ? `Mit ${moveNo(x.before)} ${deSan(x.san)} verlässt ${x.color === 'w' ? 'Weiß' : 'Schwarz'} die bekannten Varianten (Bewertung ${evalText(ev)}).` : 'Die ganze Partie folgt bekannten Varianten.';
    const plan = color === 'w' ? opening.white : opening.black;
    out.push({ head: opening.name, text: dev + (plan ? ' Zum Merken: ' + plan : ''), ply: x ? opening.ply + 1 : undefined });
  }
  const ph = Object.keys(PHASE).map(k => { const m = mine.filter(x => x.phase === k); return { k, n: m.length, avg: m.reduce((s, x) => s + x.loss, 0) / (m.length || 1) }; }).filter(x => x.n >= 4).sort((a, b) => b.avg - a.avg);
  if (ph.length > 1 && ph[0].avg > 1.5) out.push({ head: `Am meisten verloren: ${PHASE[ph[0].k]}`, text: `Dort kostet jeder Zug im Schnitt ${ph[0].avg.toFixed(1).replace('.', ',')} Prozentpunkte, ${ph.at(-1).k === 'open' ? 'in der Eröffnung' : 'im ' + PHASE[ph.at(-1).k]} nur ${ph.at(-1).avg.toFixed(1).replace('.', ',')}.` });
  const missed = errs.map(x => ({ x, m: explain(x.p, x, evals[x.i], evals[x.i + 1]).missed })).filter(y => y.m && y.x !== worst);
  if (missed.length) out.push({ head: missed.length === 1 ? 'Eine Taktik übersehen' : `${missed.length} weitere Taktiken übersehen`, text: missed.slice(0, 3).map(y => `Zug ${parseInt(moveNo(y.x.p.before))}: ${y.m.text}`).join('. ') + '.', ply: missed[0].x.i + 1 });
  const base = parseInt(game.headers.TimeControl);
  if (base >= 60 && !/\//.test(game.headers.TimeControl)) {
    const low = errs.filter(x => x.p.clk != null && x.p.clk < Math.max(15, base * 0.1));
    if (low.length) out.push({ head: 'Zeitnot', text: `${low.length} von ${errs.length} ungenauen Zügen ${low.length === 1 ? 'fiel' : 'fielen'} mit weniger als ${Math.round(Math.max(15, base * 0.1))} Sekunden auf der Uhr.`, ply: low[0].i + 1 });
    const used = errs.filter(x => { const prev = game.plies[x.i - 2]; return x.p.clk > base * 0.4 && prev?.clk != null && prev.clk - x.p.clk < 4 && x.cls !== 'inacc'; });
    if (used.length > 1) out.push({ head: 'Zu schnell gespielt', text: `${used.length} Fehler kamen in unter 4 Sekunden, obwohl noch viel Zeit auf der Uhr war.`, ply: used[0].i + 1 });
  }
  return out;
}
