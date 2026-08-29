# TODO

Backlog für das Grumpy-Projekt. Siehe [CHANGELOG.md](CHANGELOG.md) für bereits umgesetzte Punkte im Detail.

## Offen
- [ ] Mockup für Schlafsymbol zzz soll mehr pixel sein (3 Varianten)
- [ ] Rework aller Kleidungsstücke. Mockup mit je 3 Varianten je item
- [ ] 
- [ ] 
- [ ] 
- [ ] 
- [ ] 



## In Arbeit
_(nichts in Arbeit)_

## Erledigt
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
