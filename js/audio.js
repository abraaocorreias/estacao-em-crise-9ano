/* ============================================================================
   OPERAÇÃO OVERPASS — Sistema Acústico Separado:
   1. AlunoSFX (Chromebooks): ZERO música — apenas sons curtos de reação/impacto!
   2. TelaoMusic (Projetor Central): Trilha musical synthwave procedural + alertas!
   ============================================================================ */
const AlunoSFX = (function () {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }

  function burstTone(freq, dur, type, vol, endFreq) {
    const c = getCtx();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.11, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch (e) {}
  }

  function noiseHit(dur, vol) {
    const c = getCtx();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      const g = c.createGain();
      src.buffer = buf;
      g.gain.value = vol || 0.08;
      src.connect(g);
      g.connect(c.destination);
      src.start();
    } catch (e) {}
  }

  function play(kind) {
    if (muted) return;
    if (kind === "impact" || kind === "hit") {
      noiseHit(0.07, 0.09);
      burstTone(280, 0.12, "sawtooth", 0.10, 95);
    } else if (kind === "laser") {
      burstTone(720, 0.09, "square", 0.07, 210);
    } else if (kind === "crate") {
      noiseHit(0.09, 0.10);
      burstTone(520, 0.11, "triangle", 0.09, 780);
    } else if (kind === "taskOk") {
      burstTone(523.25, 0.10, "triangle", 0.10);
      setTimeout(function () { burstTone(783.99, 0.16, "triangle", 0.11); }, 85);
    } else if (kind === "error" || kind === "thud") {
      noiseHit(0.08, 0.08);
      burstTone(170, 0.20, "sawtooth", 0.09, 85);
    } else if (kind === "stealthKill") {
      // Vibração curta estilo Among Us
      burstTone(420, 0.08, "sawtooth", 0.12, 130);
      setTimeout(function () { noiseHit(0.11, 0.12); }, 55);
    } else if (kind === "bodyReport") {
      burstTone(620, 0.11, "square", 0.10);
      setTimeout(function () { burstTone(880, 0.18, "square", 0.10); }, 115);
    } else if (kind === "splat") {
      noiseHit(0.06, 0.09);
      burstTone(360, 0.10, "sine", 0.10, 620);
    } else if (kind === "sabotaged") {
      // Alerta curto de interferência (160ms) — sem bloquear gameplay
      burstTone(310, 0.09, "sawtooth", 0.11, 140);
      setTimeout(function () { noiseHit(0.07, 0.09); }, 55);
    } else if (kind === "detectiveWin") {
      burstTone(523.25, 0.09, "triangle", 0.10);
      setTimeout(function () { burstTone(659.25, 0.09, "triangle", 0.10); }, 75);
      setTimeout(function () { burstTone(1046.5, 0.14, "triangle", 0.11); }, 150);
    }
  }

  return {
    play: play,
    setMuted: function (v) { muted = !!v; },
    isMuted: function () { return muted; }
  };
})();

