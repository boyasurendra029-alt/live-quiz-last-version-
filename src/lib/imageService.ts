// Free, keyless related image lookup using /api/image (English & Telugu Wikipedia + Wikimedia Commons).
// Maps Telugu quiz topics directly to clear visual subjects so every question gets a real, relevant photo (no ugly diagrams).

const urlCache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();

const STOP_WORDS = new Set([
  'The', 'This', 'That', 'What', 'Which', 'Who', 'Where', 'When', 'How', 'Many',
  'India', 'Indian', 'First', 'Last', 'Most', 'World', 'State', 'City', 'Country',
  'Film', 'Movie', 'Song', 'Music', 'Day', 'Year', 'Time', 'One', 'Two', 'Three',
  'Four', 'Five', 'Ten', 'Formation', 'National', 'Main', 'Total', 'Best', 'Known',
  'Called', 'Named', 'Famous', 'Capital', 'Largest', 'Smallest', 'Biggest', 'Longest',
  'Highest', 'Deepest', 'Fastest', 'Easy', 'Medium', 'Hard', 'System', 'Area', 'Type',
  'Road', 'Stock', 'Market', 'Test', 'Launch', 'Vehicle', 'Exchange', 'Index', 'Mission',
  'Operation', 'Peace', 'Prize', 'Award', 'Nobel', 'Symbol', 'Design', 'Talkie',
  'Founder', 'Author', 'Writer', 'Director', 'Actor', 'Singer', 'Player', 'President',
  'Prime', 'Minister', 'Amendment', 'Constitution', 'Fundamental', 'Duties', 'Number',
  'Periodic', 'Table', 'Level', 'Game', 'Quiz', 'Question', 'Answer', 'Option',
]);

