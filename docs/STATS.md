# Stats & Mechanik

Erklärt, was Hunger/Laune/Energie/Sauberkeit bedeuten, wie sie sich verändern und was sie
auslösen. Werte sind Prozent, 0–100, aus `renderer/pet.js`.

## Die vier Stats

| Stat | Symbol | Start | Bedeutet |
|---|---|---|---|
| Hunger | 🍖 | 80 | wie satt Grumpy ist |
| Laune | ❤️ | 80 | wie gut gelaunt Grumpy ist |
| Energie | ⚡ | 80 | wie ausgeruht Grumpy ist |
| Sauberkeit | 🧼 | 80 | wie sauber Grumpy ist |

## Verfall (alle 6 Sekunden, `setInterval` in `pet.js`)

- **Hunger**: −1
- **Laune**: −2, wenn Hunger < 20, sonst −1 (Hunger drückt also zusätzlich auf die Laune)
- **Energie**: +1 im Ruhezustand (regeneriert von selbst), −1 während Grumpy herumläuft (`mode === 'walk'`)
- **Sauberkeit**: −1, zusätzlich −0,3 pro herumliegender Dose (`litterCans.length`) — mehr Unordnung
  lässt Grumpy schneller einschmutzen

Das Tempo ist bewusst schnell gewählt (Minuten statt Stunden/Tage) — passt zum restlichen App-Rhythmus
(z. B. Wachstum, siehe unten) und macht Pflege in einer normalen Nutzungssitzung spürbar, nicht nur
über Tage hinweg.

## Aktionen und ihre Wirkung

| Aktion | Hunger | Laune | Energie | Sauberkeit | Sonstiges |
|---|---|---|---|---|---|
| Füttern (🍖) | +30 | – | – | – | `mode = 'eat'` für 1,8s |
| Streicheln (❤️) | – | bis zu +16 | – | – | kein Klick mehr — echtes Drüberstreichen, s. eigener Abschnitt unten |
| Spielen (🎮) | – | +25 | −15 | – | Herzen, `mode = 'held'` für 1,2s |
| Waschen (🧼) | – | – | – | +30 | `mode = 'held'` für 1,2s |
| Dose aufräumen (draufklicken) | – | – | – | +5 | Dose verschwindet, nur liegende (nicht fliegende) Dosen |
| Kurzer Klick auf Grumpy | – | +5 | – | – | zeigt einen Spruch (`pickPhrase()`) |
| Werfen (kräftig, `speed > 300`) | – | – | – | – | nur Sound/Sprechblase, keine Stat-Wirkung |

Alle Werte sind auf 0–100 geclamped (`clamp()`), können also nicht über-/unterlaufen.

## Streicheln: Drüberstreichen statt Klick

Klick auf "Streicheln" gibt keine Instant-Belohnung mehr, sondern versetzt Grumpy in einen
Petting-Mode (`startPetting()`): weißer Hand-Cursor über dem Canvas (eigene `.petting`-Klasse in
`style.css`, einfaches Inline-SVG statt Emoji — Emoji-Zeichen lassen sich nicht per CSS
einfärben, bewusst anders als der grab/grabbing-Cursor fürs Werfen). Erst tatsächliches
Ziehen der Maus über ihn zählt — je `STROKE_UNIT_PX = 18` px zurückgelegter Mausbewegung eine
"Streichel-Einheit" (`applyPetStroke()`), bis zu `MAX_PET_STROKES = 3` × `PET_STROKE_MOOD = 5`
= 15 Laune gesamt (genau die alte feste Belohnung, nur jetzt auf 3 Einheiten verteilt). Session endet bei Loslassen
der Maus oder nach 10s Inaktivität ohne Streicheln (Sicherheitsnetz gegen hängenbleibenden
Petting-Mode). Bewusst getrennt vom Wurf-Drag-System (`dragging`/`dragStart` usw.) — beide nutzen
mousedown/mousemove/mouseup auf demselben Canvas, `pettingMode`/`stroking` verzweigen VOR der
jeweils anderen Logik.

