# Kritzelblitz

Mal- und Gedächtnisspiel fürs Handy: Begriff hören, in Sekunden kritzeln, danach die eigenen Bilder wiedererkennen. Allein oder mit Freunden per Link.

- `public/` ist das Spiel (eine HTML-Datei, Ton, Schriften, Icons)
- `netlify/functions/runde.js` ist die Rangliste
- `netlify/functions/lobby.js` zeigt, wer in der Lobby ist, und startet die Runde für alle gleichzeitig
- `netlify/functions/aufraeumen.js` löscht täglich Ergebnisse nach 7 Tagen und Lobbys nach 1 Tag

Online stellen: bei Netlify „Import an existing project“ wählen. Die Einstellungen stehen in `netlify.toml`.

Stimme: Thorsten-Voice (CC0). Schriften: Lilita One und Nunito (SIL Open Font License).
