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
