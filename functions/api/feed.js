// Pulls Neil's latest X posts and the latest Tokens & Coffee video for neilsisson.com.
// Env (Pages secret): X_BEARER_TOKEN (required for posts; degrades gracefully without it).
// Responses are cached at the Cloudflare edge for an hour via the Cache API.

const USERNAME = 'neilsisson';
const TAG = /#AIBusiness\b/i;
const YT_CHANNEL = 'UCsd3JLTAY7c_QAt24cAuXHw'; // @TokensAndCoffee

const decode = (s) => String(s || '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const newestFirst = (a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1);

async function x(path, token) {
  const r = await fetch('https://api.x.com/2' + path, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('X API ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

async function getPosts(env) {
  const token = env.X_BEARER_TOKEN;
  if (!token) throw new Error('X_BEARER_TOKEN not set');
  const userId = (await x('/users/by/username/' + USERNAME, token)).data.id;
  const res = await x(`/users/${userId}/tweets?max_results=25&exclude=replies,retweets&tweet.fields=created_at`, token);
  return (res.data || []).map((t) => {
    const raw = decode(t.text);
    const text = raw.replace(/\s*https:\/\/t\.co\/\w+/g, '').trim();
    return { id: t.id, t: t.created_at, x: text, link: text !== raw };
  }).sort(newestFirst);
}

async function getEpisode() {
  const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + YT_CHANNEL);
  if (!r.ok) return null;
  const xml = await r.text();
  const entry = (xml.match(/<entry>([\s\S]*?)<\/entry>/) || [])[1];
  if (!entry) return null;
  const pick = (re) => (entry.match(re) || [])[1];
  return {
    id: pick(/<yt:videoId>([^<]+)<\/yt:videoId>/),
    title: decode(pick(/<title>([^<]*)<\/title>/)),
    t: pick(/<published>([^<]+)<\/published>/),
  };
}

export async function onRequestGet(context) {
  const { request, env, waitUntil } = context;
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/feed', request.url).toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const out = { posts: [], challenge: [], episode: null, updated: new Date().toISOString() };

  try {
    const posts = await getPosts(env);
    out.posts = posts.slice(0, 3);
    out.challenge = posts.filter((p) => TAG.test(p.x)).reverse(); // oldest first
  } catch (e) {
    console.error(e);
    out.error = 'posts unavailable';
  }

  try { out.episode = await getEpisode(); } catch (e) { console.error(e); }

  // Cache an hour when posts loaded; only a minute when degraded so a later fix shows quickly.
  const ttl = out.error ? 60 : 3600;
  const res = new Response(JSON.stringify(out), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${ttl}, s-maxage=${ttl}`,
    },
  });
  waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
