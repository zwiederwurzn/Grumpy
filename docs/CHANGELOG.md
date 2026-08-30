# Changelog

Chronologisches Log aller Umsetzungen am Grumpy-Projekt. Neueste Einträge oben.

## 2026-08-30 (24)

**Petting-Cursor: Standard-Zeigehand statt selbst gezeichnetem SVG** (`renderer/style.css`,
`docs/STATS.md`)
- Das eigens gepixelte weiße Hand-Icon fürs Streicheln war unnötig — `#pet-canvas.petting`
  nutzt jetzt einfach `cursor: pointer` (die normale Zeigehand des Betriebssystems) statt der
  Inline-SVG-Cursor-Grafik.

## 2026-08-30 (23)

**Radialmenü gleichmäßig verteilt (60°, Start 12 Uhr) + Herz-Bugfix** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`, `renderer/sprites.js`, `docs/STATS.md`)
- Nach Mockup-Freigabe: alle 6 Buttons jetzt im gleichen 60°-Winkelabstand statt der vorherigen
  4 Diagonalen + 2 Sonderfällen (Waschen/Medizin an Nord/Süd). Neue Klassen `.dir-12`/`.dir-2`/
  `.dir-4`/`.dir-6`/`.dir-8`/`.dir-10` (Uhrzeit statt Himmelsrichtung), Reihenfolge im
  Uhrzeigersinn: Füttern → Outfit → Streicheln → Waschen → Spielen → Medizin. Medizin behält
  ihren festen 10-Uhr-Platz, auch wenn sie gerade unsichtbar ist.
- Outfit-Button ist damit von "NE" auf 2 Uhr gewandert — der feste Versatz-Anker vom
  Outfit-Kategorie-Baum (`#outfit-tree`) musste entsprechend neu berechnet werden
  (`translate(77.76px, -52.5px)` statt `67px, -67px`), noch nicht visuell gegengetestet.
- **Bugfix nebenbei gefunden**: `drawIcon()` (zeichnet das ♥-Hearting-Symbol) setzte nie eine
  eigene `fillStyle`-Farbe — `fillText()` übernahm dadurch die zuletzt vom Körper-Zeichnen
  gesetzte Farbe, das Herz sah wie ein winziges schwarzes Herz statt eines echten Herzens aus.
  Jetzt fest `#ff6b81`.
- Der Herz-Effekt beim kurzen Klick auf Grumpy (kein Wurf) ist komplett entfernt — der Klick
  gibt weiterhin +5 Laune und einen Spruch, aber ohne `showHearts()`.

## 2026-08-30 (22)

**Getrennte Status-Icons statt eines generischen Tropfens + Augen bleiben sichtbar**
(`renderer/sprites.js`, `renderer/pet.js`, `docs/STATS.md`)
- Der Tropfen war bisher das einzige Icon für Hunger/Laune/Sauberkeit/Krankheit gleichzeitig —
  man sah nie, was konkret fehlt, und er war zu groß (`iconScale = 0.6 * scale`).
- Neue `HUNGER_ROWS` (Knochen, 10×6) und `LOVE_ROWS` (Herz, 7×6) neben dem bestehenden
  `SICK_ROWS`-Tropfen, alle über eine gemeinsame `drawStatusIcon(ctx, rows, color, ...)` gezeichnet
  (Marker-Zeichen generisch `X` statt eigener `COLORS`-Einträge, Farbe wird pro Aufruf übergeben —
  vereinfacht gegenüber der bisherigen Version, die für jedes Icon einen eigenen `COLORS`-Key
  brauchte). Herz bewusst in gedeckter Farbe (`#9a6b7a`), nicht im vividen Pink der
  Streichel-Herzen, um beide optisch zu trennen.
- Auswahl in `render()`: Hunger < 15 → Knochen, sonst Laune < 15 → Herz, sonst Sauberkeit < 15
  oder `isIll` → Tropfen — dieselbe Priorität wie `pickPhrase()`. Alle jetzt kleiner
  (`iconScale = 0.4 * scale` statt `0.6`).
- **Bugfix nebenbei entdeckt**: `buildFrame({sad: true})` schloss bisher zusätzlich die Augen
  (`rows[4] = EYES_CLOSED_ROW`, dieselbe Zeile wie beim Blinzeln) — solange irgendein Stat
  kritisch war, sah man nie Grumpys Augen. Jetzt schließt nur noch `blink` die Augen, `sad`
  entfernt weiterhin nur die Wangenröte.

## 2026-08-30 (21)

**Automatische Abwesenheitserkennung pausiert den Stat-Verfall** (`main.js`, `renderer/pet.js`,
`renderer/index.html`, `docs/STATS.md`)
- Statt eines manuellen "Schlafen schicken"-Buttons (Nutzer hätte dran denken müssen, ihn nach
  der Rückkehr auch wieder zu deaktivieren) automatische Lösung: `main.js` pollt alle 15s
  `powerMonitor.getSystemIdleTime()` (system-weit, nicht nur Fokus auf dem eigenen Fenster),
  meldet per neuem `afk-status`-IPC nur bei Zustandswechsel, ob `AFK_IDLE_SECONDS = 600` (10 Min.)
  überschritten sind.
- Renderer setzt `afkIdle` und schickt Grumpy in denselben `sleeping`-Zustand wie nachts —
  `applySleepState()` prüft jetzt `isNightTime() || afkIdle` statt nur `isNightTime()`, wacht erst
  auf, wenn keiner der beiden Gründe mehr zutrifft. Kein neuer visueller Zustand nötig, reine
  Wiederverwendung.
- **Stat-Verfall pausiert komplett** während `afkIdle` (Guard ganz oben im bestehenden 6s-Verfall-
  `setInterval`) — kommt man nach langer Abwesenheit nicht zu einem ausgehungerten Tier zurück.
- Neuer Debug-Button "AFK" zum Testen ohne 10 Minuten Inaktivität abwarten zu müssen.

## 2026-08-30 (20)

**Bugfix: Blinzeln war dauerhaft (50/50), nicht selten** (`renderer/sprites.js`, `renderer/pet.js`)
- Ursache: `FRAMES.idle` hatte 2 Frames (offen/blinzelnd), die alle 350ms fix durchgewechselt
  wurden — also im Schnitt die Hälfte der Zeit blinzelnd, besonders auffällig direkt nach der
  Landung eines Wurfs (sofort wieder im idle-Wechsel). `FRAMES.idle` ist jetzt nur noch 1 Frame
  (offen), Blinzeln ist ein neues, unabhängiges `FRAMES.blink` + `blinking`-State in `pet.js`:
  `scheduleBlink()` löst alle 3–9s (zufällig) einen kurzen ~150ms-Blinzler aus, nur im
  idle-Zustand.

## 2026-08-30 (19)

**Streicheln-Feintuning: weißer Hand-Cursor, nur noch 3 Streichel-Einheiten** (`renderer/pet.js`,
`renderer/style.css`)
- `MAX_PET_STROKES` 8 → 3, `PET_STROKE_MOOD` 2 → 5 — 3 × 5 = 15, exakt die alte feste Belohnung,
  nur jetzt auf 3 Einheiten verteilt statt auf 8.
- Cursor von einem Emoji (✋, farbig) auf ein einfaches weißes Inline-SVG mit schwarzem Rand
  umgestellt (Palm + 4 Finger + Daumen als abgerundete Rechtecke) — Emoji-Zeichen lassen sich
  nicht per CSS einfärben (eigene Farbtabelle in den meisten Emoji-Fonts), ein Vektor-Symbol
  schon. Passt jetzt auch optisch besser zum harten Schwarz/Weiß-Stil der restlichen Buttons.

## 2026-08-30 (18)

**Streicheln: echtes Drüberstreichen statt Instant-Klick** (`renderer/pet.js`, `renderer/style.css`,
`docs/STATS.md`)
- Ersetzt die feste +15-Instant-Belohnung durch einen Petting-Mode: Klick auf "Streicheln"
  (`startPetting()`) zeigt einen eigenen Hand-Cursor über dem Canvas (`.petting`-Klasse, Inline-
  SVG-Emoji als Cursor — Cursor ist UI-Chrome, keine Spielgrafik, die "keine Emojis"-Regel gilt
  dafür nicht), erst tatsächliches Ziehen der Maus über ihn gibt Belohnung.
- Je `STROKE_UNIT_PX = 18` px Mausbewegung eine "Streichel-Einheit" (`applyPetStroke()`), bis zu
  `MAX_PET_STROKES = 8` × `PET_STROKE_MOOD = 2` = 16 Laune gesamt (statt vorher fest 15).
  Angry-Fehlschlag-Chance (s. Persönlichkeit) bleibt erhalten, greift jetzt beim Start der Session.
- **Bewusst getrennt vom Wurf-Drag-System**: `pettingMode`/`stroking` sind eigene Flags, die in
  `mousedown`/`mousemove`/`mouseup` auf demselben Canvas VOR der bestehenden
  `dragging`/`dragStart`-Logik verzweigen — beide Interaktionen nutzen dieselben drei Events, aber
  nie gleichzeitig.
- Sicherheitsnetz: Session endet automatisch nach 10s ohne tatsächliches Streicheln, damit der
  Hand-Cursor nicht dauerhaft hängen bleibt, falls man den Button klickt und dann wegklickt.
- Debug-Button "Streicheln" simuliert jetzt eine volle Session (`debugFullPet()`) statt nur den
  Modus zu starten, damit er wie die anderen Debug-Buttons sofort die komplette Wirkung zeigt.
- "Spielen" bleibt bewusst unverändert (Instant-Klick) — nur Streicheln war Teil der
  konkretisierten Anforderung, nicht beide wie im ursprünglichen TODO-Punkt vage angedeutet.

## 2026-08-30 (17)

**Zufällige Idle-Mini-Events, nur zum Beobachten** (`renderer/pet.js`, `docs/STATS.md`)
- Vier kleine Vignetten (`triggerSneeze`/`triggerDance`/`triggerExistentialPause`/
  `triggerLitterCheck`), rollen bei jedem Random-Sprech-Tick wie Bier-Gag/Krankheit
  (`IDLE_EVENT_CHANCE = 0.12`, `maybeIdleEvent()`), nur wenn `mode === 'idle'`. Bewusst **kein**
  Klick-Minispiel — das kam beim letzten Anlauf nicht gut an (s. ältere Einträge). Reine
  Beobachtungs-Momente aus bestehenden Bausteinen (`temporaryMode`/`showBubble`/Sound), keine
  neue Pixel-Art, keine Stat-Wirkung.
- `triggerLitterCheck` ist nur im Auswahl-Pool, wenn gerade Dosen herumliegen — reagiert also auf
  den aktuellen Spielzustand statt rein zufällig zu sein.
- Neuer Debug-Button "Idle-Event" für sofortiges Testen.

## 2026-08-30 (16)

