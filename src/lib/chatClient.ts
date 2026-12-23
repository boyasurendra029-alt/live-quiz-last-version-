import type { ChatMessage, ChatStatus } from '../types';

export interface ChatSource {
  start: () => void;
  stop: () => void;
}

export class YouTubeChatClient implements ChatSource {
  private video: string;
  private apiKey: string;
  private onMessages: (msgs: ChatMessage[]) => void;
  private onStatus: (st: ChatStatus) => void;
  private state: unknown = null;
  private running = false;
  private seen = new Set<string>();
  private errors = 0;

  constructor(opts: {
    video: string;
    apiKey?: string;
    onMessages: (msgs: ChatMessage[]) => void;
    onStatus?: (st: ChatStatus) => void;
  }) {
    this.video = opts.video;
    this.apiKey = opts.apiKey || '';
    this.onMessages = opts.onMessages;
    this.onStatus = opts.onStatus || (() => {});
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.onStatus({ level: 'connecting', text: 'Chat కి connect అవుతోంది…' });
    void this.loop();
  }

  stop(): void {
    this.running = false;
  }

  private async loop(): Promise<void> {
    while (this.running) {
      const startedAt = performance.now();
      let waitMs = 600;
      const ctrl = new AbortController();
      const timeoutId = window.setTimeout(() => ctrl.abort(), 6500);
      try {
        const r = await fetch('/api/chat', {
          method: 'POST',
          cache: 'no-store',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ video: this.video, apiKey: this.apiKey, state: this.state }),
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (!this.running) return;

        if (j.ok) {
          this.state = j.state;
          this.errors = 0;
          const fresh: ChatMessage[] = [];
          for (const m of (j.messages || []) as ChatMessage[]) {
            if (!m.id || this.seen.has(m.id)) continue;
            this.seen.add(m.id);
            if (!j.initial) fresh.push(m);
          }
          if (this.seen.size > 6000) {
            this.seen = new Set(Array.from(this.seen).slice(-3000));
          }
          this.onStatus({ level: 'ok', text: 'Chat connected' });
          if (fresh.length) this.onMessages(fresh);
          const target = fresh.length > 0 ? Math.min(j.wait || 350, 350) : Math.min(j.wait || 600, 700);
          waitMs = Math.max(120, target - (performance.now() - startedAt));
        } else if (j.reinit) {
          this.state = null;
          waitMs = 250;
        } else {
          this.errors++;
          waitMs = Math.min(6000, 1000 + this.errors * 1000);
          this.onStatus({ level: 'error', text: j.message || 'Chat error' });
        }
      } catch {
        this.errors++;
        waitMs = Math.min(6000, 1000 + this.errors * 1000);
        this.onStatus({
          level: 'error',
          text: 'Live chat server కి connect కాలేదు — Demo mode try చేయండి.',
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
      await new Promise((res) => setTimeout(res, waitMs));
    }
  }
}

const DEMO_NAMES = [
  'Ravi Teja', 'Sai Kiran', 'Lakshmi', 'Venkatesh', 'Priya', 'Anil Kumar', 'Sravani', 'Mahesh', 'Divya', 'Nagaraju',
  'Harika', 'Pavan', 'Swathi', 'Kiran', 'Bhargavi', 'Srinu', 'Madhavi', 'Raju', 'Anusha', 'Chaitanya',
  'Teja', 'Vamsi', 'Keerthi', 'Naveen', 'Sirisha', 'Rakesh', 'Jyothi', 'Prasad', 'Manasa', 'Subbu',
  'Ramya', 'Charan', 'Deepika', 'Gopi', 'Haritha', 'Murali', 'Pooja', 'Satish', 'Tulasi', 'Uday',
];

export class DemoChatClient implements ChatSource {
  private onMessages: (msgs: ChatMessage[]) => void;
  private onStatus: (st: ChatStatus) => void;
  private hint: () => string | null;
  private timer: number | null = null;
  private n = 0;
  private users: Array<{ uid: string; name: string; photo: string }> = [];

  constructor(opts: {
    onMessages: (msgs: ChatMessage[]) => void;
    hint: () => string | null;
    onStatus?: (st: ChatStatus) => void;
  }) {
    this.onMessages = opts.onMessages;
    this.hint = opts.hint;
    this.onStatus = opts.onStatus || (() => {});
    for (let r = 0; r < 3; r++) {
      DEMO_NAMES.forEach((nm, i) => {
        this.users.push({ uid: `demo-${r}-${i}`, name: r ? `${nm} ${r + 1}` : nm, photo: '' });
      });
    }
  }

  start(): void {
    this.onStatus({ level: 'ok', text: 'Demo mode (simulated chat)' });
    this.timer = window.setInterval(() => {
      const burst = 2 + Math.floor(Math.random() * 4);
      const msgs: ChatMessage[] = [];
      for (let i = 0; i < burst; i++) {
        const u = this.users[Math.floor(Math.random() * this.users.length)];
        const right = this.hint();
        const letter = right && Math.random() < 0.56 ? right : 'ABCD'[Math.floor(Math.random() * 4)];
        const styles = [letter, letter.toLowerCase(), `${letter})`, `ans ${letter}`, String('ABCD'.indexOf(letter) + 1)];
        const text = Math.random() < 0.14 ? 'super anna!' : styles[Math.floor(Math.random() * styles.length)];
        msgs.push({
          id: `demo-${++this.n}`,
          uid: u.uid,
          name: u.name,
          photo: u.photo,
          text,
          ts: Date.now(),
        });
      }
      this.onMessages(msgs);
    }, 520);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
