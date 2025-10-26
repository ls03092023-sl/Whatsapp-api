# WhatsApp Bulk Sender (Node + Bootstrap)

This sample app lets you:
- Upload a CSV with columns `name,phone,offer`.
- Preview messages in a WhatsApp mobile-style view (client-side).
- Send bulk messages using WhatsApp Web via `whatsapp-web.js` (requires scanning a QR).

IMPORTANT: This is a developer sample. Use responsibly and follow WhatsApp's terms of service and local regulations.

## Features
- CSV upload and server-side parsing (CSV header names are case-insensitive).
- Message templates supporting `{{name}}` and `{{offer}}` placeholders.
- Template types: text, buttons, link+button, list (fallback text), question (buttons).
- Persisted WhatsApp session via `LocalAuth` (session stored in `./.wwebjs_auth` by default).

## Quick start

1. Install dependencies

```powershell
cd c:/Users/DELL/Desktop/Tool/2025/whatsapp-api
npm install
```

2. Start the server

```powershell
npm start
```

3. Open the web UI

Open http://localhost:3000 in your browser.

4. If required, click "Show WhatsApp QR" and scan the QR with WhatsApp on your phone to authenticate. Once authenticated the client will be "Ready" and you can send messages.

## CSV format
Provide a CSV with headers (case-insensitive):

name,phone,offer
John Doe,+1234567890,20% OFF
Jane Smith,+15551234567,Free Trial

Notes:
- Phone numbers should include the country code. The server performs minimal sanitization (removes non-digits).
- The code assumes phones are in international format (no automatic country code added).

## Limitations and notes
- Sending bulk messages to many numbers may lead to temporary blocking by WhatsApp if abused. Respect rate limits and users' consent.
- Some interactive message types may not be available or stable depending on your `whatsapp-web.js` release. The code uses `Buttons` and falls back to plain text for lists.
- For production you should add better error handling, rate limiting, logging, and proper phone validation.

## Files created
- `server.js` - Express server + WhatsApp client integration
- `public/index.html` - Frontend UI using Bootstrap
- `public/app.js` - Frontend logic: upload, preview, send
- `public/style.css` - Basic WhatsApp-like styles
- `package.json` - Node project dependencies

## Sample CSV
A sample CSV is available as `sample.csv`.

## Security
- The app stores WhatsApp session data locally; keep it secure.
- Don't expose this service publicly without adding authentication and rate limits.
