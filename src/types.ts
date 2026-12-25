export type GamePhase =
  | 'idle'
  | 'intro'
  | 'question'
  | 'lock'
  | 'reveal'
  | 'winners'
  | 'earn'
  | 'leaderboard'
  | 'finale';

export type LayoutPreset = 'stack' | 'grid2x2' | 'focus';

export interface QuizConfig {
  video: string;
  apiKey: string;
  qTime: number;
  totalQ: number;
  startQ: number;
  name: string;
  speak: boolean;
  keep: boolean;
  custom: string;
}

export interface ChatMessage {
  id: string;
  uid: string;
  name: string;
  photo: string;
  text: string;
  ts: number;
}

export interface ChatStatus {
  level: 'idle' | 'connecting' | 'ok' | 'error';
  text: string;
}

export interface QuizOption {
  t: string;
  correct: boolean;
}

export interface ActiveQuestion {
  q: string;
  opts: QuizOption[];
  correct: number;
  cat: string;
  tier: number;
  img?: string;
}

export interface ViewerAnswer {
  uid: string;
  name: string;
  photo: string;
  choice: number;
  t: number;
  prev?: number;
}

export interface BoardEntry {
  uid: string;
  name: string;
  photo: string;
  total: number;
  correct: number;
  first: number;
}

export interface TickerItem {
  id: string;
  name: string;
  photo: string;
  choice: number;
}

export interface CustomQuestion {
  level?: number;
  q: string;
  o: string[];
  img?: string;
}

export interface StageState {
  phase: GamePhase;
  level: number;
  totalQ: number;
  prize: number;
  prevPrize: number;
  question: ActiveQuestion | null;
  questionImage: string;
  revealedOpts: number;
  timerSec: number;
  timerFrac: number;
  lockBlinkIndex: number;
  optionCounts: [number, number, number, number];
  answeredCount: number;
  playerCount: number;
  ticker: TickerItem[];
  winners: ViewerAnswer[];
  leaderboard: BoardEntry[];
  flashUids: Set<string>;
  showPanel: boolean;
  paused: boolean;
  introDisplayPrize: number;
  introLanded: boolean;
  earnAnimated: boolean;
  fxFlash: 'none' | 'gold' | 'green' | 'lock';
}

declare global {
  interface Window {
    PRIZES: number[];
    NICE_PRIZES?: number[];
    TOTAL_Q: number;
    QUESTIONS: Array<Array<{ q: string; o: string[]; img?: string; cat?: string }>>;
    GENERATED: Array<Array<{ q: string; a: string; d: string[]; cat: string }>>;
    SFX?: {
      init: () => void;
      startMusic: () => void;
      stopMusic: () => void;
      setIntensity: (v: number) => void;
      setSfxVolume: (v: number) => void;
      setMusicVolume: (v: number) => void;
      speak: (text: string) => void;
      fx: {
        intro: (level: number) => void;
        tierUp: () => void;
        prizeRoll: (dur: number) => void;
        ding: () => void;
        sparkle: () => void;
        questionShow: () => void;
        optionPop: (i: number) => void;
        tick: (urgent: boolean) => void;
        lock: () => void;
        suspense: (dur: number) => void;
        correct: () => void;
        wrongAll: () => void;
        winnersIn: () => void;
        winnerPop: (i: number) => void;
        coin: (i: number) => void;
        leaderboard: () => void;
        rankPop: (i: number) => void;
        fanfare: () => void;
        applause: (dur: number) => void;
        chatPop: () => void;
      };
    };
  }
}
