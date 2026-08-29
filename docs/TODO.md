# TODO

Backlog für das Grumpy-Projekt. Siehe [CHANGELOG.md](CHANGELOG.md) für bereits umgesetzte Punkte im Detail.

## Offen
- [ ] UI überarbeiten (Umfang noch unklar — Rückfrage läuft)
- [ ] Minispiel überarbeiten/ersetzen (aktuelles Ball-Reaktionsspiel kommt nicht gut an —
      was genau stört, noch zu klären)
- [ ] Grumpy modifizierbar machen (Hut, Brille, etc.) — Umfang/Bedienung noch zu klären
- [ ] Level-Progress-System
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
- [x] Mini-Spiel statt Instant-Reward bei "Spielen": Ball-Reaktionsspiel mit 3 Slots im Panel
      (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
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