**Reaktion auf System-Events: Uhrzeit, CPU-Last, Wetter** (`renderer/pet.js`, `docs/STATS.md`)
- Alle drei rein kosmetisch (nur Sprüche, kein Eingriff in Stats/Mechanik, wie gewünscht), fließen
  in `pickPhrase()` als gemeinsamer "Flavor-Pool" ein (`SYSTEM_EVENT_CHANCE = 0.2`), nach den
  Hungrig-/Traurig-/Persönlichkeits-Prioritäten, vor den bestehenden Grundlos-Sprüchen.
- **Uhrzeit**: `MORNING_PHRASES`/`EVENING_PHRASES` je nach lokaler Stunde.
- **CPU-Last**: `sampleCpuLoad()` alle 10s über Node `os.cpus()`-Zeiten-Delta (nicht
  `os.loadavg()` — liefert unter Windows immer `0`), `CPU_PHRASES` ab `cpuLoad > 0.7`. Geht direkt
  im Renderer ohne IPC, da `main.js` `nodeIntegration:true`/`contextIsolation:false` setzt.
- **Wetter**: IP-basierte Standortschätzung (`ipapi.co`) + Open-Meteo (`api.open-meteo.com`),
  beides ohne API-Key, alle 30 Minuten aktualisiert. WMO-Wettercode → `clear`/`cloudy`/`fog`/
  `rain`/`snow`/`storm` (`classifyWeatherCode()`). Scheitert bewusst still bei Offline/Fehlern,
  `currentWeather` bleibt dann `null`.
- Neuer Debug-Button "System-Info" zeigt aktuellen internen Stand (Wetter/CPU-%/Stunde) als
  Sprechblase — sonst schwer verifizierbar, da netzwerk-/zeitabhängig.

## 2026-08-30 (15)

**Krankheit als eigenes Ereignis, heilt nur per Medizin** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`, `docs/STATS.md`)
- Neues `stats.isIll`, bewusst getrennt vom bestehenden Schwellenwert-"kranken"-Zustand (irgendein
  Stat < 15, heilt von selbst) — zweiter, unabhängiger Auslöser für denselben Sprite-/Icon-Zustand
  (`isSick()` um `|| stats.isIll` erweitert).
- Rollt zufällig bei jedem Random-Sprech-Tick wie der Bier-Gag (`ILL_CHANCE = 0.08`,
  `maybeGetIll()`), nur wenn noch nicht krank.
- **Heilt nicht von selbst**: neuer 6. Radialmenü-Button "Medizin" (💊, Position Nord, symmetrisch
  zu Waschen im Süden) — anders als die anderen fünf Buttons nur sichtbar, solange `stats.isIll`
  (`syncMedicineButton()`, `style.display` statt einer neuen CSS-Klasse). `cureIllness()` setzt
  zurück.
- **Blockiert das Wachstum**: `careMinutes`-Zähler läuft in der Verfall-Loop trotz guter Stats
  nicht weiter, solange `isIll` aktiv ist — sonst hätte die Krankheit keine echten Konsequenzen
  gehabt, nur einen anderen Sprite.
- **Persistiert** (läuft über das bestehende `{...stats}`-Spreading in `saveStats()` mit,
  `loadPersistedStats()` restauriert es) — ein Neustart der App darf nicht kostenlos heilen.
- Neuer Debug-Button "Krankheit" (`debugToggleIllness()`) zum Testen ohne auf den Zufall zu warten.
- Nord-Position könnte knapp an `#radial-stats` (−90px) heranreichen, nicht visuell gegengetestet.

## 2026-08-30 (14)

**Persönlichkeit aus dem Pflegeverhalten: Happy/Normal/Angry** (`renderer/pet.js`, `docs/STATS.md`)
- `getMoodTrait()` leitet die aktuelle Stimmungslage aus demselben Pflege-Durchschnitt ab, den es
  schon fürs Wachstum gibt ((Hunger+Laune+Energie+Sauberkeit)/4) — kein neuer Zähler, reiner
  Snapshot des aktuellen Zustands, kein persistenter/einmalig fixierter Wert. Ø ≥ 70 → Happy,
  Ø < 30 → Angry, dazwischen → Normal (bisheriges mürrisches Standardverhalten, unverändert).
- Neue Phrasen-Pools `HAPPY_PHRASES` (warm) und `ANGRY_PHRASES` (schmollend), in `pickPhrase()`
  nach den bestehenden Hungrig-/Traurig-Prioritäten eingehängt — Notfall-Sprüche gehen weiterhin vor.
- **Auch Mechanik, nicht nur Text** (explizit gewünscht): `moodBonus()` skaliert die Laune-Wirkung
  von `play()`/`petAction()` — Happy ×1,2, Angry ×0,6. Zusätzlich schlägt Streicheln im
  Angry-Zustand mit 40 % Chance komplett fehl (Spruch aus `ANGRY_PHRASES` statt Herzen) — "geht
  durchgehend beleidigt", nicht nur reduzierte Zahlen.
- Kein neuer visueller Zustand (Sprite unverändert), bewusst nur Text + die zwei Mechanik-Effekte.
- Bestehende Debug-Buttons "Kritisch"/"Voll" lösen die neuen Extreme bereits nebenbei aus (Voll →
  Ø 100 → Happy; Kritisch → Ø ~27 → Angry), kein neuer Debug-Button nötig.

## 2026-08-30 (13)

**Sauberkeit als 4. Stat, verknüpft mit dem Dosen-Litter** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`, `docs/STATS.md`)
- Neuer `stats.hygiene` (Start 80, wie die anderen drei), eigener 4. Punkt in der
  Radialmenü-Stats-Anzeige (`#dot-hygiene`).
- **Verfall**: −1 pro 6s-Tick wie Hunger, zusätzlich −0,3 pro herumliegender Dose
  (`litterCans.length`) — je mehr Unordnung rumsteht, desto schneller sinkt sie. Absichtlich enge
  Kopplung an das Bier-Litter-Feature von vorhin, wie gewünscht.
- **Neue Aktion "Waschen"**: 5. Radialmenü-Button (🧼, Position Süd — die vier Diagonalen NW/NE/
  SE/SW waren schon belegt, kein gleichmäßiges 5-Ecken-Layout, aber ohne die bestehenden vier
  Buttons neu anzuordnen), `wash()` +30 Sauberkeit, analog zu `feed()`/`play()`/`petAction()`.
- **Dosen aufräumen per Klick**: nur liegende (nicht mehr fliegende) Dosen sind anklickbar
  (`findRestingCanAt()`, Kreis-Radius-Hit-Test, Rotation wird dabei ignoriert), Klick entfernt die
  Dose + 5 Sauberkeit (`cleanUpCan()`). Neuer Eintrag in der globalen Klickdurchlässigkeits-Kette
  (`mousemove`-Handler) und ein eigener `document`-`click`-Listener, unabhängig vom
  `pointer-events:none` auf `#litter-canvas` (Klicks fallen durch bis `document`, der Listener
  dort prüft trotzdem die gespeicherten Dosen-Positionen).
- `isSick()` erweitert um `hygiene < 15` (gleiche Schwelle wie Hunger/Laune, gleicher
  Sprite-/Icon-Zustand, kein neuer visueller Zustand nötig).
- Persistenz: `stats.hygiene` läuft automatisch über das bestehende `{...stats}`-Spreading in
  `saveStats()` mit; `loadPersistedStats()` holt nur den passiven Verfall nach (kein
  Dosen-Aufschlag rückwirkend, da Litter selbst nicht gespeichert wird), alte Spielstände ohne
  `hygiene`-Feld starten bei 80.
- Debug-Panel: neuer "Waschen"-Button, `debugSetStats()` um einen vierten Parameter erweitert,
  `debugReset()` setzt Sauberkeit mit zurück.
- `docs/STATS.md` durchgehend aktualisiert (4 Stats statt 3, Aktionstabelle, Kranker Zustand,
  neuer Litter-Abschnitt, Radialmenü-Beschreibung war noch auf dem alten Flyout-Stand).

## 2026-08-30 (12)

**Schweißtropfen-Symbol: Pixel-Tropfen statt 💧-Emoji** (`renderer/sprites.js`, `renderer/pet.js`)
- Analog zum Schlaf-Symbol: `SICK_ROWS` (9×8-Raster, symmetrisch aus Zeilen-Halbbreiten
  aufgebaut, neue Farbe `W` = Himmelblau) statt Emoji, `drawSickIcon()` löst den bisherigen
  `drawIcon(...,'💧',0.8)`-Aufruf ab. Deutlich größer als das Text-Glyph vorher
  (`iconScale = 0.6 * scale`, Gesamthöhe ~4,8× Zellgröße statt ~1,8×), wie gewünscht.
  Position/Ausrichtung (`xFrac`-Äquivalent 0.8) unverändert übernommen.
- Passt bereits ins bestehende `TOP_PAD = 9` von eben, kein weiterer Anpassungsbedarf.

## 2026-08-30 (11)

**Schlaf-Symbol: pixelige Zzz-Kaskade statt 💤-Emoji** (`renderer/sprites.js`, `renderer/pet.js`)
- Umgesetzt aus dem Mockup von vorhin, Variante "C · Groß & fett" gewählt: `SLEEP_ROWS`
  (22×13-Raster, neue Farbe `Z` = helles Blau) zeichnet eine aufsteigende Kaskade aus 3 Z's
  (klein unten links → groß oben rechts), `drawSleepIcon()` löst den bisherigen
  `drawIcon(...,'💤')`-Aufruf ab.
- Eigene, feinere Pixelgröße als der Körper (`scale/2` statt `scale`), sonst würde das
  22 Spalten breite Raster neben dem nur 12 Spalten breiten Körper riesig wirken — genau wie
  im Mockup schon so gehandhabt.
- **`TOP_PAD` 5 → 9**: die neue Kaskade braucht rechnerisch ~7,5 Körper-Zeilen Puffer über dem
  Kopf, sonst schneidet das Canvas sie oben ab — derselbe Bug-Typ wie schon bei Hut/Krone,
  diesmal vorab durchgerechnet statt erst im Spiel entdeckt.

## 2026-08-30 (10)

**Hut-Bilddatei-Test wieder verworfen — Kostüme bleiben beim Zeichen-Raster** (`renderer/sprites.js`,
`CLAUDE.md`)
- Der Zylinder-Bilddatei-Test vom letzten Eintrag wurde nach kurzem Ausprobieren zurückgerollt:
  `hatImage`/`HAT_IMAGE_ROWS`/`drawAccessoryImageOnHead()` wieder raus, `hat`-Zweig in
  `drawAccessories()` ist wieder reines `HAT_ROWS`-Zeichen-Raster wie vor dem Test.
  `renderer/assets/zylinder.png` bleibt unangetastet auf der Platte liegen (ungenutzt, falls
  später doch wieder gebraucht), nur der Code-Pfad dahin ist raus.
- **Entscheidung festgehalten in `CLAUDE.md`**: Grumpy selbst + alle Kostüm-Teile bleiben beim
  Farb-Raster-System, nicht erneut auf Bilddateien umstellen ohne erneute Rückfrage. Nur frei
  stehende Objekte ohne Bezug zu den Wachstumsstufen (aktuell: die Dose) dürfen echte PNGs sein.

