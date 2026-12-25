import type { ActiveQuestion, BoardEntry, CustomQuestion } from '../types';

export const TIER_NAMES = ['EASY', 'MEDIUM', 'HARD', 'EXPERT', 'LEGEND'] as const;

export const tierOf = (levelIndex: number): number => Math.min(4, Math.floor(levelIndex / 10));

export const LS = {
  get<T>(k: string, fallback: T): T {
    try {
      const v = localStorage.getItem(k);
      return v == null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* ignore quota errors */
    }
  },
};

export function fmtINR(n: number): string {
  return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
}

export function fmtShort(n: number): string {
  if (n >= 1e7) return '₹' + +(n / 1e7).toFixed(2) + ' Cr';
  if (n >= 1e5) return '₹' + +(n / 1e5).toFixed(2) + ' L';
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function hueFromString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 360;
  }
  return h;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function extractVideoId(input: string): string | null {
  const s = String(input || '').trim();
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

const EMOJI_CHOICE_MAP: Array<[RegExp, number]> = [
  [/[\u{1F170}\u{1F1E6}]/u, 0], // 🅰 / 🇦
  [/[\u{1F171}\u{1F1E7}]/u, 1], // 🅱 / 🇧
  [/[\u{1F1E8}]/u, 2], // 🇨
  [/[\u{1F1E9}]/u, 3], // 🇩
  [/1\u20E3/u, 0], // 1️⃣
  [/2\u20E3/u, 1], // 2️⃣
  [/3\u20E3/u, 2], // 3️⃣
  [/4\u20E3/u, 3], // 4️⃣
];

export function parseChoice(text: string): number {
  const raw = String(text || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/g, '')
    .trim();
  if (!raw) return -1;

  // Check standalone letter / regional / keycap emojis (e.g. 🅰️, 🅱️, 🇦, 1️⃣)
  const strippedEmojiOnly = raw.replace(/\s+/g, '');
  if (strippedEmojiOnly.length <= 4) {
    for (const [re, idx] of EMOJI_CHOICE_MAP) {
      if (re.test(strippedEmojiOnly)) return idx;
    }
  }

  let t = raw
    // Strip leading @reply mention when someone replies in YouTube chat
    .replace(/^@[^\s]+\s+/, '')
    // Remove emojis/symbols so messages like "a 🔥", "b ✅", "c 👍" still count
    .replace(/[\p{Extended_Pictographic}\u20E3]/gu, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  if (!t || t.length > 40) return -1;

  // Strip wrapping markdown/punctuation symbols (#a, *b*, "c", (d), a., b!, c?, d,)
  t = t.replace(/^[#*_'`",.;:!?\s]+/, '').replace(/[#*_'`",.;:!?\s]+$/, '').trim();
  if (!t) return -1;

  // Handle single/repeated letters (a, aa, b, bb, c, d), digits (1-4), and common chat prefixes/suffixes
  const m = t.match(
    /^(?:(?:my\s+)?(?:option|opt|op|answer|ans|choice)(?:\s+is)?|is)?\s*[:\-=.]?\s*[(\[]?\s*(?:([abcd])\1*|([1-4]))\s*[)\]]?(?:\s*(?:[:\-=.]?\s*(?:sir|bro|anna|akka|garu|boss|maam|mam|pls|please|answer|ans|option|opt|final|lock|correct|sure|hai|hi)))?$/
  );
  if (!m) {
    // Also accept simple exact Telugu phonetic letters for A, B, C, D
    const teluguMap: Record<string, number> = { 'ఎ': 0, 'ఏ': 0, 'బి': 1, 'బీ': 1, 'సి': 2, 'సీ': 2, 'డి': 3, 'డీ': 3 };
    return Object.prototype.hasOwnProperty.call(teluguMap, t) ? teluguMap[t] : -1;
  }

  const c = m[1] || m[2];
  return 'abcd'.indexOf(c) >= 0 ? 'abcd'.indexOf(c) : parseInt(c, 10) - 1;
}

export function parseCustomQuestions(text: string): CustomQuestion[] {
  if (!text || !text.trim()) return [];
  try {
    const arr = JSON.parse(text);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (x): x is CustomQuestion =>
        Boolean(x) &&
        typeof x.q === 'string' &&
        Array.isArray(x.o) &&
        x.o.length === 4 &&
        x.o.every((o: unknown) => typeof o === 'string')
    );
  } catch {
    return [];
  }
}

export function getPrizes(): number[] {
  if (Array.isArray(window.PRIZES) && window.PRIZES.length >= 50) return window.PRIZES;
  return Array.from({ length: 50 }, (_, i) => (i + 1) * 1000);
}

export function getBankCounts(): { staticCount: number; genCount: number; total: number } {
  const qs = window.QUESTIONS || [[], [], [], [], []];
  const gs = window.GENERATED || [[], [], [], [], []];
  const staticCount = qs.reduce((acc, a) => acc + (a ? a.length : 0), 0);
  const genCount = gs.reduce((acc, a) => acc + (a ? a.length : 0), 0);
  return { staticCount, genCount, total: staticCount + genCount };
}

interface CandidateItem {
  q: string;
  o?: string[];
  a?: string;
  d?: string[];
  cat: string;
  img?: string;
}

function candidatesForTier(tier: number, custom: CustomQuestion[]): CandidateItem[] {
  const out: CandidateItem[] = [];
  const staticTier = (window.QUESTIONS && window.QUESTIONS[tier]) || [];
  const genTier = (window.GENERATED && window.GENERATED[tier]) || [];
  staticTier.forEach((x) => out.push({ q: x.q, o: x.o, cat: x.cat || 'gk', img: x.img }));
  genTier.forEach((g) => out.push({ q: g.q, a: g.a, d: g.d, cat: g.cat }));
  custom.forEach((c) => {
    if (!c.level || tierOf(Number(c.level) - 1) === tier) {
      out.push({ q: c.q, o: c.o, cat: 'custom', img: c.img });
    }
  });
  const seen = new Set<string>();
  return out.filter((c) => (seen.has(c.q) ? false : (seen.add(c.q), true)));
}

export function pickQuestion(
  level: number,
  custom: CustomQuestion[],
  sessionUsed: Set<string>,
  usedSet: Set<string>,
  catCount: Record<string, number>,
  lastCat: string | null
): ActiveQuestion {
  const tier = tierOf(level);
  const tierCandidates = candidatesForTier(tier, custom);
  const all = tierCandidates.filter((c) => !sessionUsed.has(c.q));
  let fresh = all.filter((c) => !usedSet.has(c.q));
  if (!fresh.length) {
    tierCandidates.forEach((c) => usedSet.delete(c.q));
    fresh = all;
  }
  const capOk = (c: CandidateItem) =>
    c.cat === 'gk' || c.cat === 'custom' || (catCount[tier + ':' + c.cat] || 0) < 2;
  let pool = fresh.filter((c) => c.cat !== lastCat && capOk(c));
  if (!pool.length) pool = fresh.filter((c) => c.cat !== lastCat);
  if (!pool.length) pool = fresh;
  if (!pool.length) pool = tierCandidates;

  const item = pool[Math.floor(Math.random() * pool.length)];
  if (!item) {
    return {
      q: 'భారతదేశ రాజధాని ఏది?',
      opts: shuffle([
        { t: 'న్యూఢిల్లీ', correct: true },
        { t: 'ముంబై', correct: false },
        { t: 'హైదరాబాద్', correct: false },
        { t: 'చెన్నై', correct: false },
      ]),
      correct: 0,
      cat: 'gk',
      tier,
    };
  }

  sessionUsed.add(item.q);
  usedSet.add(item.q);
  LS.set('kbc2.used', Array.from(usedSet).slice(-3000));
  catCount[tier + ':' + item.cat] = (catCount[tier + ':' + item.cat] || 0) + 1;

  let opts;
  if (item.o && item.o.length === 4) {
    opts = item.o.map((t, i) => ({ t, correct: i === 0 }));
  } else {
    const distractors = shuffle(Array.from(new Set((item.d || []).filter((x) => x !== item.a)))).slice(0, 3);
    opts = [{ t: item.a || '', correct: true }, ...distractors.map((t) => ({ t, correct: false }))];
  }
  const shuffled = shuffle(opts);
  return {
    q: item.q,
    opts: shuffled,
    correct: shuffled.findIndex((o) => o.correct),
    cat: item.cat,
    tier,
    img: item.img,
  };
}

export function sortBoard(board: Record<string, Omit<BoardEntry, 'uid'>>): BoardEntry[] {
  return Object.keys(board)
    .map((uid) => ({ uid, ...board[uid] }))
    .filter((u) => u.total > 0)
    .sort((a, b) => b.total - a.total || a.first - b.first);
}
