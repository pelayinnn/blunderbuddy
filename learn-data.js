// Lerninhalte: Eröffnungen mit Varianten. Jeder Eintrag in moves ist „Zug Erklärung“ (Zug in englischer Kurzschrift).
// Züge, die schon in einer früheren Variante derselben Eröffnung erklärt sind, stehen ohne Text da.
export const OPENINGS = [
  { id: 'italienisch', name: 'Italienische Partie', side: 'w', key: 5, fam: ['Italienische Partie'],
    idea: 'Du entwickelst schnell, zielst mit dem Läufer auf f7 und rochierst früh. Ideal als erste Eröffnung mit Weiß.',
    lines: [
      { name: 'Giuoco Piano', plan: 'Bring den Springer b1 über d2 und f1 nach g3. Spiele d4, sobald das Zentrum genug gestützt ist.', moves: [
        'e4 Besetzt das Zentrum und öffnet Wege für Läufer und Dame.', 'e5 Schwarz nimmt sich denselben Platz im Zentrum.',
        'Nf3 Entwickelt eine Figur und greift sofort den Bauern e5 an.', 'Nc6 Deckt den Bauern e5 und entwickelt.',
        'Bc4 Der italienische Läufer. Er zielt auf f7, das nur der König deckt.', 'Bc5 Schwarz stellt den Läufer genauso aktiv auf.',
        'c3 Bereitet d4 vor und gibt dem Läufer ein Rückzugsfeld auf c2.', 'Nf6 Entwickelt und greift den Bauern e4 an.',
        'd3 Deckt e4 und hält die Stellung stabil. d4 kommt später.', 'd6 Schwarz stützt e5 und öffnet den Läufer c8.',
        'O-O Der König ist sicher, der Turm kommt ins Spiel.', 'O-O Auch Schwarz bringt den König in Sicherheit.',
        'Re1 Der Turm stützt e4 und macht f1 für den Springer frei.', 'a6 Schafft dem Läufer c5 ein Rückzugsfeld auf a7.'] },
      { name: 'Zweispringerspiel, ruhig mit d3', plan: 'Spiele wie im Giuoco Piano weiter: Sbd2, Lb3 und später d4.', moves: [
        'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6 Schwarz greift gleich den Bauern e4 an, statt den Läufer zu entwickeln.',
        'd3 Deckt e4 in Ruhe und umgeht scharfe Varianten.', 'Be7 Ein solides Feld. Die Rochade ist vorbereitet.',
        'O-O Erst der König, dann der Plan im Zentrum.', 'O-O Schwarz rochiert ebenfalls.', 'Re1 Stützt e4 noch einmal.', 'd6 Deckt e5 fest.',
        'c3 Bereitet d4 vor und gibt dem Läufer ein Feld auf c2.'] },
      { name: 'Zweispringerspiel, Angriff mit Sg5', plan: 'Du hast einen Bauern mehr, Schwarz hat dafür Entwicklung. Entwickle dich sauber mit d4 und kurzer Rochade.', moves: [
        'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5 Springer und Läufer greifen zusammen f7 an.', 'd5 Die beste Antwort: Der Bauer versperrt dem Läufer den Weg.',
        'exd5 Nimmt den Bauern und greift den Springer c6 an.', 'Na5 Der Springer weicht aus und greift den Läufer c4 an. Sofort auf d5 zurückzuschlagen ist riskant wegen Sxf7.',
        'Bb5+ Rettet den Läufer mit Schach.', 'c6 Schwarz bietet einen Bauern für schnelle Entwicklung.', 'dxc6 Nimmt den Bauern.', 'bxc6 Der Läufer b5 ist wieder angegriffen.',
        'Be2 Der Läufer zieht sich auf ein sicheres Feld zurück.', 'h6 Vertreibt den Springer g5.', 'Nf3 Zurück ins Zentrum, Blick auf e5.', 'e4 Gewinnt noch ein Tempo gegen den Springer.', 'Ne5 Ein aktives Feld mitten im Brett.'] },
    ] },
  { id: 'spanisch', name: 'Spanische Partie', side: 'w', key: 5, fam: ['Spanische Partie'],
    idea: 'Du setzt den Springer c6 unter Druck, der e5 deckt, und baust langsam ein starkes Zentrum mit c3 und d4.',
    lines: [
      { name: 'Geschlossene Hauptvariante', plan: 'Jetzt folgt d4. Der Springer b1 wandert über d2 und f1 nach g3 zum Königsflügel.', moves: [
        'e4 Besetzt das Zentrum und öffnet Läufer und Dame.', 'e5 Schwarz hält im Zentrum dagegen.', 'Nf3 Greift den Bauern e5 an.', 'Nc6 Deckt e5.',
        'Bb5 Der spanische Läufer greift den Verteidiger von e5 an.', 'a6 Fragt den Läufer, ob er tauschen oder weichen will.',
        'Ba4 Hält den Druck auf c6 aufrecht.', 'Nf6 Entwickelt und greift e4 an.', 'O-O Du darfst e4 kurz anbieten, denn du holst den Bauern über die e-Linie zurück.', 'Be7 Schwarz bereitet die Rochade vor.',
        'Re1 Jetzt ist e4 gedeckt und Lxc6 mit Sxe5 wird eine echte Drohung.', 'b5 Vertreibt den Läufer und beendet den Druck auf c6.', 'Bb3 Von hier zielt der Läufer auf f7.', 'd6 Stützt e5 und öffnet den Läufer c8.',
        'c3 Bereitet d4 vor und gibt dem Läufer das Feld c2.', 'O-O Schwarz ist fertig rochiert.', 'h3 Verhindert Lg4, damit d4 ungestört kommen kann.'] },
      { name: 'Abtauschvariante', plan: 'Tausche weitere Figuren. Im Endspiel hast du die gesündere Bauernstellung, Schwarz hat dafür das Läuferpaar.', moves: [
        'e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6 Gibt den Läufer ab und verdirbt die schwarze Bauernstellung.', 'dxc6 Öffnet die Linien für Dame und Läufer c8.',
        'O-O Jetzt droht Sxe5. Vorher hätte Schwarz den Bauern mit Dd4 zurückgeholt.', 'f6 Deckt e5 zuverlässig.', 'd4 Öffnet das Zentrum.', 'exd4 Schwarz nimmt.',
        'Nxd4 Der Springer steht stark in der Mitte.', 'c5 Vertreibt den Springer.', 'Nb3 Weicht aus und lässt den Damentausch zu.', 'Qxd1 Schwarz tauscht die Damen.', 'Rxd1 Der Turm steht sofort auf der offenen Linie.'] },
      { name: 'Berliner Verteidigung', plan: 'Die Stellung ist ausgeglichen und übersichtlich. Entwickle mit Lf4, Sc3 und Dame nach f3 oder d3.', moves: [
        'e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6 Schwarz greift sofort e4 an, statt den Läufer zu befragen.', 'O-O Bietet den Bauern e4 an, um schneller entwickelt zu sein.', 'Nxe4 Schwarz nimmt an.',
        'Re1 Greift den Springer an und holt den Bauern bald zurück.', 'Nd6 Rettet den Springer und greift den Läufer b5 an.', 'Nxe5 Der Bauer ist zurück.', 'Be7 Schließt die e-Linie vor dem König.',
        'Bf1 Der Läufer geht auf ein sicheres Feld und bleibt erhalten.', 'Nxe5 Schwarz tauscht.', 'Rxe5 Der Turm steht aktiv auf der e-Linie.', 'O-O Schwarz sichert den König.', 'd4 Nimmt Platz im Zentrum und öffnet den Läufer c1.'] },
    ] },
  { id: 'schottisch', name: 'Schottische Partie', side: 'w', key: 5, fam: ['Schottische Partie'],
    idea: 'Du öffnest das Zentrum schon im dritten Zug und bekommst sofort freie Bahn für deine Figuren.',
    lines: [
      { name: 'Klassische Variante mit Lc5', plan: 'Rochiere kurz und stütze d4. Danach kommt f4 oder Sd2 mit bequemem Spiel.', moves: [
        'e4 Besetzt das Zentrum.', 'e5 Schwarz macht es genauso.', 'Nf3 Greift e5 an.', 'Nc6 Deckt e5.', 'd4 Öffnet sofort das Zentrum.', 'exd4 Schwarz nimmt fast immer.',
        'Nxd4 Der Springer steht zentral, Läufer und Dame sind frei.', 'Bc5 Greift den Springer d4 an.', 'Be3 Deckt den Springer und entwickelt.', 'Qf6 Greift d4 ein weiteres Mal an.',
        'c3 Deckt d4 fest.', 'Nge7 Schwarz entwickelt den Springer hierher, weil die Dame auf f6 steht.', 'Bc4 Aktives Feld mit Blick auf f7. Die Rochade ist bereit.'] },
      { name: 'Mieses-Variante mit Sf6', plan: 'Du hast Raum durch den Bauern e5. Entwickle mit b3, Lb2 oder La3 und bring den König am Damenflügel unter.', moves: [
        'e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6 Greift den Bauern e4 an.', 'Nxc6 Tauscht, damit e5 mit Tempo folgen kann.', 'bxc6 Schlägt zum Zentrum hin.',
        'e5 Vertreibt den Springer f6.', 'Qe7 Greift den Bauern e5 an und fesselt ihn an den König.', 'Qe2 Deckt e5. Der Springer f6 ist jetzt wirklich bedroht.', 'Nd5 Der Springer geht ins Zentrum.', 'c4 Greift den Springer gleich wieder an.'] },
    ] },
  { id: 'wiener', name: 'Wiener Partie', side: 'w', key: 3, fam: ['Wiener Partie'],
    idea: 'Du deckst e4 zuerst mit dem Springer und stößt dann mit f4 vor. Viele Gegner kennen sich damit kaum aus.',
    lines: [
      { name: 'Wiener Gambit, Schwarz spielt d5', plan: 'Rochiere kurz und nutze die offene f-Linie. Der Springer e4 wird getauscht oder vertrieben.', moves: [
        'e4 Besetzt das Zentrum.', 'e5 Schwarz hält dagegen.', 'Nc3 Deckt e4 und lässt den f-Bauern frei.', 'Nf6 Der häufigste Zug.', 'f4 Greift e5 an und will die f-Linie öffnen.', 'd5 Die beste Antwort: Schwarz schlägt im Zentrum zurück.',
        'fxe5 Nimmt und greift den Springer f6 an.', 'Nxe4 Der Springer nimmt auf e4 und steht stark.', 'Nf3 Entwickelt und verhindert das lästige Schach Dh4+.', 'Be7 Schwarz bereitet die Rochade vor.',
        'd4 Stützt e5 und öffnet den Läufer c1.', 'O-O Schwarz bringt den König in Sicherheit.', 'Bd3 Greift den Springer e4 an und zielt auf h7.'] },
      { name: 'Wiener Gambit angenommen', plan: 'Hol e5 und f4 zurück. Mit Lxf4 und langer Rochade bist du viel schneller entwickelt.', moves: [
        'e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4 Schwarz nimmt den Bauern. Das ist der typische Fehler.', 'e5 Vertreibt den Springer sofort.', 'Ng8 Fast der einzige gute Rückzug.',
        'Nf3 Verhindert Dh4+ und entwickelt.', 'd6 Schwarz greift e5 an.', 'd4 Baut ein breites Zentrum auf und greift f4 an.', 'dxe5 Schwarz tauscht.', 'Qe2 Fesselt den Bauern e5 an den König. Du holst ihn mit Vorteil zurück.'] },
    ] },
  { id: 'damengambit', name: 'Damengambit', side: 'w', key: 3, fam: ['Damengambit', 'Abgelehntes Damengambit', 'Angenommenes Damengambit', 'Slawische Verteidigung'],
    idea: 'Du bietest den c-Bauern an, um Schwarz vom Zentrum wegzulocken. Verlieren kannst du ihn kaum, du holst ihn fast immer zurück.',
    lines: [
      { name: 'Abgelehnt', plan: 'Rochiere kurz. Tausche auf d5 für Druck am Damenflügel oder spiele e4 im Zentrum.', moves: [
        'd4 Besetzt das Zentrum. Der Bauer ist gleich von der Dame gedeckt.', 'd5 Schwarz verhindert e4.', 'c4 Greift d5 von der Seite an.', 'e6 Stützt d5, sperrt aber den Läufer c8 ein.',
        'Nc3 Erhöht den Druck auf d5.', 'Nf6 Deckt d5 noch einmal.', 'Bg5 Fesselt den Springer f6 an die Dame.', 'Be7 Löst die Fesselung.', 'e3 Stützt d4 und öffnet den Läufer f1.', 'O-O Schwarz rochiert.',
        'Nf3 Die letzte Leichtfigur am Königsflügel kommt ins Spiel.', 'Nbd7 Stützt den Springer f6 und bereitet c5 vor.', 'Rc1 Der Turm steht auf der Linie, die sich bald öffnet.', 'c6 Stützt d5 fest.', 'Bd3 Entwickelt und bereitet die Rochade vor.'] },
      { name: 'Angenommen', plan: 'Spiele De2 und Td1. Der Vorstoß e4 gibt dir ein starkes Zentrum.', moves: [
        'd4', 'd5', 'c4', 'dxc4 Schwarz nimmt den Bauern.', 'Nf3 Verhindert e5 und entwickelt.', 'Nf6 Schwarz entwickelt ebenfalls und verhindert e4.', 'e3 Öffnet den Läufer, der den Bauern zurückholt.', 'e6 Schwarz hält den Bauern nicht fest, sondern entwickelt.',
        'Bxc4 Der Bauer ist zurück, der Läufer steht gut.', 'c5 Schwarz greift dein Zentrum an.', 'O-O Der König ist sicher.', 'a6 Bereitet b5 vor.', 'a4 Verhindert b5.'] },
      { name: 'Slawisch', plan: 'Spiele De2 und bereite e4 vor. Damit nimmst du dem Läufer f5 den Platz.', moves: [
        'd4', 'd5', 'c4', 'c6 Schwarz stützt d5 und hält den Läufer c8 frei.', 'Nf3 Entwickelt und kontrolliert e5.', 'Nf6 Deckt d5 noch einmal.', 'Nc3 Mehr Druck auf d5.', 'dxc4 Schwarz nimmt und will b5 spielen.',
        'a4 Verhindert b5, damit du den Bauern zurückbekommst.', 'Bf5 Der Läufer kommt heraus, bevor e6 ihn einsperrt.', 'e3 Öffnet den Läufer f1.', 'e6 Jetzt darf dieser Zug kommen.', 'Bxc4 Der Bauer ist zurück.', 'Bb4 Fesselt den Springer c3.', 'O-O Der König ist sicher, du bist fertig entwickelt.'] },
    ] },
  { id: 'london', name: 'Londoner System', side: 'w', key: 3, fam: ['Londoner System'],
    idea: 'Du baust dich fast gegen alles gleich auf: d4, Lf4, e3, c3, Sf3 und Sbd2. Wenig Theorie, sehr stabil.',
    lines: [
      { name: 'Gegen d5', plan: 'Setz einen Springer nach e5, stütze ihn mit f4 und greife am Königsflügel an.', moves: [
        'd4 Besetzt das Zentrum.', 'd5 Schwarz hält dagegen.', 'Bf4 Der Londoner Läufer. Er kommt heraus, bevor e3 ihn einsperrt.', 'Nf6 Schwarz entwickelt.', 'e3 Stützt d4 und öffnet den Läufer f1.', 'c5 Schwarz greift d4 an.',
        'c3 Das feste Bauerndreieck b2, c3, d4 steht.', 'Nc6 Erhöht den Druck auf d4.', 'Nd2 Zuerst dieser Springer. So bleibt das Feld f3 für den anderen.', 'e6 Schwarz öffnet den Läufer f8.', 'Ngf3 Blickt auf das wichtige Feld e5.', 'Bd6 Will deinen starken Läufer tauschen.',
        'Bg3 Weicht aus. Tauscht Schwarz, öffnet sich für dich die h-Linie.', 'O-O Schwarz rochiert.', 'Bd3 Zielt auf h7 und macht die Rochade möglich.'] },
      { name: 'Gegen g6', plan: 'Rochiere und spiele c3 und Sbd2. Dann bremst du den Läufer g7 mit deiner Bauernkette.', moves: [
        'd4', 'Nf6 Schwarz wartet mit dem d-Bauern.', 'Bf4 Derselbe Aufbau, egal was Schwarz spielt.', 'g6 Der Läufer soll nach g7.', 'e3 Stützt d4. Der Läufer g7 läuft gegen eine Mauer.', 'Bg7 Der Läufer schaut auf die lange Diagonale.', 'Nf3 Entwickelt und kontrolliert e5.', 'O-O Schwarz rochiert.',
        'Be2 Ein bescheidenes, sicheres Feld.', 'd6 Bereitet e5 vor.', 'h3 Gibt dem Läufer f4 ein Rückzugsfeld auf h2.'] },
    ] },
  { id: 'sizilianisch', name: 'Sizilianische Verteidigung', side: 'b', key: 2, fam: ['Sizilianische Verteidigung'],
    idea: 'Du kämpfst von der Seite um das Zentrum. Die Stellung wird ungleich, und du kannst mit Schwarz auf Gewinn spielen.',
    lines: [
      { name: 'Najdorf-Variante', plan: 'Spiele Le7, Sbd7 und Rochade. Dein Spiel liegt am Damenflügel mit b5 und auf der c-Linie.', moves: [
        'e4 Weiß besetzt das Zentrum.', 'c5 Kontrolliert d4 von der Seite.', 'Nf3 Weiß bereitet d4 vor.', 'd6 Kontrolliert e5 und öffnet den Läufer c8.', 'd4 Weiß öffnet das Zentrum.', 'cxd4 Du tauschst einen Flügelbauern gegen einen Zentrumsbauern.',
        'Nxd4 Weiß schlägt zurück.', 'Nf6 Greift e4 an, Weiß muss den Bauern decken.', 'Nc3 Deckt e4.', 'a6 Der Najdorf-Zug. Er nimmt den weißen Figuren das Feld b5 und bereitet b5 vor.',
        'Be3 Weiß plant oft f3, Dd2 und lange Rochade.', 'e5 Vertreibt den Springer und nimmt Platz im Zentrum.', 'Nb3 Der Springer weicht aus.', 'Be6 Entwickelt und kontrolliert d5.'] },
      { name: 'Drachenvariante', plan: 'Beide greifen den König des anderen an. Dein Turm gehört auf die c-Linie, der Springer über e5 nach c4.', moves: [
        'e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6 Der Läufer bekommt die lange Diagonale.', 'Be3 Weiß bereitet Dd2 vor.', 'Bg7 Der Drachenläufer zielt bis nach b2.',
        'f3 Stützt e4 und verhindert Sg4.', 'O-O Dein König steht hinter dem Läufer.', 'Qd2 Weiß will mit Lh6 deinen Läufer tauschen.', 'Nc6 Entwickelt und greift d4 an.'] },
      { name: 'Alapin-Variante mit c3', plan: 'Tausche auf e5 oder spiele Lg4 oder Lf5. Der weiße Bauer d4 wird oft zum Angriffsziel.', moves: [
        'e4', 'c5', 'c3 Weiß will d4 spielen und mit dem Bauern zurückschlagen.', 'Nf6 Greift e4 an, solange der Springer b1 nicht nach c3 kann.', 'e5 Weiß vertreibt den Springer.', 'Nd5 Hier steht er gut, denn c3 ist durch den Bauern besetzt.',
        'd4 Weiß baut das Zentrum auf.', 'cxd4 Du tauschst einen Bauern ab.', 'Nf3 Weiß entwickelt erst.', 'Nc6 Drückt auf d4 und e5.', 'cxd4 Weiß schlägt zurück.', 'd6 Greift den Bauern e5 an.'] },
    ] },
  { id: 'carokann', name: 'Caro-Kann-Verteidigung', side: 'b', key: 4, fam: ['Caro-Kann-Verteidigung'],
    idea: 'Du stützt d5 mit c6 und bringst den Läufer c8 heraus, bevor e6 kommt. Sehr solide und leicht zu merken.',
    lines: [
      { name: 'Klassische Variante', plan: 'Spiele Sgf6, e6 und Dc7. Deine Stellung ist fest, später kommt c5.', moves: [
        'e4 Weiß besetzt das Zentrum.', 'c6 Bereitet d5 vor.', 'd4 Weiß nimmt sich das ganze Zentrum.', 'd5 Greift e4 sofort an.', 'Nc3 Deckt e4.', 'dxe4 Tauscht im Zentrum.', 'Nxe4 Weiß schlägt zurück.', 'Bf5 Der Läufer kommt mit Tempo gegen den Springer heraus.',
        'Ng3 Der Springer greift den Läufer an.', 'Bg6 Der Läufer bleibt auf der guten Diagonale.', 'h4 Weiß droht h5 und will den Läufer fangen.', 'h6 Schafft dem Läufer ein Fluchtfeld auf h7.', 'Nf3 Weiß blickt nach e5.', 'Nd7 Verhindert, dass ein Springer auf e5 landet.'] },
      { name: 'Vorstoßvariante mit e5', plan: 'Setz den Springer nach c6 und den anderen nach g6 oder f5. Dein Ziel ist der Bauer e5.', moves: [
        'e4', 'c6', 'd4', 'd5', 'e5 Weiß nimmt Raum und schließt das Zentrum.', 'Bf5 Erst der Läufer, dann e6. Das ist der große Vorteil gegenüber Französisch.', 'Nf3 Weiß entwickelt ruhig.', 'e6 Stützt d5 und öffnet den Läufer f8.',
        'Be2 Weiß bereitet die Rochade vor.', 'c5 Greift die Bauernkette an.', 'Be3 Deckt d4.', 'cxd4 Löst die Spannung und öffnet die c-Linie.', 'Nxd4 Weiß schlägt mit dem Springer und greift f5 an.', 'Ne7 Deckt den Läufer f5 und macht c6 für den anderen Springer frei.'] },
      { name: 'Abtauschvariante', plan: 'Spiele e6, Ld6 und Rochade. Am Damenflügel hilft dir der Vorstoß b5 mit b4.', moves: [
        'e4', 'c6', 'd4', 'd5', 'exd5 Weiß löst die Spannung.', 'cxd5 Schlägt zum Zentrum hin.', 'Bd3 Verhindert, dass der Läufer nach f5 kommt.', 'Nc6 Greift den Bauern d4 an.', 'c3 Weiß deckt d4.', 'Nf6 Entwickelt und kontrolliert e4.',
        'Bf4 Weiß besetzt die Diagonale zu c7.', 'Bg4 Der Läufer kommt wieder heraus, bevor e6 gespielt wird.', 'Qb3 Weiß greift b7 und d5 an.', 'Qd7 Deckt b7 und hält alles zusammen.'] },
    ] },
  { id: 'franzoesisch', name: 'Französische Verteidigung', side: 'b', key: 4, fam: ['Französische Verteidigung'],
    idea: 'Du lässt Weiß das Zentrum und greifst es dann mit c5 an. Fest gebaut, mit klaren Gegenangriffen.',
    lines: [
      { name: 'Vorstoßvariante mit e5', plan: 'Drück weiter auf d4: Ld7, Le7 und Tc8. Später hilft auch f6 gegen e5.', moves: [
        'e4 Weiß besetzt das Zentrum.', 'e6 Bereitet d5 vor.', 'd4 Weiß nimmt das ganze Zentrum.', 'd5 Greift e4 an.', 'e5 Weiß schließt das Zentrum.', 'c5 Greift die Bauernkette an ihrer Basis d4 an.', 'c3 Weiß stützt d4.', 'Nc6 Mehr Druck auf d4.',
        'Nf3 Weiß deckt d4 noch einmal.', 'Qb6 Drückt auf d4 und b2 zugleich.', 'a3 Weiß will b4 spielen.', 'Nh6 Der Springer will über f5 gegen d4 wirken.', 'b4 Weiß nimmt Raum am Damenflügel.', 'cxd4 Tauscht, bevor Weiß auf c5 nimmt.', 'cxd4 Weiß schlägt zurück.', 'Nf5 Der Springer greift d4 an und steht hervorragend.'] },
      { name: 'Winawer-Variante', plan: 'Weiß hat Raum, aber schwache Bauern auf der c-Linie. Spiele Dc7 oder Da5 und Sbc6 dagegen.', moves: [
        'e4', 'e6', 'd4', 'd5', 'Nc3 Deckt e4.', 'Bb4 Fesselt den Springer, damit wackelt e4 wieder.', 'e5 Weiß schließt das Zentrum.', 'c5 Der typische Hebel gegen d4.', 'a3 Fragt den Läufer.', 'Bxc3+ Tauscht und verdirbt die weiße Bauernstellung.', 'bxc3 Weiß hat jetzt Doppelbauern auf der c-Linie.', 'Ne7 Entwickelt und hält f5 und c6 im Blick.'] },
      { name: 'Abtauschvariante', plan: 'Die Stellung ist symmetrisch. Spiele c6 und Sbd7 und setz die Türme auf die e-Linie.', moves: [
        'e4', 'e6', 'd4', 'd5', 'exd5 Weiß tauscht und öffnet die Stellung.', 'exd5 Dein Läufer c8 ist jetzt frei.', 'Nf3 Weiß entwickelt.', 'Nf6 Du entwickelst genauso.', 'Bd3 Zielt auf h7.', 'Bd6 Zielt auf h2.', 'O-O Weiß rochiert.', 'O-O Auch dein König ist sicher.', 'Bg5 Fesselt deinen Springer.', 'Bg4 Du fesselst ebenfalls.'] },
    ] },
  { id: 'skandinavisch', name: 'Skandinavische Verteidigung', side: 'b', key: 2, fam: ['Skandinavische Verteidigung'],
    idea: 'Du greifst e4 sofort an und bestimmst selbst, welche Stellung entsteht. Schnell gelernt.',
    lines: [
      { name: 'Hauptvariante mit Da5', plan: 'Spiele Lb4 oder Ld6, Sbd7 und Rochade. Mit c6 hat die Dame immer einen Rückweg.', moves: [
        'e4 Weiß besetzt das Zentrum.', 'd5 Greift den Bauern sofort an.', 'exd5 Weiß nimmt.', 'Qxd5 Die Dame holt den Bauern zurück.', 'Nc3 Weiß entwickelt mit Angriff auf die Dame.', 'Qa5 Ein sicheres Feld, von dem die Dame den Springer c3 im Auge behält.',
        'd4 Weiß nimmt Platz im Zentrum.', 'Nf6 Entwickelt und kontrolliert e4 und d5.', 'Nf3 Weiß entwickelt.', 'Bf5 Der Läufer kommt vor e6 heraus.', 'Bc4 Weiß zielt auf f7.', 'e6 Bremst den Läufer c4 und öffnet den Läufer f8.', 'Bd2 Droht einen Abzug des Springers gegen deine Dame.', 'c6 Gibt der Dame den Rückweg nach c7 oder d8 frei.'] },
      { name: 'Moderne Variante mit Sf6', plan: 'Drück mit dem Läufer g7 und Sb6, Sc6 und Lg4 auf den Bauern d4.', moves: [
        'e4', 'd5', 'exd5', 'Nf6 Erst entwickeln, der Bauer d5 läuft nicht weg.', 'd4 Weiß entwickelt, statt den Bauern festzuhalten.', 'Nxd5 Holt den Bauern mit dem Springer zurück.', 'Nf3 Weiß entwickelt.', 'g6 Der Läufer soll auf die lange Diagonale.', 'Be2 Weiß bereitet die Rochade vor.', 'Bg7 Zielt auf d4.', 'O-O Weiß rochiert.', 'O-O Auch dein König ist sicher.'] },
    ] },
  { id: 'koenigsindisch', name: 'Königsindische Verteidigung', side: 'b', key: 6, fam: ['Königsindische Verteidigung'],
    idea: 'Deine Antwort auf d4. Du lässt Weiß das Zentrum, rochierst schnell und greifst später mit e5 und f5 an.',
    lines: [
      { name: 'Klassische Variante', plan: 'Zieh den Springer f6 weg und stoß mit f5 vor. Danach läuft dein Angriff gegen den weißen König.', moves: [
        'd4 Weiß besetzt das Zentrum.', 'Nf6 Verhindert e4 fürs Erste.', 'c4 Weiß nimmt mehr Raum.', 'g6 Der Läufer soll nach g7.', 'Nc3 Bereitet e4 vor.', 'Bg7 Zielt auf d4 und die lange Diagonale.', 'e4 Weiß hat ein großes Zentrum.', 'd6 Stoppt e5 und bereitet deinen eigenen Vorstoß vor.',
        'Nf3 Weiß entwickelt.', 'O-O Dein König ist früh in Sicherheit.', 'Be2 Weiß bereitet die Rochade vor.', 'e5 Jetzt greifst du das Zentrum an. Nimmt Weiß zweimal auf e5, holst du e4 zurück.', 'O-O Weiß rochiert.', 'Nc6 Erhöht den Druck auf d4.', 'd5 Weiß schließt das Zentrum.', 'Ne7 Der Springer geht zum Königsflügel, wo dein Angriff kommt.'] },
      { name: 'Sämisch-Variante mit f3', plan: 'Du hast für den Bauern aktive Figuren und die d-Linie. Suche Felder wie d4 und b4 für den Springer.', moves: [
        'd4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3 Weiß stützt e4 sehr fest.', 'O-O Erst der König, dann der Angriff aufs Zentrum.', 'Be3 Weiß deckt d4 und plant Dd2.', 'c5 Bietet einen Bauern für aktives Spiel.',
        'dxc5 Weiß nimmt an.', 'dxc5 Öffnet die d-Linie.', 'Qxd8 Weiß tauscht die Damen.', 'Rxd8 Dein Turm steht sofort auf der offenen Linie.', 'Bxc5 Weiß hat einen Bauern mehr.', 'Nc6 Du bist dafür deutlich schneller entwickelt.'] },
    ] },
  { id: 'slawisch', name: 'Slawische Verteidigung', side: 'b', key: 4, fam: ['Slawische Verteidigung'],
    idea: 'Deine solide Antwort auf das Damengambit. Du stützt d5 mit c6, und der Läufer c8 bleibt frei.',
    lines: [
      { name: 'Hauptvariante', plan: 'Rochiere und spiele Sbd7. Halte den Vorstoß e4 unter Kontrolle.', moves: [
        'd4 Weiß besetzt das Zentrum.', 'd5 Verhindert e4.', 'c4 Weiß greift d5 an.', 'c6 Stützt d5, ohne den Läufer c8 einzusperren.', 'Nf3 Weiß entwickelt.', 'Nf6 Deckt d5 noch einmal.', 'Nc3 Mehr Druck auf d5.', 'dxc4 Du nimmst und drohst b5.',
        'a4 Weiß verhindert b5.', 'Bf5 Der Läufer kommt heraus und kontrolliert e4.', 'e3 Weiß will den Bauern zurückholen.', 'e6 Öffnet den Läufer f8.', 'Bxc4 Weiß hat den Bauern zurück.', 'Bb4 Fesselt den Springer c3 und erschwert e4.'] },
      { name: 'Abtauschvariante', plan: 'Alles ist symmetrisch und ruhig. Spiele Ld6 und Rochade, dann den Turm auf die c-Linie.', moves: [
        'd4', 'd5', 'c4', 'c6', 'cxd5 Weiß löst die Spannung.', 'cxd5 Du schlägst zurück.', 'Nc3 Weiß entwickelt.', 'Nf6 Du entwickelst und deckst d5.', 'Bf4 Der Läufer kommt vor e3 heraus.', 'Nc6 Entwickelt und blickt auf d4.', 'e3 Weiß stützt d4.', 'Bf5 Auch dein Läufer kommt vor e6 heraus.', 'Nf3 Weiß entwickelt.', 'e6 Jetzt ist der Läufer f8 frei.'] },
    ] },
];