// High-accuracy Telugu -> English photo subject map (checked before generic fallback!)
// Spoiler-free: describes the topic asked about, never the answer.
const TELUGU_VISUAL_MAP: Array<[RegExp, string]> = [
  [/రోజులో|గంటలు|గంటలో|నిమిషాలు|సెకన్లు/, 'Analog clock'],
  [/దశాబ్ద|సంవత్సర|క్యాలెండర్/, 'Calendar'],
  [/సూర్యు|సౌర/, 'Sun'],
  [/చంద్రు|చందమామ/, 'Full moon'],
  [/భూమి/, 'Earth'],
  [/నక్షత్ర/, 'Milky Way'],
  [/ఉగాది|షడ్రుచులు|పచ్చడి/, 'Ugadi'],
  [/లడ్డూ|తిరుమల|తిరుపతి/, 'Venkateswara Temple, Tirumala'],
  [/శ్రీశైలం/, 'Srisailam'],
  [/యాదాద్రి/, 'Yadadri Temple'],
  [/చార్మినార్/, 'Charminar'],
  [/గోల్కొండ/, 'Golconda Fort'],
  [/హుస్సేన్ సాగర్|నెక్లెస్ రోడ్/, 'Hussain Sagar'],
  [/వరంగల్|కాకతీయ/, 'Kakatiya Kala Thoranam'],
  [/రుద్రమదేవి/, 'Warangal Fort'],
  [/అమరావతి|అమరారామం/, 'Amaravati Stupa'],
  [/విశాఖపట్నం|వైజాగ్/, 'Visakhapatnam'],
  [/గోదావరి/, 'Godavari River'],
  [/కృష్ణా/, 'Krishna River'],
  [/నది|జలపాతం/, 'Waterfall'],
  [/సముద్రం|మహాసముద్ర/, 'Ocean'],
  [/ఎడారి/, 'Sahara Desert'],
  [/పర్వతం|ఎవరెస్ట్/, 'Mount Everest'],
  [/ఆవు|పాలు/, 'Cow'],
  [/పులి/, 'Bengal tiger'],
  [/సింహ/, 'Lion'],
  [/ఏనుగు/, 'Indian elephant'],
  [/నెమలి/, 'Indian peafowl'],
  [/చిలుక/, 'Rose-ringed parakeet'],
  [/కళ్ళు|అవయవం/, 'Human eye'],
  [/రక్త|బ్లడ్/, 'Red blood cells'],
  [/మొక్క|కిరణజన్య/, 'Green leaf'],
  [/తామర|పువ్వు/, 'Nelumbo nucifera'],
  [/కోడిగుడ్డు|గుడ్డు/, 'Chicken egg'],
  [/పుచ్చకాయ/, 'Watermelon'],
  [/మామిడి/, 'Mango'],
  [/రూపాయి|పైస/, 'Indian 500-rupee note'],
  [/రైలు/, 'Indian Railways train'],
  [/విమాన/, 'Commercial airplane'],
  [/క్రికెట్/, 'Cricket stadium'],
  [/చెస్|చదరంగం/, 'Chess board'],
  [/ఒలింపిక్/, 'Olympic stadium'],
  [/వర్ణమాల|తెలుగు భాష|అక్షరం/, 'Telugu script'],
  [/బాహుబలి/, 'Baahubali: The Beginning'],
  [/మగధీర/, 'Magadheera'],
  [/పుష్ప/, 'Pushpa: The Rise'],
  [/శ్రీవల్లి/, 'Allu Arjun'],
  [/బుట్ట బొమ్మ|అల వైకుంఠ/, 'Ala Vaikunthapurramuloo'],
  [/అర్జున్ రెడ్డి/, 'Vijay Deverakonda'],
  [/రంగస్థలం/, 'Rangasthalam'],
  [/మాయాబజార్/, 'Mayabazar'],
  [/శంకరాభరణం/, 'Sankarabharanam'],
  [/మహానటి/, 'Mahanati'],
  [/కల్కి/, 'Kalki 2898 AD'],
  [/దేవర/, 'N. T. Rama Rao Jr.'],
  [/సలార్/, 'Salaar: Part 1 – Ceasefire'],
  [/బొమ్మరిల్లు/, 'Bommarillu'],
  [/అతడు|పోకిరి/, 'Mahesh Babu'],
  [/జెర్సీ/, 'Nani (actor)'],
  [/ఘంటసాల/, 'Ghantasala (singer)'],
  [/సిరివెన్నెల/, 'Sirivennela Seetharama Sastry'],
  [/నాటు నాటు/, 'Naatu Naatu'],
  [/భక్త ప్రహ్లాద/, 'Bhakta Prahlada (1931 film)'],
  [/పాట|సంగీత|గాయకు/, 'Microphone concert stage'],
  [/సినిమా/, 'Movie clapperboard'],
  [/నోబెల్/, 'Nobel Prize medal'],
  [/రాజ్యాంగం|సవరణ/, 'Constitution of India'],
  [/పొడుపు కథ/, 'Golden question mark'],
  [/గణితం|కూడిక|గుణకారం|భాగహారం|శాతం|వర్గమూలం|సంఖ్య/, 'Abacus'],
  [/పిరమిడ్/, 'Great Pyramid of Giza'],
  [/ఈఫిల్/, 'Eiffel Tower'],
  [/కంగారూ/, 'Kangaroo'],
  [/గ్రేట్ వాల్/, 'Great Wall of China'],
  [/బుర్జ్ ఖలీఫా/, 'Burj Khalifa'],
  [/కొలోసియం/, 'Colosseum'],
  [/నయాగరా/, 'Niagara Falls'],
  [/శని|గ్రహం/, 'Saturn planet'],
  [/తెల్లని|వెన్న|బంతి/, 'Full moon'],
  [/నిప్పు|అగ్ని/, 'Campfire'],
  [/చెట్టు|అడవి/, 'Forest'],
  [/యుద్ధం/, 'Ancient fort'],
  [/నవల|రచయిత|ప్రబంధం/, 'Open vintage book'],
  [/భారతదేశ|రాజధాని|ఇండియా/, 'India Gate'],
];

