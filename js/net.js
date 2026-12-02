/* ============================================================================
   OPERAÇÃO OVERPASS — Motor "Estação em Crise" (js/net.js)
   100% Offline-First · ZERO CDN Externa · Seguro (Host-Authoritative)
   Transportes:
     1. BroadcastChannel + localStorage (instantâneo no mesmo computador / preview)
     2. Firebase Realtime Database (Spark R$ 0):
        - Telão (Host): Auth REST + /privateState persistido a cada 4s + retomada automática
        - Chromebooks: Claim criptográfico write-once + escrita exclusiva em /inbox/$alunoId
        - Leitura pública sanitizada em /public (sem vazar autor de sabotagem!)
     3. Ponte Google Sheets opcional (Code.gs doGet/doPost) p/ Banco de Questões e Relatórios
   ============================================================================ */
const OverpassNet = (function () {
  const CLANS = ["VORTICE", "ECLIPSE", "FORJA", "RAIJIN"];
  const CLAN_NAMES = { VORTICE: "Vórtice", ECLIPSE: "Eclipse", FORJA: "Bio-Forja", RAIJIN: "Raijin" };
  const THREAT_NAMES = {
    1: "Colapso do Reator Exponencial",
    2: "Corrupção da Matriz Algébrica",
    3: "Instabilidade do Núcleo Parabólico",
    4: "Apagão do Radar Cartesiano",
    5: "Ruptura do Domo Estrutural",
    6: "Fenda Crítica dos Anéis de Saturno"
  };

  const LS_ROOM_PREFIX = "overpass_crisis_room_v2_";
  const LS_CFG_KEY = "overpass_fb_cfg_v2";
  const LS_HOST_AUTH_KEY = "overpass_fb_host_auth_v2";
  const LS_CLIENT_KEY = "overpass_client_secret_v2";
  const DEFAULT_GH_DB_URL = "https://retafinal9ano-default-rtdb.firebaseio.com";

  let role = "client"; // "host" | "client"
  let currentRoom = "9A";
  let myId = null;
  let clientSecret = "";
  let state = null;
  let remotePublicSnap = null;
  let listeners = [];
  let bc = null;

  // Estado Firebase Host/Client
  let fbCfg = { dbUrl: "", apiKey: "", profPin: "REMI2026", sheetsUrl: "" };
  let hostAuth = { idToken: "", refreshToken: "", uid: "", expiresAt: 0 };
  let hostPersistTimer = null;
  let hostInboxTimer = null;
  let hostClockTimer = null;
  let hostPublicThrottle = null;
  let hostRetryTimer = null;
  let sseReconnectTimer = null;
  let hostDirtyPrivate = false;
  let hostUserMutated = false;
  let hostSyncStatus = "idle"; // "idle" | "syncing" | "synced" | "error"
  let hostSyncErr = "";
  let hostLastSyncAt = 0;
  let pubInFlight = false;
  let pubQueued = false;
  let privInFlight = false;
  let processedMsgIds = {};
  let resumedFromCloud = false;
  let hostReadyPromise = null;
  let pollingInbox = false;
  let clientSse = null;
  let clientPollTimer = null;
  let clientPullNowFn = null;
  let lastRemoteSig = "";
  let claimPromises = {};

  function sleepMs(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  async function fetchWithTimeout(url, opts, timeoutMs) {
    const ms = timeoutMs || 8000;
    if (typeof AbortController === "undefined") return fetch(url, opts);
    const ctrl = new AbortController();
    const tid = setTimeout(function () { ctrl.abort(); }, ms);
    try {
      return await fetch(url, Object.assign({}, opts || {}, { signal: ctrl.signal }));
    } finally {
      clearTimeout(tid);
    }
  }

  try { bc = new BroadcastChannel("overpass_crisis_v2"); } catch (e) {}
  try {
    const savedCfg = JSON.parse(localStorage.getItem(LS_CFG_KEY) || "null");
    if (savedCfg && typeof savedCfg === "object") fbCfg = Object.assign(fbCfg, savedCfg);
  } catch (e) {}
  try {
    if (!fbCfg.dbUrl && typeof window !== "undefined" && window.location && /\.github\.io$/i.test(window.location.hostname || "") && !/[?&]local=1\b/.test(window.location.search || "")) {
      fbCfg.dbUrl = DEFAULT_GH_DB_URL;
    }
  } catch (e) {}
  try {
    const savedAuth = JSON.parse(localStorage.getItem(LS_HOST_AUTH_KEY) || "null");
    if (savedAuth && savedAuth.refreshToken) hostAuth = Object.assign(hostAuth, savedAuth);
  } catch (e) {}
  try {
    clientSecret = localStorage.getItem(LS_CLIENT_KEY) || "";
    if (!clientSecret || clientSecret.length < 24) {
      const arr = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
      else for (let i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
      clientSecret = "ck_" + Array.from(arr).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      localStorage.setItem(LS_CLIENT_KEY, clientSecret);
    }
  } catch (e) {
    clientSecret = "ck_" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  }

  function cleanRoom(r) {
    return String(r || "9A").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 12) || "9A";
  }

  function trimSlash(u) {
    return String(u || "").trim().replace(/\/+$/, "");
  }

  async function sha256Hex(text) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fnv_" + (h >>> 0).toString(16).padStart(8, "0").repeat(4);
  }

  function epMeta(ep) {
    const list = (typeof OVERPASS_BANK !== "undefined" && OVERPASS_BANK.episodios) || [];
    return list.find(function (x) { return x.numero === Number(ep); }) || {
      numero: 1, titulo: "Ignição do Reator", periodo: "Fev–Mar",
      foco: "Potenciação, Radiciação e Notação Científica",
      bossNome: "KRONOS-10", bossTitulo: "Colosso de Pulso"
    };
  }

  function defaultRules() {
    return {
      tasksPerSab: 2,
      tasksPerStudentGoal: 12,
      sabCooldownSec: 25,
      maxSabCharges: 2,
      detAttempts: 1,
      sabDurationSec: 20,
      targetImmunitySec: 75,
      maxSabReceivedPerMatch: 3
    };
  }

  function createRoomState(room, epNum, durMin, keepCampaignFrom) {
    const m = epMeta(epNum || 1);
    const durSec = (Number(durMin) || 35) * 60;
    const clans = {};
    CLANS.forEach(function (cid) {
      clans[cid] = {
        id: cid,
        nome: CLAN_NAMES[cid],
        stability: 0,
        tasksDone: 0,
        tasksGoal: 24,
        score: 0,
        shields: 0,
        pistaBoostUntil: 0,
        sabDealt: 0,
        unmasks: 0,
        paintSplats: 0
      };
    });

    const st = {
      version: 2,
      sala: cleanRoom(room),
      episodio: m.numero,
      status: "LOBBY", // LOBBY | ACTIVE | PAINTBALL | PAUSED_BOARD | VICTORY | DEFEAT
      climax: false,
      cmdSeq: keepCampaignFrom ? (Number(keepCampaignFrom.cmdSeq) || 0) : 0,
      projectedQuestionId: null,
      updatedAt: Date.now(),
      rules: keepCampaignFrom && keepCampaignFrom.rules ? Object.assign(defaultRules(), keepCampaignFrom.rules) : defaultRules(),
      timer: { durationSec: durSec, matchDurationSec: durSec, startedAt: 0, remainingSec: durSec },
      station: {
        threatName: THREAT_NAMES[m.numero] || "Ameaça Orbital",
        bossNome: m.bossNome,
        bossTitulo: m.bossTitulo,
        tasksDone: 0,
        tasksGoal: 96,
        furyActive: false
      },
      chaos: null,
      clans: clans,
      players: {},
      privateCases: {},   // cla -> { caseId, victimId, victimName, victimCla, authorId, authorName, authorCla, partialClue, attemptsLeft, triedBy, expiresAt }
      revealedCases: [],  // [{ t, detName, detCla, authorName, authorCla, victimName }]
      errorStats: {},
      logs: [],
      feed: [
        { t: Date.now(), tipo: "sys", txt: "Lobby da Estação " + cleanRoom(room) + " aberto! Escolham suas equipes (limite equilibrado automático)." }
      ]
    };

    if (keepCampaignFrom && keepCampaignFrom.players) {
      Object.keys(keepCampaignFrom.players).forEach(function (pid) {
        const old = keepCampaignFrom.players[pid];
        st.players[pid] = {
          id: old.id,
          n: old.n,
          cla: CLAN_NAMES[old.cla] ? old.cla : "VORTICE",
          cls: old.cls || "STRIKER",
          custom: old.custom || { visor: "cyan", hat: "visor", trail: "plasma" },
          aee: !!old.aee,
          pts: 0,
          campPts: (old.campPts || 0),
          ok: 0,
          tot: 0,
          cmb: 0,
          tasksDone: 0,
          campTasks: (old.campTasks || 0),
          eng: 30,
          sup: 0,
          sabProgress: old.sabProgress || 0,
          sabCharges: Math.min(st.rules.maxSabCharges, old.sabCharges || 0),
          lastSabAt: 0,
          sabUsed: 0,
          sabReceived: 0,
          immuneUntil: 0,
          debuff: null,
          detCooldownUntil: 0,
          unmasks: 0,
          paintHits: 0,
          badges: Array.isArray(old.badges) ? old.badges.slice() : []
        };
      });
      recalcGoals(st);
    }
    return st;
  }

  function recalcGoals(st) {
    const counts = countByClan(st, null);
    const perStudent = Math.max(4, Math.min(20, Number(st.rules && st.rules.tasksPerStudentGoal) || 12));
    let totalGoal = 0;
    CLANS.forEach(function (cid) {
      const nTeam = Math.max(2, counts[cid] || 0);
      const goal = nTeam * perStudent;
      st.clans[cid].tasksGoal = goal;
      st.clans[cid].stability = Math.min(100, Math.round((st.clans[cid].tasksDone / Math.max(1, goal)) * 100));
      totalGoal += goal;
    });
    st.station.tasksGoal = Math.max(24, totalGoal);
  }

  function normalizeState(st) {
    if (!st || typeof st !== "object") return createRoomState(currentRoom, 1, 35, null);
    st.version = 2;
    st.sala = cleanRoom(st.sala || currentRoom);
    st.episodio = Number(st.episodio) || 1;
    st.status = st.status || "LOBBY";
    st.cmdSeq = Number(st.cmdSeq) || 0;
    st.rules = Object.assign(defaultRules(), st.rules || {});
    if (!st.timer || typeof st.timer !== "object") {
      st.timer = { durationSec: 2100, matchDurationSec: 2100, startedAt: 0, remainingSec: 2100 };
    } else {
      st.timer.durationSec = Number(st.timer.durationSec) || 2100;
      st.timer.matchDurationSec = Math.max(180, Number(st.timer.matchDurationSec) || (st.status === "PAINTBALL" ? 2100 : st.timer.durationSec));
      st.timer.startedAt = Number(st.timer.startedAt) || 0;
      st.timer.remainingSec = Math.max(0, Number(st.timer.remainingSec != null ? st.timer.remainingSec : st.timer.durationSec));
    }
    const m = epMeta(st.episodio);
    if (!st.station || typeof st.station !== "object") {
      st.station = {
        threatName: THREAT_NAMES[m.numero] || "Ameaça Orbital",
        bossNome: m.bossNome, bossTitulo: m.bossTitulo,
        tasksDone: 0, tasksGoal: 48, furyActive: false
      };
    } else {
      st.station.tasksDone = Number(st.station.tasksDone) || 0;
      st.station.tasksGoal = Math.max(24, Number(st.station.tasksGoal) || 48);
    }
    if (!st.clans || typeof st.clans !== "object") st.clans = {};
    CLANS.forEach(function (cid) {
      const c = st.clans[cid] || {};
      st.clans[cid] = {
        id: cid,
        nome: CLAN_NAMES[cid],
        stability: Number(c.stability) || 0,
        tasksDone: Number(c.tasksDone) || 0,
        tasksGoal: Math.max(6, Number(c.tasksGoal) || 18),
        score: Number(c.score) || 0,
        shields: Number(c.shields) || 0,
        pistaBoostUntil: Number(c.pistaBoostUntil) || 0,
        sabDealt: Number(c.sabDealt) || 0,
        unmasks: Number(c.unmasks) || 0,
        paintSplats: Number(c.paintSplats) || 0
      };
    });
    st.players = (st.players && typeof st.players === "object") ? st.players : {};
    Object.keys(st.players).forEach(function (pid) {
      const p = st.players[pid];
      if (!p || typeof p !== "object") { delete st.players[pid]; return; }
      p.id = p.id || pid;
      p.n = String(p.n || "Tripulante").slice(0, 26);
      p.cla = CLAN_NAMES[p.cla] ? p.cla : "VORTICE";
      p.cls = p.cls || "STRIKER";
      p.custom = p.custom || { visor: "cyan", hat: "visor", trail: "plasma" };
      p.aee = !!p.aee;
      p.pts = Number(p.pts) || 0;
      p.campPts = Number(p.campPts) || 0;
      p.ok = Number(p.ok) || 0;
      p.tot = Number(p.tot) || 0;
      p.cmb = Number(p.cmb) || 0;
      p.tasksDone = Number(p.tasksDone) || 0;
      p.campTasks = Number(p.campTasks) || 0;
      p.eng = Number(p.eng != null ? p.eng : 30);
      p.sup = Number(p.sup) || 0;
      p.sabProgress = Number(p.sabProgress) || 0;
      p.sabCharges = Number(p.sabCharges) || 0;
      p.lastSabAt = Number(p.lastSabAt) || 0;
      p.sabUsed = Number(p.sabUsed) || 0;
      p.sabReceived = Number(p.sabReceived) || 0;
      p.immuneUntil = Number(p.immuneUntil) || 0;
      p.debuff = p.debuff || null;
      p.detCooldownUntil = Number(p.detCooldownUntil) || 0;
      p.unmasks = Number(p.unmasks) || 0;
      p.paintHits = Number(p.paintHits) || 0;
      p.badges = Array.isArray(p.badges) ? p.badges : [];
    });
    st.privateCases = (st.privateCases && typeof st.privateCases === "object") ? st.privateCases : {};
    Object.keys(st.privateCases).forEach(function (cid) {
      if (st.privateCases[cid] && !st.privateCases[cid].triedBy) st.privateCases[cid].triedBy = {};
    });
    st.revealedCases = Array.isArray(st.revealedCases) ? st.revealedCases : [];
    st.errorStats = (st.errorStats && typeof st.errorStats === "object") ? st.errorStats : {};
    st.logs = Array.isArray(st.logs) ? st.logs : [];
    st.feed = Array.isArray(st.feed) ? st.feed : [];
    return st;
  }

  function loadLocal(room) {
    const r = cleanRoom(room);
    try {
      const raw = localStorage.getItem(LS_ROOM_PREFIX + r);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 2) return normalizeState(parsed);
      }
    } catch (e) {}
    const fresh = createRoomState(r, 1, 35, null);
    saveLocal(fresh);
    return fresh;
  }

  function saveLocal(st) {
    if (!st) return;
    st.updatedAt = Date.now();
    if (st.feed && st.feed.length > 22) st.feed = st.feed.slice(0, 22);
    if (st.revealedCases && st.revealedCases.length > 12) st.revealedCases = st.revealedCases.slice(0, 12);
    if (st.logs && st.logs.length > 900) st.logs = st.logs.slice(-900);
    try {
      localStorage.setItem(LS_ROOM_PREFIX + st.sala, JSON.stringify(st));
    } catch (e) {}
  }

  function addFeed(st, tipo, txt, cla) {
    st.feed.unshift({ t: Date.now(), tipo: tipo || "info", txt: txt, cla: cla || null });
    if (st.feed.length > 22) st.feed = st.feed.slice(0, 22);
  }

  function calcRemaining(st, now) {
    if ((st.status === "ACTIVE" || st.status === "PAINTBALL") && st.timer.startedAt) {
      return Math.max(0, st.timer.remainingSec - Math.floor((now - st.timer.startedAt) / 1000));
    }
    return st.timer.remainingSec;
  }

  function housekeep(st, now) {
    const m = epMeta(st.episodio);
    if (m && st.station) {
      st.station.bossNome = m.bossNome;
      st.station.bossTitulo = m.bossTitulo;
      st.station.threatName = THREAT_NAMES[m.numero] || "Ameaça Orbital";
    }
    if (st.chaos && st.chaos.endsAt && now >= st.chaos.endsAt) st.chaos = null;

    CLANS.forEach(function (cid) {
      if (st.clans[cid].pistaBoostUntil && now >= st.clans[cid].pistaBoostUntil) {
        st.clans[cid].pistaBoostUntil = 0;
      }
      const c = st.privateCases && st.privateCases[cid];
      if (c && (now >= c.expiresAt || c.attemptsLeft <= 0)) {
        delete st.privateCases[cid];
      }
    });

    Object.keys(st.players || {}).forEach(function (pid) {
      const p = st.players[pid];
      if (p.debuff && now >= p.debuff.until) p.debuff = null;
    });

    const rem = calcRemaining(st, now);
    if (st.status === "ACTIVE" && rem <= 240 && rem > 0 && !st.climax) {
      st.climax = true;
      st.station.furyActive = true;
      addFeed(st, "chaos", "🚨 CLÍMAX DA ESTAÇÃO (ÚLTIMOS 4 MIN): Estabilidade das Tasks vale 1,5×! Evitem o colapso!", null);
    }

    if ((st.status === "ACTIVE" || st.status === "PAINTBALL") && rem <= 0) {
      st.timer.remainingSec = 0;
      st.timer.startedAt = 0;
      if (st.status === "PAINTBALL") {
        st.status = "VICTORY";
        addFeed(st, "victory", "🎨 Fim do Bônus Paintball! Confira o placar recreativo de tinta das equipes!", null);
      } else {
        const anySaved = CLANS.some(function (cid) { return st.clans[cid].stability >= 100; });
        st.status = anySaved ? "VICTORY" : "DEFEAT";
        CLANS.forEach(function (cid) {
          if (st.clans[cid].stability >= 100) st.clans[cid].score += 300;
        });
        addFeed(st, st.status === "VICTORY" ? "victory" : "chaos",
          st.status === "VICTORY"
            ? "ESTAÇÃO ESTABILIZADA! Confira o Pódio, MVPs e Revelações dos Detetives!"
            : "TEMPO ESGOTADO NA ESTAÇÃO! Hora do Pódio e Raio-X!", null);
      }
    }
  }

  /* ------------------------------------------------------------------
     Lobby Balanceado: Limite estrito = ceil(N / 4) + Auto-Balance Justo
     ------------------------------------------------------------------ */
  function countByClan(st, excludeId) {
    const counts = { VORTICE: 0, ECLIPSE: 0, FORJA: 0, RAIJIN: 0 };
    Object.keys(st.players || {}).forEach(function (pid) {
      if (pid === excludeId) return;
      const c = st.players[pid].cla;
      if (counts[c] !== undefined) counts[c]++;
    });
    return counts;
  }

  function getTeamCap(st, extraJoining) {
    const n = Object.keys(st.players || {}).length + (extraJoining ? 1 : 0);
    return Math.max(1, Math.ceil(Math.max(1, n) / 4));
  }

  function pickSmallestClan(st, excludeId) {
    const counts = countByClan(st, excludeId);
    let best = CLANS[0];
    CLANS.forEach(function (c) {
      if (counts[c] < counts[best]) best = c;
    });
    return best;
  }

  function canSelectClan(st, playerId, targetCla) {
    if (!CLAN_NAMES[targetCla]) return false;
    const p = st.players && st.players[playerId];
    if (p && p.cla === targetCla) return true;
    const counts = countByClan(st, playerId);
    const totalN = Object.keys(st.players || {}).length || 1;
    const cap = Math.max(1, Math.ceil(totalN / 4));
    return counts[targetCla] < cap;
  }

  function runAutoBalance(st) {
    const ids = Object.keys(st.players || {});
    if (!ids.length) return;
    const cap = Math.max(1, Math.ceil(ids.length / 4));
    const buckets = { VORTICE: [], ECLIPSE: [], FORJA: [], RAIJIN: [] };
    const overflow = [];

    ids.forEach(function (pid) {
      const p = st.players[pid];
      if (p.cla && buckets[p.cla] && buckets[p.cla].length < cap) {
        buckets[p.cla].push(pid);
      } else {
        overflow.push(pid);
      }
    });

    // Também reequilibra se alguma equipe ficou vazia/muito menor (diferença > 1)
    let guard = 0;
    while (guard++ < 80) {
      let maxC = CLANS[0], minC = CLANS[0];
      CLANS.forEach(function (c) {
        if (buckets[c].length > buckets[maxC].length) maxC = c;
        if (buckets[c].length < buckets[minC].length) minC = c;
      });
      if (overflow.length > 0) {
        const pid = overflow.shift();
        buckets[minC].push(pid);
        st.players[pid].cla = minC;
      } else if (buckets[maxC].length - buckets[minC].length > 1) {
        const moved = buckets[maxC].pop();
        buckets[minC].push(moved);
        st.players[moved].cla = minC;
      } else {
        break;
      }
    }
    recalcGoals(st);
  }

  /* ------------------------------------------------------------------
     Motor de Regras "Estação em Crise" (Tasks -> Poder -> Sabotagem -> Detetive)
     ------------------------------------------------------------------ */
  function makePartialClue(realAuthorCla, victimCla) {
    const others = CLANS.filter(function (c) { return c !== realAuthorCla && c !== victimCla; });
    const decoy = others[Math.floor(Math.random() * others.length)] || CLANS[0];
    const pair = Math.random() < 0.5 ? [realAuthorCla, decoy] : [decoy, realAuthorCla];
    return "Sinal suspeito rastreado nos setores " + CLAN_NAMES[pair[0]] + " ou " + CLAN_NAMES[pair[1]];
  }

  function ensurePlayerInState(st, pid, profileData, quiet) {
    const cleanPid = String(pid || "").slice(0, 36);
    if (!cleanPid) return null;
    const prof = (profileData && typeof profileData === "object") ? profileData : {};
    let p = st.players[cleanPid];
    if (p) {
      if (prof.nome || prof.n) p.n = String(prof.nome || prof.n).slice(0, 26);
      if (prof.classe || prof.cls) p.cls = prof.classe || prof.cls;
      if (prof.custom) p.custom = prof.custom;
      if (prof.modoAee !== undefined || prof.aee !== undefined) p.aee = !!(prof.modoAee != null ? prof.modoAee : prof.aee);
      return p;
    }
    const preferredCla = (prof.cla && CLAN_NAMES[prof.cla] && canSelectClan(st, cleanPid, prof.cla))
      ? prof.cla
      : pickSmallestClan(st, null);
    p = {
      id: cleanPid,
      n: String(prof.nome || prof.n || "Tripulante").slice(0, 26),
      cla: preferredCla,
      cls: prof.classe || prof.cls || "STRIKER",
      custom: prof.custom || { visor: "cyan", hat: "visor", trail: "plasma" },
      aee: !!(prof.modoAee != null ? prof.modoAee : prof.aee),
      pts: 0, campPts: 0, ok: 0, tot: 0, cmb: 0, tasksDone: 0, campTasks: 0,
      eng: 30, sup: 0,
      sabProgress: 0, sabCharges: 0, lastSabAt: 0, sabUsed: 0,
      sabReceived: 0, immuneUntil: 0, debuff: null,
      detCooldownUntil: 0, unmasks: 0, paintHits: 0, badges: []
    };
    st.players[cleanPid] = p;
    if (!quiet) addFeed(st, "join", p.n + " conectou na Estação (Equipe " + CLAN_NAMES[preferredCla] + ").", preferredCla);
    return p;
  }

  function applyActionOnState(st, action) {
    normalizeState(st);
    const now = Date.now();
    housekeep(st, now);
    const type = action.type;

    if (type === "JOIN_LOBBY") {
      const pid = String(action.alunoId || "").slice(0, 36);
      if (!pid) return { ok: false, erro: "ID ausente." };
      ensurePlayerInState(st, pid, action, false);
      if (st.status === "LOBBY") recalcGoals(st);
      return { ok: true };
    }

    if (type === "CHOOSE_CLAN") {
      if (st.status !== "LOBBY") return { ok: false, erro: "As equipes já foram travadas para esta partida!" };
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!p || !CLAN_NAMES[action.cla]) return { ok: false, erro: "Tripulante ou equipe inválida." };
      if (!canSelectClan(st, p.id, action.cla)) {
        const cap = getTeamCap(st, false);
        return { ok: false, erro: "Equipe " + CLAN_NAMES[action.cla] + " atingiu o limite atual (" + cap + "). Escolha outra equipe para equilibrar!" };
      }
      p.cla = action.cla;
      recalcGoals(st);
      addFeed(st, "info", p.n + " entrou na Equipe " + CLAN_NAMES[p.cla] + ".", p.cla);
      return { ok: true };
    }

    if (type === "AUTO_BALANCE") {
      runAutoBalance(st);
      st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
      addFeed(st, "sys", "Professor balanceou automaticamente as 4 equipes (limite ⌈N/4⌉)!", null);
      return { ok: true };
    }

    if (type === "SUBMIT_TASK") {
      let p = st.players[action.alunoId];
      if (!p && action.profile) {
        p = ensurePlayerInState(st, action.alunoId, action.profile, false);
        recalcGoals(st);
      }
      if (!p || st.status !== "ACTIVE") return { ok: false, erro: "A partida não está em andamento." };
      const clan = st.clans[p.cla];
      p.tot++;
      if (action.questaoId) {
        if (!st.errorStats[action.questaoId]) st.errorStats[action.questaoId] = [0, 0];
        st.errorStats[action.questaoId][0]++;
        if (!action.acertou) st.errorStats[action.questaoId][1]++;
      }

      let gainedSab = false;
      let pts = 0;
      let stabGain = 0;

      if (action.acertou) {
        p.ok++;
        p.cmb++;
        p.tasksDone = (p.tasksDone || 0) + 1;
        p.campTasks = (p.campTasks || 0) + 1;
        p.sabProgress = (p.sabProgress || 0) + 1;

        const needed = Math.max(1, Number(st.rules.tasksPerSab) || 2);
        const maxCh = Math.max(1, Number(st.rules.maxSabCharges) || 2);
        if (p.sabProgress >= needed) {
          p.sabProgress = 0;
          if ((p.sabCharges || 0) < maxCh) {
            p.sabCharges = (p.sabCharges || 0) + 1;
            gainedSab = true;
          }
        }

        const isBinaryTask = action.taskKind === "BINARY";
        const isSabotaged = !!(p.debuff && now < p.debuff.until);
        const debuffFactor = isSabotaged ? 0.7 : 1.0;
        const climaxFactor = st.climax ? 1.5 : 1.0;
        const chaosFactor = (st.chaos && st.chaos.id === "OVERCLOCK_2X") ? 2.0 : 1.0;
        const pitaFactor = (action.bonusPitagoras && st.episodio === 6) ? 2.5 : 1.0;

        let basePts = isBinaryTask ? 180 : 100;
        if (!isBinaryTask && Number(action.dificuldade) === 3) basePts += 40;
        if (action.usedHint) basePts = Math.max(60, basePts - 20);
        pts = Math.round((basePts + Math.min(60, p.cmb * 10)) * debuffFactor * chaosFactor * pitaFactor);

        p.pts += pts;
        p.campPts = (p.campPts || 0) + pts;
        p.eng = Math.min(100, (p.eng || 0) + 28 + (action.bonusEnergia || 0));
        clan.score += pts;
        clan.tasksDone++;
        st.station.tasksDone++;

        const unitStab = (100 / Math.max(6, clan.tasksGoal || 24)) * (isBinaryTask ? 1.5 : 1.0);
        stabGain = Math.max(1, Math.round(unitStab * debuffFactor * climaxFactor));
        const prevStab = clan.stability || 0;
        clan.stability = Math.min(100, prevStab + stabGain);

        if (prevStab < 100 && clan.stability >= 100) {
          clan.score += 250;
          addFeed(st, "victory", "✅ MÓDULO BLINDADO! Equipe " + clan.nome + " atingiu 100% de Estabilidade da Estação (+250 pts)!", p.cla);
        }

        // Se todas as equipes com integrantes bateram 100%, vitória antecipada
        const activeClans = CLANS.filter(function (cid) { return countByClan(st, null)[cid] > 0; });
        if (activeClans.length > 0 && activeClans.every(function (cid) { return st.clans[cid].stability >= 100; })) {
          st.status = "VICTORY";
          st.timer.remainingSec = calcRemaining(st, now);
          st.timer.startedAt = 0;
          addFeed(st, "victory", "ESTAÇÃO TOTALMENTE SALVA! Todas as equipes estabilizaram seus setores!", p.cla);
        }
      } else {
        p.cmb = 0;
        // IMPORTANTE: p.sabProgress NÃO zera em erro (garante que todo aluno alcance o poder a cada 2 tasks concluídas!)
      }

      st.logs.push([
        new Date(now).toISOString(), st.sala, st.episodio, p.id, p.n, CLAN_NAMES[p.cla],
        p.cls, action.questaoId || action.taskKind || "TASK", action.descritor || "",
        action.acertou ? "SIM" : "NAO", pts, action.tempoMs || 0
      ]);

      return { ok: true, acertou: !!action.acertou, pts: pts, stabGain: stabGain, gainedSab: gainedSab };
    }

    if (type === "USE_SABOTAGE") {
      let author = st.players[action.alunoId];
      if (!author && action.profile) author = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!author || st.status !== "ACTIVE") return { ok: false, erro: "A partida não está ativa." };
      if ((author.sabCharges || 0) < 1) return { ok: false, erro: "Sem Poder de Sabotagem disponível." };

      const cdMs = (Number(st.rules.sabCooldownSec) || 25) * 1000;
      if (author.lastSabAt && (now - author.lastSabAt) < cdMs) {
        const waitS = Math.ceil((cdMs - (now - author.lastSabAt)) / 1000);
        return { ok: false, erro: "Aguarde " + waitS + "s de recarga antes de sabotar novamente." };
      }

      const targetCla = action.targetCla;
      if (!targetCla || targetCla === author.cla || !st.clans[targetCla]) {
        return { ok: false, erro: "Escolha uma equipe rival válida." };
      }

      const tClan = st.clans[targetCla];
      // Verifica escudo da equipe alvo
      if (tClan.shields > 0) {
        tClan.shields--;
        author.sabCharges--;
        author.lastSabAt = now;
        addFeed(st, "shield", "🛡️ ESCUDO ATIVADO! Uma tentativa de sabotagem contra a Equipe " + tClan.nome + " foi neutralizada!", targetCla);
        return { ok: true, blockedByShield: true };
      }

      // Seleciona alvo elegível com proteção anti-repetição e limite por partida
      const maxRec = Number(st.rules.maxSabReceivedPerMatch) || 3;
      const candidates = Object.keys(st.players)
        .map(function (pid) { return st.players[pid]; })
        .filter(function (cand) {
          if (cand.cla !== targetCla) return false;
          if ((cand.sabReceived || 0) >= maxRec) return false;
          if (cand.immuneUntil && now < cand.immuneUntil) return false;
          if (cand.debuff && now < cand.debuff.until) return false;
          return true;
        })
        .sort(function (a, b) { return (a.sabReceived || 0) - (b.sabReceived || 0); });

      if (!candidates.length) {
        return { ok: false, erro: "Todos os membros de " + tClan.nome + " estão sob proteção anti-repetição agora. Escolha outra equipe!" };
      }

      const victim = (action.targetId && candidates.find(function (c) { return c.id === action.targetId; })) || candidates[0];
      const durMs = (Number(st.rules.sabDurationSec) || 20) * 1000;
      const immMs = (Number(st.rules.targetImmunitySec) || 75) * 1000;
      const sabKind = action.sabKind === "DRENO" ? "DRENO" : "NEBLINA";

      author.sabCharges--;
      author.lastSabAt = now;
      author.sabUsed = (author.sabUsed || 0) + 1;
      author.pts += 60;
      author.campPts = (author.campPts || 0) + 60;
      st.clans[author.cla].sabDealt++;
      st.clans[author.cla].score += 60;

      victim.sabReceived = (victim.sabReceived || 0) + 1;
      victim.debuff = { kind: victim.aee ? "DRENO" : sabKind, until: now + durMs };
      victim.immuneUntil = now + immMs;
      tClan.stability = Math.max(0, (tClan.stability || 0) - 3);

      st.privateCases[targetCla] = {
        caseId: "CASE_" + now + "_" + Math.random().toString(36).slice(2, 6),
        victimId: victim.id,
        victimName: victim.n,
        victimCla: targetCla,
        authorId: author.id,
        authorName: author.n,
        authorCla: author.cla,
        sabKind: sabKind,
        partialClue: makePartialClue(author.cla, targetCla),
        attemptsLeft: Math.max(1, Number(st.rules.detAttempts) || 1),
        triedBy: {},
        createdAt: now,
        expiresAt: now + 45000
      };

      // Feed público NUNCA revela quem sabotou nem qual indivíduo enviou!
      addFeed(st, "hack", "⚠️ Algo suspeito aconteceu no setor da Equipe " + tClan.nome + "! Investigação aberta.", targetCla);
      return { ok: true, targetCla: targetCla };
    }

    if (type === "INVESTIGATE_CASE") {
      let det = st.players[action.alunoId];
      if (!det && action.profile) det = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!det || st.status !== "ACTIVE") return { ok: false, erro: "Partida inativa." };
      if (det.detCooldownUntil && now < det.detCooldownUntil) {
        return { ok: false, erro: "Aguarde o cooldown investigativo terminar." };
      }
      const c = st.privateCases[det.cla];
      if (!c || c.attemptsLeft <= 0) {
        return { ok: false, erro: "Nenhum caso aberto ou tentativa já utilizada nesta rodada." };
      }
      if (c.triedBy && c.triedBy[det.id]) {
        return { ok: false, erro: "Você já usou sua tentativa neste caso!" };
      }

      c.triedBy[det.id] = true;
      c.attemptsLeft--;

      const victim = st.players[c.victimId];
      const author = st.players[c.authorId];

      if (action.acertou) {
        delete st.privateCases[det.cla];
        if (victim) victim.debuff = null;
        const detBonus = st.climax ? 240 : 160;
        det.unmasks = (det.unmasks || 0) + 1;
        det.pts += detBonus;
        det.campPts = (det.campPts || 0) + detBonus;
        st.clans[det.cla].unmasks++;
        st.clans[det.cla].score += detBonus;
        st.clans[det.cla].stability = Math.min(100, (st.clans[det.cla].stability || 0) + 4);

        if (author) {
          author.pts = Math.max(0, author.pts - 80);
          author.campPts = Math.max(0, (author.campPts || 0) - 80);
          author.eng = Math.max(0, (author.eng || 0) - 40);
          st.clans[author.cla].score = Math.max(0, st.clans[author.cla].score - 80);
        }

        const revObj = {
          t: now,
          detName: det.n,
          detCla: det.cla,
          authorName: author ? author.n : c.authorName,
          authorCla: c.authorCla,
          victimName: c.victimName
        };
        st.revealedCases.unshift(revObj);
        if (st.revealedCases.length > 12) st.revealedCases = st.revealedCases.slice(0, 12);

        const authorLabel = revObj.authorName + " [Equipe " + CLAN_NAMES[revObj.authorCla] + "]";
        addFeed(st, "binary", "🕵️ DETETIVE! " + det.n + " [" + CLAN_NAMES[det.cla] + "] desmascarou " + authorLabel + " (-80 pts ao autor, +" + detBonus + " pts)!", det.cla);
        return { ok: true, revealed: true, authorLabel: authorLabel, bonus: detBonus };
      } else {
        det.detCooldownUntil = now + 30000;
        if (c.attemptsLeft <= 0) delete st.privateCases[det.cla];
        addFeed(st, "info", "Pista forense perdida na Equipe " + CLAN_NAMES[det.cla] + " — o sabotador escapou anônimo!", det.cla);
        return { ok: true, revealed: false };
      }
    }

    if (type === "USE_SUPPORT") {
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!p || st.status !== "ACTIVE") return { ok: false };
      const clan = st.clans[p.cla];
      if (action.kind === "ESCUDO" && p.eng >= 80) {
        p.eng -= 80; clan.shields = Math.min(3, clan.shields + 1); p.sup++;
        p.pts += 80; p.campPts = (p.campPts || 0) + 80; clan.score += 80;
        addFeed(st, "shield", "🛡️ " + p.n + " ergueu Escudo Anti-Sabotagem para a Equipe " + clan.nome + "!", p.cla);
      } else if (action.kind === "PISTA" && p.eng >= 70) {
        p.eng -= 70; clan.pistaBoostUntil = now + 75000; p.sup++;
        p.pts += 75; p.campPts = (p.campPts || 0) + 75; clan.score += 75;
        addFeed(st, "shield", "💡 " + p.n + " liberou Cápsula de Pista para a Equipe " + clan.nome + "!", p.cla);
      }
      return { ok: true };
    }

    if (type === "PAINT_SPLAT") {
      // ESTRITAMENTE RECREATIVO — zero impacto em p.pts, clan.score, campPts ou NotaSugerida!
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, true);
      if (!p || st.status !== "PAINTBALL") return { ok: false };
      const hits = Math.max(1, Math.min(5, Number(action.hits) || 1));
      p.paintHits = (p.paintHits || 0) + hits;
      st.clans[p.cla].paintSplats = (st.clans[p.cla].paintSplats || 0) + hits;
      return { ok: true };
    }

    if (type === "HOST_CMD") {
      const cmd = action.cmd;
      const prevSeq = Number(st.cmdSeq) || 0;
      if (cmd === "RESET_ROOM") {
        const keepCamp = action.keepCampaign !== false ? st : null;
        const nextSt = createRoomState(st.sala, action.episodio || st.episodio, action.duracaoMin || 35, keepCamp);
        Object.keys(st).forEach(function (k) { delete st[k]; });
        Object.assign(st, nextSt);
      } else if (cmd === "SELECT_EPISODE") {
        const mDurMin = Math.max(10, Math.round((st.timer.matchDurationSec || 2100) / 60));
        const nextSt = createRoomState(st.sala, action.episodio, mDurMin, st);
        Object.keys(st).forEach(function (k) { delete st[k]; });
        Object.assign(st, nextSt);
        addFeed(st, "sys", "Episódio " + st.episodio + " carregado mantendo equipes, campanha e poderes guardados!", null);
      } else if (cmd === "UPDATE_RULES") {
        if (action.rules && typeof action.rules === "object") {
          st.rules.tasksPerSab = Math.max(1, Math.min(6, Number(action.rules.tasksPerSab) || 2));
          if (action.rules.tasksPerStudentGoal !== undefined) {
            st.rules.tasksPerStudentGoal = Math.max(4, Math.min(20, Number(action.rules.tasksPerStudentGoal) || 12));
            recalcGoals(st);
          }
          st.rules.sabCooldownSec = Math.max(10, Math.min(90, Number(action.rules.sabCooldownSec) || 25));
          st.rules.maxSabCharges = Math.max(1, Math.min(4, Number(action.rules.maxSabCharges) || 2));
          st.rules.detAttempts = Math.max(1, Math.min(3, Number(action.rules.detAttempts) || 1));
          addFeed(st, "sys", "Regras calibradas ao vivo: " + st.rules.tasksPerSab + " tasks/poder · meta " + st.rules.tasksPerStudentGoal + " tasks/aluno · CD " + st.rules.sabCooldownSec + "s.", null);
        }
      } else if (cmd === "SET_TIMER") {
        const curRem = calcRemaining(st, now);
        const newDur = Math.max(180, (Number(action.duracaoMin) || 35) * 60);
        st.timer.durationSec = newDur;
        st.timer.matchDurationSec = newDur;
        st.timer.remainingSec = action.keepElapsed && st.status === "ACTIVE" ? Math.min(newDur, curRem) : newDur;
        if (st.status === "ACTIVE" || st.status === "PAINTBALL") st.timer.startedAt = now;
      } else if (cmd === "ADD_TIME") {
        const addS = (Number(action.deltaMin) || 2) * 60;
        st.timer.remainingSec = Math.max(60, calcRemaining(st, now) + addS);
        if (st.status === "ACTIVE" || st.status === "PAINTBALL") st.timer.startedAt = now;
        addFeed(st, "sys", "Professor adicionou +" + (action.deltaMin || 2) + " min ao relógio da Estação.", null);
      } else if (cmd === "START_MATCH") {
        if (action.autoBalance) runAutoBalance(st);
        if (st.status === "PAINTBALL" || st.status === "VICTORY" || st.status === "DEFEAT" || calcRemaining(st, now) <= 60) {
          const mDur = Math.max(180, st.timer.matchDurationSec || 2100);
          st.timer.durationSec = mDur;
          st.timer.remainingSec = mDur;
          st.climax = false;
          st.station.furyActive = false;
        }
        recalcGoals(st);
        st.status = "ACTIVE";
        st.projectedQuestionId = null;
        st.timer.startedAt = now;
        addFeed(st, "sys", "🚀 ESTAÇÃO EM CRISE INICIADA! Concluam Tasks para estabilizar sua equipe — cada " + st.rules.tasksPerSab + " Tasks = 1 Poder de Sabotagem!", null);
      } else if (cmd === "ACCELERATE_CLIMAX") {
        const cur = calcRemaining(st, now);
        st.timer.remainingSec = Math.min(cur, 180); // Antecipa para 3:00 finais de Clímax!
        st.timer.startedAt = now;
        st.status = "ACTIVE";
        st.climax = true;
        st.station.furyActive = true;
        addFeed(st, "chaos", "⏩ CLÍMAX ANTECIPADO PELO PROFESSOR (03:00 FINAIS)! Estabilidade 1,5× para fechar a missão!", null);
      } else if (cmd === "START_PAINTBALL") {
        const pDur = Math.max(120, Math.min(180, Number(action.duracaoSeg) || 150)); // 2 a 3 min (padrão 2m30s)
        st.status = "PAINTBALL";
        st.projectedQuestionId = null;
        st.timer.durationSec = pDur;
        st.timer.remainingSec = pDur;
        st.timer.startedAt = now;
        CLANS.forEach(function (cid) { st.clans[cid].paintSplats = 0; });
        Object.keys(st.players).forEach(function (pid) { st.players[pid].debuff = null; st.players[pid].paintHits = 0; });
        addFeed(st, "victory", "🎨 RODADA BÔNUS RECREATIVA (SEM NOTA): Paintball 3D ativado por " + Math.round(pDur / 60 * 10) / 10 + " min!", null);
      } else if (cmd === "TOGGLE_PAUSE") {
        if (st.status === "PAUSED_BOARD") {
          st.status = "ACTIVE";
          st.projectedQuestionId = null;
          st.timer.startedAt = now;
          addFeed(st, "sys", "Partida retomada!", null);
        } else if (st.status === "ACTIVE" || st.status === "PAINTBALL") {
          st.timer.remainingSec = calcRemaining(st, now);
          st.timer.startedAt = 0;
          st.status = "PAUSED_BOARD";
          addFeed(st, "sys", "PAUSA TÁTICA — Olhem para o Telão/Quadro!", null);
        }
      } else if (cmd === "PROJECT_QUESTION") {
        st.projectedQuestionId = action.questaoId || null;
        if (st.projectedQuestionId && st.status === "ACTIVE") {
          st.timer.remainingSec = calcRemaining(st, now);
          st.timer.startedAt = 0;
          st.status = "PAUSED_BOARD";
        }
      } else if (cmd === "TRIGGER_CHAOS") {
        st.chaos = {
          id: "OVERCLOCK_2X",
          titulo: "SOBRECARGA DE EMERGÊNCIA (2× PONTOS)",
          desc: "Todas as Tasks valem o dobro de pontos nos próximos 60 segundos!",
          endsAt: now + 60000
        };
        addFeed(st, "chaos", "⚡ EVENTO CAOS: Tasks rendem 2× pontos por 60 segundos!", null);
      } else if (cmd === "FINISH_MATCH") {
        st.timer.remainingSec = calcRemaining(st, now);
        st.timer.startedAt = 0;
        st.status = "VICTORY";
        addFeed(st, "victory", "Partida encerrada pelo Professor — Pódio, Detetives e Raio-X liberados!", null);
      }
      st.cmdSeq = prevSeq + 1;
      return { ok: true };
    }

    return { ok: false, erro: "Ação desconhecida." };
  }

  /* ------------------------------------------------------------------
     Projeção Pública Sanitizada (NUNCA expõe authorId/authorName aberto!)
     ------------------------------------------------------------------ */
  function buildPublicBase(st, now) {
    normalizeState(st);
    housekeep(st, now);
    const playersArr = Object.keys(st.players || {}).map(function (k) { return st.players[k]; });
    const rosterByClan = { VORTICE: [], ECLIPSE: [], FORJA: [], RAIJIN: [] };
    const publicPlayers = {};

    playersArr.forEach(function (p) {
      const hasDebuff = !!(p.debuff && now < p.debuff.until);
      const item = {
        id: p.id, n: p.n, cla: p.cla, cls: p.cls, custom: p.custom, aee: !!p.aee,
        pts: p.pts, campPts: p.campPts || 0, ok: p.ok, tot: p.tot, cmb: p.cmb,
        tasksDone: p.tasksDone || 0, campTasks: p.campTasks || 0,
        eng: p.eng || 0, sup: p.sup || 0,
        sabProgress: p.sabProgress || 0, sabCharges: p.sabCharges || 0,
        sabCooldownLeft: p.lastSabAt ? Math.max(0, Math.ceil(((st.rules.sabCooldownSec * 1000) - (now - p.lastSabAt)) / 1000)) : 0,
        debuff: hasDebuff ? p.debuff : null,
        detCooldownLeft: p.detCooldownUntil ? Math.max(0, Math.ceil((p.detCooldownUntil - now) / 1000)) : 0,
        unmasks: p.unmasks || 0, paintHits: p.paintHits || 0
      };
      publicPlayers[p.id] = item;
      if (rosterByClan[p.cla]) rosterByClan[p.cla].push(item);
    });

    const openCasesByClan = {};
    Object.keys(st.privateCases || {}).forEach(function (cid) {
      const c = st.privateCases[cid];
      if (c && now < c.expiresAt && c.attemptsLeft > 0) {
        openCasesByClan[cid] = {
          caseId: c.caseId,
          victimId: c.victimId,
          victimName: c.victimName,
          partialClue: c.partialClue,
          attemptsLeft: c.attemptsLeft,
          triedIds: Object.keys(c.triedBy || {}),
          expiresInSec: Math.max(0, Math.ceil((c.expiresAt - now) / 1000))
        };
      }
    });

    return {
      ok: true,
      now: now,
      sala: st.sala,
      episodio: st.episodio,
      status: st.status,
      climax: !!st.climax,
      cmdSeq: st.cmdSeq || 0,
      syncStatus: hostSyncStatus,
      syncErr: hostSyncErr,
      resumedFromCloud: resumedFromCloud,
      projectedQuestionId: st.projectedQuestionId || null,
      rules: st.rules || defaultRules(),
      teamCap: getTeamCap(st, false),
      remainingSec: calcRemaining(st, now),
      station: st.station,
      chaos: st.chaos,
      clans: st.clans,
      rosterByClan: rosterByClan,
      publicPlayers: publicPlayers,
      openCasesByClan: openCasesByClan,
      revealedCases: (st.revealedCases || []).slice(0, 8),
      totalPlayers: playersArr.length,
      topPlayers: playersArr.slice().sort(function (a, b) { return b.pts - a.pts; }).slice(0, 8),
      errorStats: st.errorStats,
      feed: (st.feed || []).slice(0, 14)
    };
  }

  function normalizePublicSnap(pub) {
    if (!pub || typeof pub !== "object") return null;
    const out = Object.assign({}, pub);
    out.rules = Object.assign(defaultRules(), out.rules || {});
    out.clans = out.clans || {};
    out.rosterByClan = out.rosterByClan || {};
    CLANS.forEach(function (cid) {
      if (!out.clans[cid]) {
        out.clans[cid] = { id: cid, nome: CLAN_NAMES[cid], stability: 0, tasksDone: 0, tasksGoal: 18, score: 0, shields: 0, sabDealt: 0, unmasks: 0, paintSplats: 0 };
      }
      if (!Array.isArray(out.rosterByClan[cid])) out.rosterByClan[cid] = [];
    });
    out.publicPlayers = (out.publicPlayers && typeof out.publicPlayers === "object") ? out.publicPlayers : {};
    out.openCasesByClan = (out.openCasesByClan && typeof out.openCasesByClan === "object") ? out.openCasesByClan : {};
    out.revealedCases = Array.isArray(out.revealedCases) ? out.revealedCases : [];
    out.topPlayers = Array.isArray(out.topPlayers) ? out.topPlayers : [];
    out.errorStats = (out.errorStats && typeof out.errorStats === "object") ? out.errorStats : {};
    out.feed = Array.isArray(out.feed) ? out.feed : [];
    out.teamCap = Math.max(1, Number(out.teamCap) || 1);
    return out;
  }

  function decorateForViewer(pubBase, viewerId) {
    const snap = normalizePublicSnap(pubBase);
    if (!snap) return null;
    const me = (viewerId && snap.publicPlayers && snap.publicPlayers[viewerId]) || null;
    snap.me = me;
    snap.myClanCase = (me && snap.openCasesByClan && snap.openCasesByClan[me.cla]) || null;
    return snap;
  }

  function notifyListeners() {
    const now = Date.now();
    let snap = null;
    if (role === "host" || !fbCfg.dbUrl) {
      if (!state) return;
      snap = decorateForViewer(buildPublicBase(state, now), myId);
    } else if (remotePublicSnap) {
      snap = decorateForViewer(remotePublicSnap, myId);
    } else if (state) {
      snap = decorateForViewer(buildPublicBase(state, now), myId);
    }
    if (!snap) return;
    listeners.forEach(function (fn) { try { fn(snap); } catch (e) {} });
  }

  /* ------------------------------------------------------------------
     Autenticação REST do Professor & Persistência Contínua Firebase
     ------------------------------------------------------------------ */
  async function ensureHostIdToken() {
    if (!fbCfg.dbUrl || !fbCfg.apiKey) return "";
    const now = Date.now();
    if (hostAuth.idToken && hostAuth.expiresAt > now + 60000) return hostAuth.idToken;

    if (hostAuth.refreshToken) {
      try {
        const r = await fetchWithTimeout("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(fbCfg.apiKey), {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(hostAuth.refreshToken)
        }, 8000);
        if (r.ok) {
          const d = await r.json();
          hostAuth = {
            idToken: d.id_token,
            refreshToken: d.refresh_token,
            uid: d.user_id,
            expiresAt: now + (Number(d.expires_in) || 3600) * 1000
          };
          localStorage.setItem(LS_HOST_AUTH_KEY, JSON.stringify(hostAuth));
          return hostAuth.idToken;
        }
      } catch (e) {}
    }

    const r2 = await fetchWithTimeout("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(fbCfg.apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true })
    }, 8000);
    if (!r2.ok) throw new Error("Falha em Firebase Anonymous Auth REST (" + r2.status + "). Ative Anonymous Auth no console Firebase.");
    const d2 = await r2.json();
    hostAuth = {
      idToken: d2.idToken,
      refreshToken: d2.refreshToken,
      uid: d2.localId,
      expiresAt: now + (Number(d2.expiresIn) || 3600) * 1000
    };
    localStorage.setItem(LS_HOST_AUTH_KEY, JSON.stringify(hostAuth));
    return hostAuth.idToken;
  }

  async function claimHostAuthOnly(room, token) {
    const base = trimSlash(fbCfg.dbUrl);
    const pinHash = await sha256Hex("overpass_pin_v2::" + (fbCfg.profPin || "REMI2026"));
    const ra = await fetchWithTimeout(base + "/rooms/" + room + "/hostAuth.json?auth=" + encodeURIComponent(token), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: hostAuth.uid, pinHash: pinHash, updatedAt: Date.now() })
    }, 8000);
    if (!ra.ok) throw new Error("Falha ao reivindicar hostAuth (HTTP " + ra.status + ")");
    return ra;
  }

  async function recoverHostAuth(room, currentToken) {
    try {
      await claimHostAuthOnly(room, currentToken);
      return currentToken;
    } catch (e) {
      hostAuth.idToken = "";
      const freshTok = await ensureHostIdToken();
      await claimHostAuthOnly(room, freshTok);
      return freshTok;
    }
  }

  async function claimHostAndResumeRoom(room) {
    resumedFromCloud = false;
    if (!fbCfg.dbUrl || !fbCfg.apiKey) return false;
    hostSyncStatus = "syncing";
    hostSyncErr = "";
    notifyListeners();
    try {
      const token = await ensureHostIdToken();
      const base = trimSlash(fbCfg.dbUrl);
      await claimHostAuthOnly(room, token);

      // Tenta retomar estado persistido na nuvem apenas se o professor ainda não interagiu após abrir/trocar a sala
      const res = await fetchWithTimeout(base + "/rooms/" + room + "/privateState.json?auth=" + encodeURIComponent(token), { cache: "no-store" }, 8000);
      if (res.ok) {
        const saved = await res.json();
        if (saved && saved.version === 2 && saved.sala === room && !hostUserMutated) {
          normalizeState(saved);
          if ((saved.status === "ACTIVE" || saved.status === "PAINTBALL") && saved.timer && saved.timer.remainingSec > 0) {
            saved.timer.startedAt = Date.now();
          }
          state = saved;
          resumedFromCloud = true;
          saveLocal(state);
          await publishPublicNow(true);
          notifyListeners();
          return true;
        }
      }
      await persistPrivateNow(true);
      await publishPublicNow(true);
      return false;
    } catch (e) {
      hostSyncStatus = "error";
      hostSyncErr = String((e && e.message) || "Erro na conexão do Telão");
      notifyListeners();
      throw e;
    }
  }

  async function persistPrivateNow(skipWaitReady) {
    if (role !== "host" || !state || !fbCfg.dbUrl || !fbCfg.apiKey) return false;
    if (!skipWaitReady && hostReadyPromise) {
      await hostReadyPromise.catch(function () {});
    }
    if (privInFlight) return false;
    privInFlight = true;
    try {
      const base = trimSlash(fbCfg.dbUrl);
      for (let attempt = 0; attempt < 2; attempt++) {
        const token = await ensureHostIdToken();
        const snapToSave = Object.assign({}, state);
        snapToSave.logs = Array.isArray(state.logs) ? state.logs.slice(-100) : [];
        if (snapToSave.status === "ACTIVE" || snapToSave.status === "PAINTBALL") {
          snapToSave.timer = Object.assign({}, state.timer, {
            remainingSec: calcRemaining(state, Date.now()),
            startedAt: Date.now()
          });
        }
        const r = await fetchWithTimeout(base + "/rooms/" + state.sala + "/privateState.json?auth=" + encodeURIComponent(token), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(snapToSave)
        }, 8000);
        if (r.ok) {
          hostDirtyPrivate = false;
          return true;
        }
        if ((r.status === 401 || r.status === 403) && attempt === 0) {
          await recoverHostAuth(state.sala, token);
          continue;
        }
        break;
      }
      return false;
    } catch (e) {
      return false;
    } finally {
      privInFlight = false;
    }
  }

  async function publishPublicNow(skipWaitReady) {
    if (role !== "host" || !state || !fbCfg.dbUrl || !fbCfg.apiKey) return false;
    if (!skipWaitReady && hostReadyPromise) {
      await hostReadyPromise.catch(function () {});
    }
    if (pubInFlight) {
      pubQueued = true;
      return false;
    }
    pubInFlight = true;
    if (hostRetryTimer) {
      clearTimeout(hostRetryTimer);
      hostRetryTimer = null;
    }
    hostSyncStatus = "syncing";
    hostSyncErr = "";
    notifyListeners();

    const backoffs = [400, 1000];
    let ok = false;
    let lastErr = "";
    try {
      const base = trimSlash(fbCfg.dbUrl);
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const token = await ensureHostIdToken();
          const pub = buildPublicBase(state, Date.now());
          pub.updatedAt = Date.now();
          const r = await fetchWithTimeout(base + "/rooms/" + state.sala + "/public.json?auth=" + encodeURIComponent(token), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pub)
          }, 8000);
          if (r.ok) {
            ok = true;
            break;
          }
          lastErr = "HTTP " + r.status;
          if ((r.status === 401 || r.status === 403) && attempt < 2) {
            await recoverHostAuth(state.sala, token);
          }
        } catch (err) {
          lastErr = String((err && err.message) || "Erro de rede");
        }
        if (attempt < 2) await sleepMs(backoffs[attempt]);
      }

      if (ok) {
        hostSyncStatus = "synced";
        hostSyncErr = "";
        hostLastSyncAt = Date.now();
      } else {
        hostSyncStatus = "error";
        hostSyncErr = "Falha de rede (" + (lastErr || "timeout") + ") — tentando reenviar...";
        hostRetryTimer = setTimeout(function () {
          hostRetryTimer = null;
          publishPublicNow(true);
        }, 2500);
      }
      notifyListeners();
      return ok;
    } finally {
      pubInFlight = false;
      if (pubQueued) {
        pubQueued = false;
        publishPublicNow(skipWaitReady);
      }
    }
  }

  function scheduleHostBroadcast(forceImmediate) {
    if (!state) return;
    saveLocal(state);
    if (bc) bc.postMessage({ kind: "STATE", sala: state.sala });
    notifyListeners();

    if (role === "host" && fbCfg.dbUrl && fbCfg.apiKey) {
      hostDirtyPrivate = true;
      if (forceImmediate) {
        if (hostPublicThrottle) {
          clearTimeout(hostPublicThrottle);
          hostPublicThrottle = null;
        }
        persistPrivateNow();
        publishPublicNow();
      } else if (!hostPublicThrottle) {
        hostPublicThrottle = setTimeout(function () {
          hostPublicThrottle = null;
          publishPublicNow();
        }, 300);
      }
    }
  }

  async function pollHostInbox() {
    if (role !== "host" || !state || !fbCfg.dbUrl || !fbCfg.apiKey || pollingInbox) return;
    pollingInbox = true;
    try {
      if (hostReadyPromise) await hostReadyPromise.catch(function () {});
      let token = await ensureHostIdToken();
      const base = trimSlash(fbCfg.dbUrl);
      let r = await fetchWithTimeout(base + "/rooms/" + currentRoom + "/inbox.json?auth=" + encodeURIComponent(token), { cache: "no-store" }, 8000);
      if (r.status === 401 || r.status === 403) {
        token = await recoverHostAuth(currentRoom, token);
        r = await fetchWithTimeout(base + "/rooms/" + currentRoom + "/inbox.json?auth=" + encodeURIComponent(token), { cache: "no-store" }, 8000);
      }
      if (!r.ok) return;
      const inbox = await r.json();
      if (!inbox || typeof inbox !== "object") return;

      const batch = [];
      Object.keys(inbox).forEach(function (aid) {
        const msgs = inbox[aid];
        if (!msgs || typeof msgs !== "object") return;
        Object.keys(msgs).forEach(function (mid) {
          const m = msgs[mid];
          if (m && m.type) batch.push({ aid: aid, mid: mid, ts: m.ts || 0, action: m.payload || m });
        });
      });
      if (!batch.length) return;
      batch.sort(function (a, b) { return a.ts - b.ts; });

      normalizeState(state);
      let mutated = false;
      const deleteMap = {};
      for (let i = 0; i < batch.length; i++) {
        const item = batch[i];
        const key = item.aid + "::" + item.mid;
        if (!processedMsgIds[key]) {
          processedMsgIds[key] = Date.now();
          const act = Object.assign({}, item.action, { alunoId: item.aid });
          try {
            applyActionOnState(state, act);
            mutated = true;
          } catch (actErr) {
            console.warn("[Overpass Host action]", act.type, actErr);
          }
        }
        deleteMap[item.aid + "/" + item.mid] = null;
      }

      const procKeys = Object.keys(processedMsgIds);
      if (procKeys.length > 1500) {
        procKeys.sort(function (a, b) { return processedMsgIds[a] - processedMsgIds[b]; })
          .slice(0, procKeys.length - 800)
          .forEach(function (k) { delete processedMsgIds[k]; });
      }

      // 1 única requisição PATCH atômica para limpar todas as mensagens consumidas!
      const delRes = await fetchWithTimeout(base + "/rooms/" + currentRoom + "/inbox.json?auth=" + encodeURIComponent(token), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deleteMap)
      }, 8000);
      if (!delRes.ok) {
        console.warn("[Overpass PATCH inbox]", delRes.status);
      }
      if (mutated) scheduleHostBroadcast(false);
    } catch (e) {
      console.warn("[Overpass pollHostInbox]", e);
    } finally {
      pollingInbox = false;
    }
  }

  /* ------------------------------------------------------------------
     Inicialização Host (Telão) & Cliente (Chromebook)
     ------------------------------------------------------------------ */
  function initHost(room, onUpdate) {
    role = "host";
    currentRoom = cleanRoom(room);
    state = loadLocal(currentRoom);
    hostUserMutated = false;
    hostSyncStatus = (fbCfg.dbUrl && fbCfg.apiKey) ? "syncing" : "idle";
    hostSyncErr = "";
    if (hostRetryTimer) { clearTimeout(hostRetryTimer); hostRetryTimer = null; }
    if (sseReconnectTimer) { clearTimeout(sseReconnectTimer); sseReconnectTimer = null; }
    if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
    if (clientPollTimer) { clearInterval(clientPollTimer); clientPollTimer = null; }
    if (onUpdate && listeners.indexOf(onUpdate) === -1) listeners.push(onUpdate);

    if (bc) {
      bc.onmessage = function (ev) {
        if (!ev.data || ev.data.sala !== currentRoom) return;
        if (ev.data.kind === "ACTION" && ev.data.action) {
          const res = applyActionOnState(state, ev.data.action);
          scheduleHostBroadcast(false);
          if (ev.data.reqId && bc) {
            bc.postMessage({ kind: "ACK", sala: currentRoom, reqId: ev.data.reqId, res: res });
          }
        }
      };
    }

    if (hostPersistTimer) clearInterval(hostPersistTimer);
    if (hostInboxTimer) clearInterval(hostInboxTimer);
    if (hostClockTimer) clearInterval(hostClockTimer);
    hostReadyPromise = null;

    // Relógio autoritativo do Host: encerra ou ativa Clímax na nuvem automaticamente quando o tempo zera!
    hostClockTimer = setInterval(function () {
      if (role !== "host" || !state) return;
      if (state.status !== "ACTIVE" && state.status !== "PAINTBALL") return;
      const now = Date.now();
      const prevStatus = state.status;
      const prevClimax = !!state.climax;
      housekeep(state, now);
      if (state.status !== prevStatus || !!state.climax !== prevClimax) {
        scheduleHostBroadcast(true);
      }
    }, 1000);

    if (fbCfg.dbUrl && fbCfg.apiKey) {
      hostReadyPromise = claimHostAndResumeRoom(currentRoom).catch(function (e) {
        console.warn("[Overpass claimHost]", e);
        return false;
      });
      hostInboxTimer = setInterval(pollHostInbox, 1200);
      // Persiste estado completo no Firebase a cada 6 segundos (Condição 2!)
      hostPersistTimer = setInterval(function () {
        if (!state) return;
        if (hostDirtyPrivate || state.status === "ACTIVE" || state.status === "PAINTBALL") {
          persistPrivateNow();
          publishPublicNow();
        }
      }, 6000);
    }

    notifyListeners();
    return decorateForViewer(buildPublicBase(state, Date.now()), null);
  }

  function ensureClientClaim(room, alunoId) {
    const key = room + "::" + alunoId;
    if (!fbCfg.dbUrl || !alunoId) return Promise.resolve(false);
    if (claimPromises[key]) return claimPromises[key];
    claimPromises[key] = (async function () {
      try {
        const r = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + room + "/claims/" + encodeURIComponent(alunoId) + ".json", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(clientSecret)
        }, 8000);
        return r.ok || r.status === 401;
      } catch (e) {
        delete claimPromises[key];
        return false;
      }
    })();
    return claimPromises[key];
  }

  function makeRemoteSig(pub) {
    if (!pub) return "";
    const f0 = (pub.feed && pub.feed[0]) ? pub.feed[0].t : 0;
    const chaosEnd = pub.chaos ? pub.chaos.endsAt : 0;
    const rulesSig = pub.rules ? [
      pub.rules.tasksPerSab,
      pub.rules.tasksPerStudentGoal,
      pub.rules.sabCooldownSec,
      pub.rules.maxSabCharges,
      pub.rules.detAttempts
    ].join(":") : "";
    return [
      pub.cmdSeq || 0,
      pub.updatedAt || 0,
      pub.status,
      pub.episodio,
      pub.totalPlayers || 0,
      !!pub.climax,
      chaosEnd,
      rulesSig,
      pub.projectedQuestionId || "",
      f0
    ].join("|");
  }

  function startClientRemoteSync() {
    if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
    if (clientPollTimer) { clearInterval(clientPollTimer); clientPollTimer = null; }
    if (sseReconnectTimer) { clearTimeout(sseReconnectTimer); sseReconnectTimer = null; }
    clientPullNowFn = null;
    lastRemoteSig = "";
    if (!fbCfg.dbUrl) return;

    const roomNow = currentRoom;
    const url = trimSlash(fbCfg.dbUrl) + "/rooms/" + roomNow + "/public.json";
    const applyRemote = function (pub) {
      if (!pub || !pub.sala) return;
      const sig = makeRemoteSig(pub);
      if (sig === lastRemoteSig) return;
      lastRemoteSig = sig;
      remotePublicSnap = pub;
      notifyListeners();
    };

    const pullOnce = function () {
      fetchWithTimeout(url, { cache: "no-store" }, 7000)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(applyRemote)
        .catch(function () {});
    };
    clientPullNowFn = pullOnce;

    function connectSse() {
      if (role !== "client" || !fbCfg.dbUrl || currentRoom !== roomNow) return;
      if (typeof EventSource === "undefined") return;
      if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
      try {
        clientSse = new EventSource(url);
        clientSse.addEventListener("put", function (ev) {
          try {
            const msg = JSON.parse(ev.data);
            if (msg && msg.path === "/" && msg.data && msg.data.sala) {
              applyRemote(msg.data);
            } else if (msg && msg.path && msg.path !== "/") {
              pullOnce();
            }
          } catch (e) {}
        });
        clientSse.onerror = function () {
          if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
          if (!sseReconnectTimer && role === "client" && fbCfg.dbUrl && currentRoom === roomNow) {
            sseReconnectTimer = setTimeout(function () {
              sseReconnectTimer = null;
              connectSse();
            }, 4000);
          }
        };
      } catch (e) {}
    }

    connectSse();
    pullOnce();
    clientPollTimer = setInterval(pullOnce, 1500);
  }

  function initClient(room, alunoId, onUpdate) {
    role = "client";
    currentRoom = cleanRoom(room);
    myId = alunoId;
    remotePublicSnap = null;
    lastRemoteSig = "";
    state = loadLocal(currentRoom);
    if (onUpdate && listeners.indexOf(onUpdate) === -1) listeners.push(onUpdate);

    if (bc) {
      bc.onmessage = function (ev) {
        if (!ev.data || ev.data.sala !== currentRoom) return;
        if (ev.data.kind === "STATE") {
          state = loadLocal(currentRoom);
          notifyListeners();
        }
      };
    }

    if (fbCfg.dbUrl && alunoId) {
      ensureClientClaim(currentRoom, alunoId);
      startClientRemoteSync();
    }
    notifyListeners();
  }

  function dispatch(action, cb) {
    action.sala = currentRoom;

    // 1. Se sou Host: executo direto com autoridade total
    if (role === "host") {
      if (!state || state.sala !== currentRoom) state = loadLocal(currentRoom);
      const res = applyActionOnState(state, action);
      const critical = action.type === "HOST_CMD" || action.type === "AUTO_BALANCE";
      if (critical) hostUserMutated = true;
      scheduleHostBroadcast(critical);
      const snap = decorateForViewer(buildPublicBase(state, Date.now()), myId);
      if (cb) cb(res, snap);
      return;
    }

    // 2. Se sou Cliente com Firebase configurado: aguardo claim write-once e gravo em /inbox/$alunoId/$msgId
    if (fbCfg.dbUrl && myId) {
      ensureClientClaim(currentRoom, myId).then(function () {
        const msgId = "M_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
        const body = {
          ck: clientSecret,
          type: String(action.type || "ACT").slice(0, 32),
          ts: Date.now(),
          payload: action
        };
        return fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + currentRoom + "/inbox/" + encodeURIComponent(myId) + "/" + msgId + ".json", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }, 8000);
      }).then(function (r) {
        if (r && r.status === 401) {
          console.warn("[Overpass dispatch] HTTP 401 no /inbox — claim anterior divergente.");
          if (cb) cb({ ok: false, authMismatch: true, erro: "Sessão desatualizada — reconectando..." });
          return;
        }
        if (r && r.ok && clientPullNowFn) {
          setTimeout(clientPullNowFn, 900);
        }
        if (cb) cb({ ok: !!(r && r.ok), status: r ? r.status : 0, erro: (r && r.ok) ? null : ("Erro HTTP " + (r ? r.status : 0)) });
      }).catch(function () {
        if (cb) cb({ ok: false, erro: "Falha de envio na rede." });
      });
      return;
    }

    // 3. Modo Local / Preview Offline (BroadcastChannel + localStorage)
    state = loadLocal(currentRoom);
    const resLocal = applyActionOnState(state, action);
    saveLocal(state);
    if (bc) bc.postMessage({ kind: "ACTION", sala: currentRoom, action: action });
    const snapLocal = decorateForViewer(buildPublicBase(state, Date.now()), myId);
    notifyListeners();
    if (cb) cb(resLocal, snapLocal);
  }

  /* ------------------------------------------------------------------
     Ponte Google Sheets (Code.gs) & Diagnóstico de Rede Escolar (Condição 4)
     ------------------------------------------------------------------ */
  async function syncSheetsReport(room) {
    if (!fbCfg.sheetsUrl) return { ok: false, erro: "URL do Google Sheets (Code.gs) não configurada." };
    const st = (role === "host" && state && state.sala === cleanRoom(room)) ? state : loadLocal(room || currentRoom);
    const payload = {
      action: "SYNC_CRISIS_REPORT",
      sala: st.sala,
      episodio: st.episodio,
      snapshot: st,
      logs: (st.logs || []).slice(-300),
      players: Object.keys(st.players || {}).map(function (pid) { return st.players[pid]; })
    };
    const r = await fetch(fbCfg.sheetsUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return { ok: r.ok, status: r.status };
  }

  async function pullQuestionsFromSheets() {
    if (!fbCfg.sheetsUrl) return { ok: false, erro: "URL do Code.gs vazia." };
    const sep = fbCfg.sheetsUrl.indexOf("?") === -1 ? "?" : "&";
    const r = await fetch(fbCfg.sheetsUrl + sep + "api=bank");
    if (!r.ok) return { ok: false, erro: "HTTP " + r.status };
    const data = await r.json();
    if (data && Array.isArray(data.questoes) && data.questoes.length > 0 && typeof OVERPASS_BANK !== "undefined") {
      OVERPASS_BANK.questoes = data.questoes;
      return { ok: true, count: data.questoes.length };
    }
    return { ok: false, erro: "Nenhuma questão retornada." };
  }

  async function testSchoolNetwork(customCfg) {
    const cfg = Object.assign({}, fbCfg, customCfg || {});
    const steps = [];
    const base = trimSlash(cfg.dbUrl);
    if (!base) {
      return { ok: false, steps: [{ name: "Configuração", ok: false, ms: 0, detail: "Informe a Database URL do Firebase." }] };
    }

    // Teste 1: Leitura HTTPS básica
    const t1 = performance.now();
    try {
      const r1 = await fetch(base + "/ping.json");
      const ms1 = Math.round(performance.now() - t1);
      steps.push({ name: "1. Acesso HTTPS Firebase (/ping)", ok: r1.ok, ms: ms1, detail: r1.ok ? "Conectado (" + ms1 + " ms)" : "HTTP " + r1.status + " (verifique Regras)" });
    } catch (e) {
      steps.push({ name: "1. Acesso HTTPS Firebase (/ping)", ok: false, ms: 0, detail: "Bloqueado no Wi-Fi ou URL inválida" });
      return { ok: false, steps: steps };
    }

    // Teste 2: Auth REST do Professor
    if (cfg.apiKey) {
      const prevCfg = Object.assign({}, fbCfg);
      fbCfg = Object.assign(fbCfg, cfg);
      const t2 = performance.now();
      try {
        const tok = await ensureHostIdToken();
        const ms2 = Math.round(performance.now() - t2);
        steps.push({ name: "2. Autenticação Segura do Telão", ok: !!tok, ms: ms2, detail: "Token obtido (" + ms2 + " ms)" });

        // Teste 3: Escrita & Retomada em /rooms/DIAG_TEST
        const t3 = performance.now();
        const pinHash = await sha256Hex("overpass_pin_v2::" + (cfg.profPin || "REMI2026"));
        const ra = await fetch(base + "/rooms/DIAG_TEST/hostAuth.json?auth=" + encodeURIComponent(tok), {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid: hostAuth.uid, pinHash: pinHash, updatedAt: Date.now() })
        });
        const rp = await fetch(base + "/rooms/DIAG_TEST/privateState.json?auth=" + encodeURIComponent(tok), {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ probe: Date.now() })
        });
        const ms3 = Math.round(performance.now() - t3);
        steps.push({ name: "3. Gravação Protegida do Estado", ok: ra.ok && rp.ok, ms: ms3, detail: (ra.ok && rp.ok) ? "Regras de segurança OK (" + ms3 + " ms)" : "Permissão negada (" + rp.status + ")" });
      } catch (e) {
        steps.push({ name: "2. Autenticação Segura do Telão", ok: false, ms: 0, detail: String(e.message || e) });
      } finally {
        fbCfg = prevCfg;
      }
    } else {
      steps.push({ name: "2. Web API Key do Professor", ok: false, ms: 0, detail: "Preencha a Web API Key para autenticar o Telão." });
    }

    // Teste 4: Fila isolada de Aluno (/claims + /inbox)
    const t4 = performance.now();
    try {
      const diagId = "DIAG_" + Math.random().toString(36).slice(2, 7).toUpperCase();
      const diagCk = "ck_diag_secret_token_1234567890";
      const rc = await fetch(base + "/rooms/DIAG_TEST/claims/" + diagId + ".json", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(diagCk)
      });
      const ri = await fetch(base + "/rooms/DIAG_TEST/inbox/" + diagId + "/M_1.json", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ck: diagCk, type: "PING", ts: Date.now() })
      });
      const ms4 = Math.round(performance.now() - t4);
      steps.push({ name: "4. Fila Individual de Chromebook", ok: rc.ok && ri.ok, ms: ms4, detail: (rc.ok && ri.ok) ? "Escrita isolada OK (" + ms4 + " ms)" : "HTTP " + ri.status });
    } catch (e) {
      steps.push({ name: "4. Fila Individual de Chromebook", ok: false, ms: 0, detail: "Falha ao testar fila do aluno" });
    }

    return { ok: steps.every(function (s) { return s.ok; }), steps: steps };
  }

  function exportCsv(room) {
    const st = (role === "host" && state && state.sala === cleanRoom(room)) ? state : loadLocal(room || currentRoom);
    const rows = [[
      "Sala", "Episodio", "Nome", "Equipe", "Classe", "TasksConcluidas", "Tentativas",
      "PrecisaoPct", "SabotagensUsadas", "DetetivesAcertados", "PontosRodada",
      "PontosCampanha", "SplatsPaintball_Recreativo", "NotaSugerida_0a10"
    ]];
    Object.keys(st.players || {}).forEach(function (pid) {
      const p = st.players[pid];
      const prec = p.tot > 0 ? Math.round((p.ok / p.tot) * 100) : 0;
      // Nota (0–10) ignora 100% os splats do Paintball!
      const nota = Math.min(10, Math.round(((Math.min(1, (p.tasksDone || 0) / 7) * 6) + ((prec / 100) * 3) + (Math.min(1, ((p.sup || 0) + (p.unmasks || 0)) / 2) * 1)) * 10) / 10);
      rows.push([
        st.sala, st.episodio, p.n, CLAN_NAMES[p.cla], p.cls, p.tasksDone || 0, p.tot || 0,
        prec + "%", p.sabUsed || 0, p.unmasks || 0, p.pts || 0,
        p.campPts || 0, p.paintHits || 0, nota
      ]);
    });
    const csvTxt = rows.map(function (r) {
      return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    const blob = new Blob(["\uFEFF" + csvTxt], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Relatorio_EstacaoCrise_" + st.sala + "_Ep" + st.episodio + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function setConfig(partial) {
    const prevUrl = fbCfg.dbUrl;
    fbCfg = Object.assign(fbCfg, partial || {});
    if (fbCfg.dbUrl !== prevUrl) claimPromises = {};
    try { localStorage.setItem(LS_CFG_KEY, JSON.stringify(fbCfg)); } catch (e) {}
  }

  function setFirebaseUrl(url) {
    setConfig({ dbUrl: trimSlash(url) });
  }

  return {
    initHost: initHost,
    initClient: initClient,
    dispatch: dispatch,
    exportCsv: exportCsv,
    setConfig: setConfig,
    getConfig: function () { return Object.assign({}, fbCfg); },
    setFirebaseUrl: setFirebaseUrl,
    getFirebaseUrl: function () { return fbCfg.dbUrl; },
    getSyncStatus: function () { return { status: hostSyncStatus, err: hostSyncErr, lastSyncAt: hostLastSyncAt }; },
    syncSheetsReport: syncSheetsReport,
    pullQuestionsFromSheets: pullQuestionsFromSheets,
    testSchoolNetwork: testSchoolNetwork,
    canSelectClan: function (room, pid, cla) {
      const st = (role === "host" && state) ? state : loadLocal(room);
      return canSelectClan(st, pid, cla);
    }
  };
})();
