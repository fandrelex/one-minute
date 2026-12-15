# Tests

## Automatisierte Spielkerntests

```bash
npm ci
npm test
```

- 10.000 reproduzierbare Stichproben je Disziplin. Die Tests lösen mathematische und logische Aufgaben unabhängig und prüfen zulässige Positionen, Antwortoptionen, Muster, Vorschauzeiten und Schwierigkeitsgrenzen.
- Unabhängige Zufallsfolgen pro Disziplin, deterministische Daily Seeds, UTC-Tageswechsel, Schaltjahr und Countdown.
- Monotone Zeitgrenzen, Ergebnisgrenzen, Tempo- und Serienboni, Fehlpunktabzüge und Reaktion auf Doppeltippen.
- Je 150 synthetische Runden pro Disziplin für schnelle richtige Antworten und uniforme Zufallseingaben. In dieser Simulation können alle Disziplinen 200 Punkte erreichen. Zufallseingaben bleiben im Mittel unter 12 Punkten je Disziplin.
- Einmalige Tageswertung, Wiederherstellung eines laufenden Versuchs, Tab-Wechsel, Migration, Sprache, persönliche Statistiken und Erfolge.

## Browser-Tests

```bash
npx playwright install --with-deps chromium webkit
npm run test:browser
```

| Profil | Fenster | Engine |
| --- | --- | --- |
| Kleines iPhone-Profil | 320 × 568 | WebKit |
| iPhone SE | 375 × 667 | WebKit |
| iPhone 13 | 390 × 844 | WebKit |
| Android Pixel | 393 × 852 | Chromium |
| Großes iPhone-Profil | 430 × 932 | WebKit |
| Desktop | 1440 × 900 | Chromium |

Jedes Profil spielt alle fünf Disziplinen mit Maus oder Touch. Die Suite prüft Scrollgrenzen, Zielgrößen auf den Spielflächen, ein vollständiges 6×6-Raster, den Tagesabschluss, das Radardiagramm und den Statistikzeitraum. Der Desktop prüft zusätzlich die reale 12-Sekunden-Dauer, das Wiederaufnehmen nach Neuladen, den UTC-Wechsel, Hintergrundzeiten, Tab-Übernahme, dauerhafte Einstellungen, die Textfreigabe, die PNG-Datei und einen Offline-Abschluss über den installierten Service Worker. HTTP-Caching ist auf dem Testserver deaktiviert, damit der Offline-Test den App-Cache überprüft.

Screenshots landen in `test-results/`. GitHub Actions archiviert sie mit Testspuren von fehlgeschlagenen Tests. Die Geräteprofile laufen als Browseremulation. Geräteeigene Installations-, Share- und Vibrationsdialoge benötigen eine Prüfung auf einem physischen Gerät. Bei einer Freigabe auf iPhone und Android sind ein Start als installierte App, ein kompletter Offline-Lauf und der native Export die wichtigsten manuellen Tests.
