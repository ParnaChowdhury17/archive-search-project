# Amrita Bazar Patrika Archive Search

Semantic search over 1939–1946 issues of the *Amrita Bazar Patrika*. Live at
https://archive-search-project.vercel.app.

## How it works

1. The browser turns the query into a 384-number vector with
   `Xenova/all-MiniLM-L6-v2` ([lib/embed.ts](lib/embed.ts)). The library
   (transformers.js 2.17.2) and the model (~23 MB) are served from `public/`,
   so the site depends on no CDN; the browser caches them after the first visit.
2. The page posts the query and vector to [`/api/search`](app/api/search/route.ts),
   which calls the Supabase function `search_archive`. It blends meaning
   (vector) and exact-word (full-text) matches and returns the best passage
   from each page.
3. The API uses the Supabase **publishable** key. Row-level security keeps the
   tables closed; that key can only call `search_archive`.

Page scans are served by the British Library Endangered Archives Programme (EAP262).

## Run locally

Create `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=...
```

Then:

```bash
npm install
npm run dev
```

## Deploy

Vercel builds every push to the `gh-pages` branch and needs
`NEXT_PUBLIC_SUPABASE_URL` in its project settings. The service role key is not
used by the site.
