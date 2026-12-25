// Self-contained Vercel Serverless Function for FREE, keyless related quiz images (GET /api/image?q=...)
// Uses English & Telugu Wikipedia + Wikimedia Commons (great for Telugu movies, actors, places & world GK).

const UA = 'LiveKoteswaraQuiz/1.0 (https://github.com/boyasurendra029-alt; quiz image lookup)';
const cache = new Map<string, { url: string; title: string; ts: number }>();
const CACHE_TTL = 1000 * 60 * 60 * 12;

function isBadImage(url: string): boolean {
  if (!url) return true;
  const low = url.toLowerCase();
  return (
    low.includes('disambig') ||
    low.includes('question_book') ||
    low.includes('ambox') ||
    low.includes('commons-logo') ||
    low.includes('wikimedia-logo') ||
    low.includes('no_image') ||
    low.includes('edit-clear') ||
    low.includes('symbol_question') ||
    low.includes('padlock') ||
    low.includes('logo.svg') ||
    low.includes('_logo') ||
    low.includes('.svg') ||
    low.includes('diagram') ||
    low.includes('flowchart') ||
    low.includes('chart') ||
    low.includes('graph') ||
    low.includes('schema') ||
    low.includes('formula') ||
    low.includes('equation') ||
    low.includes('timeline') ||
    low.includes('units_of_time') ||
    low.includes('vector') ||
    low.includes('icon_') ||
    low.includes('blank_map') ||
    low.endsWith('.ogv') ||
    low.endsWith('.webm')
  );
}

async function fetchJson(url: string): Promise<any | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryWikiSummary(lang: 'en' | 'te', title: string): Promise<{ url: string; title: string } | null> {
  const data = await fetchJson(
    `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`
  );
  if (!data || data.type === 'disambiguation') return null;
  const url = (data.thumbnail && data.thumbnail.source) || (data.originalimage && data.originalimage.source) || '';
  if (!url || isBadImage(url)) return null;
  return { url, title: String(data.title || title) };
}

async function tryWikiSearch(lang: 'en' | 'te', query: string): Promise<{ url: string; title: string } | null> {
  const data = await fetchJson(
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=960&pilicense=any`
  );
  const pages = data && data.query && data.query.pages ? Object.values<any>(data.query.pages) : [];
  pages.sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of pages) {
    const url = p && p.thumbnail && p.thumbnail.source;
    if (url && !isBadImage(url)) {
      return { url, title: String(p.title || query) };
    }
  }
  return null;
}

async function tryCommonsSearch(query: string): Promise<{ url: string; title: string } | null> {
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      query + ' filetype:bitmap -diagram -chart -flowchart -graph -logo -icon -map -formula'
    )}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=960`
  );
  const pages = data && data.query && data.query.pages ? Object.values<any>(data.query.pages) : [];
  pages.sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of pages) {
    const info = p && p.imageinfo && p.imageinfo[0];
    if (!info) continue;
    if (info.width && info.width < 280) continue;
    const url = info.thumburl || info.url || '';
    if (url && !isBadImage(url)) {
      return { url, title: String(p.title || query).replace(/^File:/i, '') };
    }
  }
  return null;
}

async function lookupImage(rawQuery: string): Promise<{ url: string; title: string }> {
  const query = rawQuery.trim().slice(0, 100);
  if (!query) return { url: '', title: '' };

  const key = query.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL) {
    return { url: hit.url, title: hit.title };
  }

  const isTelugu = /[\u0C00-\u0C7F]/.test(query);
  let found: { url: string; title: string } | null = null;

  if (isTelugu) {
    found = (await tryWikiSearch('te', query)) || (await tryWikiSearch('en', query));
  } else {
    found =
      (await tryWikiSummary('en', query)) ||
      (await tryWikiSearch('en', query)) ||
      (await tryCommonsSearch(query));
  }

  const result = found || { url: '', title: '' };
  if (cache.size > 500) cache.clear();
  cache.set(key, { ...result, ts: Date.now() });
  return result;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

  let q = '';
  try {
    const u = new URL(req.url || '/', 'http://localhost');
    q = String(u.searchParams.get('q') || '').trim();
  } catch {
    q = String((req.query && req.query.q) || '').trim();
  }

  if (!q) {
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: false, url: '' }));
    return;
  }

  const result = await lookupImage(q);
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: Boolean(result.url), ...result }));
}
