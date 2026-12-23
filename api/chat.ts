// Self-contained Vercel Serverless Function for keyless YouTube Live Chat (POST /api/chat)
// Paste any active YouTube Live link or 11-char video ID — no API key required.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

interface ChatMessage {
  id: string;
  uid: string;
  name: string;
  photo: string;
  text: string;
  ts: number;
}

interface ChatState {
  mode: 'web' | 'api';
  key?: string;
  ver?: string;
  token?: string;
  chatId?: string;
  pageToken?: string | null;
}

class ChatError extends Error {
  code: string;
  fatal: boolean;
  constructor(code: string, message: string, fatal: boolean) {
    super(message);
    this.code = code;
    this.fatal = fatal;
  }
}

function extractVideoId(input: unknown): string | null {
  if (!input) return null;
  const s = String(input).trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    const host = u.hostname.replace(/^(www\.|m\.)/, '');
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(?:live|shorts|embed|v)\/([\w-]{11})/);
      if (m) return m[1];
    }
  } catch {
    return null;
  }
  return null;
}

function extractJsonObject(str: string, from: number): string | null {
  const start = str.indexOf('{', from);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < str.length; i++) {
    const c = str[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return str.slice(start, i + 1);
    }
  }
  return null;
}

function runsToText(
  runs:
    | Array<{
        text?: string;
        emoji?: { isCustomEmoji?: boolean; shortcuts?: string[]; emojiId?: string };
      }>
    | undefined
): string {
  if (!runs) return '';
  return runs
    .map((r) => {
      if (r.text) return r.text;
      if (r.emoji) {
        if (r.emoji.isCustomEmoji) return (r.emoji.shortcuts && r.emoji.shortcuts[0]) || '';
        return r.emoji.emojiId || '';
      }
      return '';
    })
    .join('');
}

function bigPhoto(url: string | undefined): string {
  if (!url) return '';
  const u = url.startsWith('//') ? 'https:' + url : url;
  return u.replace(/=s\d+/, '=s96');
}

function pickContinuation(
  list: Array<Record<string, { continuation?: string; timeoutMs?: number }>> | undefined
) {
  for (const c of list || []) {
    const d =
      c.invalidationContinuationData ||
      c.timedContinuationData ||
      c.reloadContinuationData ||
      c.liveChatReplayContinuationData;
    if (d && d.continuation) {
      return { token: d.continuation, timeoutMs: d.timeoutMs || 2000 };
    }
  }
  return null;
}

function parseActions(actions: Array<Record<string, any>> | undefined): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const a of actions || []) {
    const item = a.addChatItemAction && a.addChatItemAction.item;
    if (!item) continue;
    const r = item.liveChatTextMessageRenderer || item.liveChatPaidMessageRenderer;
    if (!r) continue;
    const text = runsToText(r.message && r.message.runs).trim();
    if (!text) continue;
    const name = (
      (r.authorName && (r.authorName.simpleText || runsToText(r.authorName.runs))) ||
      'Viewer'
    ).replace(/^@/, '');
    const thumbs = r.authorPhoto && r.authorPhoto.thumbnails;
    out.push({
      id: String(r.id || ''),
      uid: String(r.authorExternalChannelId || name),
      name,
      photo: bigPhoto(thumbs && thumbs.length ? thumbs[thumbs.length - 1].url : ''),
      text,
      ts: Math.round(Number(r.timestampUsec) / 1000) || Date.now(),
    });
  }
  return out;
}

async function webInit(videoId: string) {
  const r = await fetch(
    `https://www.youtube.com/live_chat?is_popout=1&v=${encodeURIComponent(videoId)}`,
    {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: 'CONSENT=YES+1; SOCS=CAI',
      },
    }
  );
  if (!r.ok) throw new ChatError('HTTP', `YouTube page error (${r.status})`, true);
  const html = await r.text();
  const key = (html.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/) || [])[1];
  const ver =
    (html.match(/"INNERTUBE_CONTEXT_CLIENT_VERSION"\s*:\s*"([^"]+)"/) ||
      html.match(/"clientVersion"\s*:\s*"([^"]+)"/) ||
      [])[1] || '2.20240501.00.00';
  const m = html.match(/(?:window\[["']ytInitialData["']\]|var ytInitialData)\s*=\s*/);
  const jsonStr =
    m && typeof m.index === 'number' ? extractJsonObject(html, m.index + m[0].length - 1) : null;
  if (!key || !jsonStr) {
    throw new ChatError(
      'CHAT_UNAVAILABLE',
      'Live chat దొరకలేదు. Live మొదలైందా? Chat ON లో ఉందా? Link సరిగ్గా ఉందా? చూడండి.',
      true
    );
  }
  let data: any;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    throw new ChatError('PARSE', 'YouTube data చదవలేకపోయాం, మళ్లీ try చేస్తున్నాం…', true);
  }
  const lcr = data && data.contents && data.contents.liveChatRenderer;
  if (!lcr) {
    throw new ChatError(
      'CHAT_UNAVAILABLE',
      'ఈ video కి live chat లేదు (live కాదు / chat off / members only).',
      true
    );
  }
  const cont = pickContinuation(lcr.continuations);
  if (!cont) throw new ChatError('CHAT_UNAVAILABLE', 'Chat continuation దొరకలేదు.', true);
  return {
    state: { mode: 'web' as const, key, ver, token: cont.token },
    messages: parseActions(lcr.actions),
    wait: Math.min(cont.timeoutMs || 450, 450),
  };
}

async function webPoll(state: ChatState) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  let r: Response;
  try {
    r = await fetch(
      `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${encodeURIComponent(
        state.key || ''
      )}&prettyPrint=false`,
      {
        method: 'POST',
        cache: 'no-store',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': UA,
          'Accept-Language': 'en-US,en;q=0.9',
        },
        body: JSON.stringify({
          context: { client: { clientName: 'WEB', clientVersion: state.ver, hl: 'en', gl: 'IN' } },
          continuation: state.token,
        }),
      }
    );
  } finally {
    clearTimeout(timer);
  }
  if (!r.ok) throw new ChatError('REINIT', 'reinit', false);
  const j: any = await r.json();
  const lcc = j && j.continuationContents && j.continuationContents.liveChatContinuation;
  if (!lcc) throw new ChatError('REINIT', 'reinit', false);
  const cont = pickContinuation(lcc.continuations);
  if (!cont) throw new ChatError('REINIT', 'reinit', false);
  const messages = parseActions(lcc.actions);
  return {
    state: { mode: 'web' as const, key: state.key, ver: state.ver, token: cont.token },
    messages,
    // Fast adaptive polling: 350ms when active, 600ms when idle
    wait: messages.length > 0 ? 350 : 600,
  };
}