"Spielen" bleibt bewusst die alte Instant-Klick-Aktion — nur Streicheln wurde umgebaut, wie
angefragt (Spiel-Kombos waren zwar im ursprünglichen TODO-Punkt mit genannt, aber nicht Teil der
konkretisierten Anforderung).

## Kranker Zustand

`isSick()`: **Hunger < 15 ODER Laune < 15 ODER Sauberkeit < 15 ODER `stats.isIll`**. Energie
spielt dabei keine Rolle. Die ersten drei heilen von selbst, sobald der jeweilige Stat wieder
steigt — `isIll` (echte Krankheit, s. eigener Abschnitt unten) dagegen nicht, die braucht Medizin.

Auswirkungen, solange krank:
- Sprite zeigt `FRAMES.sick` (keine Wangenröte) statt Idle/Walk — überschreibt beide, siehe
  `framesForMode()`. Augen bleiben dabei bewusst offen (nicht mehr über `sad` geschlossen wie
  früher) — sonst wäre das Gesicht immer ausdruckslos, sobald irgendein Stat kritisch ist, und
  man hätte keine Info mehr außer dem Icon.
- **Eigenes Icon je Ursache statt eines einzigen generischen** (war zu groß und ließ nicht
  erkennen, was konkret fehlt): Hunger < 15 → Knochen-Icon, sonst Laune < 15 → Herz-Icon (gedeckte
  Farbe, nicht das vivide Pink der Streichel-Herzen), sonst Sauberkeit < 15 oder `isIll` →
  Tropfen-Icon (jetzt kleiner, `iconScale = 0.4 * scale` statt `0.6`). Dieselbe Priorität wie
  `pickPhrase()` (Hunger vor Laune). Sauberkeit/Krankheit teilen sich weiterhin den Tropfen, dafür
  gab es keine eigene Icon-Idee.
- Tray-Icon zeigt ein rotes Warn-Badge, Tooltip wechselt zu "Grumpy — braucht Aufmerksamkeit!"
  (`reportStatStatus()` → `stat-status`-IPC → `setTrayWarn()` in `main.js`).
- Sprüche wechseln: Hunger < 25 → `HUNGRY_PHRASES`, sonst Laune < 25 → `SAD_PHRASES` (Priorität in
  dieser Reihenfolge, siehe `pickPhrase()`). Die Schwelle für die Sprüche (< 25) liegt bewusst etwas
  über der für den kranken Sprite (< 15) — Grumpy jammert also schon etwas früher, bevor er sichtbar
  "krank" aussieht.

## Wachstum

Eigener Zähler `stats.careMinutes`, unabhängig von den drei Haupt-Stats, aber von ihnen abhängig:

- Zählt nur hoch, wenn der Durchschnitt aus Hunger/Laune/Energie ≥ 50 ist ("gute Pflege") — dann
  +0,1 pro 6s-Tick (= 1 careMinute pro Minute guter Pflege Echtzeit).
- Stufen (`GROWTH_STAGES`): **Baby** (0 careMinutes, Sprite-Skalierung ×4) → **Kind** (ab 8, ×5) →
  **Erwachsen** (ab 20, ×6, bisherige Standardgröße).
- Kein neues Pixel-Art pro Stufe — "wachsen" ist reine Canvas-Skalierung.
- Bei Stufenwechsel: Sprechblase + Sound. Beim Laden eines gespeicherten Standes wird die Stufe
  ohne erneute Meldung übernommen.

## Level

Nutzt denselben `stats.careMinutes`-Zähler wie das Wachstum, läuft aber über die Wachstumsstufen
hinaus weiter — bei "Erwachsen" (20 careMinutes) hört das Zählen nicht auf.

- `LEVEL_STEP = 5`: alle 5 careMinutes ein Level, Start bei Level 1
  (`levelFor = floor(careMinutes / 5) + 1`).
