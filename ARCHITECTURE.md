# Architektur

## Laufzeit

`index.html` lädt `style.css` und das ES-Modul `src/app.js`. Die App verwaltet die Zustände Start, Training, Einführung, Countdown, aktive Disziplin, Ergebnis, Statistik und Einstellungen. `views.js`, `icons.js` und `charts.js` rendern die Oberfläche. `i18n.js` übersetzt die Oberfläche und formatiert UTC-Kalendertage.

| Modul | Aufgabe |
| --- | --- |
| `config.js` | Disziplinen, Farben, Zeit, Punktwerte und Spielränge |
| `random.js` | Seed, adressierbare Zufallsfolgen und eindeutige Antwortoptionen |
| `disciplines/` | Fünf eigenständige Disziplinen mit Aufgabengeneratoren und Eingaberegeln |
| `session.js` | Gemeinsamer Zustand, Zeitgrenze und Fortschritt einer Disziplin |
| `time.js` | Monotone Zeitsteuerung und UTC-Kalender |
| `score.js` | Korrekte und falsche Eingaben, Zeitbonus, Serienbonus |
| `storage.js` | Versionierter lokaler Spielstand, Zwischenstände und Tageswertung |
| `statistics.js` | Aggregation, Verlauf, Tagesserien und Erfolge |
| `audio.js` | Synthetisierte Klangfolgen und optionale Vibrationsmuster |
| `share.js` | Lösungsloser Ergebnistext und Canvas-PNG mit 1.200 × 630 Pixeln |
| `sw.js` | Offline-Speicher für alle Laufzeitdateien |

## Aufgaben und aktive Zeit

Eine Disziplin exportiert `id`, `create(rng, index, seed)`, `phase(stage, elapsed)` und `submit(stage, selection, elapsed)`. Zeitabhängige Aufgaben können außerdem `advance` und aufgabenbezogene Eingabezustände `reset` bereitstellen. Die gemeinsame Zeitgrenze wird vor jedem Aufruf von `submit` geprüft. Neue Disziplinen werden in der Registry und Konfiguration registriert und erhalten eine passende Darstellung.

Eine Daily verwendet einen Seed aus Challenge-Version und UTC-Startdatum. Disziplin-ID und Aufgabenindex adressieren die jeweilige Zufallsfolge. Reaktionsfenster liegen auf einer festen Zeitleiste mit zwei Pluszeichen und einem Kreuz pro Dreierblock. Andere Disziplinen rücken nach einer abgegebenen Antwort oder einem fertigen Memory-Muster zur nächsten Aufgabe vor. Bei Memory zählt ein vollständiges Muster als eine richtige Antwort. Eine falsche Auswahl beendet das Muster und zählt als eine falsche Antwort. Die Vorschau liegt innerhalb der zwölf Sekunden.

Die drei Sekunden Startcountdown sowie die Einführungen liegen außerhalb der aktiven Zeit. Jede Disziplin endet nach 12.000 ms anhand von `performance.now()`. Ein Rendertakt kann später kommen, die Eingabegrenze bleibt exakt. Ein verdeckter Tab pausiert die aktive Disziplin nicht. Beim Zurückkehren werden verstrichene Reaction-Fenster nachgetragen. Wenn die Geräteuhr beim Aufwachen zeigt, dass die Restzeit während einer angehaltenen Browser-Uhr verstrichen ist, wird der Abschnitt als unterbrochen verbucht. Der nächste Abschnitt wartet auf den Spieler. Ein beim Tabwechsel noch laufender Startcountdown kehrt zur Einführung zurück.

Ein aktiver Daily-Abschnitt wird beim Start und nach wertungsrelevanten Ereignissen gespeichert. Neuladen oder Verlassen über das Menü schreibt die aktive Disziplin mit ihrem bisherigen Punktestand fest. Bei einer Wiederaufnahme geht es mit der nächsten Disziplin weiter. Die Runde behält ihr UTC-Startdatum, auch wenn sie über Mitternacht gespielt wird. Reguläre Trainingsversuche bleiben während der Runde im Tab. Abgeschlossene Ergebnisse werden lokal gespeichert.

## Punkteberechnung

Die Parameter stehen zentral in `src/config.js`. Für eine richtige Antwort gilt:

```text
Geschwindigkeitsfaktor = begrenze((langsam − Antwortzeit) / (langsam − schnell), 0, 1)
Serienbonus = min(9, (aufeinanderfolgende richtige Antworten − 1) × 3)
Gewinn = Basis + runde(maximaler Zeitbonus × Geschwindigkeitsfaktor) + Serienbonus
```

