# Grumpy — Desktop-Tamagotchi (Electron)

Ein transparentes, klickdurchlässiges Overlay-Fenster zeigt ein animiertes Pixel-Haustier
auf dem Desktop. Aktionen (Füttern/Spielen/Streicheln) laufen über ein Rechtsklick-Panel
direkt am Tier; der Tray dient nur noch Einstellungen (Sichtbarkeit, Autostart, Multi-Monitor,
Wheee-Sound).

## Zentrale Doku
Alle offenen Aufgaben und die Historie der Umsetzungen liegen in `docs/`:

- [docs/TODO.md](docs/TODO.md) — Backlog: offen / in Arbeit / erledigt
- [docs/CHANGELOG.md](docs/CHANGELOG.md) — chronologisches Log aller Umsetzungen
- [docs/STATS.md](docs/STATS.md) — Stat-Mechanik: Verfall, Aktionswirkung, kranker Zustand, Wachstum

**Workflow-Regel: Nach jeder Code-Änderung an diesem Projekt**
1. In `docs/CHANGELOG.md` einen neuen Eintrag ergänzen (Datum, was geändert wurde, kurz warum).
2. In `docs/TODO.md` den Stand nachziehen: erledigte Punkte abhaken/verschieben,
   neu entdeckte Folgeaufgaben ergänzen.
3. Änderungen committen (git add + git commit mit kurzer, aussagekräftiger Message) —
   Doku-Updates gehören mit in denselben Commit wie die Code-Änderung, nicht separat.

Vor Beginn neuer Arbeit zuerst `docs/TODO.md` prüfen, um laufenden/offenen Kontext nicht zu verlieren.

**Mockups:** Visuelle Mockups (UI-Entwürfe, Pixel-Art-Varianten etc.) immer als Artifact
erstellen, nicht über den Visual-Companion-Browser-Server.

**Keine Emojis als Grafik-Ersatz:** Alles, was im Spiel sichtbar gezeichnet wird (Kopf-Icons,
Gegenstände, Sprites), muss echte Pixel-Grafik sein, kein System-Emoji per `ctx.fillText()`.
Emojis in Sprechblasen-Text sind davon ausgenommen (das ist Dialogtext, keine Spielgrafik).

**Zwei Grafik-Systeme, bewusst getrennt:**
- **Grumpy selbst + Kostüme (Hut/Brille/Sonnenbrille/Schal/Krone)** bleiben beim
  Farb-Raster-System (`BODY_ROWS`/`HAT_ROWS`/`CROWN_ROWS` etc. in `sprites.js`, Zeichen-Strings +
  `COLORS`-Lookup) — bewusst so entschieden, nachdem ein Testlauf mit einer Bilddatei für den Hut
  (`renderer/assets/zylinder.png`) wieder verworfen wurde. Nicht erneut auf Bilddateien umstellen,
  ohne das explizit noch mal abzufragen.
- **Frei stehende Objekte ohne Bezug zu Grumpys Wachstumsstufen** (bisher: die Dose) dürfen echte
  PNG-Dateien aus `renderer/assets/` sein, per `new Image()` geladen und mit `drawImage()`
  gezeichnet, wenn Detailgrad (Farbverläufe, feine Schattierung) gefragt ist, den das
  Zeichen-Raster nicht leisten kann.