## 2026-08-30 (9)

**Erster Kostüm-Umzug auf Bilddatei: Hut/Zylinder testweise** (`renderer/sprites.js`)
- Gleicher Ansatz wie bei der Dose: `hatImage` lädt `renderer/assets/zylinder.png`,
  `drawAccessoryImageOnHead()` zeichnet sie bottom-anchored (untere Kante fix bei
  `originY + 2*scale`, dieselbe "-3"-Konvention wie `HAT_ROWS`/`CROWN_ROWS`), horizontal
  zentriert über die Körperbreite, Ziel-Höhe `HAT_IMAGE_ROWS = 4` (× scale) — etwas höher als
  der bisherige 2-zeilige Zeichen-Raster-Hut, wie gewünscht. Breite folgt automatisch aus dem
  Seitenverhältnis der Datei.
- `drawAccessories()`s `hat`-Zweig nutzt die Bilddatei, fällt aber auf `HAT_ROWS` zurück, falls
  `zylinder.png` (noch) nicht lädt — kein Crash, kein leerer Kopf.
- Noch ein Test-Stand, keine finale Benennung/Größe — Krone/Brille/Sonnenbrille/Schal folgen im
  selben Muster, sobald die Dateien da sind.

## 2026-08-30 (8)

**Umstieg auf echte Bilddateien für Grafiken mit hohem Detailgrad** (`renderer/sprites.js`,
`renderer/pet.js`)
- Das bisherige Zeichen-Raster-System (`BODY_ROWS` etc.) stößt an seine Grenzen, sobald echte
  Details wie Farbverläufe oder feine Schattierung gefragt sind (siehe Dosen-Grafik) — von Hand
  als Zeichen-Strings "blind" gepixelt, ohne visuelles Feedback, ist dafür der falsche Ansatz.
  Neuer Grundsatz: für Grafiken, bei denen Detail zählt, echte PNG-Dateien statt Farb-Raster.
  Der Rest des Sprites (Körper, Kostüme) bleibt vorerst beim bestehenden System.
- `renderer/assets/` neu angelegt. Die Dose ist der erste Umzug: `canImage = new Image();
  canImage.src = 'assets/can.png'` in `sprites.js`, `drawCan(ctx, x, y, height, rotation)`
  zeichnet sie jetzt per `drawImage()` zentriert um `(x,y)`, Breite ergibt sich aus dem
  Seitenverhältnis der Datei. Rotation (fürs Werfen/seitliche Liegen) funktioniert genau wie
  vorher über `ctx.rotate()` — das war der Grund, warum `drawCan()` von Anfang an zentriert
  gezeichnet hat, zahlt sich jetzt beim Grafik-Umstieg aus.
- Solange `renderer/assets/can.png` nicht existiert, zeichnet `drawCan()` einfach nichts
  (Prüfung über `canImage.complete`/`naturalWidth`) — kein Crash, kein Platzhalter.
- `CAN_ROWS`-Farb-Raster und die zugehörigen Dosen-Farben (`I`/`G`/`A`/`R`/`X`/`N`) aus
  `COLORS` entfernt; `pet.js`s Größen-Konstanten von "Zeilen × Skalierung" auf eine direkte
  Ziel-Höhe in px umgestellt (`CAN_HEIGHT_LITTER = 30`, `CAN_HEIGHT_DRINK = 20`).
- Nutzer stellt die Bilddatei selbst frei (transparenter Hintergrund) und legt sie in
  `renderer/assets/can.png` ab — kein Bildbearbeitungs-Tool hier verfügbar (kein ImageMagick/
  sharp/jimp installiert), daher kein automatisches Freistellen.

## 2026-08-30 (7)

**Dose statt Bier-Emoji: echte Pixel-Grafik, wird geworfen statt abgelegt** (`renderer/sprites.js`,
`renderer/pet.js`, `renderer/index.html`, `renderer/style.css`)
- **Kein Emoji mehr als Platzhalter-Grafik** — durchgängige Vorgabe ab jetzt für dieses Projekt.
  Ersetzt sowohl das 🍺-Kopf-Icon beim Trinken als auch die 🥫-Emoji-Litter durch eine echte
  Pixel-Grafik: `CAN_ROWS` in `sprites.js`, 6×10 Raster mit Farbbändern (Gold→Orange→Rot→
  Magenta→Dunkelblau, angelehnt an eine bunte Softdrink-Dose statt einer Biermarke) plus
  durchgehendem hellen Glanzstreifen in Spalte 0 für einen leicht zylindrischen Eindruck.
- `drawCan(ctx, x, y, scale, rotation)` zeichnet zentriert um `(x,y)` und akzeptiert eine
  beliebige Drehung — dieselbe Grafik dient für "wird gehalten" (aufrecht), "liegt auf der
  Seite" oder jede Zwischenposition während des Wurfs, ohne mehrere Pixel-Arts von Hand
  zeichnen zu müssen.
- **Wird jetzt geworfen statt nur abgelegt**: `spawnThrownCan()` gibt ihr eine zufällige
  Wurfrichtung + kräftigen Spin (`CAN_GRAVITY`/`CAN_BOUNCE`/`CAN_SPIN_DECAY`), `updateLitterCans()`
  simuliert Flug + 1-2 Boden-Aufpraller (Rotation wird bei jedem Aufprall langsamer), bleibt dann
  in genau der Drehung liegen, in der sie zur Ruhe kam — kann also aufrecht, auf der Seite oder
  in jedem Winkel dazwischen landen.
- **Neues `#litter-canvas`**: bildschirmfüllendes, eigenes Canvas unabhängig von Grumpys
  Sprite-Canvas, weil eine geworfene Dose überall auf dem Bildschirm landen kann. Größe folgt
  `screenW`/`screenH` (`sizeLitterCanvas()`, auch bei Multi-Monitor-Toggle). Rendering/Physik
  hängen in derselben `requestAnimationFrame`-Loop wie Grumpy selbst.
- Dose beim Trinken jetzt sichtbar größer als das vorherige Emoji (`CAN_SCALE_LITTER = 6` am
  Boden, `CAN_SCALE_DRINK = 4` beim Halten) — explizit gewünscht ("darf ruhig größer sein").
- Alte DOM-basierte `litter`-Liste (ein `<div>` pro Dose) komplett ersetzt durch das
  physik-getriebene `litterCans`-Array; `debugReset()` und `maybeDrinkBeer()`s Cap-Check
  entsprechend angepasst.
- Bugfix während der Umsetzung: `drawCan()` zeichnet zentriert, die Aufsetz-Linie musste deshalb
  um die halbe Dosen-Höhe angehoben werden (`CAN_HALF_HEIGHT`) — sonst wäre die untere Hälfte
  unterhalb von `screenH` und damit außerhalb des exakt `screenH` hohen Canvas gelandet
  (unsichtbar, sah aus als würde die Dose im Boden versinken).

## 2026-08-30 (6)

**Outfit-Menü als Kategorie-Baum statt Flyout-Box** (`renderer/index.html`, `renderer/style.css`,
`renderer/pet.js`)
- Ersetzt die Flyout-Box vom Vormittag (die erst gerade auf "wächst nach links" umgestellt
  wurde) komplett durch einen anderen Interaktions-Ansatz nach Nutzer-Referenzbild: 3
  Kategorie-Knoten in fester Reihenfolge Kopf/Brille/Hals (`#cat-head`/`#cat-eyes`/`#cat-neck`),
  horizontal verbunden über `.h-connector`-Striche, jeder Knoten zeigt entweder das Icon des
  dort aktuell ausgerüsteten Items oder bleibt leer (`syncOutfitTree()`).
- Klick auf einen Kategorie-Knoten klappt dessen eigenen Item-Ast (`.tree-branch`) darunter auf
  — Akkordeon, `closeBranches()` sorgt dafür, dass immer nur ein Ast gleichzeitig offen ist.
  Klick auf ein Item darin verhält sich wie bisher (exklusiv pro Kategorie, erneuter Klick zieht
  aus) — die bestehende `ACCESSORY_DEFS`-Kategorisierung und Level-Sperren sind unverändert,
  nur `syncOutfitTree()` zusätzlich aufgerufen, damit der Kategorie-Knoten die neue Auswahl
  übernimmt ("slided durch").
- **Bewusst nach RECHTS wachsend** (anders als die linkswachsende Flyout-Box von heute Vormittag),
  weil das Referenzbild das so vorgab. Da rechts von Grumpy auch die Sprechblase sitzt, wird sie
  jetzt über eine neue `.suppressed`-Klasse (`opacity:0 !important`) ausgeblendet, solange der
  Baum offen ist (`btnOutfit`-Click-Handler setzt/entfernt die Klasse, `closePanel()` räumt sie
  beim Schließen mit auf) — sonst hätten sich Baum und Blase weiterhin überlagert.
- Mausdurchlässigkeits-Hit-Test (`outfitTree.getBoundingClientRect()`) und alle
  `syncAccessoryButtons()`-Aufrufstellen (Laden, Level-Aufstieg, Debug-Reset/-Toggle) um
  `syncOutfitTree()` ergänzt, damit die Knoten-Icons überall konsistent bleiben.
- **Positions-Nachbesserung**: erster Versatz-Schätzwert saß nicht auf Höhe des Outfit-Buttons.
  Jetzt ohne `-50%`-Selbstzentrierung positioniert (die hätte bei jeder Größenänderung des Baums
  — neue Kategorie, offener/geschlossener Ast — die Ausrichtung verschoben), sondern mit festem
  Versatz von der Ring-Mitte aus, abgeleitet von der tatsächlichen NE-Button-Position
  (`.dir-ne`, +49px/−49px, 16px Radius): Baum setzt bei `translate(75px, -65px)` an, exakt auf
  Höhe der Button-Mitte, 10px rechts von dessen Kante.

## 2026-08-30 (5)

**Drei Bugfixes: hängt in der Luft, Radialmenü beim Werfen, zu kurze Sprechblasen** (`renderer/pet.js`)
- **Bug: bleibt manchmal in der Luft "stehen" und wandert dort herum.** Ursache:
  `temporaryMode()` (genutzt von Füttern/Spielen/Bier-Gag) überschrieb `mode` bedingungslos,
  auch während `mode === 'fly'` noch aktiv die Wurf-Physik simulierte — ein Klick auf
  Füttern/Spielen mitten im Flug fror ihn an der aktuellen Höhe ein, `update()`s `walk`/`idle`-
  Zweige verändern `spriteTop` aber nie, also blieb er dauerhaft auf Kopfhöhe hängen. Zusätzlich
  konnte ein bereits laufendes `temporaryMode`-Timeout nach Ablauf einen zwischenzeitlich neu
  gestarteten Flug wieder überschreiben. Fix: `temporaryMode()` no-opt jetzt, solange
  `mode === 'fly'`, und der Timeout-Callback prüft vor dem Zurücksetzen, ob `mode` überhaupt noch
  der ist, den er selbst gesetzt hat.
