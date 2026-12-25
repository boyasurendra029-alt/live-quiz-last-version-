import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type {
  ActiveQuestion,
  BoardEntry,
  ChatMessage,
  ChatStatus,
  CustomQuestion,
  QuizConfig,
  StageState,
  TickerItem,
  ViewerAnswer,
} from './types';
import { getThemeById } from './lib/themes';
import { DEFAULT_STUDIO_SETTINGS, type StudioSettings } from './lib/studioConfig';
import {
  extractVideoId,
  getPrizes,
  LS,
  parseChoice,
  parseCustomQuestions,
  pickQuestion,
  sortBoard,
} from './lib/quizUtils';
import { DemoChatClient, YouTubeChatClient, type ChatSource } from './lib/chatClient';
import { deriveImageQuery, fetchRelatedImage } from './lib/imageService';
import { BroadcastStage } from './components/BroadcastStage';
import { SetupScreen } from './components/SetupScreen';
import { HostPanel } from './components/HostPanel';

const CANCEL = Symbol('CANCEL');
const FX_COLORS = ['#ffd452', '#ff9d00', '#38bdf8', '#fb7185', '#34d399', '#a78bfa', '#ffffff'];

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  drag: number;
  rot: number;
  vr: number;
  s: number;
  c: string;
  life: number;
  coin?: boolean;
  spark?: boolean;
}

const DEFAULT_CFG: QuizConfig = {
  video: '',
  apiKey: '',
  qTime: 45,
  totalQ: 50,
  startQ: 1,
  name: 'LIVE కోటీశ్వర QUIZ',
  speak: false,
  keep: false,
  custom: '',
};

