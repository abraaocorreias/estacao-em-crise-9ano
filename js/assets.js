/* ============================================================================
   OPERAÇÃO OVERPASS — Assets SVG Ricos, Sistema de Partículas (<canvas>) e Áudio
   100% nativo / offline — sem dependências externas
   ============================================================================ */
const OVERPASS_CLANS = {
  VORTICE: { id: "VORTICE", nome: "Vórtice", cor: "#00F0FF", lema: "Velocidade e Precisão" },
  ECLIPSE: { id: "ECLIPSE", nome: "Eclipse", cor: "#FF2A85", lema: "Impacto e Estratégia" },
  FORJA:   { id: "FORJA",   nome: "Bio-Forja", cor: "#39FF88", lema: "Resistência e Lógica" },
  RAIJIN:  { id: "RAIJIN",  nome: "Raijin", cor: "#FFB800", lema: "Pulso e Ruptura" }
};

const OVERPASS_CLASSES = {
  STRIKER: {
    id: "STRIKER",
    nome: "Striker Neon",
    papel: "Dano Crítico",
    poderNome: "Lâmina Overclock",
    poderDesc: "Ativa 2,5× de dano no próximo acerto (e combo ×3 dá crítico natural).",
    cor: "#FF2A85"
  },
  GUARDIAO: {
    id: "GUARDIAO",
    nome: "Guardião Égide",
    papel: "Suporte & Escudo",
    poderNome: "Domo de Escudo",
    poderDesc: "Blinda seu clã contra hacks e protege um aliado de perder o combo.",
    cor: "#39FF88"
  },
  ORACULO: {
    id: "ORACULO",
    nome: "Oráculo Netrunner",
    papel: "Pista & Decodificação",
    poderNome: "Cápsula de Pista",
    poderDesc: "Envia fórmula/dica tática ao clã ou remove interferência da bancada.",
    cor: "#00F0FF"
  },
  PHANTOM: {
    id: "PHANTOM",
    nome: "Sabotador Phantom",
    papel: "Controle Competitivo",
    poderNome: "Pulso de Interferência",
    poderDesc: "Embaralha alternativas ou drena 15% de energia de outro clã por 20s.",
    cor: "#FFB800"
  }
};

function getClanBadgeSvg(clanId, size) {
  const s = size || 36;
  const c = (OVERPASS_CLANS[clanId] && OVERPASS_CLANS[clanId].cor) || "#00F0FF";
  if (clanId === "VORTICE") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <polygon points="32,4 58,19 58,45 32,60 6,45 6,19" fill="#0B1324" stroke="${c}" stroke-width="3"/>
      <path d="M32 14 A18 18 0 1 1 16 40" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M32 22 A10 10 0 1 1 23 36" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="4" fill="${c}"/>
    </svg>`;
  }
  if (clanId === "ECLIPSE") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <polygon points="32,4 58,19 58,45 32,60 6,45 6,19" fill="#1E0B1A" stroke="${c}" stroke-width="3"/>
      <circle cx="30" cy="32" r="14" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="3"/>
      <circle cx="36" cy="30" r="11" fill="#11172A"/>
      <path d="M14 48 L50 16" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="4 3"/>
    </svg>`;
  }
  if (clanId === "FORJA") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <polygon points="32,4 58,19 58,45 32,60 6,45 6,19" fill="#081C14" stroke="${c}" stroke-width="3"/>
      <polygon points="32,14 48,24 48,40 32,50 16,40 16,24" stroke="${c}" stroke-width="2.5" fill="${c}" fill-opacity="0.14"/>
      <path d="M24 32 L30 38 L42 24" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <polygon points="32,4 58,19 58,45 32,60 6,45 6,19" fill="#1F1606" stroke="${c}" stroke-width="3"/>
    <path d="M35 12 L20 34 H32 L28 52 L44 28 H32 Z" fill="${c}" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;
}

