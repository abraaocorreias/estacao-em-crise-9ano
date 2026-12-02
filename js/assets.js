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

const OVERPASS_AVATAR_CUSTOM = {
  bodies: [
    { id: "pink",   nome: "Chiclete",    cor: "#FF4FA3", clara: "#FFA6D2", escura: "#B81966" },
    { id: "cyan",   nome: "Turquesa",    cor: "#00D4FF", clara: "#9BF2FF", escura: "#007BA8" },
    { id: "mint",   nome: "Menta",       cor: "#2FE385", clara: "#A1FBC9", escura: "#0F8E4D" },
    { id: "gold",   nome: "Sol",         cor: "#FFB800", clara: "#FFE58F", escura: "#BA7300" },
    { id: "violet", nome: "Uva",         cor: "#9B6BFF", clara: "#D5C0FF", escura: "#5D2EC4" },
    { id: "coral",  nome: "Coral",       cor: "#FF6B4A", clara: "#FFB4A2", escura: "#C23618" },
    { id: "sky",    nome: "Céu",         cor: "#3B82F6", clara: "#A3C8FF", escura: "#1D4ED8" },
    { id: "cream",  nome: "Marshmallow", cor: "#E2E8F0", clara: "#FFFFFF", escura: "#64748B" }
  ],
  visors: [
    { id: "pink",   nome: "Chiclete",    cor: "#FF4FA3" },
    { id: "cyan",   nome: "Turquesa",    cor: "#00D4FF" },
    { id: "mint",   nome: "Menta",       cor: "#2FE385" },
    { id: "gold",   nome: "Sol",         cor: "#FFB800" },
    { id: "violet", nome: "Uva",         cor: "#9B6BFF" },
    { id: "coral",  nome: "Coral",       cor: "#FF6B4A" },
    { id: "sky",    nome: "Céu",         cor: "#3B82F6" },
    { id: "cream",  nome: "Marshmallow", cor: "#E2E8F0" }
  ],
  faces: [
    { id: "happy", nome: "😊 Feliz" },
    { id: "wink",  nome: "😉 Piscada" },
    { id: "star",  nome: "🤩 Estrela" },
    { id: "cool",  nome: "😎 Óculos" },
    { id: "cyber", nome: "🤖 Visor" }
  ],
  hats: [
    { id: "crown",  nome: "👑 Coroa" },
    { id: "cat",    nome: "🐱 Orelhas" },
    { id: "sprout", nome: "🌱 Broto" },
    { id: "halo",   nome: "😇 Auréola" },
    { id: "cap",    nome: "🧢 Boné" },
    { id: "wings",  nome: "🪽 Asas" },
    { id: "hood",   nome: "🎧 Fone" },
    { id: "visor",  nome: "🚀 Antena" },
    { id: "none",   nome: "Sem chapéu" }
  ],
  trails: [
    { id: "plasma", nome: "🫧 Bolhas" },
    { id: "star",   nome: "✨ Estrelas" },
    { id: "bolt",   nome: "⚡ Raios" },
    { id: "voxel",  nome: "🟩 Blocos" }
  ]
};

const _LEGACY_BODY_MAP = {
  magenta: "pink",
  green: "mint",
  white: "cream"
};

const _CLASS_DEFAULT_CUSTOM = {
  STRIKER:  { body: "pink",   face: "cool",  hat: "crown",  trail: "plasma" },
  GUARDIAO: { body: "mint",   face: "happy", hat: "halo",   trail: "voxel" },
  ORACULO:  { body: "cyan",   face: "star",  hat: "visor",  trail: "star" },
  PHANTOM:  { body: "gold",   face: "wink",  hat: "cat",    trail: "bolt" }
};

function normalizeAvatarCustom(custom, classId) {
  const def = _CLASS_DEFAULT_CUSTOM[classId] || _CLASS_DEFAULT_CUSTOM.STRIKER;
  const src = (custom && typeof custom === "object") ? custom : {};
  const rawBody = src.body || src.visor || def.body;
  const mappedBody = _LEGACY_BODY_MAP[rawBody] || rawBody;
  const validBody = OVERPASS_AVATAR_CUSTOM.bodies.some(function (b) { return b.id === mappedBody; }) ? mappedBody : def.body;
  const validFace = OVERPASS_AVATAR_CUSTOM.faces.some(function (f) { return f.id === src.face; }) ? src.face : def.face;
  const validHat = OVERPASS_AVATAR_CUSTOM.hats.some(function (h) { return h.id === src.hat; }) ? src.hat : def.hat;
  const validTrail = OVERPASS_AVATAR_CUSTOM.trails.some(function (t) { return t.id === src.trail; }) ? src.trail : def.trail;
  return { body: validBody, visor: validBody, face: validFace, hat: validHat, trail: validTrail };
}