- Angezeigt als "Lvl X"-Chip direkt neben den drei Stat-Punkten im Radialmenü, aktualisiert von
  `updateLevelDisplay()`.
- Bei Level-Aufstieg: Sprechblase + Sound, analog zum Wachstum. Beim Laden eines gespeicherten
  Standes ohne erneute Meldung übernommen (`applyLevel(false)`).
- Kostüm-Freischaltungen (`ACCESSORY_DEFS`): Hut/Brille ab Level 1 (immer frei), Schal 🧣 ab
  Level 3, Sonnenbrille 🕶️ ab Level 4, Krone 👑 ab Level 6. Gesperrte Kostüm-Buttons sind
  ausgegraut; ein Klick zeigt "Erst ab Level X!" statt den Zustand zu ändern.
- Kostüme sind in Kategorien gruppiert — **Kopf** (Hut/Krone), **Brille** (Brille/Sonnenbrille),
  **Hals** (Schal) — pro Kategorie ist immer nur 1 Item gleichzeitig ausgerüstet. Klick auf ein
  Item zieht automatisch alles andere derselben Kategorie aus; erneuter Klick auf das aktive
  Item zieht es aus, ohne etwas anderes anzuziehen. Der Outfit-Bereich im Panel ist außerdem
  standardmäßig eingeklappt und öffnet sich erst über einen eigenen Button.

## UI: Radialmenü statt vertikalem Panel

Rechtsklick auf Grumpy öffnet keinen vertikalen Stack mehr, sondern ein Radialmenü, dessen Ring
exakt um Grumpys Sprite-Mittelpunkt zentriert ist (`--sprite-center-y`, neu berechnet bei jedem
Wachstumsschritt in `setScale()`/`updateRadialAnchor()`):

- Sechs Buttons im gleichen 60°-Winkelabstand auf dem Ring (Ø140px, Radius 69px), erster Button
  auf 12 Uhr, dann im Uhrzeigersinn: Füttern (12), Outfit (2), Streicheln (4), Waschen (6),
  Spielen (8), Medizin (10). Medizin behält ihren festen 10-Uhr-Platz auch wenn sie gerade
  unsichtbar ist (nur sichtbar solange `stats.isIll`) — die übrigen fünf rutschen also nicht
  nach, wenn sie erscheint/verschwindet.
- Die vier Stats werden nicht als Balken mit Prozentzahl dargestellt, sondern als kompakte
  4-Punkte-Anzeige oberhalb des Rings (Hunger/Laune/Energie/Sauberkeit). Reine Deckkraft-Punkte
  waren nicht ablesbar genug — jeder Punkt ist ein kleiner Füllstandskreis (`conic-gradient`,
  gefüllter Anteil in der Statfarbe, Rest neutral-grau, siehe `setStatDot()`), der den Wert auf
  einen Blick zeigt, plus Tooltip mit der exakten Prozentzahl.
- Der Outfit-Button öffnet einen Kategorie-Baum statt einer Flyout-Box: 3 Kategorie-Knoten
  (Kopf/Brille/Hals) in fester Reihenfolge, jeder zeigt das aktuell ausgerüstete Item oder bleibt
  leer; Klick auf einen Knoten klappt dessen eigenen Item-Ast auf (Akkordeon). Wächst nach rechts,
  Sprechblase wird währenddessen ausgeblendet (`.suppressed`-Klasse), da sie sonst am selben
  Fleck kollidieren würde.

## Sonderzustände ohne direkten Stat-Bezug

- **Schlaf**: 23–7 Uhr lokale Zeit schläft Grumpy automatisch (`isNightTime()`), unabhängig von den
  Stats. Stats verfallen in dieser Zeit trotzdem normal weiter (der Verfall-Timer läuft immer).
