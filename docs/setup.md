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
4. Set `GEMINI_MODEL` in `.env` to a model from that list and run `npm run smoke` again to confirm it answers.

## Notes

- `.env` is git-ignored. Never commit it.
- Supabase pauses free projects after about a week without activity. Resume the project from the dashboard if the smoke test cannot reach it.
