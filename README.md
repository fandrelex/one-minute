# ONE MINUTE

**Fünf Disziplinen. Eine Minute.** Reaction, Math, Find It, Memory und Logic dauern je 12 Sekunden. Vor jeder Disziplin gibt es eine kurze Erklärung, ein visuelles Beispiel und einen separaten Startcountdown. Eine volle Runde ergibt bis zu 1.000 Punkte.

Die **Daily Challenge** wechselt um 00:00 UTC. Pro Browserprofil zählt der erste abgeschlossene Versuch. Weitere Daily-Runden spielen dieselben Aufgaben als Training. Im normalen **Training** gibt es frische Aufgaben für komplette Runden oder einzelne Disziplinen.

## Lokal spielen

Im Projektverzeichnis ausführen und [ONE MINUTE auf localhost öffnen](http://127.0.0.1:8000/).

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Der Browser lädt HTML, CSS, JavaScript und Grafiken vom selben Ursprung. Node.js und Playwright werden nur für die Entwicklung benötigt. Die App registriert auf HTTPS oder localhost einen Service Worker. Nach erfolgreicher Übernahme durch den Worker ist sie offline spielbar. Die Installationsoption stellt der jeweilige Browser bereit.

Die Oberfläche folgt der ersten unterstützten Browsersprache in der Sprachliste und nutzt Englisch als Standard. Unter Einstellungen lassen sich Deutsch, Englisch oder Automatisch wählen. Fortschritt und Einstellungen liegen im lokalen Browserspeicher. Ergebnisse können als Text oder PNG weitergegeben werden.

## Tests

```bash
npm ci
npm test
npx playwright install --with-deps chromium webkit
npm run test:browser
```

Die Browser-Suite startet ihren eigenen HTTP-Server und prüft das Spiel unter `/one-minute/`. Die Testbefehle setzen Node.js ab 22 und Python 3 voraus. [Testdetails](TESTING.md)

## Kostenlos über GitHub Pages veröffentlichen

1. Im gewünschten GitHub-Konto ein leeres öffentliches Repository namens `one-minute` anlegen. Öffentliche Repositories unterstützen GitHub Pages im kostenlosen Tarif. [GitHub-Dokumentation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
2. Das lokale Repository verknüpfen und `main` pushen. `OWNER` durch den eigenen Kontonamen ersetzen.

   ```bash
   git remote add origin https://github.com/OWNER/one-minute.git
   git push -u origin main
   ```

3. Im Repository unter **Settings → Pages → Build and deployment** die Quelle **GitHub Actions** wählen. Falls der erste Lauf schon vor dieser Einstellung gestartet ist, den Workflow **Test and deploy ONE MINUTE** erneut manuell starten. [GitHub-Dokumentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Nach erfolgreichem Deployment steht die Spieladresse unter **Settings → Pages** und im Deployment-Job. Bei einem normalen Projekt-Repository lautet sie `https://OWNER.github.io/one-minute/`.

Der Workflow führt die Logik- und Browsertests aus. Das Pages-Artefakt enthält ausschließlich Laufzeitdateien. Es setzt die absolute Vorschauadresse anhand der Pages-URL und versieht den Service-Worker-Cache mit der Commit-ID.

## Projektunterlagen

- [Architektur und Punktesystem](ARCHITECTURE.md)
- [Tests und Browserabdeckung](TESTING.md)
- [Änderungsverlauf](CHANGELOG.md)
- [Roadmap](ROADMAP.md)
- [Entwicklungsbericht](DEVELOPMENT_REPORT.md)

Die Leistungsstufen Rookie bis Legend sind Spielränge. Sie bewerten das Ergebnis einer Spielrunde.