- **Radialmenü blieb beim Werfen offen** an der alten Position, während Grumpy wegflog. Neuer
  `closePanel()`-Aufruf im `mouseup`-Handler, sobald ein echter Wurf (kein bloßer Klick)
  registriert wird.
- **Sprechblasen zu kurz für lange Sprüche.** `showBubble(text, duration)` hatte pro Aufrufstelle
  feste 1200–2200ms, unabhängig von der Textlänge — bei den bis zu 81 Zeichen langen
  `GRUMPY_PHRASES` (z.B. per Klick auf Grumpy, dort bisher nur 1500ms) reichte das nicht zum
  Lesen. Der zweite Parameter heißt jetzt `minDuration`: tatsächliche Anzeigedauer ist
  `max(minDuration, 900 + Zeichenzahl * 60)`, gedeckelt bei 6500ms. Kein Aufrufer musste
  angepasst werden, die bestehenden Werte wirken jetzt als Mindestdauer statt fester Dauer.

## 2026-08-30 (4)

**Grundloses Bier-Idle-Event + Litter** (`renderer/pet.js`, `renderer/index.html`)
- Neuer `BEER_CHANCE = 0.15`-Roll bei jedem Random-Sprech-Tick (`scheduleRandomSpeech()`, alle
  ~15–40s): statt eines normalen Spruchs hält Grumpy kurz den `eat`-Frame (Mund offen, wie beim
  Füttern — kein neues Sprite nötig), zeigt ein 🍺-Icon über dem Kopf (`drinkingBeer`-Flag,
  Priorität direkt nach `hearting` in `render()`) und eine "Prost!"-Blase.
- Danach `spawnLitter()`: legt eine 🥫-Dose als eigenes, `position:fixed` positioniertes
  DOM-Element (nicht auf Grumpys Canvas!) an der aktuellen Position ab — bewusst nicht auf dem
  Canvas gezeichnet, weil das mit Grumpy mitwandern würde; ein separates Fixed-Element bleibt
  liegen, wenn er weiterläuft. Deckelt bei `MAX_LITTER = 6`, ältester Eintrag fliegt raus
  (`Array.shift()` + `el.remove()`).
- Bewusst nicht persistiert (kein `localStorage`-Eintrag) — Litter ist rein kosmetisch für diese
  erste Version; "Aufräumen" (Mülleimer/Besen) ist ein eigener, späterer TODO-Punkt, an dem sich
  dann auch die Frage nach Persistenz stellt.
- `debugReset()` räumt Litter mit auf; neuer Debug-Button "Bier" (`data-debug="beer"`) triggert
  die Sequenz sofort über eine gemeinsame `triggerBeer()`-Funktion (Random-Version
  `maybeDrinkBeer()` prüft nur zusätzlich Chance/Mode/Cap, ruft dieselbe Funktion).
- Sound: `sound.playFeed()` wiederverwendet (kein neuer Sound für diesen kleinen Gag).

## 2026-08-30 (3)

**Outfit-Menü: wächst nach links, NES-Optik statt durchsichtiger Box** (`renderer/style.css`)
- **Ursache**: `#outfit-picker` war mit `left:50%` + `transform:translate(-50%+46px, ...)` faktisch
  um seinen Anker zentriert, wuchs also mit mehr Kategorien/Items in beide Richtungen — insbesondere
  nach rechts, wo auch die Sprechblase sitzt (`#bubble`, `left:100%` vom Wrapper). Beide
  überlagerten sich dadurch.
- **Fix**: `transform: translate(calc(-100% + 62px), calc(-50% - 82px))` — die rechte Kante der Box
  bleibt fix nahe am Outfit-Button (NE), die linke Kante wandert mit wachsendem Inhalt weiter nach
  links. Wächst jetzt also strikt nach links, kollidiert nicht mehr mit der Blase rechts.
- **Optik vereinheitlicht**: durchsichtige `rgba(17,20,28,0.6)`-Box mit dünnem hellen Rand ersetzt
  durch dieselbe harte NES-Sprache wie `.mini-btn`/`.radial-btn`/`#bubble` (weißer Hintergrund,
  2px schwarzer Rand, harter Versatz-Schatten `2px 2px 0 #101010`). `.outfit-cat-label` dafür von
  weißer Schrift mit 4-Richtungen-Text-Shadow-Outline (nötig auf durchsichtigem Grund) auf einfache
  dunkle Schrift umgestellt, da sie jetzt auf weißem Grund sitzt.

## 2026-08-30 (2)

**Kronen-Rework: 4-Zeilen-Design mit eigenen Farben** (`renderer/sprites.js`, `renderer/pet.js`)
- Über `tools/costume-editor.html` entworfenes Design übernommen — für die Krone, nicht den Hut
  (der behält vorerst sein bisheriges 2-zeiliges Umriss-Braun-Design). `CROWN_ROWS` hat jetzt
  4 statt 2 Zeilen, Body-Gold (`O`) als Grundform plus drei neue Akzentfarben (`Y` Grün,
  `J` Edelstein-Blau, `R` Koralle) in `COLORS` ergänzt.
- **Bugfix dabei aufgedeckt**: `TOP_PAD = 3` in `pet.js` reservierte nur 3 Zeilen Puffer über dem
  Sprite-Kopf (für Herzen/Icons und Hut/Krone-Overlays). Bei 4 Zeilen wurde dadurch die oberste
  Zeile ins Negative gerechnet und vom Canvas abgeschnitten — derselbe Bug trat vorher schon in
  der Editor-Vorschau auf (dort über `TOP_PAD_ROWS` behoben, siehe unten). `TOP_PAD` auf 4 erhöht;
  Sprite-Mittelpunkt-Berechnung für den Radialmenü-Anker bleibt unberührt, da die laut Kommentar
  in `pet.js` ohnehin unabhängig von `TOP_PAD` ist (`GRID_HEIGHT*SCALE/2`).
- Editor um eine vierte Hut-Vorlage ("D · Zylinder") ergänzt sowie zwei kleinere Fixes: derselbe
  `TOP_PAD`-Clipping-Bug in der Editor-Vorschau (jetzt an `MAX_ROWS` gekoppelt statt fest auf 3),
  und der "Farbe hinzufügen"-Button überschreibt jetzt den Hex-Wert eines bereits belegten Keys
  (inkl. Live-Update aller damit bemalten Pixel) statt nur mit einem Alert abzubrechen.
- **Schwebe-Effekt bei Hut/Krone behoben**: Zeile 0 des Körpers (`'....BBBB....'`) ist bewusst
  schmal, um oben rund auszusehen — ein breites, flaches Kostüm-Teil wie die neue Krone
  (unterste Zeile `'OOOOOOOOOOOO'`, volle Breite) saß bisher exakt eine Reihe darüber und ließ
  links/rechts eine sichtbare Lücke zur eigentlichen (breiteren) Kopfform darunter frei. Die
  unterste Kostüm-Zeile wird jetzt eine Reihe tiefer gezeichnet (`- (ROWS.length - i - 1)` statt
  `- (ROWS.length - i)`), überdeckt also Zeile 0 statt nur darüber zu schweben. Betrifft nur die
  `hat`-Position (Hut/Krone) — Brille/Sonnenbrille/Schal lagen schon immer direkt auf einer
  Körperzeile, nicht darüber. `tools/costume-editor.html` entsprechend nachgezogen, damit die
  Editor-Vorschau weiter zur echten Positionierung passt.
- Nach visueller Kontrolle nochmal 2 Zeilen tiefer nachjustiert (Versatz jetzt `- 3` statt `- 1`
  in der Offset-Formel) — bei der 4-zeiligen Krone liegen die untersten 2 Zeilen dadurch bewusst
  über Körperzeile 1/2, nicht nur Zeile 0.

**Editor umgebaut: ein Raster + freier Name statt fixer Item-Tabs** (`tools/costume-editor.html`)
- Bisher gab's 5 feste Tabs (Hut/Brille/Sonnenbrille/Schal/Krone) mit je eigener Rastergröße und
  fest einprogrammierter Position (hat/eyes/mouth). Ersetzt durch ein einziges Raster: Name frei
  eintippen (wird zum Export-Konstantennamen), Zeilen oben/unten unabhängig voneinander per
  Button hinzufügen/entfernen, Versatz zum Körper als eigener Zahlenwert (mit Kopf/Augen/Mund als
  Schnellwahl-Buttons statt fixer Kategorien).
- `MAX_ROWS` auf 10 erhöht (vorher 4) — Wunsch war ausdrücklich mehr Höhe zum Pixeln.
- **"+ oben"** fügt eine Zeile oben hinzu und verringert den Versatz um 1 gleichzeitig, damit
  bestehende Pixel visuell an derselben Stelle bleiben und nur nach oben gewachsen wird (bzw.
  umgekehrt bei "− oben"). "+ unten"/"− unten" ändern nur die Zeilenzahl, der Versatz bleibt fix.
- Canvas-Padding wird jetzt pro Entwurf dynamisch aus Versatz + Zeilenzahl berechnet (`renderSprite()`
  in `costume-editor.html`), statt eines festen Werts — verhindert das Abschneiden-Problem von
  vorhin grundsätzlich, unabhängig davon, wie hoch/tief ein Entwurf gebaut wird.
- Gespeicherte Entwürfe liegen jetzt unter einem Namen (`localStorage`-Key `designs`, nicht mehr
  pro Item-Tab) — bestehende alte Einträge (`hut`/`brille`/`sonnenbrille`/`schal`/`krone`) werden
  beim ersten Laden einmalig automatisch übernommen, damit nichts verloren geht.
- Die 5 vordefinierten A/B/C/D-Kontrast-Vorlagen aus dem ursprünglichen Mockup sind damit raus —
  das Tool ist jetzt bewusst freies Pixeln statt Vorlagen-Auswahl.

**Kostüm-Teile dürfen jetzt breiter sein als der Körper** (`renderer/sprites.js`, `renderer/pet.js`,
`tools/costume-editor.html`)
- Anlass: Referenzbild einer deutlich detaillierteren Krone (schwarzer Umriss, zweifarbiges Gold,
  Karo-Muster aus Edelsteinen, 5 Zacken) — dafür reichen 12 Spalten (Körperbreite) nicht, sowas
  braucht eher 16+ Spalten und damit einen eigenen horizontalen Versatz zum Zentrieren, analog zum
  vertikalen Versatz von eben.
- `drawPixelRow()` in `sprites.js` bekommt einen neuen `xOffset`-Parameter (Default 0, also
  abwärtskompatibel für alle bestehenden Aufrufe ohne Versatz).
- **Krone neu gepixelt** als erster Schritt Richtung des Referenzbilds: `CROWN_ROWS` jetzt 16 statt
  12 Zeichen breit (7 statt 4 Zeilen hoch) — 3 sichtbare Zacken-Cluster, Karo-Band aus Gold (`O`)
  und neuem Pink-Edelstein (`H`, `#e35c94`), zweifarbiges Gold-Band (`O` oben, `S`-Schatten unten)
  als Basis, durchgehender Rand. Bewusst noch der warme Sprite-Umriss (`B`) statt reinem Schwarz
  aus der Vorlage, für denselben Look wie der Rest des Sprites. Zentriert per neuem
  `CROWN_X_OFFSET = -2`. Die Y/J/R-Akzentfarben aus dem vorigen (zwischenzeitlichen) Krone-Entwurf
  sind raus, da nicht mehr gebraucht.
