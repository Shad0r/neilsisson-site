# neilsisson-site

Static site for neilsisson.com, deployed on Cloudflare Pages via the Git integration (production branch `main`).

- `public/` is the build output directory (no build command).
- `functions/api/feed.js` is a Pages Function that returns latest X posts and the latest Tokens & Coffee episode.
- `public/_redirects` and `public/_headers` replace the old `vercel.json`.
- Secret (set in Pages, never committed): `X_BEARER_TOKEN`. Without it `/api/feed` still returns 200 with an `error` field and the episode.

## Production checks

After a push, compare the short SHA on Pages → Deployments with the tip of main.
The redesign serves its portrait at /img/neil-portrait.png and loads the team cards in the browser.

For /api/feed, check the JSON body as well as the HTTP status. A successful YouTube
episode can accompany an X failure. If the production Functions stream reports
`X_BEARER_TOKEN not set`, add the encrypted secret to the Production environment
and deploy the latest main commit again. The failed response can be cached for
60 seconds. Confirm posts contain IDs and open the matching X status links.