const CAT_FALLBACKS: Record<string, string> = {
  movie: 'Movie clapperboard',
  song: 'Microphone concert stage',
  riddle: 'Open vintage book',
  math: 'Abacus',
  world: 'Earth from space',
  gk: 'India Gate',
  science: 'Science laboratory',
  history: 'Ancient fort',
  geo: 'Earth from space',
  geo_in: 'India Gate',
  sport: 'Cricket stadium',
  sports: 'Cricket stadium',
  space: 'Nebula space',
  custom: 'Stage spotlight',
};

export function deriveImageQuery(questionText: string, explicitImg?: string, cat?: string): string {
  // 1. Explicit curated query (highest accuracy, spoiler-free)
  if (explicitImg && explicitImg.trim()) {
    // Replace generic "Mathematics" with colorful real Abacus photo
    if (explicitImg.trim().toLowerCase() === 'mathematics') return 'Abacus';
    return explicitImg.trim();
  }

  const q = String(questionText || '').trim();
  if (!q) return CAT_FALLBACKS[cat || ''] || 'India Gate';

  // 2. Quoted title inside question (e.g. 'RRR', 'Chandrayaan-3', 'Mission Shakti')
  const quoted = q.match(/['"‘’“”]([^'"‘’“”]{2,40})['"‘’“”]/);
  if (quoted && quoted[1]) {
    const inside = quoted[1].trim();
    if (/^[A-Za-z0-9\s\-:&.]+$/.test(inside) && !STOP_WORDS.has(inside) && inside.length >= 2) {
      return inside;
    }
    // Check Telugu quoted title against our visual map
    for (const [re, target] of TELUGU_VISUAL_MAP) {
      if (re.test(inside)) return target;
    }
  }

  // 3. Direct Telugu topic -> crisp English photograph match
  for (const [re, target] of TELUGU_VISUAL_MAP) {
    if (re.test(q)) return target;
  }

  // 4. Meaningful English proper-noun phrase (e.g. "Hussain Sagar", "Sachin Tendulkar")
  const phrases = q.match(/[A-Z][A-Za-z0-9-]*(?:\s+[A-Z][A-Za-z0-9-]*)*/g) || [];
  const filtered = phrases
    .map((p) => p.trim())
    .filter((p) => p.length >= 3 && !STOP_WORDS.has(p));
  if (filtered.length > 0) {
    filtered.sort((a, b) => b.length - a.length);
    return filtered[0];
  }

  // 5. Category visual fallback (always a clean real photo, never a black SVG diagram!)
  return CAT_FALLBACKS[cat || ''] || 'India Gate';
}

function preloadUrl(url: string): Promise<string> {
  return new Promise((resolve) => {
    if (!url) {
      resolve('');
      return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    const done = (ok: boolean) => resolve(ok ? url : '');
    const timer = window.setTimeout(() => done(false), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      done(true);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(false);
    };
    img.src = url;
  });
}

export function fetchRelatedImage(query: string, fallbackCat?: string): Promise<string> {
  const clean = query.trim();
  if (!clean) return Promise.resolve('');
  const key = `${clean.toLowerCase()}::${fallbackCat || ''}`;
  if (urlCache.has(key)) return Promise.resolve(urlCache.get(key) || '');
  if (inflight.has(key)) return inflight.get(key)!;

  const p = (async () => {
    try {
      const tryQuery = async (term: string) => {
        if (!term) return '';
        const r = await fetch(`/api/image?q=${encodeURIComponent(term)}`, {
          cache: 'force-cache',
        });
        if (!r.ok) return '';
        const j = await r.json();
        const rawUrl = j && j.ok && typeof j.url === 'string' ? j.url : '';
        return rawUrl ? await preloadUrl(rawUrl) : '';
      };

      let verified = await tryQuery(clean);
      if (!verified) {
        const fb = CAT_FALLBACKS[fallbackCat || ''] || 'India Gate';
        if (fb.toLowerCase() !== clean.toLowerCase()) {
          verified = await tryQuery(fb);
        }
      }

      urlCache.set(key, verified);
      return verified;
    } catch {
      urlCache.set(key, '');
      return '';
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, p);
  return p;
}