- **`pet.js`**: `TOP_PAD` 4 → 5 (mehr Kopfraum für die höhere Krone), neuer `SIDE_PAD = 6` —
  Canvas-Breite ist jetzt `(GRID_WIDTH + 2*SIDE_PAD) * SCALE` statt nur `GRID_WIDTH * SCALE`,
  `originX` in `render()` entsprechend auf `SIDE_PAD * SCALE` verschoben und
  `wrapper.style.left` um denselben Betrag kompensiert, damit sich Grumpys tatsächliche
  Bildschirmposition/Physik (`SPRITE_W`, bleibt bewusst nur `GRID_WIDTH * SCALE`) nicht ändert —
  nur die sichtbare Canvas-Fläche links/rechts wächst, damit breitere Kostüme nicht abgeschnitten
  werden. Die radiale Menü-Zentrierung (`#pet-panel { left:50% }`, relativ zur Shrink-to-fit-Breite
  von `#pet-wrapper` = Canvas-Breite) bleibt korrekt zentriert, da `SIDE_PAD` symmetrisch ist.
- **Editor** (`tools/costume-editor.html`): analog zum vertikalen Raster jetzt auch
  "+ links/rechts"/"− links/rechts" für die Breite, plus horizontaler Versatz mit eigenem
  Zahlenfeld + "Mitte"-Schnellwahl. Canvas-Padding in der Vorschau wird jetzt auch horizontal
  dynamisch aus Breite + Versatz berechnet. Export-Text zeigt jetzt beide möglichen
  Positionsformeln (wächst nach unten wie Brille/Schal, oder Basis fix + wächst nach oben wie
  Hut/Krone) und die nötige `_X_OFFSET`-Konstante, wenn Breite/Versatz vom Körper abweichen.
- Aktueller Krone-Stand aus `sprites.js` wird beim ersten Laden automatisch als "krone"-Entwurf
  in den Editor übernommen (nur falls dort noch nichts gespeichert ist), als Ausgangspunkt zum
  Weiterverfeinern Richtung Referenzbild.

## 2026-08-30

**Kostüm-Kontrast-Mockup + lokaler Pixel-Editor** (`tools/costume-editor.html`, `CLAUDE.md`)
- **Ursache**: Hut/Brille/Sonnenbrille/Krone sind in `sprites.js` komplett in `#2b1d0e`
  gezeichnet — derselben Farbe wie Grumpys eigener Umriss. Auf dem dunklen Desktop-Hintergrund,
  auf dem die App läuft, sind sie dadurch kaum sichtbar. Nur der Schal hat mit Rot eine eigene
  Farbe und sticht entsprechend als einziges Teil hervor.
- **Mockup als Artifact**: Vergleichs-Mockup mit 3 Kontrast-Richtungen je Teil (Akzentfarbe /
  + Hellrand-Halo / + mehr Fläche), jeweils in Nahaufnahme und echter Spielgröße (×6) auf
  dunklem Grund gerendert, um die Sichtbarkeit realistisch zu testen statt nur in der Zoom-Ansicht.
  Der alte TODO-Verweis auf `localhost:61443` war eine nicht persistierte Visual-Companion-Session
  und ist ersatzlos weg — für diese Art Vergleichs-Mockup läuft es ab jetzt über Artifacts statt
  über den Browser-Companion-Server (neue Regel in `CLAUDE.md`).
- **`tools/costume-editor.html`**: reines lokales Dev-Tool (kein Server, `file://` reicht), um die
  finalen Pixel-Werte selbst zu setzen — Kostüm-Teil wählen, Vorlage (Ist-Zustand/A/B/C) laden oder
  leer starten, Raster anklicken zum Bemalen (inkl. eigener Hex-Farben), Live-Vorschau am
  Grumpy-Body in Zoom und echter Größe, Export-Feld mit fertigem `sprites.js`-Snippet zum
  Copy-Paste. Arbeitsstand pro Teil in `localStorage`. Bewusst kein automatisches Schreiben in
  `sprites.js` — Übernahme bleibt manuell.
- Anders als der Vergleichs-Mockup ist der Editor ein wiederverwendbares Tool, kein Wegwerf-Artefakt
  — deshalb lokal im Repo statt als gehosteter Artifact-Link.
