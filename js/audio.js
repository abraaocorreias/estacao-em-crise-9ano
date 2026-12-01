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

/* Trilha Musical Exclusiva da Central (Telão do Professor) */
const TelaoMusic = (function () {
  let ctx = null;
  let playing = false;
  let stepTimer = null;
  let step = 0;
  let mood = "lobby"; // lobby | mission | climax | paintball
  let volume = 0.09;

  // Escalas em Hz (Lá menor espacial / Dórico synthwave)
  const BASS_LOBBY = [110, 0, 110, 130.81, 98, 0, 82.41, 98];
  const ARP_LOBBY  = [220, 261.63, 329.63, 293.66, 220, 329.63, 261.63, 196];

  const BASS_MISSION = [110, 110, 130.81, 146.83, 98, 98, 87.31, 98];
  const ARP_MISSION  = [440, 523.25, 659.25, 587.33, 440, 659.25, 523.25, 392];

  const BASS_CLIMAX  = [164.81, 164.81, 196, 185, 164.81, 146.83, 196, 220];
  const ARP_CLIMAX   = [659.25, 783.99, 987.77, 880, 659.25, 783.99, 1046.5, 987.77];

  const BASS_PAINT = [130.81, 164.81, 196, 164.81, 146.83, 174.61, 220, 174.61];
  const ARP_PAINT  = [523.25, 659.25, 783.99, 1046.5, 587.33, 698.46, 880, 1046.5];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }

  function note(freq, dur, type, vol) {
    if (!playing || !freq || !ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(vol * volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  }

  function kick() {
    if (!playing || !ctx) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.13);
      g.gain.setValueAtTime(1.3 * volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {}
  }

  function tick() {
    if (!playing) return;
    const idx = step % 8;
    const bassSeq = mood === "paintball" ? BASS_PAINT : (mood === "climax" ? BASS_CLIMAX : (mood === "mission" ? BASS_MISSION : BASS_LOBBY));
    const arpSeq  = mood === "paintball" ? ARP_PAINT  : (mood === "climax" ? ARP_CLIMAX  : (mood === "mission" ? ARP_MISSION  : ARP_LOBBY));

    if (idx % 2 === 0 || mood === "climax") kick();
    note(bassSeq[idx], mood === "climax" ? 0.14 : 0.20, "sawtooth", 0.75);
    note(arpSeq[idx], mood === "lobby" ? 0.24 : 0.13, (mood === "paintball" || mood === "climax") ? "square" : "triangle", 0.48);

    step++;
    const intervalMs = mood === "climax" ? 165 : (mood === "paintball" ? 190 : (mood === "mission" ? 230 : 300));
    stepTimer = setTimeout(tick, intervalMs);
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

  function setVolume(v) {
    volume = Math.max(0.01, Math.min(0.30, Number(v) || 0.09));
  }

  return {
    start: start,
    stop: stop,
    toggle: toggle,
    setMood: setMood,
    setVolume: setVolume,
    getVolume: function () { return volume; },
    isPlaying: function () { return playing; }
  };
})();
