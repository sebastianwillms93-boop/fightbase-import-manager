# FightBase Web Import App

Web-App für FightBase: Stadt eingeben und CSV im Wix-CMS-Format herunterladen.

## Start auf dem Mac

1. Node.js installieren: https://nodejs.org
2. ZIP entpacken
3. Terminal im Ordner öffnen
4. Installieren:

```bash
npm install
```

5. Datei `.env.local` erstellen:

```bash
GOOGLE_PLACES_API_KEY=DEIN_GOOGLE_PLACES_API_KEY
```

6. Starten:

```bash
npm run dev
```

7. Browser öffnen:

```text
http://localhost:3000
```

## Vercel

Bei Vercel als Environment Variable setzen:

```text
GOOGLE_PLACES_API_KEY
```

Dann Domain/Subdomain verbinden, z. B. import.fightbase.net.