function getBeanPalette(custom, classId) {
  const norm = normalizeAvatarCustom(custom, classId);
  return OVERPASS_AVATAR_CUSTOM.bodies.find(function (b) { return b.id === norm.body; }) || OVERPASS_AVATAR_CUSTOM.bodies[0];
}

function getRandomAvatarCustom() {
  const pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)].id; };
  const body = pick(OVERPASS_AVATAR_CUSTOM.bodies);
  const hatsWithAcc = OVERPASS_AVATAR_CUSTOM.hats.filter(function (h) { return h.id !== "none"; });
  return {
    body: body,
    visor: body,
    face: pick(OVERPASS_AVATAR_CUSTOM.faces),
    hat: pick(hatsWithAcc),
    trail: pick(OVERPASS_AVATAR_CUSTOM.trails)
  };
}

let _beanGradSeq = 0;

function getBeanAvatarSvg(custom, size, opts) {
  const s = size || 56;
  const o = opts || {};
  const norm = normalizeAvatarCustom(custom, o.classId);
  const pal = o.ghost
    ? { cor: "#A78BFA", clara: "#EDE9FE", escura: "#6D28D9" }
    : getBeanPalette(norm, o.classId);
  const gid = "beanG" + (++_beanGradSeq);
  const hat = norm.hat;
  const face = norm.face;

  // Asinhas atrás do corpo
  const backWings = hat === "wings"
    ? `<g>
        <path d="M27 56 C10 42, 4 50, 11 58 C6 63, 13 70, 26 65 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2" stroke-linejoin="round"/>
        <path d="M24 57 C14 49, 11 54, 16 59" stroke="${pal.cor}" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M73 56 C90 42, 96 50, 89 58 C94 63, 87 70, 74 65 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2" stroke-linejoin="round"/>
        <path d="M76 57 C86 49, 89 54, 84 59" stroke="${pal.cor}" stroke-width="2" stroke-linecap="round" fill="none"/>
      </g>`
    : "";

  // Orelhas de gato atrás/topo da cabeça
  const catEars = hat === "cat"
    ? `<g>
        <path d="M29 36 C25 18, 34 14, 43 26 Z" fill="${pal.cor}" stroke="${pal.escura}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M32 33 C30 22, 34 20, 40 27 Z" fill="#FF9FD0"/>
        <path d="M71 36 C75 18, 66 14, 57 26 Z" fill="${pal.cor}" stroke="${pal.escura}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M68 33 C70 22, 66 20, 60 27 Z" fill="#FF9FD0"/>
      </g>`
    : "";

  // Expressão facial dentro da máscara oval estilo Fall Guys
  let faceSvg = "";
  if (o.ghost) {
    faceSvg = `
      <ellipse cx="43.5" cy="45.5" rx="2.6" ry="3.8" fill="#1E1B4B"/>
      <circle cx="42.7" cy="44.2" r="1.1" fill="#FFFFFF"/>
      <ellipse cx="56.5" cy="45.5" rx="2.6" ry="3.8" fill="#1E1B4B"/>
      <circle cx="55.7" cy="44.2" r="1.1" fill="#FFFFFF"/>
      <ellipse cx="50" cy="52" rx="2.8" ry="3.2" fill="#312E81"/>
    `;
  } else if (face === "wink") {
    faceSvg = `
      <ellipse cx="43.5" cy="45.5" rx="2.7" ry="4.1" fill="#171726"/>
      <circle cx="42.5" cy="43.8" r="1.2" fill="#FFFFFF"/>
      <path d="M53.2 46 Q56.8 42.2 60.4 46" stroke="#171726" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M46.5 51.2 Q50 54.8 53.8 51.2" stroke="#171726" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    `;
  } else if (face === "star") {
    faceSvg = `
      <polygon points="43.5,40.5 44.9,43.8 48.4,44.2 45.7,46.4 46.5,49.8 43.5,48 40.5,49.8 41.3,46.4 38.6,44.2 42.1,43.8" fill="#F59E0B" stroke="#B45309" stroke-width="0.9"/>
      <polygon points="56.5,40.5 57.9,43.8 61.4,44.2 58.7,46.4 59.5,49.8 56.5,48 53.5,49.8 54.3,46.4 51.6,44.2 55.1,43.8" fill="#F59E0B" stroke="#B45309" stroke-width="0.9"/>
      <path d="M46 51.4 Q50 55.5 54 51.4 Z" fill="#EC4899" stroke="#171726" stroke-width="1.3"/>
    `;
  } else if (face === "cool") {
    faceSvg = `
      <rect x="35.5" y="41.5" width="13" height="8.5" rx="3.2" fill="#0F172A" stroke="#1E293B" stroke-width="1.3"/>
      <rect x="51.5" y="41.5" width="13" height="8.5" rx="3.2" fill="#0F172A" stroke="#1E293B" stroke-width="1.3"/>
      <line x1="48.5" y1="45" x2="51.5" y2="45" stroke="#0F172A" stroke-width="2.2"/>
      <line x1="38.2" y1="43.5" x2="41.5" y2="47.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
      <line x1="54.2" y1="43.5" x2="57.5" y2="47.5" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
      <path d="M47 52.2 Q50.8 54.4 54 51.4" stroke="#171726" stroke-width="2" stroke-linecap="round" fill="none"/>
    `;
  } else if (face === "cyber") {
    faceSvg = `
      <rect x="36.5" y="41.8" width="27" height="8.6" rx="4.3" fill="#0F172A" stroke="${pal.escura}" stroke-width="1.4"/>
      <rect x="38.8" y="43.6" width="22.4" height="4.8" rx="2.4" fill="#00F0FF"/>
      <line x1="41" y1="45" x2="49" y2="45" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.85"/>
      <path d="M47.5 52.8 Q50 54.4 52.5 52.8" stroke="#171726" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    `;
  } else {
    faceSvg = `
      <ellipse cx="43.5" cy="45.5" rx="2.8" ry="4.2" fill="#171726"/>
      <circle cx="42.5" cy="43.7" r="1.25" fill="#FFFFFF"/>
      <ellipse cx="56.5" cy="45.5" rx="2.8" ry="4.2" fill="#171726"/>
      <circle cx="55.5" cy="43.7" r="1.25" fill="#FFFFFF"/>
      <path d="M46.5 51.2 Q50 54.8 53.5 51.2" stroke="#171726" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    `;
  }

  // Acessório frontal/topo
  let topHat = "";
  if (hat === "crown") {
    topHat = `<g transform="rotate(-5 50 22)">
      <path d="M35 27 L33 13 L43 20 L50 10 L57 20 L67 13 L65 27 Z" fill="#FFD43B" stroke="#B45309" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="50" cy="21" r="2.4" fill="#FF2A85"/>
      <circle cx="41" cy="22.5" r="1.8" fill="#00D4FF"/>
      <circle cx="59" cy="22.5" r="1.8" fill="#2FE385"/>
    </g>`;
  } else if (hat === "sprout") {
    topHat = `<g>
      <path d="M50 26 C50 18, 50 15, 51 12" stroke="#15803D" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M50 16 C40 16, 36 8, 45 7 C49 7, 50 12, 50 16 Z" fill="#34D399" stroke="#15803D" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M51 14 C61 13, 65 5, 56 5 C52 5, 51 10, 51 14 Z" fill="#4ADE80" stroke="#15803D" stroke-width="1.8" stroke-linejoin="round"/>
    </g>`;
  } else if (hat === "halo") {
    topHat = `<g>
      <ellipse cx="50" cy="13.5" rx="17" ry="4.8" fill="none" stroke="#FFE066" stroke-width="5.5" opacity="0.45"/>
      <ellipse cx="50" cy="13.5" rx="17" ry="4.8" fill="none" stroke="#FFB800" stroke-width="3.2"/>
      <ellipse cx="50" cy="13.2" rx="14.5" ry="3.2" fill="none" stroke="#FFFBEB" stroke-width="1.2"/>
    </g>`;
  } else if (hat === "cap") {
    const capCol = pal.id === "pink" ? "#00D4FF" : (pal.id === "cyan" ? "#FF4FA3" : "#3B82F6");
    const capDark = pal.id === "pink" ? "#007BA8" : (pal.id === "cyan" ? "#B81966" : "#1E40AF");
    topHat = `<g>
      <path d="M29 33 C30 16, 70 16, 71 33 Z" fill="${capCol}" stroke="${capDark}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M62 29 L83 31 C84 35, 76 37, 62 35 Z" fill="${capDark}" stroke="#0F172A" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="48" cy="24" r="3.2" fill="#FFFFFF" opacity="0.88"/>
    </g>`;
  } else if (hat === "hood") {
    topHat = `<g>
      <path d="M24 46 C23 14, 77 14, 76 46" fill="none" stroke="#1E293B" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M24 46 C23 14, 77 14, 76 46" fill="none" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="17.5" y="39" width="9" height="17" rx="4.5" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
      <rect x="73.5" y="39" width="9" height="17" rx="4.5" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
    </g>`;
  } else if (hat === "visor") {
    topHat = `<g>
      <line x1="50" y1="26" x2="50" y2="12" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="50" cy="10" r="5" fill="#00F0FF" stroke="#0369A1" stroke-width="1.8"/>
      <circle cx="48.5" cy="8.5" r="1.6" fill="#FFFFFF"/>
      <ellipse cx="50" cy="10" rx="9" ry="2.6" fill="none" stroke="#FFD43B" stroke-width="1.4" transform="rotate(-14 50 10)"/>
    </g>`;
  }

  const bodyPath = o.ghost
    ? "M 50 24 C 66 24, 74 36, 75 56 L 75 82 Q 68 76, 62 82 Q 56 88, 50 82 Q 44 76, 38 82 Q 32 88, 25 82 L 25 56 C 26 36, 34 24, 50 24 Z"
    : "M 50 24 C 66 24, 74 36, 76 54 C 78 72, 70 84, 50 84 C 30 84, 22 72, 24 54 C 26 36, 34 24, 50 24 Z";

  const feetHtml = o.ghost
    ? ""
    : `<ellipse cx="38" cy="85" rx="8.5" ry="5.5" fill="${pal.escura}"/>
       <ellipse cx="62" cy="85" rx="8.5" ry="5.5" fill="${pal.escura}"/>`;

  const immuneRing = o.immune
    ? `<circle cx="50" cy="53" r="45" fill="rgba(0,240,255,0.09)" stroke="#00F0FF" stroke-width="2.6" stroke-dasharray="7 4"/>`
    : "";

  return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" fill="none" aria-hidden="true" style="display:block; overflow:visible;">
    <defs>
      <radialGradient id="${gid}" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="${pal.clara}"/>
        <stop offset="52%" stop-color="${pal.cor}"/>
        <stop offset="100%" stop-color="${pal.escura}"/>
      </radialGradient>
    </defs>
    ${immuneRing}
    <g opacity="${o.ghost ? "0.82" : "1"}">
      <ellipse cx="50" cy="92" rx="21" ry="4.5" fill="#000000" opacity="0.22"/>
      ${backWings}
      ${feetHtml}
      <ellipse cx="21" cy="59" rx="6" ry="9.5" transform="rotate(24 21 59)" fill="url(#${gid})" stroke="${pal.escura}" stroke-width="2.2"/>
      <ellipse cx="79" cy="54" rx="6" ry="9.5" transform="rotate(-32 79 54)" fill="url(#${gid})" stroke="${pal.escura}" stroke-width="2.2"/>
      ${catEars}
      <path d="${bodyPath}" fill="url(#${gid})" stroke="${pal.escura}" stroke-width="2.6" stroke-linejoin="round"/>
      <ellipse cx="50" cy="69" rx="14" ry="9.5" fill="#FFFFFF" opacity="0.26"/>
      <ellipse cx="37" cy="34" rx="6.2" ry="3.3" transform="rotate(-28 37 34)" fill="#FFFFFF" opacity="0.52"/>
      <ellipse cx="50" cy="47" rx="16.5" ry="12.2" fill="#FFF7ED" stroke="${pal.escura}" stroke-width="1.8"/>
      <ellipse cx="38.5" cy="50.5" rx="3" ry="1.8" fill="#FF7EB6" opacity="0.48"/>
      <ellipse cx="61.5" cy="50.5" rx="3" ry="1.8" fill="#FF7EB6" opacity="0.48"/>
      ${faceSvg}
      ${topHat}
    </g>
  </svg>`;
}

function getClassAvatarSvg(classId, size, custom, opts) {
  const o = Object.assign({ classId: classId || "STRIKER" }, opts || {});
  return getBeanAvatarSvg(custom || null, size || 56, o);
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
