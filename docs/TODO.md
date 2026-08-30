# TODO

Backlog für das Grumpy-Projekt. Siehe [CHANGELOG.md](CHANGELOG.md) für bereits umgesetzte Punkte im Detail.

## Offen
_(nichts offen)_

## Backlog (später, zum Schluss)
- [ ] Achievements/Erfolge (z.B. "10x gefüttert", "3 Tage nicht krank gewesen")
- [ ] Mehrere Haustiere gleichzeitig / Haustier-Wechsel / Pinguin
- [ ] Farbvarianten pro Kostüm statt nur 1 Design je Slot


## In Arbeit
- [x] Umstieg auf echte PNG-Grafiken für Sachen mit hohem Detailgrad — Dose ist umgesetzt
      (`drawCan()` in `sprites.js`, `renderer/assets/can.png`). Hut/Zylinder testweise
      probiert, dann wieder verworfen: Kostüme (Hut/Brille/Sonnenbrille/Schal/Krone) bleiben
      bewusst beim Zeichen-Raster, siehe Regel dazu in `CLAUDE.md`
- [ ] Outfit-Menü zum Kategorie-Baum umgebaut (Kopf/Brille/Hals-Knoten + Item-Äste,
      Akkordeon, wächst nach rechts, Sprechblase wird währenddessen ausgeblendet) —
      `renderer/index.html`/`style.css`/`pet.js`. Position noch nicht visuell gegengetestet,
      ggf. Versatz-Werte nachjustieren
- [ ] Rework aller Kleidungsstücke (Hut/Brille/Sonnenbrille/Schal/Krone): Ziel jetzt deutlich
      detaillierter (Referenzbild: mehrfarbiger Umriss/Schattierung, Karo-Muster, breiter als der
      Körper) statt nur simplem Kontrast-Fix. Pixel-Editor liegt in `tools/costume-editor.html`,
      unterstützt jetzt auch Breite + horizontalen Versatz (nicht mehr nur 12 Spalten fix).
      - [x] Grundlage geschaffen: `drawPixelRow()`/`drawAccessories()` in `sprites.js` und Canvas
            in `pet.js` (`SIDE_PAD`) unterstützen jetzt Kostüme breiter als der Körper
      - [ ] Krone: erster grober 16-Spalten-Entwurf in `sprites.js` (Zacken + Karo-Edelstein-Band
            + zweifarbiges Gold) — noch nicht final, weiter Richtung Referenzbild verfeinern
            (z.B. im Editor unter "krone" laden, der aktuelle Stand ist dort vorbefüllt)
      - [ ] Hut, Brille, Sonnenbrille, Schal noch offen; bei >1 Zeile für Brille/Sonnenbrille
            muss `drawAccessories()` zusätzlich angepasst werden (aktuell nur 1 Zeile vorgesehen)

## Erledigt
- [x] Radialmenü gleichmäßig im 60°-Winkelabstand verteilt, erster Button auf 12 Uhr, Medizin auf
      fester 10-Uhr-Position (Mockup vorab abgestimmt); Outfit-Baum-Anker entsprechend neu
      berechnet (ungetestet); Herz beim kurzen Klick auf Grumpy entfernt + `drawIcon()`-Bugfix
      (Herz-Symbol hatte keine eigene Farbe, wirkte schwarz) (`renderer/index.html`,
      `renderer/style.css`, `renderer/pet.js`, `renderer/sprites.js`, `docs/STATS.md`)