| Disziplin | Basis | Max. Zeitbonus | Schnell | Langsam | Fehlpunktabzug |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reaction | 21 | 9 | 180 ms | 710 ms | 24 |
| Math | 30 | 12 | 450 ms | 2.300 ms | 34 |
| Find It | 25 | 10 | 380 ms | 1.800 ms | 28 |
| Memory | 47 | 12 | 480 ms | 2.300 ms | 26 |
| Logic | 38 | 12 | 520 ms | 2.750 ms | 42 |

Falsche Antworten ziehen Punkte ab und setzen die Antwortserie zurück. Ein verpasstes grünes Reaction-Ziel wird separat erfasst und unterbricht die Antwortserie. Klicks neben einem Reaction-Ziel können einen Fehlversuch auslösen. Nach der ersten gewerteten Eingabe im Reaktionsfenster ignoriert das Spiel weitere Berührungen im selben Fenster. Kopfrechnen, Find It und Logic haben nach dem Aufgabenwechsel ein 200-ms-Eingabefenster ohne Wertung, damit Doppeltippen die folgende Aufgabe nicht sofort beantwortet.

Die Disziplin führt einen Rohsaldo mit Obergrenze 200. Abzüge können ihn intern unter null senken, wodurch spätere Treffer die entstandenen Minuspunkte zuerst ausgleichen. Sichtbar sind 0 bis 200 Punkte pro Disziplin. Das Gesamtergebnis ist die Summe der Disziplinen. Die mittlere Reaktionszeit basiert auf erfolgreichen grünen Treffern und blendet rote Ziele und Fehlversuche aus.

Volle Runden erhalten einen Rang.

| Punkte | Rang |
| ---: | --- |
| 0–199 | Rookie |
| 200–399 | Explorer |
| 400–599 | Thinker |
| 600–799 | Master |
| 800–949 | Genius |
| 950–1.000 | Legend |

## Speicherung, Statistik und Erweiterung

Das Schema unter `one-minute:state` enthält Version, Einstellungen, Tagesergebnisse, laufende Daily-Zwischenstände, Erfolge, Tagesbestwerte, aggregierte Rekorde und die letzten 200 Runden. Eine abgeschlossene Daily wird am Startdatum verbucht. Der Besitz eines laufenden Versuchs ist tabbezogen. Beim Öffnen in einem weiteren Tab übernimmt dieser den Zwischenstand. Der vorherige Tab beendet seine Steuerung über das Storage-Ereignis. Vor jedem Checkpoint prüft der Speicher die Tab-ID. Wiederholte Abschlüsse derselben Runde liefern das vorhandene Ergebnis.

Volle Runden fließen in den Gesamtvergleich und das Verlaufsdiagramm ein. Einzelne Trainingsrunden zählen zur Anzahl der Runden und zu den Ergebnissen der gewählten Disziplin. Längste und aktuelle Serie entstehen ausschließlich aus abgeschlossenen Daily-Tagen. Eine Serie bleibt bis zum Ende des Folgetags aktiv. Fehlende Tage im Chart erzeugen keinen künstlichen Nullpunkt.

Der Migrationspfad `migrate` ergänzt Version 0 mit den aktuellen Standardfeldern. Bei einem neueren, unbekannten Schema verwendet die App Sitzungsspeicher, um den vorhandenen Spielstand zu schützen. Bei blockiertem oder vollem Browserspeicher steht der Fortschritt ebenfalls nur in der aktuellen Sitzung zur Verfügung.

Die App hält die Aufgaben für Release 1.0 am Challenge-Schema 1 fest. Spätere Änderungen an Aufgaben oder Seeds sollten an einen UTC-Stichtag und einen eigenen Generatorstand gebunden werden. Für optionale Ranglisten oder Synchronisierung bilden die vorhandenen Ergebnisobjekte einen internen Einstiegspunkt. Die statische Laufzeit bleibt frei von solchen Netzwerkdiensten.

## Cache und Auslieferung

Alle Laufzeitpfade sind relativ, einschließlich Manifest, App-Start und Service-Worker-Scope. Der Service Worker lädt den vollständigen App-Shell, aktiviert erst nach erfolgreichem Download und wartet bei Aktualisierungen auf das Schließen von Clients der alten Version. Die aktiven Cache-Namen enthalten den Scope. Beim Aktivieren werden ältere Caches desselben Projekts gelöscht.

`scripts/build_pages.py` kopiert die Laufzeit ins Pages-Artefakt. Für veröffentlichte Builds ergänzt es anhand der tatsächlichen Pages-Adresse die absoluten Open-Graph-Pfade und setzt eine Cache-ID pro Revision.