- **Automatische Abwesenheitserkennung (AFK)**: `main.js` pollt alle 15s
  `powerMonitor.getSystemIdleTime()` (system-weite Inaktivität, nicht nur im eigenen Fenster) und
  meldet per `afk-status`-IPC nur bei Zustandswechsel, ob `AFK_IDLE_SECONDS = 600` (10 Min.)
  überschritten sind. Renderer setzt `afkIdle` und schickt Grumpy in denselben `sleeping`-Zustand
  wie nachts (`applySleepState()` prüft jetzt `isNightTime() || afkIdle`) — **und pausiert
  komplett den Stat-Verfall**, solange `afkIdle` aktiv ist (Guard ganz oben im 6s-Verfall-Tick).
  Kein manueller Button, wacht automatisch wieder auf, sobald Aktivität zurückkehrt. Debug-Button
  "AFK" zum Testen ohne 10 Minuten zu warten.
- **Grundlose Sprüche**: 25 % Chance (`GRUMPY_CHANCE`) beim normalen Idle-Spruch auf einen Seitenhieb
  aus `GRUMPY_PHRASES` statt der neutralen `IDLE_PHRASES` — nur im "normal"-Persönlichkeits-Zustand
  (s.u.) und wenn Grumpy weder hungrig (< 25) noch traurig (< 25) ist, also nicht mit den
  Not-Sprüchen konkurriert.

## Persönlichkeit (`getMoodTrait()`)

Aus demselben Pflege-Durchschnitt wie beim Wachstum ((Hunger+Laune+Energie+Sauberkeit)/4), eigene
Schwellen für die Extreme:

| Trait | Bedingung | Sprüche | Mechanik |
|---|---|---|---|
| Happy | Ø ≥ 70 | `HAPPY_PHRASES` | Spielen/Streicheln geben ×1,2 Laune |
| Normal | dazwischen | `GRUMPY_PHRASES`/`IDLE_PHRASES` (bisheriges Verhalten, unverändert) | keine |
| Angry | Ø < 30 | `ANGRY_PHRASES` | Spielen/Streicheln geben ×0,6 Laune; Streicheln schlägt zusätzlich mit 40 % Chance komplett fehl (Spruch statt Herzen) |

Hungrig-/Traurig-Sprüche (Hunger bzw. Laune < 25) haben weiterhin Priorität vor der
Persönlichkeit — die greift nur, wenn kein akuter Notfall vorliegt. Rein aus dem laufenden
Stat-Durchschnitt abgeleitet, kein eigener persistenter Zustand — ändert sich also unmittelbar
mit der Pflege, nicht einmalig fixiert.

## Idle-Mini-Events

Reine Beobachtungs-Momente ohne Klick-Interaktion (das frühere Klick-Minispiel kam nicht gut an,
s. CHANGELOG) — rollen bei jedem Random-Sprech-Tick wie Bier-Gag/Krankheit/System-Sprüche
(`IDLE_EVENT_CHANCE = 0.12`, `maybeIdleEvent()`), nur wenn `mode === 'idle'`. Jede Vignette nutzt
nur bestehende Bausteine (`temporaryMode`/`showBubble`/Sound), keine neue Pixel-Art, keine
Stat-Wirkung:

- **Niesen** (`triggerSneeze`): kurzer `eat`-Frame + "*HATSCHI!*"
- **Tanzpause** (`triggerDance`): Herzen + `held`-Frame + Spruch
- **Nachdenklicher Moment** (`triggerExistentialPause`): `held`-Frame + Spruch
- **Dosen-Check** (`triggerLitterCheck`): nur im Pool, wenn gerade Dosen herumliegen

Debug-Button "Idle-Event" löst eine zufällige Vignette sofort aus (bypasst die
`mode === 'idle'`-Sperre, zu Testzwecken).

## System-Events (Uhrzeit/CPU-Last/Wetter)

Rein kosmetische Zusatz-Sprüche, kein Eingriff in Stats/Mechanik. Fließen in `pickPhrase()` als
gemeinsamer "Flavor-Pool" ein: mit `SYSTEM_EVENT_CHANCE = 0.2` wird — wenn mindestens eine der
drei Bedingungen zutrifft — ein Spruch aus dem zutreffenden Pool statt der normalen
Grundlos-Sprüche gezeigt. Läuft erst nach den Hungrig-/Traurig-/Persönlichkeits-Prioritäten.

