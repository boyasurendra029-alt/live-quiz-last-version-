// Upgraded Broadcast-Grade WebAudio Quiz Engine (Zero external MP3s required)
// Features: orchestral KBC-style drone + escalating 3-stage tension BGM, cinematic booms,
// crystalline bells, realistic coin clinks, lush reverb tail, and crowd applause.
window.SFX = (function () {
  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let reverbSend = null;
  let noiseBuf = null;
  let sfxVol = 0.92;
  let musicVol = 0.62;
  let enabled = true;

  // Dynamic BGM scheduler state
  let musicTimer = null;
  let musicActive = false;
  let intensity = 0; // 0..1
  let beatStep = 0;
  let droneNodes = null;

  const N = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  function createNoiseBuffer(c) {
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function createImpulseResponse(c, dur, decay) {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noiseBuf = createNoiseBuffer(ctx);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;

    master = ctx.createGain();
    master.gain.value = enabled ? 0.92 : 0;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxVol;

    musicBus = ctx.createGain();
    musicBus.gain.value = musicVol;

    // Lush studio hall reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulseResponse(ctx, 1.9, 2.8);
    const revFilter = ctx.createBiquadFilter();
    revFilter.type = 'lowpass';
    revFilter.frequency.value = 4200;
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.34;

    sfxBus.connect(comp);
    musicBus.connect(comp);
    sfxBus.connect(reverbSend);
    musicBus.connect(reverbSend);
    reverbSend.connect(convolver);
    convolver.connect(revFilter);
    revFilter.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
  }

  function ensure() {
    if (!ctx) init();
    if (!ctx || !enabled) return null;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function env(g, t0, a, peak, d, end = 0.0001) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.max(0.002, a));
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, end), t0 + a + Math.max(0.01, d));
  }

  function tone(freq, t0, dur, type, vol, bus, freqEnd, filterFreq, wet) {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);

    const g = c.createGain();
    env(g, t0, Math.min(0.012, dur * 0.2), vol, dur);

    let out = osc;
    if (filterFreq) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(f);
      out = f;
    }
    out.connect(g);
    g.connect(bus || sfxBus);
    if (wet && wet > 0) {
      const wg = c.createGain();
      wg.gain.value = wet;
      g.connect(wg);
      wg.connect(reverbSend);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.06);
  }

  function brassChord(midis, t0, dur, vol, bus, cutoff) {
    const c = ensure();
    if (!c) return;
    const dest = bus || sfxBus;
    const per = vol / Math.max(1, midis.length * 0.85);
    midis.forEach((m) => {
      const f0 = N(m);
      [-5, 5].forEach((det) => {
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f0, t0);
        osc.detune.value = det;

        const filt = c.createBiquadFilter();
        filt.type = 'lowpass';
        filt.Q.value = 1.6;
        const hi = cutoff || 2600;
        filt.frequency.setValueAtTime(320, t0);
        filt.frequency.exponentialRampToValueAtTime(hi, t0 + Math.min(0.28, dur * 0.35));
        filt.frequency.exponentialRampToValueAtTime(650, t0 + dur);

        const g = c.createGain();
        env(g, t0, Math.min(0.09, dur * 0.2), per * 0.55, dur);

        osc.connect(filt);
        filt.connect(g);
        g.connect(dest);
        osc.start(t0);
        osc.stop(t0 + dur + 0.08);
      });
    });
  }

  function bell(midi, t0, dur, vol, bus) {
    const f = N(midi);
    tone(f, t0, dur, 'sine', vol, bus, null, null, 0.5);
    tone(f * 2, t0, dur * 0.65, 'triangle', vol * 0.42, bus);
    tone(f * 3, t0, dur * 0.35, 'sine', vol * 0.18, bus);
  }

  function timpani(midi, t0, vol, bus) {
    const f = N(midi);
    tone(f * 1.45, t0, 0.48, 'sine', vol, bus, f * 0.72, 260);
    noiseBurst(t0, 0.08, 220, 'lowpass', vol * 0.32, bus);
  }

  function noiseBurst(t0, dur, freq, fType, vol, bus, q = 1) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = fType || 'bandpass';
    f.frequency.setValueAtTime(freq, t0);
    f.Q.value = q;
    const g = c.createGain();
    env(g, t0, Math.min(0.015, dur * 0.25), vol, dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus || sfxBus);
    src.start(t0);
    src.stop(t0 + dur + 0.04);
  }

  function whoosh(t0, dur, vol) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(240, t0);
    f.frequency.exponentialRampToValueAtTime(3400, t0 + dur * 0.6);
    f.frequency.exponentialRampToValueAtTime(380, t0 + dur);
    const g = c.createGain();
    env(g, t0, dur * 0.45, vol, dur * 0.55);
    src.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // ---------- Dynamic Escalating Tension BGM (KBC-Style Studio Pulse) ----------
  function startDrone() {
    const c = ensure();
    if (!c || droneNodes) return;
    const droneGain = c.createGain();
    droneGain.gain.setValueAtTime(0.0001, c.currentTime);
    droneGain.gain.exponentialRampToValueAtTime(0.16, c.currentTime + 1.2);

    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;

    // Deep dramatic D-minor root + fifth pad
    const o1 = c.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = N(38); // D2
    o1.detune.value = -4;

    const o2 = c.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.value = N(45); // A2
    o2.detune.value = 5;

    const o3 = c.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = N(26); // D1 sub

    const lfo = c.createOscillator();
    lfo.frequency.value = 0.25;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filt.frequency);

    o1.connect(filt);
    o2.connect(filt);
    o3.connect(filt);
    filt.connect(droneGain);
    droneGain.connect(musicBus);

    o1.start();
    o2.start();
    o3.start();
    lfo.start();

    droneNodes = { droneGain, filt, o1, o2, o3, lfo };
  }

  function stopDrone() {
    if (!droneNodes || !ctx) return;
    const now = ctx.currentTime;
    const d = droneNodes;
    droneNodes = null;
    try {
      d.droneGain.gain.cancelScheduledValues(now);
      d.droneGain.gain.setValueAtTime(Math.max(0.0001, d.droneGain.gain.value), now);
      d.droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        try {
          d.o1.stop();
          d.o2.stop();
          d.o3.stop();
          d.lfo.stop();
        } catch {
          /* ignore */
        }
      }, 520);
    } catch {
      /* ignore */
    }
  }

  // Suspenseful minor ostinato motif (shifts higher as intensity builds)
  const MOTIF_LOW = [50, 53, 57, 53, 50, 55, 57, 52]; // D3 F3 A3 F3 D3 G3 A3 E3
  const MOTIF_HIGH = [62, 65, 69, 65, 64, 67, 70, 69]; // D4 F4 A4 F4 E4 G4 Bb4 A4

  function scheduleMusicBeat() {
    if (!musicActive || !ctx || !enabled) return;
    const t = ctx.currentTime + 0.02;
    const s = beatStep++;

    // Keep drone cutoff breathing up with intensity
    if (droneNodes) {
      droneNodes.filt.frequency.setTargetAtTime(280 + intensity * 620, t, 0.2);
      droneNodes.droneGain.gain.setTargetAtTime(0.11 + intensity * 0.14, t, 0.2);
    }

    // Heartbeat timpani / kick
    const isStrong = s % 4 === 0;
    const isHalf = s % 2 === 0;
    if (isStrong) {
      timpani(38, t, 0.26 + intensity * 0.18, musicBus);
    } else if (intensity > 0.45 && s % 4 === 2) {
      timpani(38, t, 0.16 + intensity * 0.14, musicBus);
    } else if (intensity > 0.78 && s % 2 === 1) {
      // Final urgent double-pulse heartbeat
      tone(58, t, 0.11, 'sine', 0.2, musicBus, 32);
    }

    // Crisp studio clock tick / rim pulse
    noiseBurst(t, 0.024, isStrong ? 2900 : 2100, 'highpass', isHalf ? 0.045 + intensity * 0.04 : 0.025 + intensity * 0.03, musicBus, 2);

    // Cinematic pizzicato/marimba tension motif
    const mNote = intensity > 0.65 ? MOTIF_HIGH[s % MOTIF_HIGH.length] : MOTIF_LOW[s % MOTIF_LOW.length];
    if (isHalf || intensity > 0.5) {
      tone(N(mNote), t, 0.22, 'triangle', 0.08 + intensity * 0.06, musicBus, null, 1800, 0.22);
    }

    // High shimmering suspense bell on bar downbeat
    if (s % 8 === 0) {
      bell(intensity > 0.7 ? 81 : 74, t, 1.1, 0.055 + intensity * 0.04, musicBus);
    }

    // Tempo accelerates from 460ms (calm) -> 270ms (urgent climax)
    const stepMs = Math.max(250, Math.round(465 - intensity * 210));
    musicTimer = window.setTimeout(scheduleMusicBeat, stepMs);
  }

  function startMusic() {
    ensure();
    if (musicActive) return;
    musicActive = true;
    beatStep = 0;
    startDrone();
    scheduleMusicBeat();
  }

  function stopMusic() {
    musicActive = false;
    if (musicTimer) {
      window.clearTimeout(musicTimer);
      musicTimer = null;
    }
    stopDrone();
  }

  function setIntensity(v) {
    intensity = Math.max(0, Math.min(1, Number(v) || 0));
  }

  function setSfxVolume(v) {
    sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (sfxBus) sfxBus.gain.value = sfxVol;
  }

  function setMusicVolume(v) {
    musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (musicBus) musicBus.gain.value = musicVol;
  }

  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'te-IN';
      u.rate = 0.96;
      u.pitch = 1.02;
      const voices = window.speechSynthesis.getVoices();
      const te = voices.find((v) => /te[-_]?IN/i.test(v.lang)) || voices.find((v) => /en[-_]?IN/i.test(v.lang));
      if (te) u.voice = te;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore speech errors */
    }
  }

  // ---------- Hollywood / Prime-Time Broadcast SFX Pack ----------
  const fx = {
    intro(level) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const root = 50 + Math.min(4, Math.floor((level || 0) / 10)) * 2;
      whoosh(t, 0.55, 0.24);
      timpani(root - 12, t + 0.05, 0.52);
      brassChord([root, root + 7, root + 12], t + 0.08, 1.35, 0.34, sfxBus, 2400);
      bell(root + 19, t + 0.16, 1.2, 0.16);
    },

    tierUp() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [62, 66, 69, 74, 78, 86].forEach((m, i) => {
        bell(m, t + i * 0.08, 1.1, 0.16);
      });
      brassChord([50, 54, 57, 62], t + 0.36, 1.4, 0.36, sfxBus, 3200);
    },

    prizeRoll(dur) {
      const c = ensure();
      if (!c) return;
      const d = Math.max(0.6, dur || 1.8);
      const count = 22;
      for (let i = 0; i < count; i++) {
        const p = i / count;
        const when = c.currentTime + Math.pow(p, 1.2) * d;
        tone(560 + p * 820, when, 0.045, 'triangle', 0.09 + p * 0.06, sfxBus);
      }
    },

    ding() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      timpani(38, t, 0.36);
      bell(74, t, 1.4, 0.26);
      bell(81, t + 0.06, 1.3, 0.2);
      bell(86, t + 0.12, 1.5, 0.22);
      whoosh(t, 0.35, 0.16);
    },

    sparkle() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [78, 81, 86, 90, 93].forEach((m, i) => {
        bell(m, t + i * 0.065, 0.85, 0.11);
      });
    },

    questionShow() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      whoosh(t, 0.42, 0.28);
      timpani(36, t + 0.06, 0.54);
      brassChord([48, 55, 60], t + 0.08, 0.95, 0.26, sfxBus, 1800);
      bell(72, t + 0.14, 0.85, 0.13);
    },

    optionPop(i) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const notes = [60, 62, 64, 67];
      const m = notes[(i || 0) % notes.length];
      tone(N(m) * 0.92, t, 0.14, 'triangle', 0.2, sfxBus, N(m));
      bell(m + 12, t, 0.24, 0.12);
      noiseBurst(t, 0.04, 3400, 'highpass', 0.05);
    },

    tick(urgent) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      if (urgent) {
        tone(1120, t, 0.055, 'square', 0.11, sfxBus, 840, 2600);
        tone(96, t, 0.12, 'sine', 0.28, sfxBus, 44);
        tone(82, t + 0.11, 0.1, 'sine', 0.18, sfxBus, 38);
      } else {
        tone(920, t, 0.042, 'triangle', 0.1, sfxBus, 680);
      }
    },

    lock() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      timpani(34, t, 0.58);
      brassChord([46, 53, 58], t, 0.85, 0.32, sfxBus, 1600);
      noiseBurst(t, 0.09, 1400, 'bandpass', 0.2, sfxBus, 2);
      tone(320, t + 0.04, 0.14, 'sawtooth', 0.12, sfxBus, 140, 900);
    },

    suspense(dur) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const d = Math.max(1, dur || 2);
      // Rising dramatic brass tension + rolling timpani
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(N(46), t);
      osc.frequency.exponentialRampToValueAtTime(N(53), t + d);
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(220, t);
      filt.frequency.exponentialRampToValueAtTime(1900, t + d);
      const g = c.createGain();
      env(g, t, d * 0.8, 0.22, d * 0.25);
      osc.connect(filt);
      filt.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + d + 0.1);

      for (let x = 0; x < d; x += 0.28) {
        timpani(36, t + x, 0.16 + (x / d) * 0.24);
      }
    },

    correct() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      // Triumphant major TV fanfare chord + cascading stadium bells
      timpani(43, t, 0.48);
      brassChord([55, 59, 62, 67], t, 1.45, 0.4, sfxBus, 3400);
      [67, 71, 74, 79, 83, 86].forEach((m, i) => {
        bell(m, t + i * 0.065, 1.1, 0.18);
      });
      // Soft triumphant crowd cheer burst
      noiseBurst(t + 0.08, 1.6, 1200, 'bandpass', 0.11, sfxBus, 0.7);
    },

    wrongAll() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      brassChord([50, 53, 56], t, 0.5, 0.22, sfxBus, 900);
      brassChord([45, 48, 51], t + 0.36, 0.9, 0.22, sfxBus, 750);
    },

    winnersIn() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      whoosh(t, 0.35, 0.18);
      [62, 66, 69, 74].forEach((m, i) => bell(m, t + i * 0.07, 0.75, 0.14));
    },

    winnerPop(i) {
      const c = ensure();
      if (!c) return;
      const scale = [67, 69, 71, 74, 76, 79, 81, 83];
      bell(scale[(i || 0) % scale.length], c.currentTime, 0.32, 0.11);
    },

    coin(i) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const base = 1780 + ((i || 0) % 6) * 140;
      tone(base, t, 0.14, 'sine', 0.14, sfxBus);
      tone(base * 1.48, t + 0.04, 0.22, 'sine', 0.12, sfxBus);
    },

    leaderboard() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      whoosh(t, 0.4, 0.2);
      timpani(38, t + 0.05, 0.42);
      brassChord([50, 57, 62, 66], t + 0.06, 1.0, 0.3, sfxBus, 2600);
      bell(74, t + 0.18, 0.9, 0.15);
    },

    rankPop(i) {
      const c = ensure();
      if (!c) return;
      tone(420 + (i || 0) * 58, c.currentTime, 0.1, 'triangle', 0.1, sfxBus);
    },

    fanfare() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      timpani(38, t, 0.52);
      brassChord([50, 57, 62], t, 0.55, 0.32, sfxBus, 2800);
      timpani(43, t + 0.48, 0.52);
      brassChord([55, 59, 62, 67], t + 0.48, 0.55, 0.35, sfxBus, 3200);
      timpani(45, t + 0.95, 0.55);
      brassChord([57, 61, 64, 69], t + 0.95, 1.9, 0.42, sfxBus, 3600);
      [74, 78, 81, 86, 90, 93].forEach((m, i) => bell(m, t + 1.0 + i * 0.08, 1.5, 0.16));
    },

    applause(dur) {
      const c = ensure();
      if (!c || !noiseBuf) return;
      const d = Math.max(1.5, dur || 4);
      const t = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1150;
      f.Q.value = 0.7;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.5);
      g.gain.setValueAtTime(0.12, t + d - 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f);
      f.connect(g);
      g.connect(sfxBus);
      src.start(t);
      src.stop(t + d + 0.1);
    },

    chatPop() {
      const c = ensure();
      if (!c) return;
      tone(660 + Math.random() * 160, c.currentTime, 0.045, 'sine', 0.042, sfxBus, 880);
    },
  };

  return {
    init,
    startMusic,
    stopMusic,
    setIntensity,
    setSfxVolume,
    setMusicVolume,
    speak,
    fx,
  };
})();
