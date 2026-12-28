# BlunderBuddy

Schachseite, die Partien von Chess.com im Browser mit Stockfish analysiert.

Spielernamen eintragen, und die neuesten Partien erscheinen automatisch. Alles läuft auf dem eigenen Gerät, es gibt keinen Server und keine Anmeldung.

Unter „Eröffnungen lernen“ gibt es zwölf Eröffnungen Zug für Zug erklärt, mit Test am Brett. Die Inhalte stehen in `learn-data.js`.

„Fehleranalyse“ wertet die letzten Partien gemeinsam aus und zeigt, welche Fehler sich wiederholen, mit Erklärung, Lösung und Übung. Einordnung und Texte stehen in `mistakes.js`, die Ansicht in `review.js`.

Verwendet [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3, siehe `engine/LICENSE.txt`), [chess.js](https://github.com/jhlywa/chess.js), Eröffnungsnamen von [Lichess](https://github.com/lichess-org/chess-openings) und Figuren von Colin M. L. Burnett (GPLv2+).
