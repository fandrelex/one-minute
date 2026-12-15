# Entwicklungsbericht · ONE MINUTE 1.0.0

## Ergebnis

ONE MINUTE ist als zweisprachiges Browsergame ohne externe Laufzeitbibliotheken umgesetzt. Volle Runden kombinieren Reaction, Math, Find It, Memory und Logic mit je zwölf Sekunden aktiver Spielzeit. Einführungen, visuelle Beispiele und Startcountdowns liegen außerhalb dieser Minute. Die Daily verwendet feste Aufgaben pro UTC-Tag. Training bietet neue Aufgaben für volle Runden und einzelne Disziplinen.

Die Wertung enthält Tempo- und Serienboni, Fehlpunktabzüge und sechs Spielränge. Die Auswertung zeigt Disziplinpunkte, Treffer, Fehler, Reaktionszeit, Rekorde, Vergleiche, Tagesserien und ein Radar. Statistik, Verlauf und acht Erfolge bleiben lokal gespeichert. Das Verlaufsdiagramm zeigt 7 oder 30 UTC-Tage. Ergebnisse lassen sich als lösungsfreier Text oder 1.200 × 630 Pixel großes PNG weitergeben. Töne und optionale Vibration sind getrennt schaltbar.

Das Spiel ist eine installierbare PWA mit eigenen Startbildschirm-Icons und Social-Vorschau. Der Service Worker lädt auf HTTPS oder localhost alle benötigten Dateien für das Offline-Spiel. Nach dem Laden braucht eine Runde keine Verbindung.

## Abnahme

| Prüfung | Ergebnis |
| --- | --- |
| JavaScript-Spielkern | 17 Tests bestanden |
| Aufgabengeneratoren | 50.000 Aufgaben geprüft, je 10.000 für alle fünf Disziplinen |
| Wertungssimulation | Jede Disziplin erreicht bei schnellen richtigen Antworten 200 Punkte. Uniforme Zufallseingaben erzielen im Mittel unter 12 Punkten je Disziplin. |
| Chromium und WebKit | 11 Browser-Tests bestanden. Alle sechs Profile durchliefen eine vollständige Runde. |
| Mobilgrößen | 320 × 568, 375 × 667, 390 × 844, 393 × 852 und 430 × 932. Zielgrößen, fehlende horizontale Überläufe und scrollfreie Spielflächen geprüft. |
| Desktop | 1440 × 900. Zusätzlich reale Spielzeit, Daily-Wiederaufnahme, Tab-Übernahme, UTC-Wechsel, Hintergrundzeit und dauerhafte Einstellungen geprüft. |
| Offline und Export | Offline-Neuladen und abgeschlossene Runde unter `/one-minute/`. Textfreigabe und PNG-Download mit gültiger Signatur und Abmessungen geprüft. |
| Sichtkontrolle | Start, Einführung, Spielflächen, 6×6-Raster, Radar, Statistik sowie Social- und Ergebnisgrafik in Screenshots geprüft. |

Die Browser-Suite verwendet Chromium 143 mit einem Android-Profil und WebKit 26 mit iPhone-Profilen. Konfiguration, Testbefehle und Abdeckung stehen in [TESTING.md](TESTING.md).

## Entscheidungen und Grenzen

- Der Tagesversuch bleibt beim Neuladen erhalten. Die aktive Disziplin endet mit dem bis dahin gespeicherten Punktestand. Die folgenden Disziplinen bleiben spielbar. Ein Wechsel in den Hintergrund lässt die aktive Zeit weiterlaufen.
- Die Wertung beruht auf dem UTC-Datum der Geräteuhr und gilt pro Browserprofil. Das Löschen des Website-Speichers entfernt den Fortschritt. Der Spielverlauf enthält die letzten 200 Einzelresultate. Rekorde, Tageswerte und Summen bleiben darüber hinaus erhalten.
- Automatisiert wurden emulierte iPhone- und Android-Profile geprüft. Installation, System-Share, Haptik und Verhalten im Stromsparmodus wurden auf physischen Geräten noch nicht geprüft.
- Die Veröffentlichung ist vorbereitet. Für das Anlegen eines öffentlichen Repositorys und das tatsächliche Pages-Deployment fehlte in der Arbeitsumgebung ein autorisierter GitHub-Zugang.

## Verzeichnisstruktur

```text
one-minute/
├── index.html, style.css       Oberfläche und responsive Layouts
├── manifest.webmanifest, sw.js PWA und Offline-Spiel
├── assets/                     Logo, Favicon, Icons und Social-Vorschau
├── src/
│   ├── disciplines/            Generatoren und Eingaberegeln
│   └── *.js                    Steuerung, Wertung, Zeit, Speicherung und UI
├── tests/                      Generator-, Spielkern- und Browsertests
├── scripts/                    Lokaler Testserver, Grafiken und Pages-Artefakt
├── .github/workflows/pages.yml Tests, Artefakt und Deployment
└── *.md                        Betrieb, Architektur, Tests und Roadmap
```

## Veröffentlichung und nächste Schritte

Die Anleitung in [README.md](README.md) beschreibt den Push nach `main` und die Aktivierung von **GitHub Actions** als Pages-Quelle. Der Workflow testet, paketiert und deployt. Die spätere Standardadresse ist `https://OWNER.github.io/one-minute/`.

Für die nächste Freigabe empfiehlt sich ein Durchlauf auf einem physischen iPhone und Android-Gerät mit Installation, Offline-Start und nativem Teilen. Anschließend lassen sich die Wertungsparameter mit freiwilligen Spieltests verfeinern und private Seed-Links als erste Erweiterung erproben. [Roadmap](ROADMAP.md)
