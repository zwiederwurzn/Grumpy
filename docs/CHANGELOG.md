# Changelog

Chronologisches Log aller Umsetzungen am Grumpy-Projekt. Neueste Einträge oben.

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
