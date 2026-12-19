# Setup

## Requirements

- Node.js 22+
- A free Google AI Studio API key: https://aistudio.google.com/apikey
- A free Supabase project: https://supabase.com/dashboard

## Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create the env file and fill in the keys (variables are documented in `.env.example`):
   ```bash
   cp .env.example .env
   ```
3. Check the connections and list the Gemini models available to your key:
   ```bash
   npm run smoke
   ```
4. `GEMINI_MODEL` defaults to `gemini-3.5-flash` in `.env.example`. If you change it, run `npm run smoke` again: a listed model can still be blocked or have no free-tier quota.

5. In the Supabase SQL Editor, run `supabase/migrations/001_kb_sections.sql` once.
6. Index the knowledge base: `npm run index-kb`.

## Notes

- `.env` is git-ignored. Never commit it.
- Supabase pauses free projects after about a week without activity. Resume the project from the dashboard if the smoke test cannot reach it.
