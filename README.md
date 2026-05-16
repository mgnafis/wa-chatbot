# 🤖 WhatsApp Chatbot + Groq AI

Chatbot WhatsApp menggunakan `whatsapp-web.js` dan Groq AI, siap deploy ke Railway.

---

## ✨ Fitur

- 💬 **Balas pesan otomatis** dengan AI (Groq + Llama3)
- 🧠 **Ingat percakapan** (conversation history per chat)
- 🔄 **!reset** — reset percakapan
- ❓ **!help** — tampilkan panduan
- 🌐 **Dashboard web** untuk scan QR Code
- 🚀 **Siap deploy** ke Railway

---

## 🚀 Cara Pakai (Lokal)

### 1. Install dependencies
```bash
npm install
```

### 2. Setup environment
```bash
cp .env.example .env
# Edit .env dan isi GROQ_API_KEY
```

### 3. Jalankan bot
```bash
npm start
```

### 4. Scan QR Code
Buka browser ke `http://localhost:3000` dan scan QR Code dengan WhatsApp.

---

## 🔑 Dapatkan Groq API Key

1. Buka https://console.groq.com
2. Daftar/login akun
3. Pergi ke **API Keys** → **Create API Key**
4. Copy key dan paste ke `.env`

---

## ☁️ Deploy ke Railway

### Cara 1: Via GitHub
1. Push project ini ke GitHub
2. Buka https://railway.app → **New Project** → **Deploy from GitHub**
3. Pilih repo ini
4. Tambahkan **Environment Variables**:
   - `GROQ_API_KEY` = (API key kamu)
   - `BOT_NAME` = (nama bot)
   - `BOT_PERSONA` = (kepribadian bot)
5. Deploy!
6. Buka URL Railway yang diberikan untuk scan QR

### Cara 2: Via Railway CLI
```bash
npm install -g @railway/cli
railway login
railway init
railway up
railway variables set GROQ_API_KEY=your_key_here
```

---

## ⚙️ Environment Variables

| Variable | Default | Keterangan |
|----------|---------|------------|
| `GROQ_API_KEY` | _(wajib)_ | API key dari console.groq.com |
| `GROQ_MODEL` | `llama3-8b-8192` | Model Groq yang digunakan |
| `BOT_NAME` | `Asisten AI` | Nama bot |
| `BOT_PERSONA` | _(lihat .env.example)_ | Kepribadian/instruksi bot |
| `COMMAND_PREFIX` | _(kosong)_ | Prefix perintah, misal `!ai` |
| `PORT` | `3000` | Port web server |

---

## 📋 Model Groq yang Tersedia

| Model | Keterangan |
|-------|------------|
| `llama3-8b-8192` | Cepat, efisien (default) |
| `llama3-70b-8192` | Lebih pintar, lebih lambat |
| `mixtral-8x7b-32768` | Context panjang |
| `gemma-7b-it` | Google Gemma |

---

## ⚠️ Catatan Penting

- **whatsapp-web.js** menggunakan metode tidak resmi (via browser)
- Sesi tersimpan di folder `session/` — jangan commit ke Git
- Di Railway, sesi **tidak persisten** setelah restart — harus scan QR ulang
- Untuk produksi skala besar, gunakan **WhatsApp Business API (Cloud API)** resmi

---

## 📁 Struktur Proyek

```
wa-chatbot/
├── src/
│   └── index.js       # Main bot logic
├── public/
│   └── index.html     # Dashboard scan QR
├── .env.example       # Template environment
├── .gitignore
├── nixpacks.toml      # Config Puppeteer untuk Railway
├── railway.json       # Config Railway
└── package.json
```