- `CLAUDE.md` um eine Mockup-Regel ergänzt ("immer als Artifact, nicht über den
  Visual-Companion-Server") — gilt für Vergleichs-/Entscheidungs-Mockups, nicht für Dev-Tools wie
  den Editor.

## 2026-08-29

**Radialmenü-Fixes: Menü ließ sich nicht schließen, Stats nicht ablesbar** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`)
- **Bug: Menü nicht schließbar.** `#pet-panel` hatte beim Umbau auf das Radialmenü eine echte
  Größe (220×240px) UND `pointer-events:auto` bekommen (nötig für den Klickdurchlässigkeits-Fix),
  wodurch die unsichtbare Box über Grumpys Canvas lag und dort *alle* Klicks abfing — inklusive
  Rechtsklicks auf Grumpy selbst, mit denen man das Menü eigentlich wieder schließt. `#pet-panel`
  ist jetzt dauerhaft `pointer-events:none`; nur die tatsächlich sichtbaren Kinder (`.radial-btn`,
  `#outfit-picker`, `#radial-stats`) bekommen ihr eigenes `pointer-events:auto` (das reicht, weil
  `pointer-events` eine vererbte CSS-Eigenschaft ist — Kinder von `#outfit-picker` erben dessen
  `auto` weiter, nicht das `none` von `#pet-panel`).
- **Stats nicht ablesbar.** Die reinen Deckkraft-Punkte aus der ersten Radialmenü-Version waren zu
  unpräzise, um Hunger/Laune/Energie tatsächlich abzulesen. Jeder Punkt ist jetzt ein
  Mini-Füllstandskreis (`conic-gradient`, `setStatDot()` in `pet.js`) — gefüllter Anteil in der
  jeweiligen Statfarbe, Rest neutral-grau, plus weiterhin ein Tooltip mit der exakten Prozentzahl.
  Punktgröße dafür von 7px auf 14px erhöht, sonst wäre der Füllstand nicht erkennbar gewesen.
- **Spielen/Outfit getauscht**: Outfit sitzt jetzt NO (vorher SW), Spielen SW (vorher NO) — damit
  das Outfit-Flyout nach oben/rechts statt nach unten/links aufklappt und seltener am
  Bildschirmrand abgeschnitten wird. `#outfit-picker`s Anker entsprechend gespiegelt.

**Radialmenü umgesetzt: Panel ersetzt durch einen Ring um Grumpy** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`)
- Aus den Mockup-Runden umgesetzt: der vertikale Stack (Stats/Aktionen/Outfit) weicht einem
  Radialmenü, dessen Ring exakt um Grumpys Sprite-Mittelpunkt zentriert ist — nicht mehr
  freischwebend daneben.
- **Zentrierung**: `--sprite-center-y` (CSS Custom Property auf `#pet-panel`) wird von
  `updateRadialAnchor()` gesetzt = `6 * SCALE`px über der Fußlinie — das ist die Sprite-Mitte
  unabhängig von `TOP_PAD`, da GRID_HEIGHT/2 = 6 sich unabhängig vom Herzen-Puffer oben ergibt.
  Wird bei jedem Wachstumsschritt in `setScale()` neu berechnet, damit der Ring beim
  Baby→Kind→Erwachsen-Wachstum mitwandert.
- **4 Buttons auf dem Ring** (Ø140px, Radius 69px): Füttern (NW), Spielen (NE), Streicheln (SO),
  Outfit (SW) — `.radial-btn.dir-*`, per `transform: translate(calc(-50% ± Xpx), calc(-50% ± Ypx))`
  positioniert (die eigentliche Box liegt bei `left:50%;top:50%` auf der Sprite-Mitte, der Offset
  kommt komplett aus dem Transform).
- **Stats als 3-Punkte-Anzeige** statt Balken: `.radial-dot` pro Stat, `updateStatBars()` setzt
  jetzt Deckkraft (35–100 % je nach Wert) und `title`-Tooltip mit Prozentzahl statt Breite — der
  genaue Wert bleibt so abrufbar, ohne dass die kompakte Punkte-Optik verloren geht (bewusste
  Abweichung vom reinen Mockup, das nur dekorative Punkte ohne Werte zeigte).
- **Level-Anzeige** als kurzer "Lvl X"-Chip neben den Punkten (`updateLevelDisplay()` gekürzt von
  "Stats · Lvl X").
- **Outfit-Picker** bleibt strukturell/funktional unverändert (Kategorien, Exklusiv-Auswahl,
  Level-Sperren), nur neu positioniert als Flyout unterhalb des SW-Buttons statt in der
  vertikalen Spalte.
- **Klickdurchlässigkeit**: `#pet-panel` braucht jetzt eine echte Größe (220×240px statt 0×0),
  sonst hätte `getBoundingClientRect()` in der Hit-Test-Kette nichts zum Messen gehabt. Der
  Outfit-Picker kann trotzdem über diese Box hinausragen (variable Kategorien-Anzahl), deshalb
  zusätzlich ein eigener `outfitPicker.getBoundingClientRect()`-Check, analog zum Debug-Panel.
- Alte, jetzt verwaiste Regeln entfernt: `.panel-group`, `#action-buttons`, `#stat-bars`,
  `.stat-row`, `.stat-icon`, `.bar-track`, `.bar-fill*`.

**Outfit-Menü hinter Button + Kategorien mit Exklusiv-Auswahl** (`renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`)
- Kostüm-Buttons sind nicht mehr sofort sichtbar, sondern hinter einem eigenen "Outfit"-Button
  (`#btn-outfit`) versteckt (`#outfit-picker`, standardmäßig `display:none`, `.open` schaltet
  auf `flex`). Schließt sich wieder, wenn das ganze Panel geschlossen wird (`closePanel()`).
- Kostüme sind jetzt in Kategorien gruppiert: **Kopf** (Hut/Krone), **Brille** (Brille/
  Sonnenbrille), **Hals** (Schal) — je eine `.outfit-category`-Zeile mit kleinem Pixel-Label.
- `ACCESSORY_DEFS` bekommt ein `category`-Feld pro Item. Der Klick-Handler zieht beim Anziehen
  eines Items automatisch alles andere derselben Kategorie aus (`Object.keys(ACCESSORY_DEFS)
  .forEach(...)`), sodass pro Kategorie nur 1 Teil gleichzeitig getragen wird; erneuter Klick auf
  das aktive Item zieht es aus, ohne etwas Neues anzuziehen.
- Keine Änderung an der Hit-Test-/Klickdurchlässigkeits-Logik nötig: `#outfit-picker` ist
  weiterhin ein Kind von `#pet-panel`, dessen `getBoundingClientRect()` beim Öffnen automatisch
  mitwächst.

**Freistehendes Debug-Panel statt Tray-Submenü** (`main.js`, `renderer/index.html`,
`renderer/style.css`, `renderer/pet.js`)
- Das bisherige 13-Punkte-Tray-Submenü "Debug" ist raus. Stattdessen togglet eine einzelne
  Tray-Checkbox "Debug-Panel" (`applyDebugPanel()`, `'debug-panel'`-IPC-Event) ein neues,
  fest positioniertes `#debug-panel` (oben rechts, `position:fixed`, unabhängig von der
  Tier-Position) mit allen Debug-Aktionen als echte, dauerhaft sichtbare Buttons.
- Bewusst eigener, klar "technischer" Look (dunkles Panel, Systemschrift) statt des NES-Spiel-
  Stils vom Rest der UI — soll sofort als Dev-Werkzeug erkennbar sein, nicht als Teil des
  eigentlichen Interfaces wirken.
- Da `#debug-panel` außerhalb von `#pet-wrapper` liegt und an einer festen Bildschirmposition
  sitzt (nicht am Tier), musste die Klickdurchlässigkeits-Erkennung erweitert werden: die
  `mousemove`-Hit-Test-Kette prüft jetzt zusätzlich `debugPanel.getBoundingClientRect()`, wenn
  `debugPanelOpen` true ist — sonst hätte man die Buttons zwar gesehen, aber nicht klicken können
  (das Fenster ignoriert Mausklicks standardmäßig überall außerhalb der bekannten Bereiche).
- `ipcRenderer.on('debug', ...)` (ein Event pro Tray-Klick) ist raus, ersetzt durch
  `runDebugAction()`, das direkt von den `.debug-btn`-Click-Handlern im Panel aufgerufen wird —
  kein IPC-Roundtrip mehr pro Aktion nötig, da alles im selben Renderer läuft.
- `debugToggleAccessory()` bypasst absichtlich sowohl die Level-Sperre als auch die neue
  1-Item-pro-Kategorie-Regel, damit sich im Debug-Panel auch UI-technisch unmögliche
  Kombinationen erzwingen lassen.

**UI-Feintuning: Panel-Buttons im NES-Stil vereinheitlicht** (`renderer/style.css`)
- `.mini-btn` (Aktionen + Kostüme) von weicher runder Pille mit Blur-Schatten (`border-radius:50%`,
  `box-shadow: 0 2px 6px rgba(...)`) auf dieselbe Sprache wie `#bubble` umgestellt: harter
  2px-Rand in `#101010`, harter Versatz-Schatten `2px 2px 0 #101010`, leicht abgerundete Ecken
  (`6px`, nicht komplett eckig) statt Kreis.
- Neuer Hover/Active-Zustand: Button "hebt sich" beim Hover (`translate(-1px,-1px)` + größerer
  Schatten `3px 3px`), "drückt sich rein" beim Klick (`translate(0,0)` + kleinerer Schatten
  `1px 1px`) — klassisches Chunky-Button-Feedback, gesperrte Kostüm-Buttons bleiben davon
  ausgenommen (`.locked:hover`/`:active` setzen die Basis-Werte zurück).
- Aktiver Kostüm-Zustand vereinfacht: nur noch goldener Hintergrund (`#ffcb47`, erbt Rand/Schatten
  von `.mini-btn`), der vorherige zusätzliche Ring-Glow (`box-shadow: 0 0 0 2px ...`) raus, da er
  nicht zur harteckigen Optik passte.
- Zweck: Panel und Sprechblase sollen als ein Stil wirken statt zwei unterschiedliche UI-Sprachen
  (weich vs. hart) nebeneinander zu zeigen.

**Zwei weitere Kostüm-Teile: Sonnenbrille + Krone** (`renderer/sprites.js`, `renderer/pet.js`,
`renderer/index.html`, `renderer/style.css`, `main.js`)
- **Sonnenbrille 🕶️** (ab Level 4): `SUNGLASSES_ROW` — ein durchgehendes Visier statt zweier
  Einzelgläser, damit sie sich auch optisch von der normalen Brille abhebt, nicht nur durch die
  (gleiche) Farbe. Überdeckt dieselbe Augen-Zeile.
- **Krone 👑** (ab Level 6): `CROWN_ROWS` — Zacken-Andeutung + goldenes Band, sitzt wie der Hut
  über Zeile 0.
- `drawAccessories()` in `sprites.js` um beide erweitert; da alle vier "oberen" Kostüme (Hut/Krone,
  Brille/Sonnenbrille) sich jeweils dieselbe Zeile teilen, gewinnt bei gleichzeitiger Aktivierung
  einfach das zuletzt gezeichnete (Krone vor Hut, Sonnenbrille vor Brille) — kein Konflikt, nur
  Überdeckung.
- `ACCESSORY_DEFS`/`DEFAULT_ACCESSORIES` um beide ergänzt; da der bestehende Klick-Handler generisch
  über alle `.accessory`-Elemente läuft, brauchte es dafür keine weitere Logik, nur die neuen
  Buttons in `index.html` + Einträge in den beiden Konstanten.
- `#accessory-buttons`/`#action-buttons` bekommen `flex-wrap` + `max-width: 130px`, damit die jetzt
  5 Kostüm-Buttons nicht in einer einzigen, sehr breiten Reihe stehen.
- Debug-Menü um "Sonnenbrille umschalten"/"Krone umschalten" ergänzt (bypassen die Level-Sperre
  absichtlich, zu Testzwecken).

**Hut/Brille-Ausrichtung gefixt + Schal als erstes level-gesperrtes Kostüm** (`renderer/sprites.js`,
`renderer/pet.js`, `renderer/index.html`, `renderer/style.css`)
- **Bugfix**: `HAT_ROWS`/`GLASSES_ROW` waren 13 Zeichen breit, `BODY_ROWS` (das eigentliche Sprite)
  aber nur 12 — ein Vorher-schon-vorhandener Mismatch zwischen `GRID_WIDTH=13` und der tatsächlichen
  Zeilenbreite, den meine Kostüm-Rows übernommen hatten. Auf 12 Zeichen korrigiert und neu zentriert;
  `GRID_WIDTH` selbst bewusst nicht angefasst, da das Physik-Konstanten in `pet.js` berührt hätte,
  die ich ohne Display nicht gegentesten kann — der 1px-Rand dort ist optisch irrelevant.
- **Schal 🧣**: neue `SCARF_ROWS` (Farbe `C`, neu in `COLORS`) über Zeile 7 (Mundbereich) + hängende
  Spitze in Zeile 8. Erstes Kostüm-Teil, das an Level gebunden ist (`ACCESSORY_DEFS.scarf.unlockLevel
  = 3`) — Hut/Brille bleiben ab Level 1 frei.
- **Freischalt-UI**: gesperrte Buttons zeigen `.locked` (ausgegraut, `cursor:not-allowed`); Klick
  zeigt "Erst ab Level X!" statt zu toggeln. `syncAccessoryButtons()` wird jetzt auch von
  `applyLevel()` aufgerufen, damit neu erreichte Level sofort sichtbar entsperren.
- `DEFAULT_ACCESSORIES`-Konstante eingeführt, damit Default-Werte nicht mehr an drei Stellen
  (Initial-State, Lade-Fallback, Debug-Reset) einzeln gepflegt werden müssen.
- Debug-Menü um "Schal umschalten" ergänzt (bypasst die Level-Sperre absichtlich, zu Testzwecken).

**Debug-Menü über Tray** (`main.js`, `renderer/pet.js`)
- Neues Tray-Submenü "Debug" mit direkten Triggern für alle Kernfunktionen, ohne auf Timer/
  Zufall/Uhrzeit warten zu müssen: Füttern, Spielen, Streicheln, Werfen simulieren, Stats auf
  kritisch/voll setzen, Nacht/Tag erzwingen, Wachstum zur nächsten Stufe springen, Level +1,
  Hut/Brille umschalten, Alles zurücksetzen.
- `main.js` sendet Aktionen per neuem `'debug'`-IPC-Event (`sendDebug()`) an den Renderer, der sie
  in einem einzigen `ipcRenderer.on('debug', ...)`-Dispatcher entgegennimmt.
- **Nacht/Tag erzwingen** führt einen `debugNightOverride`-Schalter ein (`null` = echte Uhrzeit,
  `true`/`false` = erzwungen); `isNightTime()` prüft ihn zuerst. Bleibt bis zum nächsten Neustart
  aktiv, kein Persistenz-/Auto-Revert-Mechanismus nötig für ein reines Debug-Werkzeug.
- **Wachstum: nächste Stufe** springt zyklisch durch `GROWTH_STAGES`; da Level denselben
  `careMinutes`-Zähler nutzt, setzt ein Sprung zurück auf Baby (`careMinutes = 0`) auch das Level
  zurück auf 1 — im Debug-Kontext ein gewollter Seiteneffekt (voller Reset dieses Zweigs), kein Bug.

**Level-Progress-System** (`renderer/index.html`, `renderer/pet.js`)
- Nutzt denselben `stats.careMinutes`-Zähler wie das Wachstum, statt eine zweite parallele
  Fortschrittsgröße einzuführen — läuft aber über die Wachstumsstufen hinaus weiter: "Erwachsen"
  bei 20 careMinutes ist nicht das Ende, Level klettert danach unbegrenzt weiter.
  `LEVEL_STEP = 5` → alle 5 careMinutes ein Level, Start bei Level 1 (`levelFor()`).
- Anzeige ersetzt das bisher statische "Stats"-Gruppenlabel im Panel durch "Stats · Lvl X"
  (`updateLevelDisplay()`, `#stats-label` in `index.html`).
- Bei Aufstieg: Sprechblase + Sound (`applyLevel()`, analog zu `applyGrowth()`); beim Laden eines
  gespeicherten Standes ohne erneute Meldung übernommen.
- Gedacht als Basis für künftige Kostüm-Freischaltungen (Schal, Krone, ...) — die Freischalt-Logik
  selbst kommt erst, wenn weitere Kostüm-Teile gebaut werden; aktuell bleiben Hut/Brille weiterhin
  frei verfügbar.
- `docs/STATS.md` um einen Abschnitt "Level" ergänzt.

**Feintuning-Runde 2: Minispiel raus, Panel-Redesign, Kostüme (Hut/Brille)**
- **Minispiel entfernt** (`renderer/pet.js`): kam beim Feedback nicht gut an ("macht generell
  keinen Spaß"). `startPlayMinigame()`/`endMinigame()` raus, `play()` wieder als direkte Belohnung
  (Laune +25, Energie −15, wie vor der Minispiel-Einführung). `renderer/index.html`/`style.css`
  entsprechend bereinigt (`#minigame-row`, `.slot`, `.mg-hidden` entfernt).
- **Panel neu gruppiert** (`renderer/index.html`, `renderer/style.css`): drei benannte Abschnitte
  (`.panel-group` mit `.panel-label`) — Stats / Aktionen / Outfit — statt einer undifferenzierten
  Stapelung von Reihen. Labels sind winzige `Press Start 2P`-Beschriftungen mit einer
  4-Richtungen-`text-shadow` als Fake-Outline (kein Hintergrund-Kasten nötig, bleibt lesbar über
  jedem Desktop-Hintergrund).
- **Kostüme: Hut 🎩 und Brille 👓** (`renderer/sprites.js`, `renderer/pet.js`, `renderer/index.html`,
  `renderer/style.css`): neue Outfit-Gruppe im Panel, Klick schaltet je ein Accessoire an/aus
  (`.mini-btn.accessory.active`, goldener Hintergrund als visuelles Feedback). Werden tatsächlich
  auf den Sprite gezeichnet — `sprites.js` bekommt `HAT_ROWS`/`GLASSES_ROW` (eigene kleine
  Pixel-Zeilen, gleiche Palette wie der Rest) plus `drawAccessories()`, aufgerufen in `render()`
  nach `drawFrame()`. Zustand liegt in `stats.accessories` (`{ hat, glasses }`), läuft also über
  die bestehende `saveStats()`/`loadPersistedStats()`-Persistenz mit, kein neuer Mechanismus nötig.
  Panel bleibt beim Toggle offen (im Gegensatz zu Füttern/Spielen/Streicheln), damit man mehrere
  Teile nacheinander an-/ausziehen kann.
- `docs/STATS.md` an die neue "Spielen"-Wirkung angepasst (kein Treffer/Verpasst mehr).

**Feintuning-Runde 1: Tray-Icon, Bar-Labels, Klick-Sprüche, Stats-Doku**
- **Tray-Icon-Fix** (`pngIcon.js`, `main.js`): neues `scalePixels(pixels, factor)` verdoppelt jedes
  Pixel zu einem 2x2-Block (Nearest-Neighbour); Tray-Icon wird jetzt bei 32x32 statt 16x16 erzeugt,
  damit Windows es bei UI-Skalierung > 100 % nicht selbst verschwommen/verzerrt hochrechnen muss.
- **Stat-Balken beschriftet** (`renderer/index.html`, `renderer/style.css`): jede Zeile im Panel hat
  jetzt ein Icon davor (🍖 Hunger, ❤️ Laune, ⚡ Energie) plus `title`-Tooltip, statt drei
  ununterscheidbarer Balken.
- **Klick auf Grumpy droppt einen Spruch** (`renderer/pet.js`): der kurze Klick-Bump zeigt jetzt
  `pickPhrase()` (inkl. Hungry/Sad/Grumpy-Logik) statt immer denselben festen Text "Hey! 👋".
- **Stats-Dokumentation** (`docs/STATS.md`, neu): Verfallsraten, Aktionswirkung auf Hunger/Laune/
  Energie, Trigger für den kranken Zustand, Wachstumsmechanik, Persistenz — aus dem aktuellen Code
  abgeleitet und verlinkt aus `CLAUDE.md`. Nebenbei den veralteten Hinweis in `CLAUDE.md` korrigiert,
  der noch "Steuerung über das Tray-Menü" behauptete (das ist seit der Tray-Aufräumung falsch).
- Noch offen aus der Feintuning-Liste: UI-Überarbeitung (Richtung unklar), Minispiel-Kritik (was
  genau stört?), Kostümierbarkeit (Hut/Brille/etc.) und "Level progress" — dazu erst Rückfragen an
  den Nutzer, bevor gebaut wird, da hier zu viel Interpretationsspielraum bestünde.

**Wheee-Sound umschaltbar: MP3 vs. Synthese** (`main.js`, `renderer/sound.js`)
- Neues Tray-Submenü "Wheee-Sound" mit 2 Radio-Optionen: "Aufnahme (MP3)" (Default) / "Synthese
  (Sweep)". Persistiert (`wheeSource` in `grumpy-settings.json`), live über `'wheee-source'`-Event,
  gleiches Muster wie Lautstärke/Multi-Monitor (`applyWheeSource()`, `get-wheee-source`).
- `renderer/sound.js`: alte, durch die MP3 ersetzte Sweep-Implementierung als `playWheeSynth()`
  wieder eingebaut; `playWheeMp3()` ist die bisherige Fade-out-Variante. `playWhee()` verzweigt nur
  noch je nach `WHEE_SOURCE`. Beide teilen sich `WHEE_VOLUME` — beim Sweep skaliert der Peak-Gain
  proportional dazu (`WHEE_VOLUME * 0.1`, abgeleitet vom ursprünglichen Verhältnis 0,06/0,6), inkl.
  Schutz gegen `exponentialRampToValueAtTime` bei Lautstärke "Aus" (Ramp-Ziel darf nicht 0 sein).

**Wheee-Lautstärke leiser + einstellbar über Tray** (`main.js`, `renderer/sound.js`)
- Default deutlich von `0.6` auf `0.3` gesenkt (`DEFAULT_WHEE_VOLUME`).
- Neues Tray-Submenü "Wheee-Lautstärke" mit 4 Radio-Optionen (Aus/Leise/Mittel/Laut =
  0/0,15/0,3/0,5), persistiert in `grumpy-settings.json`, live über ein `'wheee-volume'`-Event an
  den Renderer geschickt (`applyWheeVolume()`), ganz analog zum Multi-Monitor-Toggle.
- Dabei einen latenten Bug behoben, den das Multi-Monitor-Feature gelegt hätte: `saveSettings()`
  überschrieb bisher die komplette Settings-Datei statt nur das eine geänderte Feld — mit einer
  zweiten Einstellung (`wheeVolume`) hätte das Umschalten der einen die andere stillschweigend
  gelöscht. Neues `updateSettings(partial)` merged jetzt mit dem bestehenden Stand.
- `renderer/sound.js` holt den aktuellen Wert per `ipcRenderer.invoke('get-wheee-volume')` beim
  Start und hört danach auf `'wheee-volume'` für Live-Änderungen; `WHEE_VOLUME` ist dafür jetzt
  `let` statt `const`.

**Echter "Wheee"-Sound statt Synthese** (`renderer/sound.js`, `renderer/sounds/wheee.mp3`)
- Nutzerbereitgestellte MP3 ersetzt den bisherigen Web-Audio-Pitch-Sweep in `playWhee()`.
- `new Audio('sounds/wheee.mp3')`, per `currentTime = 0` vor jedem `.play()` retriggerbar für
  schnell aufeinanderfolgende Würfe; `.play()`-Fehler (fehlende Datei, Autoplay-Policy) werden
  stillschweigend geschluckt, damit ein Wurf deswegen nie crasht.
- **Fade-out ergänzt**: die MP3 endete abrupt, daher läuft sie jetzt über einen
  `MediaElementAudioSourceNode` → `GainNode` (statt direkt über `.volume`), der die letzten
  `WHEE_FADE = 0.35s` linear auf 0 ausblendet (`connectWheee()`, einmalig verbunden, da ein
  `<audio>`-Element nur einmal an einen Web-Audio-Graphen gehängt werden kann). Dauer kommt aus
  `loadedmetadata`, mit 1,2s-Fallback, falls die Metadaten beim ersten Wurf noch nicht geladen sind.

**Multi-Monitor-Unterstützung, aktivierbar über Tray** (`main.js`, `renderer/pet.js`)
- Neue Checkbox "Mehrere Bildschirme" im Tray-Menü (aus, per Default, wie bisher), persistiert in
  `userData/grumpy-settings.json` (analog zu den Stats), überlebt also einen Neustart.
- **Aus** (Standard): Fenster/Physik-Bounds wie bisher exakt auf `screen.getPrimaryDisplay()`.
- **An**: `getVirtualBounds()` in `main.js` bildet die Bounding-Box über alle `screen.getAllDisplays()`
  (inkl. negativer Koordinaten für Monitore links/oberhalb des Hauptbildschirms), das Overlay-Fenster
  wird per `win.setBounds()` darauf vergrößert, Grumpy kann also über alle Bildschirme laufen/fliegen.
- Bewusste Vereinfachung: Im Multi-Monitor-Modus wird die Taskleisten-Aussparung nicht mitgerechnet
  (rohe Bounding-Box statt `workArea`) — die Taskleisten-Position ist über mehrere, ggf.
  unterschiedlich hohe Displays hinweg nicht zuverlässig bestimmbar. Grumpy kann dort also theoretisch
  ein paar Pixel hinter der Taskleiste verschwinden; im Single-Monitor-Modus (Standard) ändert sich
  daran nichts, das bleibt exakt wie vorher taskleisten-bewusst über `workArea`.
- **Renderer-Seite**: `pet.js` bezieht `screenW`/`screenH`/`floorTop` jetzt über
  `ipcRenderer.invoke('get-screen-bounds')` beim Start und live über ein `'screen-bounds'`-Event bei
  jedem Tray-Toggle (`applyScreenBounds()`), statt sich (wie vorher) auf `window.screen.availWidth/
  availHeight` zu verlassen — das würde bei einem über mehrere Monitore gespannten Fenster ohnehin nur
  einen der Bildschirme widerspiegeln, nicht die volle Fläche.
- Nebenbei einen Bug vermieden, der durchs Wachstums-Feature entstanden wäre: `setScale()` (Baby →
  Kind → Erwachsen) griff bisher direkt auf `window.screen.availHeight` zu und hätte bei aktiviertem
  Multi-Monitor-Modus die erweiterten Bounds bei jedem Wachstumsschritt wieder auf Single-Monitor
  zurückgesetzt. Nutzt jetzt den gemeinsamen `screenH`-State.

**Mini-Spiel statt Instant-Reward bei "Spielen"** (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
- Neue `#minigame-row` (3 Slots, gleiche Optik/Größe wie `#action-buttons`) ersetzt temporär die
  Aktions-Buttons im Panel, wenn "Spielen" geklickt wird: der Ball 🎾 erscheint zufällig in einem
  der drei Slots, 1,2s Zeit zum Klicken.
- Treffer: volle Belohnung (Mood +25, Energy −10) + Jubel-Sound + "Volltreffer!"-Blase. Verfehlt/
  Timeout: kleinere Belohnung (Mood +8, Energy −15) + "Verpasst..."-Blase.
- Bewusst innerhalb von `#pet-panel` gebaut statt an einer neuen Bildschirmposition: das Panel ist
  bei geöffnetem Rechtsklick-Menü bereits Teil der Klickdurchlässigkeits-Hit-Test-Fläche
  (`mousemove`-Handler), ein neuer Spielbereich hätte diese Fläche sonst extra erweitern müssen.
- Alte `play()`-Funktion entfernt, Logik lebt jetzt in `startPlayMinigame()`/`endMinigame(hit)`.

**Wachstum/Alter** (`renderer/pet.js`)
- Neuer `stats.careMinutes`: zählt nur Minuten, in denen der Stat-Durchschnitt
  (Hunger+Laune+Energie)/3 ≥ 50 war ("gute Pflege"), +0,1/6s-Tick. Wird mitpersistiert.
- Drei Wachstumsstufen (`GROWTH_STAGES`): Baby (Start, `SCALE=4`) → Kind (ab 8 care-Minuten,
  `SCALE=5`) → Erwachsen (ab 20 care-Minuten, `SCALE=6`, bisherige Standardgröße). Bewusst keine
  neue Pixel-Art pro Stufe — "wachsen" heißt hier reine Canvas-/Hitbox-Skalierung der bestehenden
  Sprites, deutlich risikoärmer als drei neue Frame-Sets von Hand zu zeichnen.
- `SCALE`/`SPRITE_W`/`SPRITE_H`/`floorTop` sind jetzt `let` statt `const`; `setScale()` skaliert
  Canvas, Bodenlinie und Bildschirm-Clamping konsistent um, snappt die Füße auf die neue
  Bodenlinie (außer mitten im `fly`-Wurf, da läuft die Physik einfach weiter).
- Beim Erreichen einer neuen Stufe: Sprechblase "Ich bin jetzt Kind/Erwachsen! 🌱" + Sound.
  Beim Wiederherstellen eines gespeicherten Standes (`loadPersistedStats`) wird die Stufe
  stillschweigend übernommen (`applyGrowth(false)`), ohne die Meldung erneut zu zeigen.
- Tempo ist bewusst schnell (Minuten statt Tage) — passend zum bereits sehr flotten
  Verfalls-Takt der App (Hunger sinkt alle 6s), damit Wachstum in einer Sitzung erlebbar bleibt.

**Tray aufgeräumt + Grumpy motzt grundlos**

- **Tray nur noch für Einstellungen** (`main.js`): Füttern/Spielen/Streicheln-Einträge entfernt —
  das läuft jetzt ausschließlich über das Rechtsklick-Panel am Tier. Tray-Klick togglet jetzt
  Sichtbarkeit (`toggleVisibility()`) statt eine Aktion auszulösen, gleiche Funktion wie der
  "Verstecken/Anzeigen"-Menüpunkt. Übrig im Menü: Verstecken/Anzeigen, Autostart, Beenden.
- Toter Code entfernt (`renderer/pet.js`): `ipcRenderer.on('action', ...)` hatte nach der
  Tray-Aufräumung keinen Sender mehr.
- **Grundlose Sprüche** (`renderer/pet.js`): Neue `GRUMPY_PHRASES` (Name ist Programm) — mit 25%
  Wahrscheinlichkeit (`GRUMPY_CHANCE`) droppt Grumpy beim zufälligen Idle-Spruch einen Seitenhieb
  statt der normalen `IDLE_PHRASES`, unabhängig vom Stat-Zustand (nur wenn er nicht gerade hungrig
  oder traurig ist — die Prioritäten bleiben wie vorher).

**Sprechblase im NES-Pixel-Stil, rechts vom Tier** (`renderer/index.html`, `renderer/style.css`)
- Nach zwei Mockup-Runden (3 Grundstile, dann 3 Rundungs-Abstufungen von Variante A) Entscheidung:
  Original-Variante A bleibt unverändert — weiße Box, 3px schwarzer Rand, harter 4px-Versatz-Schatten,
  scharfe Sprechblasen-Spitze, `Press Start 2P` in Großbuchstaben.
- Einzige Änderung zur alten Blase: Position wechselt von zentriert-oben (`bottom:100%; left:50%`)
  zu rechts neben dem Tier (`left:100%`, Spitze zeigt nach links zum Kopf).
- `Press Start 2P` wird jetzt über Google Fonts geladen (`renderer/index.html`); ohne Internet
  fällt die Schrift auf `Segoe UI`/sans-serif zurück.

**"Wheee!"-Sound beim Werfen** (`renderer/sound.js`, `renderer/pet.js`)
- Neuer `playWhee()`: gleitender Sinus-Pitch (rauf, kurz gehalten, wieder leicht runter),
  klingt wie ein klassisches Cartoon-"Wheee!".
- Wird zusammen mit der bestehenden "Wheee! 🌀"-Sprechblase ausgelöst, also bei kräftigen
  Würfen (`speed > 300`), nicht bei jedem kleinen Antippen.

**Autostart-Option + synthetisierte Soundeffekte**

- **Autostart** (`main.js`): Neuer Checkbox-Eintrag "Autostart mit Windows" im Tray-Menü, togglet
  `app.setLoginItemSettings({ openAtLogin })`. Funktioniert zuverlässig erst in einer gepackten
  `.exe` — im Dev-Modus (`electron .`) zeigt der Windows-Login-Eintrag auf die Electron-Binary,
  nicht auf diese App (es gibt noch kein Packaging-Setup, siehe TODO).
- **Soundeffekte** (`renderer/sound.js`, `renderer/pet.js`): Kurze Blip-Töne für Füttern, Spielen,
  Streicheln sowie beim Abprallen im Wurf-Modus (`fly`), erzeugt per Web-Audio-`OscillatorNode` —
  keine Audiodateien nötig, passend zum bestehenden Muster (Sprites/Tray-Icon sind ebenfalls
  Code-generiert). Hinweis: Chromium erlaubt Audio erst nach einer echten Nutzer-Geste im
  Fenster; vor dem ersten Klick aufs Tier bleiben auch Tray-ausgelöste Aktionen stumm.

**Vier neue Features: Persistenz, Kranksein, Schlafmodus, Tray-Warnung**

- **Persistenz** (`main.js`, `renderer/pet.js`): Stats werden in `userData/grumpy-stats.json`
  gespeichert (nach jeder Aktion + alle 6s beim Stat-Verfall) und beim Start via
  `ipcMain.handle('load-stats')` / `ipcRenderer.invoke` wieder geladen. Für die Zeit, in der die
  App geschlossen war, wird der Verfall nachgeholt (Hunger/Laune sinken, Energie regeneriert,
  approximiert über die gespeicherte Verfallsrate).
- **Kranker/trauriger Zustand** (`renderer/sprites.js`, `renderer/pet.js`): Bei Hunger oder Laune
  unter 15 zeigt das Sprite ein trauriges Gesicht (`FRAMES.sick`, keine Wangenröte, halb
  geschlossene Augen) plus ein Schweißtropfen-Icon über dem Kopf. `drawHearts` wurde zu einem
  generischen `drawIcon(ctx, ..., symbol, xFrac)` verallgemeinert, da jetzt drei verschiedene
  Icons (Herz/Tropfen/💤) über dem Kopf erscheinen können.
- **Tag/Nacht-Schlafmodus** (`renderer/sprites.js`, `renderer/pet.js`): Zwischen 23 und 7 Uhr
  wechselt das Tier automatisch in `mode = 'sleep'` (geschlossene Augen, 💤-Icon, kein
  Herumwandern). Ein `setInterval`-Check alle 15s sowie die Rückkehr aus `temporaryMode` (nach
  Füttern/Spielen) respektieren die Nachtzeit.
- **Tray-Icon-Warnung** (`main.js`): Renderer meldet Statuswechsel via `ipcRenderer.send('stat-status', sick)`
  (nur bei Änderung, kein Spam); der Tray zeigt dann ein rotes Badge unten rechts im Icon plus
  angepassten Tooltip-Text.
- Nebenbei behoben: `mousedown` auf dem Canvas berücksichtigt jetzt nur Linksklick (war schon für
  das Rechtsklick-Panel nötig, wirkt sich aber auch hier positiv aus).

**Rechtsklick-Panel ersetzt Hover-Anzeige** (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
- Stat-Balken zeigen sich nicht mehr bei Hover, sondern nur in einem Panel (`#pet-panel`),
  das per Rechtsklick (`contextmenu`) auf das Tier auf-/zugeklappt wird.
- Im selben Panel jetzt auch die drei Aktions-Buttons (🍖 Füttern, 🎮 Spielen, ❤️ Streicheln)
  direkt am Tier, statt nur über das Tray-Menü. Klick auf einen Button führt die Aktion aus
  und schließt danach das Panel (wie ein normales Kontextmenü).
- Die Klickdurchlässigkeits-Erkennung (`set-ignore-mouse-events`) berücksichtigt jetzt auch
  die Panel-Fläche, solange das Panel offen ist, damit die Buttons klickbar sind.
- `mousedown` auf dem Canvas reagiert jetzt nur noch auf die linke Maustaste (`e.button === 0`),
  damit ein Rechtsklick nicht gleichzeitig einen Drag auslöst.
- Tray-Menü bleibt zusätzlich bestehen (keine Regression).

**Umbenennung: Tama → Grumpy**
- Name des Haustiers/der App geändert in `package.json` (`name`), `renderer/index.html`
  (`<title>`), `main.js` (Tray-Tooltip) sowie in dieser Doku.
- `renderer/sprites.js`-Kommentar und die generische Bezeichnung „Tamagotchi" (Genre, kein
  Eigenname) blieben unverändert.

**Zentrale Doku-Struktur eingeführt**
- `CLAUDE.md` (Root) + `docs/TODO.md` + `docs/CHANGELOG.md` angelegt.
- Warum: zentraler Ort für Backlog und Umsetzungs-Historie, damit künftige Änderungen
  nachvollziehbar dokumentiert werden.

**Stat-Balken Variante A umgesetzt** (`renderer/index.html`, `renderer/style.css`, `renderer/pet.js`)
- Drei Balken für Hunger (grün), Laune (orange), Energie (rot) unter/über dem Tier.
- Nur sichtbar, wenn die Maus über dem Tier ist (`#stat-bars.visible`), gekoppelt an die
  bereits vorhandene Hover-Erkennung (`mousemove`-Handler, der auch `set-ignore-mouse-events`
  steuert).
- Werte werden bei `feed()`, `play()`, `petAction()` sowie beim periodischen Stat-Verfall
  aktualisiert (`updateStatBars()`).
- Entscheidung basiert auf zuvor abgestimmtem Artifact mit zwei Varianten (A: nur bei Hover,
  B: dauerhaft sichtbar) — A wurde gewählt, da die UI beim normalen Arbeiten ruhig bleiben soll.

**Wurf-Physik überarbeitet** (`renderer/pet.js`, bereits vor dieser Session in Arbeit)
- `fall`-Modus zu `fly`-Modus erweitert: horizontale Geschwindigkeit beim Loslassen wird aus
  den letzten Drag-Bewegungen berechnet (exponentiell geglättet), gedeckelt auf `MAX_THROW_SPEED`.
- Wand-Bounce (`WALL_BOUNCE`), Boden-Bounce (`FLOOR_BOUNCE`) mit Reibung, Landung erst unterhalb
  `LANDING_SPEED`.

## Vor dieser Session

**Initial-Commit: Desktop-Tamagotchi Electron-App** (`4183371`)
- Transparentes, klickdurchlässiges Overlay-Fenster (Electron), Tray-Menü (Füttern/Spielen/
  Streicheln), Pixel-Sprite-Animation, Drag-Verhalten, Sprechblasen, Stats (hunger/mood/energy)
  mit Zeitverfall.