- [x] Getrennte Status-Icons statt eines generischen Tropfens: Knochen (Hunger), Herz (Laune),
      Tropfen (Sauberkeit/Krankheit) — kleiner als vorher; Augen bleiben jetzt auch bei "traurig"
      offen sichtbar (waren fälschlich immer geschlossen) (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Automatische Abwesenheitserkennung (`powerMonitor.getSystemIdleTime()`, 10 Min.) statt
      manuellem "Schlafen schicken"-Button — pausiert Stat-Verfall + schickt Grumpy schlafen,
      wacht bei Aktivität automatisch wieder auf (`main.js`, `renderer/pet.js`,
      `renderer/index.html`, `docs/STATS.md`)
- [x] Bugfix: Blinzeln war durch feste 350ms-Alternation dauerhaft (50/50) statt selten — jetzt
      eigener `blinking`-State, zufällig alle 3–9s, kurzer ~150ms-Blinzler
      (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Streicheln umgebaut auf echtes Drüberstreichen mit Hand-Cursor statt Instant-Klick, bis zu
      16 Laune je nach Streichel-Menge (statt fest 15) — Spielen bleibt bewusst unverändert
      (`renderer/pet.js`, `renderer/style.css`, `docs/STATS.md`)
- [x] Zufällige Idle-Mini-Events (Niesen/Tanzpause/Nachdenklicher Moment/Dosen-Check), rein zum
      Beobachten, kein Klick-Minispiel (`renderer/pet.js`, `docs/STATS.md`)
- [x] Reaktion auf System-Events (Uhrzeit/CPU-Last/Wetter) — rein kosmetische Zusatz-Sprüche,
      Wetter über Open-Meteo + IP-Standortschätzung, CPU-Last über Node `os.cpus()`
      (`renderer/pet.js`, `docs/STATS.md`)
- [x] Krankheit als eigenes, zufälliges Ereignis (unabhängig von den 4 Stats), heilt nur per
      Medizin (6. Radialmenü-Button, Nord, nur sichtbar solange krank), blockiert währenddessen
      das Wachstum, persistiert — Debug-Button "Krankheit" zum Testen
      (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`, `docs/STATS.md`)
- [x] Persönlichkeit Happy/Normal/Angry aus dem Pflege-Durchschnitt (`getMoodTrait()`) — eigene
      Sprüche je Zustand + Mechanik-Wirkung (Laune-Bonus/-Malus bei Spielen/Streicheln, Streicheln
      kann im Angry-Zustand fehlschlagen) (`renderer/pet.js`, `docs/STATS.md`)
- [x] Sauberkeit als 4. Stat, eng mit dem Dosen-Litter verknüpft (mehr Dosen = schnellerer
      Verfall), neue "Waschen"-Aktion (5. Radialmenü-Button, Süd-Position), Dosen per Klick
      aufräumbar (+5 Sauberkeit) — `docs/STATS.md` entsprechend aktualisiert
      (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
- [x] Schweißtropfen-Symbol (krank/hungrig) als Pixel-Tropfen statt 💧-Emoji, deutlich größer
      (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Schlaf-Symbol als pixelige Zzz-Kaskade statt 💤-Emoji (Variante "Groß & fett" aus dem
      Mockup), `TOP_PAD` entsprechend erhöht (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Bugfix: Grumpy blieb nach einer Aktion (Füttern/Spielen) mitten im Wurf manchmal in der
      Luft hängen und wanderte dort umher — `temporaryMode()` unterbricht die Wurf-Physik nicht
      mehr (`renderer/pet.js`)
- [x] Radialmenü schließt sich jetzt automatisch bei einem echten Wurf (`renderer/pet.js`)
- [x] Sprechblasen bleiben jetzt lange genug für die Textlänge sichtbar (Mindestdauer statt
      fester Dauer, bis zu 6,5s für die längsten Sprüche) (`renderer/pet.js`)
- [x] Grumpy trinkt gelegentlich grundlos eine Dose (echte Pixel-Grafik `CAN_ROWS`, kein Emoji
      mehr — neue Projekt-Regel dazu in `CLAUDE.md`) und WIRFT sie danach weg statt sie nur
      abzulegen: fliegt mit Drehung durch die Luft, prallt 1-2x ab, bleibt liegen wie sie zur
      Ruhe kommt (auch seitlich), max. 6 gleichzeitig, eigenes bildschirmfüllendes
      `#litter-canvas` — rein kosmetisch, nicht persistiert; Aufräumen ist ein eigener späterer
      TODO-Punkt (`renderer/sprites.js`, `renderer/pet.js`, `renderer/index.html`, `renderer/style.css`)
- [x] Outfit-Menü wächst jetzt nach links (rechte Kante fix beim Outfit-Button) statt symmetrisch
      um seinen Anker — überlagerte sich sonst mit der Sprechblase, die ebenfalls rechts von
      Grumpy sitzt; Optik auf denselben harten NES-Stil wie die Radialmenü-Buttons umgestellt
      (weiß/schwarz/harter Schatten statt durchsichtiger Box) (`renderer/style.css`)
- [x] Wurf-Physik: `fly`-Modus mit Gravitation, Wand-/Boden-Bounce und Bodenreibung (`renderer/pet.js`)
- [x] Stat-Balken (Hunger/Laune/Energie) + Aktions-Buttons (Füttern/Spielen/Streicheln) in einem
      Panel, das per Rechtsklick auf das Tier auf-/zugeklappt wird (`renderer/index.html`,
      `renderer/style.css`, `renderer/pet.js`) — ersetzt die ursprüngliche Hover-only-Variante A
- [x] Persistenz: Stats überleben App-Neustart, inkl. Nachhol-Verfall für die geschlossene Zeit
      (`main.js`, `renderer/pet.js`)
- [x] Kranker/trauriger Sprite-Zustand bei kritisch niedrigem Hunger/Laune, inkl. Schweißtropfen-Icon
      (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Tag/Nacht-Schlafmodus: Tier schläft nachts automatisch (23–7 Uhr) und wandert nicht umher
      (`renderer/sprites.js`, `renderer/pet.js`)
- [x] Tray-Icon-Warnzeichen: rotes Badge + Tooltip-Hinweis, wenn ein Stat kritisch niedrig ist
      (`main.js`)
- [x] Autostart mit Windows: Checkbox-Eintrag im Tray-Menü (`app.setLoginItemSettings`) (`main.js`)
- [x] Soundeffekte bei Füttern/Spielen/Streicheln/Werfen — per Web Audio API synthetisiert,
      keine Audio-Dateien nötig (`renderer/sound.js`, `renderer/pet.js`)
- [x] Sprechblase im Pixel-Stil (NES-Dialogbox), rechts neben dem Tier statt zentriert darüber
      (`renderer/index.html`, `renderer/style.css`)
- [x] Tray nur noch für Einstellungen (Verstecken/Anzeigen, Autostart, Beenden) — Aktionen laufen
      über das Rechtsklick-Panel (`main.js`, `renderer/pet.js`)
- [x] Grumpy droppt grundlos Sprüche (`GRUMPY_PHRASES`, 25% Chance beim Idle-Spruch) (`renderer/pet.js`)
- [x] Wachstum/Alter: Baby → Kind → Erwachsen über "gute Pflege"-Minuten, per Canvas-Skalierung
      statt neuer Pixel-Art (`renderer/pet.js`)
- [x] ~~Mini-Spiel statt Instant-Reward bei "Spielen"~~ — kam nicht gut an, wieder auf
      Instant-Reward zurückgebaut, siehe unten
- [x] Multi-Monitor-Unterstützung, über Tray-Checkbox "Mehrere Bildschirme" aktivierbar, persistiert
      (`main.js`, `renderer/pet.js`)
- [x] Wheee-Lautstärke leiser (Default 0,3 statt 0,6) + einstellbar über Tray-Submenü
      (Aus/Leise/Mittel/Laut) (`main.js`, `renderer/sound.js`)
- [x] Wheee-Sound umschaltbar zwischen MP3-Aufnahme und dem alten synthetisierten Sweep, über
      Tray-Submenü (`main.js`, `renderer/sound.js`)
- [x] Tray-Icon-Verzerrung behoben: Icon wird jetzt bei 32x32 statt 16x16 erzeugt (`pngIcon.js`,
      `main.js`)
- [x] Stat-Balken mit Icon-Labels versehen (🍖/❤️/⚡) (`renderer/index.html`, `renderer/style.css`)
- [x] Klick auf Grumpy zeigt jetzt einen zufälligen Spruch statt immer denselben Text
      (`renderer/pet.js`)
- [x] Stats-Mechanik dokumentiert (`docs/STATS.md`)
- [x] Minispiel entfernt, "Spielen" wieder Instant-Reward (Laune +25, Energie −15)
      (`renderer/pet.js`)
- [x] Panel-Layout überarbeitet: Stats/Aktionen/Outfit in benannte Gruppen mit kleinen
      Pixel-Labels statt einer undifferenzierten Stapelung (`renderer/index.html`,
      `renderer/style.css`)
- [x] Grumpy modifizierbar: Hut 🎩 und Brille 👓 über das Rechtsklick-Panel an-/ausziehbar,
      werden tatsächlich auf den Sprite gezeichnet (nicht nur UI-Toggle) und persistiert
      (`renderer/sprites.js`, `renderer/pet.js`, `renderer/index.html`, `renderer/style.css`)
- [x] Level-Progress-System: nutzt careMinutes weiter über die Wachstumsstufen hinaus,
      alle 5 careMinutes ein Level, Anzeige "Stats · Lvl X" im Panel (`renderer/pet.js`,
      `renderer/index.html`)
- [x] ~~Debug-Menü über Tray-Submenü~~ — ersetzt durch freistehendes Debug-Panel, siehe unten
- [x] Hut/Brille-Ausrichtung gefixt (waren 1px zu breit für den tatsächlichen Sprite-Body) +
      Schal 🧣 als erstes level-gesperrtes Kostüm (ab Level 3), Freischalt-UI für gesperrte
      Buttons (`renderer/sprites.js`, `renderer/pet.js`, `renderer/index.html`, `renderer/style.css`)
- [x] Sonnenbrille 🕶️ (ab Level 4) und Krone 👑 (ab Level 6) als weitere Kostüm-Teile
      (`renderer/sprites.js`, `renderer/pet.js`, `renderer/index.html`, `renderer/style.css`, `main.js`)
- [x] Panel-Buttons im NES-Stil vereinheitlicht (harter Rand + harter Schatten statt runder
      Pille mit Blur-Schatten), passend zur Sprechblase; Hover-/Klick-"Lift"-Feedback ergänzt
      (`renderer/style.css`)
- [x] Outfit-Menü hinter eigenem Button versteckt, Kostüme in Kategorien (Kopf/Brille/Hals)
      gruppiert, pro Kategorie nur 1 Item gleichzeitig ausrüstbar (`renderer/index.html`,
      `renderer/style.css`, `renderer/pet.js`)
- [x] Debug-Panel: freistehend an fester Bildschirmposition statt Tray-Submenü, über
      Tray-Checkbox "Debug-Panel" ein-/ausgeblendet (`main.js`, `renderer/index.html`,
      `renderer/style.css`, `renderer/pet.js`)
- [x] Radialmenü umgesetzt: Rechtsklick-Panel ist jetzt ein Ring exakt um Grumpys
      Sprite-Mittelpunkt (4 Buttons + 3-Punkte-Stats-Anzeige + Outfit-Flyout), ersetzt den
      vertikalen Stack (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
- [x] Radialmenü-Bugfix: Menü ließ sich nicht mehr schließen (Rechtsklick auf Grumpy wurde von
      der unsichtbaren `#pet-panel`-Box abgefangen); Stats jetzt als Füllstandskreise statt
      reiner Deckkraft-Punkte lesbar; Spielen/Outfit-Position getauscht, damit das Outfit-Flyout
      nicht am Bildschirmrand abgeschnitten wird (`renderer/index.html`, `renderer/style.css`,
      `renderer/pet.js`)
