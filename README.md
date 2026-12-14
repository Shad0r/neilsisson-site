# neilsisson-site

Static site for neilsisson.com, deployed on Cloudflare Pages via the Git integration (production branch `main`).

- `public/` is the build output directory (no build command).
- `functions/api/feed.js` is a Pages Function that returns latest X posts and the latest Tokens & Coffee episode.
- `public/_redirects` and `public/_headers` replace the old `vercel.json`.
- Secret (set in Pages, never committed): `X_BEARER_TOKEN`. Without it `/api/feed` still returns 200 with an `error` field and the episode.
