const express = require('express');
const path = require('path');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const bodyParser = require('body-parser');
const cors = require('cors');
const qrcode = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');

const { Client, LocalAuth } = require('whatsapp-web.js');

const app = express();
const upload = multer({ dest: path.join(__dirname, 'uploads') });
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simple in-memory store for last QR
let lastQr = null;
let clientReady = false;

// Initialize WhatsApp client (LocalAuth will persist session in ./session)
const client = new Client({ authStrategy: new LocalAuth() });

client.on('qr', (qr) => {ī
  lastQr = qr;
  // also print ascii qr to terminal for convenience
//   qrcodeTerminal.generate(qr, { small: true });Error: WhatsApp client not ready. Scan QR at /qr if required.
  console.log('QR received, use /qr to view');
});

client.on('ready', () => {
  clientReady = true;
  console.log('WhatsApp client is ready');
});

client.on('auth_failure', (msg) => {
  console.error('Auth failure', msg);
});

client.on('disconnected', (reason) => {
  clientReady = false;
  console.log('Client disconnected:', reason);
});

client.initialize();

// Serve QR code data URL (so web UI can show it)
app.get('/qr', async (req, res) => {
  if (!lastQr) return res.status(404).json({ error: 'No QR available. Client may already be authenticated.' });
  try {
    const dataUrl = await qrcode.toDataURL(lastQr);
    res.json({ qr: dataUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate QR' });
  }
});

// Upload CSV and parse
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const rows = [];
  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (data) => {
      // Normalize fields: name, phone, offer
      const name = data.name || data.Name || data.NAME || '';
      const phone = data.phone || data.Phone || data.PHONE || '';
      const offer = data.offer || data.Offer || data.OFFER || '';
      rows.push({ name: (name || '').trim(), phone: (phone || '').trim(), offer: (offer || '').trim() });
    })
    .on('end', () => {
      // remove uploaded file
      fs.unlink(req.file.path, () => {});
      res.json({ rows });
    })
    .on('error', (err) => {
      fs.unlink(req.file.path, () => {});
      res.status(500).json({ error: 'Failed to parse CSV', details: err.message });
    });
});

// Helper: sanitize phone to wa id
function phoneToId(phone) {
  // remove non-digits
  let digits = phone.replace(/\D/g, '');
  // simple checks: ensure not empty
  if (!digits) return null;
  // If phone likely missing country code, you might want to add default country code here
  // We'll assume user provides country code
  return `${digits}@c.us`;
}

// Send bulk messages endpoint
app.post('/send', async (req, res) => {
  if (!clientReady) {
    return res.status(400).json({ error: 'WhatsApp client not ready. Scan QR at /qr if required.' });
  }

  const { templateType, templateText, rows, link } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'No recipients provided' });

  const results = [];

  for (const r of rows) {
    const phoneId = phoneToId(r.phone || '');
    if (!phoneId) {
      results.push({ phone: r.phone, status: 'invalid-phone' });
      continue;
    }

    // Personalize message
    let body = (templateText || '').replace(/{{name}}/gi, r.name || '').replace(/{{offer}}/gi, r.offer || '');
    try {
        if (templateType === 'link') {
          // Send text with link
          const linkText = link ? `\n\nClick here: ${link}` : '';
          await client.sendMessage(phoneId, (body || '') + linkText);
      } else if (templateType === 'list') {
          // Send options as a numbered list
          const listText = `${body}\n\nReply with a number:\n1️⃣ Details\n2️⃣ Subscribe\n3️⃣ Unsubscribe`;
          await client.sendMessage(phoneId, listText);
        } else if (templateType === 'choice') {
          // Simple yes/no question
          const choiceText = `${body}\n\nReply with:\n1️⃣ Yes\n2️⃣ No`;
        await client.sendMessage(phoneId, listText);
      } else {
        // plain text
        await client.sendMessage(phoneId, body || 'Hello');
      }
      results.push({ phone: r.phone, status: 'sent' });
    } catch (err) {
      console.error('Send error for', r.phone, err && err.message);
      results.push({ phone: r.phone, status: 'error', error: (err && err.message) || 'unknown' });
    }
  }

  res.json({ results });
});

// Basic status endpoint
app.get('/status', (req, res) => {
  res.json({ clientReady, lastQr: !!lastQr });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Open http://localhost:' + PORT + ' in your browser');
});