const INITIAL_STAGE: StageState = {
  phase: 'idle',
  level: 0,
  totalQ: 50,
  prize: 1000,
  prevPrize: 0,
  question: null,
  questionImage: '',
  revealedOpts: 0,
  timerSec: 45,
  timerFrac: 1,
  lockBlinkIndex: -1,
  optionCounts: [0, 0, 0, 0],
  answeredCount: 0,
  playerCount: 0,
  ticker: [],
  winners: [],
  leaderboard: [],
  flashUids: new Set(),
  showPanel: false,
  paused: false,
  introDisplayPrize: 0,
  introLanded: false,
  earnAnimated: false,
  fxFlash: 'none',
};

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const speed = Math.max(1, parseFloat(params.get('fast') || '1') || 1);

  const [config, setConfig] = useState<QuizConfig>(() => ({
    ...DEFAULT_CFG,
    ...LS.get<Partial<QuizConfig>>('kbc2.cfg', {}),
  }));
  const [setupOpen, setSetupOpen] = useState<boolean>(params.get('autostart') !== 'demo');
  const [setupErr, setSetupErr] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [chatStatus, setChatStatus] = useState<ChatStatus>({ level: 'idle', text: 'Not connected' });
  const [stage, setStage] = useState<StageState>(() => {
    const savedBoard = LS.get<Record<string, Omit<BoardEntry, 'uid'>>>('kbc2.board', {});
    return {
      ...INITIAL_STAGE,
      leaderboard: sortBoard(savedBoard),
    };
  });
  const [studio, setStudio] = useState<StudioSettings>(() => {
    const saved = LS.get<Partial<StudioSettings>>('kbc2.studio', {});
    const merged: StudioSettings = { ...DEFAULT_STUDIO_SETTINGS, ...saved };
    // Upgrade earlier auto-saved slow 8s default when user hasn't configured scroll speed yet
    if (saved.overlayScrollSpeed === undefined && saved.overlayHoldSec === 8) {
      merged.overlayHoldSec = DEFAULT_STUDIO_SETTINGS.overlayHoldSec;
    }
    // Upgrade earlier small 220/420px picture height default to hero 560px + Bottom Top 10
    if (saved.showBottomTop10 === undefined) {
      merged.qImageHeight = DEFAULT_STUDIO_SETTINGS.qImageHeight;
      merged.showBottomTop10 = true;
      merged.showTop10Screen = false;
      merged.showTop3 = false;
      merged.showRecent = false;
    }
    return merged;
  });
  const showDustRef = useRef<boolean>(studio.showDust);
  const overlayHoldRef = useRef<number>(studio.overlayHoldSec);
  const showWinnersRef = useRef<boolean>(studio.showWinnersScreen);
  const showPrizeMoneyRef = useRef<boolean>(studio.showPrizeMoneyScreen);
  const showTop10Ref = useRef<boolean>(studio.showTop10Screen);
  const scrollListenerRef = useRef<{
    phase: 'winners' | 'earn';
    resolve: (didScroll: boolean) => void;
  } | null>(null);
  const scrollDoneCacheRef = useRef<{ phase: 'winners' | 'earn'; didScroll: boolean } | null>(null);
  useEffect(() => {
    showDustRef.current = studio.showDust;
  }, [studio.showDust]);
  useEffect(() => {
    overlayHoldRef.current = studio.overlayHoldSec;
  }, [studio.overlayHoldSec]);
  useEffect(() => {
    showWinnersRef.current = studio.showWinnersScreen;
  }, [studio.showWinnersScreen]);
  useEffect(() => {
    showPrizeMoneyRef.current = studio.showPrizeMoneyScreen;
  }, [studio.showPrizeMoneyScreen]);
  useEffect(() => {
    showTop10Ref.current = studio.showTop10Screen;
  }, [studio.showTop10Screen]);

  const handleOverlayScrollComplete = useCallback(
    (phase: 'winners' | 'earn', didScroll: boolean) => {
      if (scrollListenerRef.current && scrollListenerRef.current.phase === phase) {
        const fn = scrollListenerRef.current.resolve;
        scrollListenerRef.current = null;
        fn(didScroll);
      } else {
        scrollDoneCacheRef.current = { phase, didScroll };
      }
    },
    []
  );
  const [showSafeGuide, setShowSafeGuide] = useState(false);
  const [showYtMock, setShowYtMock] = useState(false);
  const [cleanMode, setCleanMode] = useState(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [sfxVol, setSfxVol] = useState(0.9);
  const [musicVol, setMusicVol] = useState(0.55);
  const [scale, setScale] = useState(0.45);
  const [usedCount, setUsedCount] = useState<number>(() => LS.get<string[]>('kbc2.used', []).length);

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxPartsRef = useRef<FxParticle[]>([]);
  const fxRunningRef = useRef(false);

  // Mutable engine refs for smooth pause/skip/cancel async loops
  const runIdRef = useRef(0);
  const pausedRef = useRef(false);
  const skipRef = useRef(false);
  const acceptingRef = useRef(false);
  const activeQRef = useRef<ActiveQuestion | null>(null);
  const answersRef = useRef<Map<string, ViewerAnswer>>(new Map());
  const playersRef = useRef<Set<string>>(new Set());
  const boardRef = useRef<Record<string, Omit<BoardEntry, 'uid'>>>(
    LS.get<Record<string, Omit<BoardEntry, 'uid'>>>('kbc2.board', {})
  );
  const usedSetRef = useRef<Set<string>>(new Set(LS.get<string[]>('kbc2.used', [])));
  const sessionUsedRef = useRef<Set<string>>(new Set());
  const catCountRef = useRef<Record<string, number>>({});
  const lastCatRef = useRef<string | null>(null);
  const customRef = useRef<CustomQuestion[]>([]);
  const cfgRef = useRef<QuizConfig>(config);
  const tickerRef = useRef<TickerItem[]>([]);
  const chatRef = useRef<ChatSource | null>(null);
  const qStartRef = useRef(0);
  const lastPopRef = useRef(0);
  const phaseRef = useRef(stage.phase);
  const levelRef = useRef(0);

  useEffect(() => {
    phaseRef.current = stage.phase;
  }, [stage.phase]);

  // Responsive stage scaling (desktop reserves space for Host Studio rail unless in Clean OBS mode)
  const recalcScale = useCallback(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isDesktop = w >= 1024 && !cleanMode && !setupOpen;
    const availW = isDesktop ? w - 410 : w - (cleanMode ? 0 : 16);
    const availH = h - (cleanMode ? 0 : 28);
    const next = Math.max(0.2, Math.min(availW / 1080, availH / 1920));
    setScale(next);
  }, [cleanMode, setupOpen]);

  useEffect(() => {
    recalcScale();
    window.addEventListener('resize', recalcScale);
    return () => window.removeEventListener('resize', recalcScale);
  }, [recalcScale]);

  // Ambient floating golden dust + confetti / coins / fireworks canvas loop
  const dustRef = useRef<Array<{ x: number; y: number; vy: number; vx: number; r: number; a: number }>>([]);
  const triggerBeat = useCallback((kind: 'gold' | 'green' | 'lock') => {
    if (kind !== 'green') return;
    setStage((s) => ({ ...s, fxFlash: 'green' }));
    window.setTimeout(() => {
      setStage((s) => ({ ...s, fxFlash: 'none' }));
    }, 900);
  }, []);

  const kickFx = useCallback(() => {
    if (fxRunningRef.current) return;
    fxRunningRef.current = true;
    const step = () => {
      const canvas = fxCanvasRef.current;
      if (!canvas) {
        fxRunningRef.current = false;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        fxRunningRef.current = false;
        return;
      }
      ctx.clearRect(0, 0, 1080, 1920);

      // Draw gentle rising golden dust motes when enabled
      if (showDustRef.current) {
        for (const d of dustRef.current) {
          d.y += d.vy;
          d.x += d.vx;
          if (d.y < -20) {
            d.y = 1940;
            d.x = Math.random() * 1080;
          }
          if (d.x < -10) d.x = 1090;
          if (d.x > 1090) d.x = -10;
          ctx.save();
          ctx.globalAlpha = d.a;
          ctx.fillStyle = '#ffe58f';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      fxPartsRef.current = fxPartsRef.current.filter((p) => p.life > 0 && p.y < 2000);
      for (const p of fxPartsRef.current) {
        p.vy += p.g;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 1;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 30);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        if (p.coin) {
          ctx.scale(Math.abs(Math.cos(p.rot * 2)) * 0.8 + 0.2, 1);
          ctx.beginPath();
          ctx.arc(0, 0, p.s, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9a5200';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (p.spark) {
          ctx.beginPath();
          ctx.arc(0, 0, p.s, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        }
        ctx.restore();
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    dustRef.current = Array.from({ length: 34 }, () => ({
      x: Math.random() * 1080,
      y: Math.random() * 1920,
      vy: -(0.35 + Math.random() * 0.9),
      vx: (Math.random() - 0.5) * 0.45,
      r: 2 + Math.random() * 4.5,
      a: 0.14 + Math.random() * 0.28,
    }));
    kickFx();
  }, [kickFx]);

  const confetti = useCallback(
    (n: number, x: number, y: number, spread: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * spread - spread / 2 - Math.PI / 2;
        const v = 8 + Math.random() * 15;
        fxPartsRef.current.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 0.35,
          drag: 0.992,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.4,
          s: 12 + Math.random() * 14,
          c: FX_COLORS[(Math.random() * FX_COLORS.length) | 0],
          life: 140 + Math.random() * 80,
        });
      }
      kickFx();
    },
    [kickFx]
  );

  const confettiRain = useCallback(
    (n: number) => {
      for (let i = 0; i < n; i++) {
        fxPartsRef.current.push({
          x: Math.random() * 1080,
          y: -30 - Math.random() * 400,
          vx: (Math.random() - 0.5) * 3,
          vy: 2 + Math.random() * 4,
          g: 0.05,
          drag: 1,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.3,
          s: 12 + Math.random() * 14,
          c: FX_COLORS[(Math.random() * FX_COLORS.length) | 0],
          life: 360 + Math.random() * 100,
        });
      }
      kickFx();
    },
    [kickFx]
  );

  const coinShower = useCallback(
    (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 2.4 - 1.2 - Math.PI / 2;
        const v = 10 + Math.random() * 16;
        fxPartsRef.current.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 0.55,
          drag: 0.99,
          rot: Math.random() * 6,
          vr: 0.25 + Math.random() * 0.2,
          s: 13 + Math.random() * 9,
          c: Math.random() < 0.5 ? '#ffd452' : '#f59e0b',
          life: 110 + Math.random() * 40,
          coin: true,
        });
      }
      kickFx();
    },
    [kickFx]
  );

  const firework = useCallback(
    (x: number, y: number) => {
      const c = FX_COLORS[(Math.random() * FX_COLORS.length) | 0];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const v = 4 + Math.random() * 9;
        fxPartsRef.current.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 0.12,
          drag: 0.965,
          rot: 0,
          vr: 0,
          s: 3 + Math.random() * 3,
          c: Math.random() < 0.3 ? '#ffffff' : c,
          life: 60 + Math.random() * 30,
          spark: true,
        });
      }
      kickFx();
    },
    [kickFx]
  );

  const waitStep = useCallback(
    (ms: number, onTick?: (frac: number, leftMs: number) => void): Promise<'done' | 'skip'> => {
      const myRun = runIdRef.current;
      const real = ms / speed;
      return new Promise((res, rej) => {
        let left = real;
        let last = performance.now();
        const id = window.setInterval(() => {
          const now = performance.now();
          const dt = now - last;
          last = now;
          if (myRun !== runIdRef.current) {
            window.clearInterval(id);
            rej(CANCEL);
            return;
          }
          if (!pausedRef.current) left -= dt;
          if (onTick) onTick(Math.max(0, left / real), Math.max(0, left * speed));
          if (left <= 0) {
            window.clearInterval(id);
            res('done');
            return;
          }
          if (skipRef.current) {
            skipRef.current = false;
            window.clearInterval(id);
            res('skip');
          }
        }, 40);
      });
    },
    [speed]
  );

  const waitScrollPhase = useCallback(
    (phase: 'winners' | 'earn', holdMs: number): Promise<'done' | 'skip'> => {
      const myRun = runIdRef.current;
      return new Promise((res, rej) => {
        let settled = false;
        let didScrollDone = false;
        let noScrollHoldMs: number | null = null;
        let elapsed = 0;
        let last = performance.now();

        const onResult = (didScroll: boolean) => {
          if (didScroll) didScrollDone = true;
          else noScrollHoldMs = holdMs;
        };

        if (scrollDoneCacheRef.current && scrollDoneCacheRef.current.phase === phase) {
          const cached = scrollDoneCacheRef.current.didScroll;
          scrollDoneCacheRef.current = null;
          onResult(cached);
        } else {
          scrollListenerRef.current = { phase, resolve: onResult };
        }

        const finish = (reason: 'done' | 'skip') => {
          if (settled) return;
          settled = true;
          window.clearInterval(id);
          if (scrollListenerRef.current?.phase === phase) {
            scrollListenerRef.current = null;
          }
          res(reason);
        };

        const id = window.setInterval(() => {
          const now = performance.now();
          const dt = now - last;
          last = now;
          if (myRun !== runIdRef.current) {
            window.clearInterval(id);
            if (scrollListenerRef.current?.phase === phase) {
              scrollListenerRef.current = null;
            }
            rej(CANCEL);
            return;
          }
          if (skipRef.current) {
            skipRef.current = false;
            finish('skip');
            return;
          }
          if (didScrollDone) {
            finish('done');
            return;
          }
          if (!pausedRef.current) {
            elapsed += dt * speed;
          }
          if (noScrollHoldMs !== null && elapsed >= noScrollHoldMs) {
            finish('done');
            return;
          }
          // Safety cap if tab is backgrounded and animation callback is throttled
          if (elapsed >= 90000) {
            finish('done');
          }
        }, 40);
      });
    },
    [speed]
  );

  const onChatMessages = useCallback((msgs: ChatMessage[]) => {
    if (!acceptingRef.current) return;
    let changed = false;
    const optionCounts: [number, number, number, number] = [0, 0, 0, 0];

    for (const m of msgs) {
      const idx = parseChoice(m.text);
      if (idx < 0) continue;
      const uid = m.uid || m.name;
      if (answersRef.current.has(uid)) continue;
      answersRef.current.set(uid, {
        uid,
        name: m.name,
        photo: m.photo,
        choice: idx,
        t: performance.now() - qStartRef.current,
      });
      playersRef.current.add(uid);
      tickerRef.current.unshift({
        id: m.id || `${uid}-${Date.now()}`,
        name: m.name,
        photo: m.photo,
        choice: idx,
      });
      if (tickerRef.current.length > 8) tickerRef.current.length = 8;
      changed = true;
      const now = performance.now();
      if (now - lastPopRef.current > 80) {
        window.SFX?.fx.chatPop();
        lastPopRef.current = now;
      }
    }

    if (!changed) return;
    answersRef.current.forEach((a) => {
      if (a.choice >= 0 && a.choice < 4) optionCounts[a.choice] += 1;
    });
    setStage((prev) => ({
      ...prev,
      optionCounts,
      answeredCount: answersRef.current.size,
      playerCount: playersRef.current.size,
      ticker: tickerRef.current.slice(),
    }));
  }, []);

  const runFinale = useCallback(async () => {
    window.SFX?.stopMusic();
    setStage((prev) => ({
      ...prev,
      phase: 'finale',
      showPanel: true,
      leaderboard: sortBoard(boardRef.current),
      playerCount: playersRef.current.size,
    }));
    window.SFX?.fx.fanfare();
    window.SFX?.fx.applause(5);
    confetti(120, 300, 1280, 2.3);
    confetti(120, 780, 1280, 2.3);
    confettiRain(140);
    coinShower(540, 980, 70);
    if (cfgRef.current.speak) {
      window.setTimeout(
        () => window.SFX?.speak('అందరికీ ధన్యవాదాలు! Like, Share, Subscribe చేయండి!'),
        2600
      );
    }
    const fw = window.setInterval(() => {
      firework(200 + Math.random() * 680, 300 + Math.random() * 600);
      if (Math.random() < 0.5) window.SFX?.fx.sparkle();
    }, 750 / Math.min(speed, 3));
    const rain = window.setInterval(() => confettiRain(45), 2600 / Math.min(speed, 3));
    try {
      await waitStep(14000);
      window.clearInterval(fw);
      window.clearInterval(rain);
      for (;;) {
        await waitStep(3600);
        firework(200 + Math.random() * 680, 300 + Math.random() * 600);
        if (Math.random() < 0.35) confettiRain(28);
      }
    } finally {
      window.clearInterval(fw);
      window.clearInterval(rain);
    }
  }, [coinShower, confetti, confettiRain, firework, speed, waitStep]);

  const playQuestion = useCallback(
    async (level: number, totalQ: number) => {
      levelRef.current = level;
      const prizes = getPrizes();
      const prize = prizes[level] ?? (level + 1) * 1000;
      const prevPrize = level > 0 ? prizes[level - 1] ?? 0 : 0;
      const q = pickQuestion(
        level,
        customRef.current,
        sessionUsedRef.current,
        usedSetRef.current,
        catCountRef.current,
        lastCatRef.current
      );
      lastCatRef.current = q.cat;
      activeQRef.current = q;
      setUsedCount(usedSetRef.current.size);

      answersRef.current = new Map();
      tickerRef.current = [];
      acceptingRef.current = false;

      const qTimeSec = cfgRef.current.qTime;
      const isMilestone = (level + 1) % 10 === 0;
      const isNewTier = level > 0 && level % 10 === 0;

      // 1) Prize Climb Intro
      setStage((prev) => ({
        ...prev,
        phase: 'intro',
        level,
        totalQ,
        prize,
        prevPrize,
        question: q,
        questionImage: '',
        revealedOpts: 0,
        timerSec: qTimeSec,
        timerFrac: 1,
        lockBlinkIndex: -1,
        optionCounts: [0, 0, 0, 0],
        answeredCount: 0,
        ticker: [],
        winners: [],
        showPanel: true,
        introDisplayPrize: prevPrize,
        introLanded: false,
        earnAnimated: false,
      }));
      // Preload related Wikipedia/Wikimedia picture in the background during the Prize Climb Intro
      const imgQuery = deriveImageQuery(q.q, q.img, q.cat);
      if (imgQuery) {
        const myRunForImg = runIdRef.current;
        const targetQText = q.q;
        void fetchRelatedImage(imgQuery, q.cat).then((url) => {
          if (!url || myRunForImg !== runIdRef.current) return;
          setStage((s) =>
            s.question && s.question.q === targetQText ? { ...s, questionImage: url } : s
          );
        });
      }
      window.SFX?.fx.intro(level);
      if (isNewTier) {
        window.SFX?.fx.tierUp();
        confetti(46, 540, 1000, 2.4);
      }
      await waitStep(450);
      window.SFX?.fx.prizeRoll(1.8);
      await waitStep(1850, (frac) => {
        const k = 1 - frac;
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        const val = Math.round(prevPrize + (prize - prevPrize) * eased);
        setStage((s) => ({ ...s, introDisplayPrize: val }));
      });
      setStage((s) => ({ ...s, introDisplayPrize: prize, introLanded: true }));
      window.SFX?.fx.ding();
      triggerBeat('gold');
      coinShower(540, 820, isMilestone ? 95 : 54);
      if (isMilestone) {
        firework(300, 620);
        window.setTimeout(() => firework(780, 690), 380 / speed);
        window.SFX?.fx.sparkle();
      }
      await waitStep(isMilestone ? 2100 : 1450);

      // 2) Reveal Question FIRST (viewer immediately sees full-width Question!)
      // Accept chat answers right away so fast commenters are never dropped!
      acceptingRef.current = true;
      qStartRef.current = performance.now();
      setStage((s) => ({
        ...s,
        showPanel: false,
        phase: 'question',
        revealedOpts: 0,
        timerSec: qTimeSec,
        timerFrac: 1,
      }));
      triggerBeat('gold');
      window.SFX?.fx.questionShow();
      if (cfgRef.current.speak) window.SFX?.speak(q.q);
      await waitStep(cfgRef.current.speak ? 2400 : 750);

      // 3) Pop Options A -> B -> C -> D smoothly below Question
      for (let i = 0; i < 4; i++) {
        setStage((s) => ({ ...s, revealedOpts: i + 1 }));
        window.SFX?.fx.optionPop(i);
        await waitStep(220);
      }
      await waitStep(80);

      // 4) Start Countdown
      window.SFX?.startMusic();
      let lastSec = -1;
      await waitStep(qTimeSec * 1000, (frac, leftMs) => {
        const sec = Math.ceil(leftMs / 1000);
        if (sec !== lastSec) {
          lastSec = sec;
          if (sec <= 10 && sec > 0) window.SFX?.fx.tick(sec <= 5);
        }
        window.SFX?.setIntensity(1 - frac);
        setStage((s) =>
          s.timerSec === sec && Math.abs(s.timerFrac - frac) < 0.015
            ? s
            : { ...s, timerSec: sec, timerFrac: frac }
        );
      });
      acceptingRef.current = false;

      // 5) Lock & Suspense Blink
      window.SFX?.stopMusic();
      setStage((s) => ({ ...s, phase: 'lock', timerSec: 0, timerFrac: 0 }));
      triggerBeat('lock');
      window.SFX?.fx.lock();
      await waitStep(850);
      window.SFX?.fx.suspense(2.0);
      const blinkTimer = window.setInterval(() => {
        setStage((s) => ({ ...s, lockBlinkIndex: (Math.random() * 4) | 0 }));
      }, 210 / Math.min(speed, 3));
      try {
        await waitStep(2000);
      } finally {
        window.clearInterval(blinkTimer);
        setStage((s) => ({ ...s, lockBlinkIndex: -1 }));
      }

      // 6) Reveal Correct Answer + Live Vote Percentages
      const finalCounts: [number, number, number, number] = [0, 0, 0, 0];
      answersRef.current.forEach((a) => {
        if (a.choice >= 0 && a.choice < 4) finalCounts[a.choice] += 1;
      });
      setStage((s) => ({ ...s, phase: 'reveal', optionCounts: finalCounts }));
      triggerBeat('green');
      window.SFX?.fx.correct();
      confetti(64, 540, 760, 2.1);
      firework(340, 620);
      firework(740, 660);
      const holdMs = Math.max(2000, (overlayHoldRef.current || 4) * 1000);
      await waitStep(Math.max(2200, Math.min(holdMs * 0.85, 4500)));

      // 7) Score Correct Chatters & Show Winners Panel
      const winners = Array.from(answersRef.current.values())
        .filter((a) => a.choice === q.correct)
        .sort((a, b) => a.t - b.t);
      const flash = new Set<string>();
      const nowTs = Date.now();
      for (const w of winners) {
        const cur =
          boardRef.current[w.uid] ||
          (boardRef.current[w.uid] = {
            name: w.name,
            photo: w.photo,
            total: 0,
            correct: 0,
            first: nowTs,
          });
        w.prev = cur.total;
        cur.total += prize;
        cur.correct += 1;
        cur.name = w.name;
        if (w.photo) cur.photo = w.photo;
        flash.add(w.uid);
      }
      LS.set('kbc2.board', boardRef.current);

      // Always update scores & leaderboard even if Winners/Prize Money screens are turned OFF
      const updatedBoard = sortBoard(boardRef.current);
      setStage((s) => ({
        ...s,
        winners,
        leaderboard: updatedBoard,
        flashUids: flash,
      }));

      // 7) Winners Screen (can be toggled ON / OFF live)
      if (showWinnersRef.current) {
        scrollDoneCacheRef.current = null;
        setStage((s) => ({ ...s, phase: 'winners', showPanel: true }));
        if (!winners.length) {
          window.SFX?.fx.wrongAll();
          await waitStep(Math.max(2200, holdMs * 0.75));
        } else {
          window.SFX?.fx.winnersIn();
          for (let i = 0; i < Math.min(winners.length, 10); i++) {
            window.setTimeout(() => window.SFX?.fx.winnerPop(i), (140 * i + 180) / speed);
          }
          const winRes = await waitScrollPhase('winners', holdMs);
          if (winRes !== 'skip' && winners.length > 12) {
            await waitStep(450);
          }
        }
      }

      // 8) Prize Money / Earnings Screen (can be toggled ON / OFF live)
      if (showPrizeMoneyRef.current && winners.length > 0) {
        scrollDoneCacheRef.current = null;
        setStage((s) => ({ ...s, phase: 'earn', showPanel: true, earnAnimated: false }));
        window.SFX?.fx.sparkle();
        coinShower(540, 740, 44);
        const earnAnimTimer = window.setTimeout(() => {
          setStage((s) => ({ ...s, earnAnimated: true }));
          for (let i = 0; i < Math.min(winners.length, 8); i++) {
            window.setTimeout(() => window.SFX?.fx.coin(i), (140 * i) / speed);
          }
        }, 550 / speed);
        try {
          const earnRes = await waitScrollPhase('earn', holdMs);
          if (earnRes !== 'skip' && winners.length > 8) {
            await waitStep(450);
          }
        } finally {
          window.clearTimeout(earnAnimTimer);
        }
      }

      // 9) Top 10 Leaderboard Screen (can be toggled ON / OFF live)
      const top = updatedBoard.slice(0, 10);
      if (showTop10Ref.current && top.length > 0) {
        setStage((s) => ({ ...s, phase: 'leaderboard', showPanel: true, leaderboard: top }));
        window.SFX?.fx.leaderboard();
        top.forEach((_, i) => {
          window.setTimeout(() => window.SFX?.fx.rankPop(i), (100 * i + 120) / speed);
        });
        await waitStep(holdMs);
      }

      setStage((s) => ({ ...s, showPanel: false }));
      await waitStep(320);
    },
    [coinShower, confetti, firework, speed, triggerBeat, waitScrollPhase, waitStep]
  );

  const runShow = useCallback(
    async (fromLevel: number, totalQ: number) => {
      const myRun = ++runIdRef.current;
      pausedRef.current = false;
      skipRef.current = false;
      setStage((s) => ({ ...s, paused: false, showPanel: false }));
      try {
        for (let i = fromLevel; i < totalQ && myRun === runIdRef.current; i++) {
          await playQuestion(i, totalQ);
        }
        if (myRun === runIdRef.current) {
          await runFinale();
        }
      } catch (e) {
        if (e !== CANCEL) console.error(e);
      }
    },
    [playQuestion, runFinale]
  );

  const startSession = useCallback(
    (nextCfg: QuizConfig, demoMode: boolean) => {
      setSetupErr('');
      const cleanVideo = nextCfg.video.trim();
      if (!demoMode && !extractVideoId(cleanVideo)) {
        setSetupErr(
          'YouTube live link సరిగ్గా లేదు. ఉదా: https://youtube.com/live/xxxxxxxxxxx లేదా 11-char video ID.'
        );
        return;
      }
      const parsedCustom = parseCustomQuestions(nextCfg.custom);
      if (nextCfg.custom.trim() && !parsedCustom.length) {
        setSetupErr('Own questions JSON సరిగ్గా లేదు — ప్రతి item కి "q" మరియు 4 options "o" ఉండాలి.');
        return;
      }

      const normalized: QuizConfig = {
        ...nextCfg,
        video: cleanVideo,
        apiKey: nextCfg.apiKey.trim(),
        qTime: Math.max(10, Math.min(120, Math.round(nextCfg.qTime) || 45)),
        totalQ: Math.max(5, Math.min(50, Math.round(nextCfg.totalQ) || 50)),
        startQ: Math.max(1, Math.min(50, Math.round(nextCfg.startQ) || 1)),
        name: nextCfg.name.trim() || 'LIVE కోటీశ్వర QUIZ',
      };
      const nextName = normalized.name;
      setStudio((prev) => {
        const next = { ...prev, customShowName: nextName };
        LS.set('kbc2.studio', next);
        return next;
      });
      setConfig(normalized);
      cfgRef.current = normalized;
      LS.set('kbc2.cfg', normalized);
      customRef.current = parsedCustom;
      setIsDemo(demoMode);

      if (!normalized.keep) {
        boardRef.current = {};
        LS.set('kbc2.board', {});
      }
      playersRef.current = new Set();
      sessionUsedRef.current = new Set();
      catCountRef.current = {};
      lastCatRef.current = null;
      fxPartsRef.current = [];
      setStage((s) => ({
        ...s,
        playerCount: 0,
        leaderboard: sortBoard(boardRef.current),
        flashUids: new Set(),
      }));

      window.SFX?.init();
      setSetupOpen(false);

      if (chatRef.current) chatRef.current.stop();
      chatRef.current = demoMode
        ? new DemoChatClient({
            onMessages: onChatMessages,
            onStatus: setChatStatus,
            hint: () =>
              acceptingRef.current && activeQRef.current
                ? 'ABCD'[activeQRef.current.correct]
                : null,
          })
        : new YouTubeChatClient({
            video: extractVideoId(normalized.video) || '',
            apiKey: normalized.apiKey,
            onMessages: onChatMessages,
            onStatus: setChatStatus,
          });
      chatRef.current.start();

      const startIdx = Math.min(normalized.totalQ - 1, Math.max(0, normalized.startQ - 1));
      void runShow(startIdx, normalized.totalQ);
    },
    [onChatMessages, runShow]
  );

  // Autostart demo if ?autostart=demo
  useEffect(() => {
    if (params.get('autostart') === 'demo') {
      const t = window.setTimeout(() => startSession(config, true), 250);
      return () => window.clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setStage((s) => ({ ...s, paused: pausedRef.current }));
    if (pausedRef.current) {
      window.SFX?.stopMusic();
    } else if (phaseRef.current === 'question' && acceptingRef.current) {
      window.SFX?.startMusic();
    }
  }, []);

  const handleStopToSetup = useCallback(() => {
    runIdRef.current++;
    acceptingRef.current = false;
    chatRef.current?.stop();
    window.SFX?.stopMusic();
    fxPartsRef.current = [];
    setStage((s) => ({ ...s, paused: false, showPanel: false, phase: 'idle' }));
    setCleanMode(false);
    setSetupOpen(true);
  }, []);

  const handleEndShow = useCallback(() => {
    runIdRef.current++;
    acceptingRef.current = false;
    pausedRef.current = false;
    setStage((s) => ({ ...s, paused: false }));
    void runFinale().catch((e) => {
      if (e !== CANCEL) console.error(e);
    });
  }, [runFinale]);

  const handleNewShow = useCallback(() => {
    runIdRef.current++;
    acceptingRef.current = false;
    boardRef.current = {};
    LS.set('kbc2.board', {});
    playersRef.current = new Set();
    sessionUsedRef.current = new Set();
    catCountRef.current = {};
    lastCatRef.current = null;
    fxPartsRef.current = [];
    setStage((s) => ({
      ...s,
      playerCount: 0,
      leaderboard: [],
      flashUids: new Set(),
      showPanel: false,
    }));
    void runShow(0, cfgRef.current.totalQ);
  }, [runShow]);

  const handleResetBoard = useCallback(() => {
    boardRef.current = {};
    LS.set('kbc2.board', {});
    setStage((s) => ({ ...s, leaderboard: [], flashUids: new Set() }));
  }, []);

  const handleResetHistory = useCallback(() => {
    usedSetRef.current = new Set();
    LS.set('kbc2.used', []);
    setUsedCount(0);
  }, []);

  const handleUpdateSettings = useCallback(
    <K extends keyof StudioSettings>(key: K, value: StudioSettings[K]) => {
      setStudio((prev) => {
        const next = { ...prev, [key]: value };
        LS.set('kbc2.studio', next);
        return next;
      });
    },
    []
  );

  const handleResetStudio = useCallback(() => {
    setStudio(DEFAULT_STUDIO_SETTINGS);
    LS.set('kbc2.studio', DEFAULT_STUDIO_SETTINGS);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (/INPUT|TEXTAREA/.test(tag) || setupOpen) return;
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        togglePause();
      } else if (k === 'n') {
        skipRef.current = true;
      } else if (k === 'g') {
        setShowSafeGuide((v) => !v);
      } else if (k === 'y') {
        setShowYtMock((v) => !v);
      } else if (k === 'escape' && cleanMode) {
        setCleanMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cleanMode, setupOpen, togglePause]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      runIdRef.current++;
      chatRef.current?.stop();
      window.SFX?.stopMusic();
    };
  }, []);

  const activeTheme = getThemeById(studio.themeId);

  const hostPanelProps = {
    isDemo,
    chatStatus,
    level: stage.level,
    totalQ: stage.totalQ,
    playerCount: stage.playerCount,
    paused: stage.paused,
    settings: studio,
    showSafeGuide,
    showYtMock,
    sfxVol,
    musicVol,
    onUpdateSettings: handleUpdateSettings,
    onResetStudio: handleResetStudio,
    onTogglePause: togglePause,
    onSkip: () => {
      skipRef.current = true;
    },
    onEndShow: handleEndShow,
    onNewShow: handleNewShow,
    onResetBoard: handleResetBoard,
    onTestSound: () => {
      window.SFX?.init();
      window.SFX?.fx.correct();
    },
    onStopToSetup: handleStopToSetup,
    onToggleSafeGuide: () => setShowSafeGuide((v) => !v),
    onToggleYtMock: () => setShowYtMock((v) => !v),
    onEnterCleanMode: () => setCleanMode(true),
    onSfxVolChange: (v: number) => {
      setSfxVol(v);
      window.SFX?.setSfxVolume(v);
    },
    onMusicVolChange: (v: number) => {
      setMusicVol(v);
      window.SFX?.setMusicVolume(v);
    },
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{
        background: cleanMode
          ? '#060318'
          : 'radial-gradient(ellipse at 35% 30%, #190e4a 0%, #07041c 65%, #040210 100%)',
      }}
    >
      {/* Main workspace: centered 9:16 Stage + sleek Host Studio Rail on desktop */}
      <div
        className={`flex items-center justify-center ${
          cleanMode ? 'gap-0 p-0' : 'gap-8 px-4 py-3'
        }`}
      >
        <BroadcastStage
          state={stage}
          theme={activeTheme}
          settings={studio}
          showSafeGuide={showSafeGuide}
          showYtMock={showYtMock}
          fxCanvasRef={fxCanvasRef}
          speed={speed}
          containerScale={scale}
          onOverlayScrollComplete={handleOverlayScrollComplete}
        />

        {/* Desktop Host Studio Rail (hidden in Clean OBS Mode) */}
        {!cleanMode && !setupOpen && (
          <div className="hidden lg:block">
            <HostPanel {...hostPanelProps} />
          </div>
        )}
      </div>

      {/* Exit Clean Stage button (appears subtly top-right on hover) */}
      {cleanMode && (
        <button
          type="button"
          onClick={() => setCleanMode(false)}
          title="Exit Clean Stage (Esc)"
          className="fixed top-4 right-4 z-50 px-3.5 py-2 rounded-xl bg-black/65 hover:bg-black/90 border border-white/25 text-xs font-bold text-white opacity-20 hover:opacity-100 transition cursor-pointer"
        >
          Show Controls (Esc)
        </button>
      )}

      {/* Mobile Host Controls Toggle Button */}
      {!cleanMode && !setupOpen && (
        <button
          type="button"
          onClick={() => setMobileControlsOpen(true)}
          className="lg:hidden fixed top-3 right-3 z-40 w-11 h-11 rounded-xl bg-[#130a3c]/90 border border-[#ffd452]/40 text-[#ffd452] flex items-center justify-center shadow-xl cursor-pointer"
          aria-label="Open host controls"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      )}

      {/* Mobile Host Controls Drawer */}
      {mobileControlsOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-end p-3">
          <div className="relative w-full max-w-[330px]">
            <button
              type="button"
              onClick={() => setMobileControlsOpen(false)}
              className="absolute -top-2 -left-2 z-10 w-9 h-9 rounded-full bg-[#ffd452] text-[#281100] flex items-center justify-center shadow-lg cursor-pointer"
              aria-label="Close host controls"
            >
              <X className="w-5 h-5" />
            </button>
            <HostPanel {...hostPanelProps} />
          </div>
        </div>
      )}

      {/* Setup Modal */}
      {setupOpen && (
        <SetupScreen
          config={config}
          errorMsg={setupErr}
          onStartLive={(c) => startSession(c, false)}
          onStartDemo={(c) => startSession(c, true)}
          onResetHistory={handleResetHistory}
          usedCount={usedCount}
        />
      )}
    </div>
  );
}