function getClassAvatarSvg(classId, size) {
  const s = size || 56;
  const cls = OVERPASS_CLASSES[classId] || OVERPASS_CLASSES.STRIKER;
  const c = cls.cor;
  if (classId === "STRIKER") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="36" fill="#190E1C" stroke="${c}" stroke-width="2.5"/>
      <path d="M22 66 C24 52 56 52 58 66" fill="#2A1631" stroke="${c}" stroke-width="2"/>
      <path d="M28 24 L40 14 L52 24 L54 44 L40 52 L26 44 Z" fill="#101526" stroke="#E2E8F0" stroke-width="2"/>
      <path d="M29 33 L51 31 L48 39 L32 39 Z" fill="${c}"/>
      <path d="M16 56 L64 20" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
      <polygon points="40,54 45,62 40,68 35,62" fill="${c}"/>
    </svg>`;
  }
  if (classId === "GUARDIAO") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="36" fill="#0A1D17" stroke="${c}" stroke-width="2.5"/>
      <path d="M20 66 C22 50 58 50 60 66" fill="#123127" stroke="${c}" stroke-width="2"/>
      <rect x="26" y="18" width="28" height="30" rx="6" fill="#101A26" stroke="#E2E8F0" stroke-width="2.2"/>
      <rect x="30" y="28" width="20" height="7" rx="2" fill="${c}"/>
      <path d="M40 48 L54 54 V64 C54 70 40 74 40 74 C40 74 26 70 26 64 V54 Z" fill="${c}" fill-opacity="0.24" stroke="${c}" stroke-width="2"/>
    </svg>`;
  }
  if (classId === "ORACULO") {
    return `<svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="36" fill="#091926" stroke="${c}" stroke-width="2.5"/>
      <path d="M22 66 C26 51 54 51 58 66" fill="#11283B" stroke="${c}" stroke-width="2"/>
      <path d="M26 30 C26 18 54 18 54 30 L52 46 L40 52 L28 46 Z" fill="#0F172A" stroke="#E2E8F0" stroke-width="2"/>
      <circle cx="34" cy="34" r="4" fill="${c}"/>
      <circle cx="46" cy="34" r="4" fill="${c}"/>
      <path d="M18 28 A24 24 0 0 1 62 28" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 3"/>
      <circle cx="40" cy="14" r="3" fill="#FFFFFF"/>
    </svg>`;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <circle cx="40" cy="40" r="36" fill="#1F1809" stroke="${c}" stroke-width="2.5"/>
    <path d="M20 66 L28 48 L40 54 L52 48 L60 66 Z" fill="#2E220B" stroke="${c}" stroke-width="2"/>
    <path d="M26 26 L40 14 L54 26 L49 47 L40 51 L31 47 Z" fill="#131622" stroke="#E2E8F0" stroke-width="2"/>
    <path d="M30 33 L38 35 L33 38 Z" fill="${c}"/>
    <path d="M50 33 L42 35 L47 38 Z" fill="${c}"/>
    <path d="M14 42 H24 M56 42 H66" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

function getBossSvg(episodio, phase) {
  const ep = Number(episodio) || 1;
  const isBinary = phase === "binary";
  const isFury = phase === "fury";
  const auraColor = isFury ? "#FF3B5C" : (isBinary ? "#FFB800" : "#00F0FF");
  const auraHtml = isBinary
    ? `<polygon points="150,14 270,82 270,218 150,286 30,218 30,82" fill="rgba(255,184,0,0.08)" stroke="#FFB800" stroke-width="3" stroke-dasharray="10 6" class="aura-pulse"/>`
    : (isFury
      ? `<circle cx="150" cy="150" r="132" fill="rgba(255,59,92,0.10)" stroke="#FF3B5C" stroke-width="3" stroke-dasharray="14 6" class="aura-pulse"/>`
      : `<circle cx="150" cy="150" r="130" fill="none" stroke="rgba(0,240,255,0.22)" stroke-width="1.5" stroke-dasharray="6 8"/>`);

  let core = "";
  if (ep === 1) {
    // KRONOS-10 // Colosso de Pulso (Potenciação & Notação Científica)
    core = `
      <ellipse cx="150" cy="150" rx="110" ry="42" transform="rotate(-28 150 150)" stroke="#00F0FF" stroke-width="3" fill="none"/>
      <ellipse cx="150" cy="150" rx="110" ry="42" transform="rotate(28 150 150)" stroke="#FF2A85" stroke-width="3" fill="none"/>
      <polygon points="150,48 214,112 214,188 150,252 86,188 86,112" fill="#121A33" stroke="#E2E8F0" stroke-width="3"/>
      <circle cx="150" cy="150" r="34" fill="#090D1C" stroke="${auraColor}" stroke-width="4"/>
      <text x="150" y="159" text-anchor="middle" fill="#FFFFFF" font-size="24" font-weight="800" font-family="monospace">10ⁿ</text>
      <circle cx="68" cy="104" r="7" fill="#00F0FF"/>
      <circle cx="232" cy="196" r="7" fill="#FF2A85"/>
    `;
  } else if (ep === 2) {
    // CIPHER-X // Tecelão de Código (Produtos Notáveis & Fatoração)
    core = `
      <rect x="72" y="72" width="156" height="156" rx="12" fill="#151029" stroke="#9D4EDD" stroke-width="3.5" transform="rotate(45 150 150)"/>
      <rect x="86" y="86" width="128" height="128" rx="8" fill="#0C1328" stroke="#00F0FF" stroke-width="2.5"/>
      <line x1="86" y1="150" x2="214" y2="150" stroke="rgba(0,240,255,0.45)" stroke-width="2"/>
      <line x1="150" y1="86" x2="150" y2="214" stroke="rgba(255,42,133,0.45)" stroke-width="2"/>
      <rect x="102" y="102" width="44" height="44" fill="rgba(0,240,255,0.18)" stroke="#00F0FF" stroke-width="1.5"/>
      <rect x="154" y="154" width="44" height="44" fill="rgba(255,42,133,0.22)" stroke="#FF2A85" stroke-width="1.5"/>
      <circle cx="150" cy="150" r="22" fill="#090B14" stroke="${auraColor}" stroke-width="3.5"/>
      <text x="150" y="157" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800">(a+b)²</text>
    `;
  } else if (ep === 3) {
    // PARÁBOLA-ZERO // Leviatã Quadrático (Equações do 2º Grau & Sistemas)
    core = `
      <path d="M52 215 Q150 28 248 215" fill="none" stroke="#FF2A85" stroke-width="5" stroke-linecap="round"/>
      <path d="M52 85 Q150 272 248 85" fill="none" stroke="#00F0FF" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
      <polygon points="150,76 218,196 82,196" fill="#131830" stroke="#FFB800" stroke-width="3.5"/>
      <circle cx="150" cy="152" r="26" fill="#090B14" stroke="${auraColor}" stroke-width="3.5"/>
      <text x="150" y="161" text-anchor="middle" fill="#FFB800" font-size="26" font-weight="800">Δ</text>
      <circle cx="96" cy="150" r="6" fill="#39FF88"/>
      <circle cx="204" cy="150" r="6" fill="#39FF88"/>
    `;
  } else if (ep === 4) {
    // VETOR-OMEGA // Sentinela Cartesiana (Funções & Plano Cartesiano)
    core = `
      <circle cx="150" cy="150" r="96" fill="#0C1529" stroke="#00F0FF" stroke-width="2.5"/>
      <line x1="54" y1="150" x2="246" y2="150" stroke="#9AA8C7" stroke-width="2"/>
      <line x1="150" y1="54" x2="150" y2="246" stroke="#9AA8C7" stroke-width="2"/>
      <line x1="76" y1="214" x2="224" y2="86" stroke="#39FF88" stroke-width="4.5" stroke-linecap="round"/>
      <polygon points="150,112 184,150 150,188 116,150" fill="#171F38" stroke="${auraColor}" stroke-width="3"/>
      <circle cx="150" cy="150" r="14" fill="#FF2A85"/>
      <circle cx="195" cy="111" r="7" fill="#FFB800"/>
      <circle cx="105" cy="189" r="7" fill="#00F0FF"/>
    `;
  } else if (ep === 5) {
    // PRISMA-V // Guardião Poliedral (Planificações, Polígonos, Perímetro/Área)
    core = `
      <polygon points="150,44 244,112 208,224 92,224 56,112" fill="#101B33" stroke="#39FF88" stroke-width="3.5"/>
      <polygon points="150,74 214,120 190,196 110,196 86,120" fill="#182747" stroke="#00F0FF" stroke-width="2"/>
      <line x1="150" y1="44" x2="150" y2="150" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="56" y1="112" x2="150" y2="150" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="244" y1="112" x2="150" y2="150" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="92" y1="224" x2="150" y2="150" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="208" y1="224" x2="150" y2="150" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <circle cx="150" cy="150" r="24" fill="#090B14" stroke="${auraColor}" stroke-width="3.5"/>
      <text x="150" y="157" text-anchor="middle" fill="#39FF88" font-size="18" font-weight="800">3D</text>
    `;
  } else {
    // Ep. 6 — NEXUS-SATURNO // Arquiteto da Muralha (Portal + Pitágoras D10)
    core = `
      <ellipse cx="150" cy="150" rx="124" ry="38" transform="rotate(-18 150 150)" fill="none" stroke="#FFB800" stroke-width="5"/>
      <ellipse cx="150" cy="150" rx="108" ry="30" transform="rotate(-18 150 150)" fill="none" stroke="#00F0FF" stroke-width="2" stroke-dasharray="8 5"/>
      <circle cx="150" cy="150" r="68" fill="#121329" stroke="#FF2A85" stroke-width="4"/>
      <polygon points="116,182 186,182 116,112" fill="rgba(0,240,255,0.2)" stroke="#00F0FF" stroke-width="3.5"/>
      <rect x="116" y="170" width="12" height="12" fill="none" stroke="#FFB800" stroke-width="2"/>
      <circle cx="150" cy="150" r="18" fill="#090B14" stroke="${auraColor}" stroke-width="3.5"/>
      <text x="150" y="156" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="800">a²+b²</text>
    `;
  }

  return `<svg width="260" height="260" viewBox="0 0 300 300" fill="none" class="boss-idle" aria-hidden="true">
    ${auraHtml}
    ${core}
  </svg>`;
}

/* ============================================================================
   Sistema de Partículas & Textos Flutuantes (<canvas>)
   ============================================================================ */
const OverpassFX = (function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let floaters = [];
  let rafId = null;

  function isReduced() {
    if (document.documentElement.getAttribute("data-focus-aee") === "true") return true;
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function ensureCanvas() {
    if (!canvas) {
      canvas = document.getElementById("fxCanvas");
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "fxCanvas";
        document.body.appendChild(canvas);
      }
      ctx = canvas.getContext("2d");
      resize();
      window.addEventListener("resize", resize);
    }
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function loop() {
    if (!ctx || (!particles.length && !floaters.length)) {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life -= 0.025;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
    for (let j = floaters.length - 1; j >= 0; j--) {
      const f = floaters[j];
      f.y -= 1.3;
      f.life -= 0.018;
      if (f.life <= 0) {
        floaters.splice(j, 1);
      } else {
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = "800 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(loop);
  }

  function burst(x, y, color, count) {
    if (isReduced()) return;
    ensureCanvas();
    const total = count || 24;
    for (let i = 0; i < total; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5.5;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 3 + Math.random() * 4,
        color: color || "#00F0FF",
        life: 1
      });
    }
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function spawnFloatingText(x, y, text, color) {
    if (isReduced()) return;
    ensureCanvas();
    floaters.push({ x: x, y: y, text: text, color: color || "#FFB800", life: 1 });
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function victoryBurst() {
    if (isReduced()) return;
    ensureCanvas();
    const cols = ["#00F0FF", "#FF2A85", "#39FF88", "#FFB800"];
    for (let k = 0; k < 5; k++) {
      const rx = canvas.width * (0.2 + 0.15 * k);
      const ry = canvas.height * (0.3 + Math.random() * 0.25);
      burst(rx, ry, cols[k % cols.length], 30);
    }
  }

  return { burst: burst, spawnFloatingText: spawnFloatingText, victoryBurst: victoryBurst };
})();

/* ============================================================================
   Sintetizador Sonoro Web Audio API (zero arquivos de áudio externos)
   ============================================================================ */
const OverpassAudio = (function () {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = getCtx();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), c.currentTime + dur);
      }
      gain.gain.setValueAtTime(vol || 0.12, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch (e) {}
  }

  function play(kind) {
    if (muted) return;
    if (kind === "hit") {
      tone(340, 0.14, "sawtooth", 0.10, 120);
      setTimeout(function () { tone(520, 0.12, "triangle", 0.08, 680); }, 40);
    } else if (kind === "crit") {
      tone(440, 0.12, "square", 0.11, 880);
      setTimeout(function () { tone(880, 0.22, "triangle", 0.12, 1180); }, 70);
    } else if (kind === "error") {
      tone(210, 0.24, "sawtooth", 0.09, 110);
    } else if (kind === "shield") {
      tone(523.25, 0.18, "sine", 0.10, 659.25);
      setTimeout(function () { tone(783.99, 0.22, "sine", 0.09); }, 90);
    } else if (kind === "hack") {
      tone(660, 0.10, "square", 0.08, 280);
      setTimeout(function () { tone(490, 0.12, "square", 0.08, 190); }, 80);
    } else if (kind === "chaosSirene") {
      tone(540, 0.25, "sawtooth", 0.12, 820);
      setTimeout(function () { tone(820, 0.28, "sawtooth", 0.12, 540); }, 250);
    } else if (kind === "binaryUnlock") {
      [523, 659, 784, 1046].forEach(function (f, idx) {
        setTimeout(function () { tone(f, 0.18, "triangle", 0.11); }, idx * 80);
      });
    } else if (kind === "victoryFanfare") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, idx) {
        setTimeout(function () { tone(f, 0.30, "triangle", 0.13); }, idx * 110);
      });
    }
  }

  function setMuted(v) { muted = !!v; }
  function isMuted() { return muted; }

  return { play: play, setMuted: setMuted, isMuted: isMuted };
})();
