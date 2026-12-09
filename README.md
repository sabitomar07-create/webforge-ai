# WebForge AI

WebForge AI is a Next.js AI website-builder starter. This phase adds Gemini-powered multi-file generation, AI editing, an in-browser code editor, a sandboxed live preview, and ZIP export.

## Requirements

- Node.js 20.9+
- Google Gemini API key from Google AI Studio

## Run locally

```bash
npm install
cp .env.example .env.local
```

Add your Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

## Phase 2 features

- Gemini `generateContent` integration on the server
- Structured JSON output for a multi-file website project
- Generates `index.html`, `styles.css`, `script.js` and additional project files
- AI chat edits that return a complete updated file set
- File explorer and editable source files
- Sandboxed live preview, desktop/mobile viewport toggle
- Download all project files as a ZIP
- API key stays server-side
- Validated file paths and project output

## Deploy to Vercel

1. Push this project to a GitHub repository.
2. Import that repository into Vercel.
3. Confirm the Vercel framework preset is **Next.js** and leave Root Directory and Output Directory at their defaults (do not set Output Directory to `public`).
4. Add `GEMINI_API_KEY` under Project Settings → Environment Variables (Production, Preview and Development as needed).
5. Optionally set `GEMINI_MODEL` to a supported Gemini model.
6. Deploy and test generation.

## Important limitations

This is a development foundation, not yet a public multi-tenant SaaS. Generated sites currently use static HTML/CSS/vanilla JS, not arbitrary React/Next.js multi-file builds. Preview runs inside a sandboxed iframe. Before public launch, add authentication, database persistence, usage metering, rate limiting, secure build isolation, billing, GitHub OAuth, deployment workflows, automated tests and a security review.

The GitHub connector available in this environment can read and write files in existing repositories but does not expose repository creation. Create a new empty GitHub repository named `webforge-ai` under your account, then import it into Vercel.