// Zusätzliche Stellungen für „Eröffnung erkennen“: [Name, Züge, Merkmal]
export const EXTRA = [
  ['Königsgambit', 'e4 e5 f4', 'Weiß bietet im zweiten Zug den f-Bauern an.'],
  ['Russische Verteidigung', 'e4 e5 Nf3 Nf6', 'Schwarz deckt e5 nicht, sondern greift mit Sf6 selbst e4 an.'],
  ['Philidor-Verteidigung', 'e4 e5 Nf3 d6', 'Schwarz deckt e5 mit dem Bauern auf d6.'],
  ['Vierspringerspiel', 'e4 e5 Nf3 Nc6 Nc3 Nf6', 'Alle vier Springer stehen auf ihren besten Feldern.'],
  ['Pirc-Verteidigung', 'e4 d6 d4 Nf6 Nc3 g6', 'Schwarz spielt gegen e4 mit d6, Sf6 und g6.'],
  ['Aljechin-Verteidigung', 'e4 Nf6', 'Schwarz greift e4 im ersten Zug mit dem Springer an.'],
  ['Nimzoindische Verteidigung', 'd4 Nf6 c4 e6 Nc3 Bb4', 'Der schwarze Läufer fesselt auf b4 den Springer c3.'],
  ['Damenindische Verteidigung', 'd4 Nf6 c4 e6 Nf3 b6', 'Schwarz bringt den Läufer mit b6 nach b7.'],
  ['Grünfeld-Verteidigung', 'd4 Nf6 c4 g6 Nc3 d5', 'Schwarz spielt g6 und greift sofort mit d5 an.'],
  ['Holländische Verteidigung', 'd4 f5', 'Schwarz antwortet auf d4 mit f5.'],
  ['Englische Eröffnung', 'c4', 'Weiß beginnt mit dem c-Bauern.'],
  ['Katalanische Eröffnung', 'd4 Nf6 c4 e6 g3', 'Weiß spielt d4, c4 und g3, der Läufer kommt nach g2.'],
];
export const MARK = {
  italienisch: 'Der weiße Läufer steht auf c4 und zielt auf f7.', spanisch: 'Der weiße Läufer steht auf b5 und greift den Springer c6 an.', schottisch: 'Weiß spielt schon im dritten Zug d4.',
  wiener: 'Weiß entwickelt im zweiten Zug den Springer nach c3.', damengambit: 'Weiß bietet mit c4 einen Bauern an.', london: 'Der weiße Läufer kommt früh nach f4.',
  sizilianisch: 'Schwarz antwortet auf e4 mit c5.', carokann: 'Schwarz stützt d5 mit c6.', franzoesisch: 'Schwarz stützt d5 mit e6.', skandinavisch: 'Schwarz antwortet auf e4 sofort mit d5.',
  koenigsindisch: 'Schwarz stellt den Läufer nach g7 und überlässt Weiß das Zentrum.', slawisch: 'Schwarz stützt d5 gegen das Damengambit mit c6.',
};
