# CloudGlide Wisp Server (gratis)

Ein winziger eigener Server, der **WebSockets** für CloudGlide möglich macht.
Damit funktionieren auch Seiten wie **Discord** (QR-Login, Nachrichten-Gateway),
die über den normalen Vercel-Proxy nicht gehen, weil Serverless Functions
keine dauerhaften WebSocket-Verbindungen halten können.

## In ~3 Minuten kostenlos deployen (Render)

1. Auf [render.com](https://render.com) kostenlos registrieren (Login mit GitHub geht).
2. **New +** → **Blueprint** → dieses Repository (`CloudGlide3`) auswählen → **Apply**.
   Render liest die `render.yaml` im Repo-Root und erstellt automatisch den
   kostenlosen Service aus diesem Ordner.
   *(Alternative ohne Blueprint: New + → Web Service → Repo wählen, Runtime: Node,
   Root Directory: `wisp`, Build Command: `npm install`, Start Command: `npm start`, Plan: Free.)*
3. Nach ein paar Minuten Build läuft der Service. Oben steht die URL, z. B.
   `https://cloudglide-wisp.onrender.com` – das ist deine Server-Adresse.

## In CloudGlide eintragen

1. [cloudglide3.vercel.app](https://cloudglide3.vercel.app) öffnen und mit dem Test-Konto anmelden
   (`test` / `cloudglide123`).
2. Links auf **Settings** → **Transport**: „CloudGlide Epoxy (Wisp)“ auswählen.
3. **Wisp server**: `wss://cloudglide-wisp.onrender.com/` eintragen
   (also: `https://` aus Schritt 3 durch `wss://` ersetzen, Slash am Ende nicht vergessen).
4. **Apply Settings** klicken – und z. B. Discord öffnen. Der QR-Code sollte jetzt erscheinen.

## Gut zu wissen

- **Kaltstart:** Im kostenlosen Plan schläft der Service nach ~15 Minuten Inaktivität ein.
  Die erste Anfrage danach dauert bis zu einer Minute (der Service wacht auf).
  Einfach die Render-URL einmal im Browser öffnen, dann ist er wach.
- **Offener Proxy:** Der Server leitet für jeden, der die URL kennt, Anfragen weiter.
  Nicht öffentlich herumzeigen – die kostenlose Bandbreite ist begrenzt.
- **Lokal testen:** `npm install && npm start` in diesem Ordner, dann in CloudGlide
  als Wisp-Adresse `ws://localhost:8080/` eintragen (nur für lokale Entwicklung; die
  Vercel-Seite selbst braucht wegen HTTPS eine `wss://`-Adresse).

## Lokal entwickeln

```sh
npm install
npm start          # lauscht auf $PORT, sonst 8080
```
