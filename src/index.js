require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const express = require('express');
const Groq = require('groq-sdk');
const path = require('path');

// ─── Config ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama3-8b-8192';
const BOT_NAME = process.env.BOT_NAME || 'Asisten AI';
const BOT_PERSONA = process.env.BOT_PERSONA || 'Kamu adalah asisten AI yang ramah dan helpful. Jawab dalam Bahasa Indonesia.';
const COMMAND_PREFIX = process.env.COMMAND_PREFIX || '';

if (!GROQ_API_KEY) {
  console.error('❌ GROQ_API_KEY tidak ditemukan di environment variables!');
  process.exit(1);
}

// ─── Groq Client ──────────────────────────────────────────────────────────────
const groq = new Groq({ apiKey: GROQ_API_KEY });

// ─── Express Web Server ───────────────────────────────────────────────────────
const app = express();
app.use(express.static(path.join(__dirname, '../public')));

let currentQR = null;
let botStatus = 'disconnected'; // disconnected | qr | ready

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/api/status', (req, res) => {
  res.json({ status: botStatus, botName: BOT_NAME });
});

app.get('/api/qr', async (req, res) => {
  if (!currentQR) {
    return res.json({ qr: null, status: botStatus });
  }
  try {
    const qrDataUrl = await qrcode.toDataURL(currentQR);
    res.json({ qr: qrDataUrl, status: botStatus });
  } catch (err) {
    res.status(500).json({ error: 'Gagal generate QR code' });
  }
});

app.listen(PORT, () => {
  console.log(`🌐 Web server berjalan di port ${PORT}`);
  console.log(`📱 Buka browser: http://localhost:${PORT}`);
});

// ─── Conversation Memory ──────────────────────────────────────────────────────
const conversations = new Map(); // chatId -> [{role, content}]
const MAX_HISTORY = 10; // Simpan 10 pesan terakhir per chat

function getHistory(chatId) {
  if (!conversations.has(chatId)) {
    conversations.set(chatId, []);
  }
  return conversations.get(chatId);
}

function addToHistory(chatId, role, content) {
  const history = getHistory(chatId);
  history.push({ role, content });
  // Batasi history
  if (history.length > MAX_HISTORY * 2) {
    history.splice(0, 2);
  }
}

function clearHistory(chatId) {
  conversations.delete(chatId);
}

// ─── Groq AI ──────────────────────────────────────────────────────────────────
async function askGroq(chatId, userMessage) {
  const history = getHistory(chatId);

  const messages = [
    { role: 'system', content: BOT_PERSONA },
    ...history,
    { role: 'user', content: userMessage }
  ];

  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages,
    max_tokens: 1024,
    temperature: 0.7
  });

  const reply = completion.choices[0]?.message?.content || 'Maaf, saya tidak bisa menjawab saat ini.';

  // Simpan ke history
  addToHistory(chatId, 'user', userMessage);
  addToHistory(chatId, 'assistant', reply);

  return reply;
}

// ─── WhatsApp Client ──────────────────────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth({ dataPath: './session' }),
  puppeteer: {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu'
    ],
    headless: true
  }
});

client.on('qr', (qr) => {
  currentQR = qr;
  botStatus = 'qr';
  console.log('📱 QR Code baru tersedia - buka http://localhost:' + PORT + ' untuk scan');
});

client.on('ready', () => {
  currentQR = null;
  botStatus = 'ready';
  console.log(`✅ ${BOT_NAME} siap! WhatsApp berhasil terhubung.`);
});

client.on('authenticated', () => {
  console.log('🔐 Autentikasi berhasil!');
  botStatus = 'ready';
});

client.on('auth_failure', (msg) => {
  console.error('❌ Autentikasi gagal:', msg);
  botStatus = 'disconnected';
});

client.on('disconnected', (reason) => {
  console.log('📵 WhatsApp terputus:', reason);
  botStatus = 'disconnected';
  currentQR = null;
});

// ─── Message Handler ──────────────────────────────────────────────────────────
client.on('message', async (msg) => {
  // Abaikan pesan dari bot sendiri
  if (msg.fromMe) return;

  // Abaikan pesan status
  if (msg.isStatus) return;

  const body = msg.body.trim();
  const chatId = msg.from;

  // Perintah khusus
  if (body.toLowerCase() === '!reset') {
    clearHistory(chatId);
    await msg.reply('🔄 Percakapan direset! Halo, ada yang bisa saya bantu?');
    return;
  }

  if (body.toLowerCase() === '!help' || body.toLowerCase() === '!bantuan') {
    const helpText = `🤖 *${BOT_NAME}*\n\n` +
      `Saya adalah chatbot AI yang siap membantu Anda!\n\n` +
      `*Perintah:*\n` +
      `• !reset - Reset percakapan\n` +
      `• !help - Tampilkan pesan ini\n\n` +
      `${COMMAND_PREFIX ? `*Prefix:* Awali pesan dengan \`${COMMAND_PREFIX}\`` : 'Ketik pesan apa saja untuk mulai chat!'}`;
    await msg.reply(helpText);
    return;
  }

  // Cek prefix jika ada
  if (COMMAND_PREFIX && !body.startsWith(COMMAND_PREFIX)) return;

  // Ambil teks pesan (hapus prefix jika ada)
  const userText = COMMAND_PREFIX ? body.slice(COMMAND_PREFIX.length).trim() : body;

  if (!userText) return;

  // Kirim indikator "sedang mengetik"
  const chat = await msg.getChat();
  await chat.sendStateTyping();

  try {
    console.log(`💬 [${chatId}] "${userText}"`);
    const reply = await askGroq(chatId, userText);
    await msg.reply(reply);
    console.log(`🤖 [${chatId}] "${reply.substring(0, 80)}..."`);
  } catch (err) {
    console.error('❌ Error Groq:', err.message);
    await msg.reply('⚠️ Maaf, terjadi kesalahan. Silakan coba lagi.');
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
console.log('🚀 Memulai WhatsApp Bot...');
console.log(`🤖 Bot: ${BOT_NAME}`);
console.log(`🧠 Model: ${GROQ_MODEL}`);
client.initialize();