async function ytApi(
  apiPath: string,
  params: Record<string, string | number | null | undefined>,
  key: string
) {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + apiPath);
  Object.keys(params).forEach((k) => {
    const val = params[k];
    if (val != null) u.searchParams.set(k, String(val));
  });
  u.searchParams.set('key', key);
  const r = await fetch(u);
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (j.error && j.error.message) || `YouTube API error (${r.status})`;
    const quota = /quota/i.test(msg);
    throw new ChatError(
      'API_ERROR',
      'API: ' + msg + (quota ? ' — daily quota అయిపోయింది, API key లేకుండా try చేయండి.' : ''),
      true
    );
  }
  return j;
}

function apiMessages(items: Array<any> | undefined): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const it of items || []) {
    const sn = it.snippet || {};
    if (sn.type !== 'textMessageEvent') continue;
    const text = String(
      (sn.textMessageDetails && sn.textMessageDetails.messageText) || sn.displayMessage || ''
    ).trim();
    if (!text) continue;
    const a = it.authorDetails || {};
    out.push({
      id: String(it.id || ''),
      uid: String(a.channelId || a.displayName || ''),
      name: String(a.displayName || 'Viewer').replace(/^@/, ''),
      photo: String(a.profileImageUrl || ''),
      text,
      ts: Date.parse(sn.publishedAt) || Date.now(),
    });
  }
  return out;
}

async function apiInit(videoId: string, apiKey: string) {
  const j = await ytApi('videos', { part: 'liveStreamingDetails', id: videoId }, apiKey);
  const chatId =
    j.items &&
    j.items[0] &&
    j.items[0].liveStreamingDetails &&
    j.items[0].liveStreamingDetails.activeLiveChatId;
  if (!chatId) {
    throw new ChatError(
      'CHAT_UNAVAILABLE',
      'Live chat దొరకలేదు (live మొదలవ్వలేదు లేదా video ID తప్పు).',
      true
    );
  }
  return apiPoll({ mode: 'api', chatId, pageToken: null }, apiKey);
}

async function apiPoll(state: ChatState, apiKey: string) {
  const j = await ytApi(
    'liveChat/messages',
    {
      liveChatId: state.chatId,
      part: 'snippet,authorDetails',
      maxResults: 200,
      pageToken: state.pageToken,
    },
    apiKey
  );
  return {
    state: { mode: 'api' as const, chatId: state.chatId, pageToken: j.nextPageToken },
    messages: apiMessages(j.items),
    wait: Math.max(1500, Math.min(j.pollingIntervalMillis || 2500, 3000)),
  };
}

async function readJsonBody(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: any) => {
      raw += String(chunk);
      if (raw.length > 100_000) raw = raw.slice(0, 100_000);
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, fatal: true, message: 'Method not allowed' }));
    return;
  }

  const body = await readJsonBody(req);
  const apiKey = String(body.apiKey || process.env.YT_API_KEY || '').trim();
  const videoId = extractVideoId(body.video);

  const sendJson = (payload: Record<string, any>) => {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(payload));
  };

  if (!videoId) {
    sendJson({ ok: false, fatal: true, message: 'YouTube live link / video ID సరిగ్గా లేదు.' });
    return;
  }

  const state: ChatState | null = body.state && body.state.mode ? body.state : null;
  try {
    let result;
    let initial = false;
    if (!state) {
      initial = true;
      result = apiKey ? await apiInit(videoId, apiKey) : await webInit(videoId);
    } else if (state.mode === 'api') {
      result = await apiPoll(state, apiKey);
    } else {
      result = await webPoll(state);
    }
    sendJson({ ok: true, initial, videoId, ...result });
  } catch (e: any) {
    if (e && e.code === 'REINIT') {
      sendJson({ ok: false, reinit: true, message: 'reconnecting…' });
      return;
    }
    sendJson({
      ok: false,
      fatal: !!(e && e.fatal),
      message: (e && e.message) || 'Unknown error',
    });
  }
}
