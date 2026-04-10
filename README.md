# Code EZ — MD to PPTX Generator
> Hackathon 2026 · AI-powered Markdown → PowerPoint pipeline

## 🏗 Architecture

```
User uploads .md file
        │
        ▼
┌──────────────────────┐
│  Frontend (index.html)│  Static HTML served by Express
│  Upload / Paste UI   │  Drag & drop or paste markdown
└──────────┬───────────┘
           │ POST /api/generate
           ▼
┌──────────────────────┐
│  markdownParser.js   │  Parse headings, bullets, tables, numeric blocks
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  aiStructurer.js     │  Groq LLaMA-3.3-70b → 10–15 slide JSON plan
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  pptxGenerator.js    │  pptxgenjs → themed .pptx buffer
└──────────┬───────────┘
           │
           ▼
     .pptx download
```

### Slide Types Supported
- `title` — Large title + subtitle
- `agenda` — Numbered list with separators
- `executive_summary` — Highlighted bullet points
- `content_bullets` — Standard bullet slide
- `content_two_col` — Two-column comparison card
- `data_chart` — Bar/line/pie/area chart from extracted data
- `data_table` — Formatted data table with header
- `infographic_process` — Step-by-step flow boxes with arrows
- `infographic_comparison` — VS-style two-panel comparison
- `key_takeaways` — Accent-bar highlight cards
- `conclusion` — Message box + supporting bullets

## 🚀 Local Setup

```bash
# 1. Clone and enter
git clone <your-repo-url>
cd codez-pptx-generator

# 2. Install backend deps
cd backend
npm install

# 3. Set env variables
cp .env.example .env
# Edit .env → add your GROQ_API_KEY

# 4. Run
npm start
# Server starts on http://localhost:3000
# Frontend is served automatically at the same URL
```

## ☁️ Deploy on Render

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo
4. Settings:
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && npm start`
   - **Root Directory:** `.` (leave blank)
5. Environment Variables:
   - `GROQ_API_KEY` → your Groq API key
6. Click **Deploy**

The `render.yaml` in root handles this automatically if you use Render's Blueprint deploy.

## 🔑 Getting a Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up / log in
3. API Keys → Create new key
4. Copy and paste into Render env vars

## 📋 API Reference

### `POST /api/generate`

**Option A — File upload:**
```
Content-Type: multipart/form-data
Body: mdFile = <.md file, max 5MB>
```

**Option B — Raw text:**
```json
Content-Type: application/json
Body: { "markdown": "# Your content here..." }
```

**Response:**
- `200 OK` → `.pptx` binary file
- Headers: `X-Slide-Count`, `X-Title`
- `400` → validation error
- `500` → generation error

### `GET /api/health`
Returns `{ "status": "ok" }`

## 📁 Project Structure

```
codez-pptx-generator/
├── backend/
│   ├── server.js           # Express server, routes
│   ├── markdownParser.js   # Markdown → structured data
│   ├── aiStructurer.js     # Groq AI → slide JSON plan
│   ├── pptxGenerator.js    # pptxgenjs → .pptx buffer
│   ├── package.json
│   └── .env.example
├── frontend/
│   └── public/
│       └── index.html      # Full UI (single file)
├── render.yaml             # Render deploy config
└── README.md
```

## 🎨 Design Language (Slide Master)

- **Background:** `#0A1628` (dark navy)
- **Accent:** `#D4A843` (gold)
- **Secondary:** `#1E8C8C` (teal)
- **Fonts:** Calibri (titles), Calibri Light (body)
- **Max 2 fonts, max 5 bullets/slide, no walls of text**
- Every slide: top gold bar + bottom gold line for consistency

## ✅ Hackathon Checklist

- [x] Accepts `.md` file input (up to 5MB)
- [x] 10–15 slides per output
- [x] Slide Master design language applied
- [x] Charts auto-generated from numerical data
- [x] Tables rendered from tabular data
- [x] Process/comparison infographics
- [x] Title → Agenda → Exec Summary → Content → Charts → Conclusion
- [x] Valid `.pptx` (pptxgenjs, compatible with PowerPoint, Google Slides, LibreOffice)
- [x] Groq LLaMA-3.3-70b for AI orchestration
- [x] Modular architecture (parser / AI structurer / renderer separated)
- [x] Graceful error handling + fallback structure
- [x] Deployed on Render