- **Uhrzeit**: `MORNING_PHRASES` (7–10 Uhr), `EVENING_PHRASES` (19–23 Uhr), lokale Zeit.
- **CPU-Last**: `sampleCpuLoad()` sampelt alle 10s über Node `os.cpus()` (Delta zwischen zwei
  Messungen, da `os.loadavg()` unter Windows immer `0` liefert) — bei `cpuLoad > 0.7` kommen
  `CPU_PHRASES` dazu.
- **Wetter**: `refreshWeather()` holt alle 30 Minuten Standort per IP (`ipapi.co`, kein Key) und
  aktuelles Wetter darüber (`api.open-meteo.com`, kein Key), klassifiziert den WMO-Wettercode in
  `clear`/`cloudy`/`fog`/`rain`/`snow`/`storm` (`classifyWeatherCode()`). Scheitert bewusst still
  bei Offline/Fehlern — `currentWeather` bleibt dann `null` und fließt einfach nicht ein.
- Debug-Button "System-Info" zeigt den aktuellen internen Stand (Wetter/CPU-%/Stunde) als
  Sprechblase, da die drei sonst schwer zu verifizieren sind (netzwerk-/zeitabhängig).

## Krankheit (`stats.isIll`)

Eigenes, von den 4 Stats unabhängiges Ereignis — bewusst kein Umdeuten des bestehenden
Schwellenwert-"kranken"-Zustands, sondern ein zweiter, unabhängiger Auslöser für denselben
Sprite-/Icon-Zustand.

- Rollt zufällig bei jedem Random-Sprech-Tick (`ILL_CHANCE = 0.08`, wie der Bier-Gag), nur wenn
  Grumpy nicht schon krank ist.
- Heilt **nicht von selbst** — nur die Medizin-Aktion (6. Radialmenü-Button, Position Nord,
  nur sichtbar solange `stats.isIll`) setzt sie zurück.
- Blockiert währenddessen das Wachstum: der `careMinutes`-Zähler läuft trotz guter Stats nicht
  weiter, solange `isIll` aktiv ist.
- Wird persistiert (`stats.isIll` läuft über das bestehende `{...stats}`-Spreading mit) — ein
  Neustart der App heilt also nicht kostenlos.

## Litter (Dosen)

Grumpy trinkt gelegentlich grundlos eine Dose (`BEER_CHANCE`, rollt bei jedem Random-Sprech-Tick)
und wirft sie danach weg statt sie abzulegen — fliegt mit Drehung durch die Luft, prallt 1-2x ab,
bleibt liegen wie sie zur Ruhe kommt (auch seitlich). Max. `MAX_LITTER = 6` Dosen gleichzeitig,
älteste fliegt raus. Herumliegende Dosen senken die Sauberkeit zusätzlich zum passiven Verfall
(s.o.) und lassen sich durch Anklicken entfernen (+5 Sauberkeit pro Dose). Nicht persistiert —
nach einem Neustart sind alle Dosen weg, auch wenn die Sauberkeit selbst gespeichert bleibt.

## Persistenz

Alle Stats inkl. `careMinutes` und ein Zeitstempel (`lastSaved`) landen in
`userData/grumpy-stats.json` (`main.js`, `ipcMain.handle('load-stats', ...)` /
`ipcMain.on('save-stats', ...)`). Beim nächsten Start wird der Verfall für die Offline-Zeit
nachgeholt (linear über die vergangenen 6s-Ticks approximiert, siehe `loadPersistedStats()`) —
`careMinutes` bleibt dabei unverändert, da während des Verfall-Nachholens keine "gute Pflege"
stattgefunden hat. Für Sauberkeit wird dabei nur der passive Verfall nachgeholt (ohne den
Dosen-Aufschlag, da Litter selbst nicht gespeichert wird).