/* Trilha Musical Dinâmica Exclusiva da Central (Telão do Professor) */
const TelaoMusic = (function () {
  let ctx = null;
  let masterGain = null;
  let masterFilter = null;
  let noiseBuf = null;
  let playing = false;
  let stepTimer = null;
  let step = 0;
  let mood = "lobby"; // lobby | mission | climax | overclock | paintball
  let vibeOverride = "auto"; // auto | synthwave | lofi | cyberpunk | arcade | climax | paintball
  let currentEpisode = 1;
  let volume = 0.09;

  const VIBES = {
    lofi: {
      stepMs: 159, // ~94 BPM
      cutoffBase: 1450,
      bassWave: "triangle",
      leadWave: "sine",
      bass: [110.0, 87.31, 130.81, 98.0], // Am7 - Fmaj7 - Cmaj7 - G6
      chords: [
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [261.63, 329.63, 392.0, 493.88],
        [196.0, 246.94, 293.66, 329.63]
      ],
      arpPattern: [0, -1, 2, 1, 3, -1, 2, 0]
    },
    synthwave: {
      stepMs: 134, // ~112 BPM
      cutoffBase: 2500,
      bassWave: "sawtooth",
      leadWave: "triangle",
      bass: [110.0, 87.31, 130.81, 98.0], // Am - F - C - G
      chords: [
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66]
      ],
      arpPattern: [0, 1, 2, 1, 2, 0, 2, 1]
    },
    cyberpunk: {
      stepMs: 129, // ~116 BPM
      cutoffBase: 2900,
      bassWave: "sawtooth",
      leadWave: "sawtooth",
      bass: [73.42, 116.54, 98.0, 110.0], // Dm - Bb - Gm - A
      chords: [
        [293.66, 349.23, 440.0],
        [233.08, 293.66, 349.23],
        [196.0, 233.08, 293.66],
        [220.0, 277.18, 329.63]
      ],
      arpPattern: [0, 2, 1, 2, 0, -1, 2, 1]
    },
    arcade: {
      stepMs: 131, // ~114 BPM
      cutoffBase: 2700,
      bassWave: "triangle",
      leadWave: "square",
      bass: [82.41, 130.81, 146.83, 123.47], // Em - C - D - B7
      chords: [
        [329.63, 392.0, 493.88],
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0],
        [246.94, 311.13, 369.99]
      ],
      arpPattern: [0, 1, 2, 0, 2, 1, 0, 2]
    },
    climax: {
      stepMs: 117, // ~128 BPM
      cutoffBase: 3600,
      bassWave: "sawtooth",
      leadWave: "square",
      bass: [82.41, 130.81, 110.0, 123.47], // Em - C - Am - B7
      chords: [
        [329.63, 392.0, 493.88],
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [246.94, 311.13, 369.99]
      ],
      arpPattern: [0, 2, 1, 2, 0, 2, 2, 1]
    },
    paintball: {
      stepMs: 121, // ~124 BPM
      cutoffBase: 3200,
      bassWave: "triangle",
      leadWave: "square",
      bass: [130.81, 98.0, 110.0, 87.31], // C - G - Am - F
      chords: [
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63]
      ],
      arpPattern: [0, 1, 2, 0, 1, 2, 1, 2]
    }
  };

  function resolveActiveVibeKey() {
    if (vibeOverride && VIBES[vibeOverride]) return vibeOverride;
    if (mood === "paintball") return "paintball";
    if (mood === "climax" || mood === "overclock") return "climax";
    if (mood === "lobby") return "lofi";
    const ep = Number(currentEpisode) || 1;
    if (ep === 2 || ep === 4) return "cyberpunk";
    if (ep === 3 || ep === 5) return "arcade";
    return "synthwave";
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterFilter = ctx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = 2400;
      masterFilter.Q.value = 1.2;

      masterGain = ctx.createGain();
      masterGain.gain.value = volume;

      masterFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || !masterFilter || !freq) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
      g.gain.setValueAtTime(Math.max(0.001, vol), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(masterFilter);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch (e) {}
  }

  function playDrum(kind) {
    if (!ctx || !masterFilter) return;
    const now = ctx.currentTime;
    try {
      if (kind === "kick") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(132, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.13);
        g.gain.setValueAtTime(1.15, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(g); g.connect(masterGain);
        osc.start(now); osc.stop(now + 0.15);
      } else if (kind === "snare" && noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = "bandpass";
        hp.frequency.value = 1800;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        src.connect(hp); hp.connect(g); g.connect(masterFilter);
        src.start(now); src.stop(now + 0.12);
        tone(185, 0.07, "triangle", 0.35, 95);
      } else if ((kind === "hat" || kind === "hatOpen") && noiseBuf) {
        const dur = kind === "hatOpen" ? 0.10 : 0.032;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 6500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(kind === "hatOpen" ? 0.22 : 0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(hp); hp.connect(g); g.connect(masterGain);
        src.start(now); src.stop(now + dur + 0.01);
      }
    } catch (e) {}
  }

  function playPad(chordNotes, dur, vol) {
    if (!ctx || !masterFilter || !chordNotes) return;
    chordNotes.forEach(function (f) {
      tone(f, dur, "sine", vol);
    });
  }

  function tick() {
    if (!playing) return;
    const vibeKey = resolveActiveVibeKey();
    const v = VIBES[vibeKey] || VIBES.synthwave;
    const stepInPhrase = step % 64;
    const chordIdx = Math.floor(stepInPhrase / 16);
    const barPos = step % 16;
    const sec = Math.floor(step / 32) % 4; // 0: Groove | 1: Melodia | 2: Respiro | 3: Drop

    const bassFreq = v.bass[chordIdx];
    const chord = v.chords[chordIdx];

    if (masterFilter && ctx) {
      const targetCutoff = sec === 2 ? v.cutoffBase * 0.62 : (sec === 3 ? v.cutoffBase * 1.35 : v.cutoffBase);
      masterFilter.frequency.setTargetAtTime(targetCutoff, ctx.currentTime, 0.12);
    }

    // Pad harmônico no início de cada compasso
    if (barPos === 0) {
      playPad(chord, (v.stepMs * 14) / 1000, sec === 2 ? 0.18 : 0.11);
    }

    // Bateria adaptativa por seção
    if (sec !== 2) {
      if (barPos === 0 || barPos === 4 || barPos === 8 || barPos === 12) playDrum("kick");
      if ((sec === 1 || sec === 3) && (barPos === 4 || barPos === 12)) playDrum("snare");
      if (barPos % 4 === 2) playDrum(sec === 3 ? "hatOpen" : "hat");
      else if (sec === 3 && barPos % 2 === 1) playDrum("hat");
    } else {
      // Seção 2 (Respiro / Breakdown): retira o bumbo, mantém chimbau leve e virada de caixa no fim
      if (barPos % 2 === 0) playDrum("hat");
      if ((step % 32) >= 28 && barPos % 2 === 0) playDrum("snare");
    }

    // Linha de baixo (em oitava na seção 3 Drop)
    if (barPos % 2 === 0) {
      const bassOct = (sec === 3 && barPos % 4 === 2) ? bassFreq * 2 : bassFreq;
      const bassVol = sec === 2 ? 0.25 : 0.48;
      tone(bassOct, (v.stepMs * 1.4) / 1000, v.bassWave, bassVol);
    }

    // Melodia / Arpejo principal (ativa nas seções 1, 2 leve e 3 cheia)
    if (sec !== 0 && barPos % 2 === 0) {
      const pIdx = v.arpPattern[Math.floor(barPos / 2) % v.arpPattern.length];
      if (pIdx >= 0 && chord[pIdx]) {
        const melFreq = chord[pIdx] * (sec === 3 ? 2 : 1);
        tone(melFreq, (v.stepMs * 1.6) / 1000, v.leadWave, sec === 2 ? 0.20 : 0.30);
      }
    }

    step++;
    stepTimer = setTimeout(tick, v.stepMs);
  }

  function playStinger(kind) {
    if (!playing || !ensureCtx()) return;
    if (kind === "start") {
      [261.63, 329.63, 392.0, 523.25].forEach(function (f, i) {
        setTimeout(function () { if (playing) tone(f, 0.22, "triangle", 0.55); }, i * 75);
      });
    } else if (kind === "milestone" || kind === "victory") {
      [392.0, 493.88, 587.33, 783.99].forEach(function (f, i) {
        setTimeout(function () { if (playing) tone(f, 0.26, "triangle", 0.62); }, i * 85);
      });
    } else if (kind === "detective") {
      [440.0, 523.25, 659.25].forEach(function (f) { tone(f, 0.25, "sine", 0.45); });
      setTimeout(function () { if (playing) tone(987.77, 0.32, "triangle", 0.55); }, 110);
    } else if (kind === "overclock") {
      [329.63, 493.88, 659.25].forEach(function (f, i) {
        setTimeout(function () { if (playing) tone(f, 0.20, "sawtooth", 0.45); }, i * 65);
      });
    } else if (kind === "sabotage") {
      tone(210, 0.22, "sawtooth", 0.48, 125);
    }
  }

  function start() {
    if (!ensureCtx()) return false;
    if (playing) return true;
    playing = true;
    tick();
    return true;
  }

  function stop() {
    playing = false;
    if (stepTimer) clearTimeout(stepTimer);
    stepTimer = null;
  }

  function toggle() {
    if (playing) { stop(); return false; }
    return start();
  }

  function setMood(m) {
    mood = m || "lobby";
  }

  function setVibe(v) {
    vibeOverride = (v && VIBES[v]) ? v : "auto";
  }

  function getVibe() {
    return vibeOverride;
  }

  function setEpisode(ep) {
    currentEpisode = Number(ep) || 1;
  }

  function setVolume(v) {
    volume = Math.max(0.01, Math.min(0.30, Number(v) || 0.09));
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
  }

  return {
    start: start,
    stop: stop,
    toggle: toggle,
    setMood: setMood,
    setVibe: setVibe,
    getVibe: getVibe,
    setEpisode: setEpisode,
    playStinger: playStinger,
    setVolume: setVolume,
    getVolume: function () { return volume; },
    isPlaying: function () { return playing; }
  };
})();
