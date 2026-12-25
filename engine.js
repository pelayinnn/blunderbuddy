// Stockfish in einem Web Worker. Aufträge laufen nacheinander, eilige zuerst.
import { terminal } from './logic.js?v=6';

export class Engine {
  constructor(makers) { this.makers = makers; this.queue = []; this.busy = false; this.ready = this.boot(); }

  async boot() {
    let err;
    for (const m of this.makers) {
      try { await this.start(m.make()); this.slow = !!m.slow; this.pump(); return m.name; } catch (e) { err = e; this.w?.terminate(); }
    }
    this.failed = true;
    throw err;
  }
  start(w) {
    this.w = w;
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('Zeitüberschreitung')), 25000);
      w.onerror = e => { clearTimeout(t); no(new Error(e.message || 'Worker-Fehler')); };
      w.onmessage = e => {
        const s = String(e.data);
        if (s.startsWith('uciok')) { w.postMessage('setoption name Hash value 32'); w.postMessage('isready'); }
        if (s.startsWith('readyok')) { clearTimeout(t); w.onmessage = x => this.line(String(x.data)); ok(); }
      };
      w.postMessage('uci');
    });
  }
  // start: FEN, moves: Züge in UCI-Schreibweise, fen: Stellung danach
  analyse(start, moves, fen, nodes, urgent = false) {
    const end = terminal(fen);
    if (end) return Promise.resolve(end);
    return new Promise((ok, no) => {
      this.queue[urgent ? 'unshift' : 'push']({ start, moves, fen, nodes, ok, no, urgent });
      this.pump();
    });
  }
  // Stellungen, die gerade angeschaut werden, vorziehen
  first(fens) { const k = j => (j.urgent ? 0 : fens.includes(j.fen) ? 1 : 2); this.queue.sort((a, b) => k(a) - k(b)); }
  clear() { this.queue.splice(0).forEach(j => j.no(new Error('abgebrochen'))); }
  pump() {
    if (this.busy || !this.w || this.slow === undefined || !this.queue.length) return;
    this.busy = true; this.job = this.queue.shift(); this.last = null;
    const j = this.job;
    this.w.postMessage(`position fen ${j.start}${j.moves.length ? ' moves ' + j.moves.join(' ') : ''}`);
    this.w.postMessage('go nodes ' + Math.round(this.slow ? j.nodes / 5 : j.nodes));
  }
  line(s) {
    if (!this.job) return;
    if (s.startsWith('info ') && !/(upper|lower)bound/.test(s)) {
      const m = /score (cp|mate) (-?\d+).* pv (.+)/.exec(s);
      if (m) {
        const v = +m[2] * (this.job.fen.split(' ')[1] === 'w' ? 1 : -1);
        this.last = { [m[1]]: v || 0, pv: m[3].trim().split(' ').slice(0, 10), d: +(/ depth (\d+)/.exec(s) || [])[1] };
      }
    } else if (s.startsWith('bestmove')) {
      const j = this.job; this.job = null; this.busy = false;
      this.last ? j.ok(this.last) : j.no(new Error('Keine Bewertung erhalten'));
      this.pump();
    }
  }
}
