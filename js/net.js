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
  const LS_CHAT_PREFIX = "overpass_crisis_chat_v2_";
  const LS_CFG_KEY = "overpass_fb_cfg_v2";
  const LS_HOST_AUTH_KEY = "overpass_fb_host_auth_v2";
  const LS_CLIENT_AUTH_KEY = "overpass_fb_client_auth_v2";
  const LS_CLIENT_KEY = "overpass_client_secret_v2";
  const DEFAULT_GH_DB_URL = "https://retafinal9ano-default-rtdb.firebaseio.com";
  // Opcional: cole aqui a Web API Key pública do projeto Firebase se quiser chat automático sem ?k= na URL
  const DEFAULT_GH_API_KEY = "";

  const CHAT_MAX_LEN = 250;
  const CHAT_HISTORY_LIMIT = 50;
  const CHAT_COOLDOWN_MS = 2500;
  const CHAT_POLL_OPEN_MS = 2500;
  const CHAT_POLL_CLOSED_MS = 6000;

  // Parâmetros configuráveis — Abate Furtivo / Modo Fantasma
  const IMUNIDADE_S = 75;
  const MAX_ABATES_POR_PARTIDA = 3;
  const FANTASMA_AUTO_S = 25;
  const MODO_SEGURO = false;
  const TEXTO_ALERTA = "💀 CORPO ENCONTRADO"; // Fase 3: configurável por turma (ex.: "👻 Alguém virou fantasma!")
  const FANTASMA_PTS_MULT = 0.5;
  const BONUS_RESSURREICAO_PTS = 50; // < 100 (Task normal) para não incentivar ser abatido
  const BONUS_RESSURREICAO_ESTAB = 2;
  const TEXTOS_ALERTA_OPCOES = ["💀 CORPO ENCONTRADO", "👻 Alguém virou fantasma!"];
  const OCULTAR_VITIMA_TELAO = false;
  const OCULTAR_SABOTADOR_TELAO = false;
  const TRAVAR_EQUIPE_PADRAO = true;
  const RETOMADA_BLOQUEIO_S = 90;
  const ONLINE_WINDOW_S = 50;
  const SUBMIT_DUP_GUARD_MS = 5000;

  let role = "client"; // "host" | "client"
  let currentRoom = "9A";
  let myId = null;
  let clientSecret = "";
  let state = null;
  let remotePublicSnap = null;
  let listeners = [];
  let bc = null;

  // Estado Firebase Host/Client
  let fbCfg = { dbUrl: "", apiKey: "", profPin: "", sheetsUrl: "" };
  let hostAuth = { idToken: "", refreshToken: "", uid: "", expiresAt: 0 };
  let clientAuth = { idToken: "", refreshToken: "", uid: "", expiresAt: 0 };
  let clientAuthPromise = null;
  let memberClansDirty = false;
  let memberClansInFlight = false;
  let hostAuditedClans = {};
  let localChatRates = {};
  let chatCtx = {
    gen: 0,
    cla: "",
    sessionId: "",
    messages: [],
    unreadCount: 0,
    open: false,
    lastSeenTs: 0,
    lastSentAt: 0,
    sending: false,
    lastErr: "",
    timer: null,
    listeners: [],
    linkSentFor: "",
    pullInFlight: false
  };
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
  let clientConnState = "online"; // "online" | "reconnecting" | "offline"
  let clientConsecFail = 0;
  let clientNetEventsBound = false;
  let clientSyncGen = 0;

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
    if (typeof window !== "undefined" && window.location && window.location.search && typeof URLSearchParams !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const urlKey = String(sp.get("k") || "").trim();
      if (urlKey.length >= 20 && urlKey.length <= 120) {
        fbCfg.apiKey = urlKey;
        try { localStorage.setItem(LS_CFG_KEY, JSON.stringify(fbCfg)); } catch (e2) {}
        try {
          if (window.history && window.history.replaceState) {
            sp.delete("k");
            const qs = sp.toString();
            window.history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + (window.location.hash || ""));
          }
        } catch (e3) {}
      }
    }
  } catch (e) {}
  try {
    const savedAuth = JSON.parse(localStorage.getItem(LS_HOST_AUTH_KEY) || "null");
    if (savedAuth && savedAuth.refreshToken) hostAuth = Object.assign(hostAuth, savedAuth);
  } catch (e) {}
  try {
    const savedCliAuth = JSON.parse(localStorage.getItem(LS_CLIENT_AUTH_KEY) || "null");
    if (savedCliAuth && savedCliAuth.refreshToken) clientAuth = Object.assign(clientAuth, savedCliAuth);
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
      targetImmunitySec: IMUNIDADE_S,
      maxSabReceivedPerMatch: 3,
      maxAbatesPorPartida: MAX_ABATES_POR_PARTIDA,
      fantasmaAutoSec: FANTASMA_AUTO_S,
      modoSeguro: MODO_SEGURO,
      sabotagemLigada: true,
      textoAlerta: TEXTO_ALERTA,
      ocultarVitimaTelao: OCULTAR_VITIMA_TELAO,
      ocultarSabotadorTelao: OCULTAR_SABOTADOR_TELAO,
      travarEquipe: TRAVAR_EQUIPE_PADRAO,
      fantasmaPtsMult: FANTASMA_PTS_MULT,
      bonusRessurreicaoPts: BONUS_RESSURREICAO_PTS,
      bonusRessurreicaoEstab: BONUS_RESSURREICAO_ESTAB
    };
  }

  const RULE_PRESETS = {
    padrao: {
      id: "padrao",
      nome: "Aula padrão",
      desc: "Modo Fantasma ativo, alerta padrão, equipes travadas após 1ª escolha.",
      rules: {
        tasksPerSab: 2,
        tasksPerStudentGoal: 12,
        sabCooldownSec: 25,
        maxSabCharges: 2,
        detAttempts: 1,
        textoAlerta: TEXTO_ALERTA,
        ocultarVitimaTelao: false,
        ocultarSabotadorTelao: false,
        travarEquipe: true,
        sabotagemLigada: true,
        modoSeguro: false
      }
    },
    sensivel: {
      id: "sensivel",
      nome: "Turma sensível",
      desc: "Oculta nome da vítima e do sabotador no Telão/Mural, alerta leve ('👻 Alguém virou fantasma!') e equipes travadas.",
      rules: {
        ocultarVitimaTelao: true,
        ocultarSabotadorTelao: true,
        textoAlerta: "👻 Alguém virou fantasma!",
        travarEquipe: true,
        sabotagemLigada: true
      }
    },
    revisao: {
      id: "revisao",
      nome: "Revisão",
      desc: "Desliga sabotagem (foco 100% nas Tasks matemáticas; painel de sabotagem oculto nos Chromebooks).",
      rules: {
        sabotagemLigada: false
      }
    }
  };

  function createChatSessionId() {
    return "CS_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function getEffectiveClientApiKey() {
    return String(fbCfg.apiKey || DEFAULT_GH_API_KEY || "").trim();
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
      chatSessionId: (keepCampaignFrom && keepCampaignFrom.chatSessionId) ? String(keepCampaignFrom.chatSessionId) : createChatSessionId(),
      pausedAt: 0,
      pausedFromStatus: "ACTIVE",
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
      ghostAlert: null,
      supersededIds: {},
      reclaimRejects: {},
      clans: clans,
      players: {},
      privateCases: {},   // cla -> { caseId, victimId, victimName, victimCla, authorId, authorName, authorCla, partialClue, attemptsLeft, triedBy, expiresAt }
      revealedCases: [],  // [{ t, detName, detCla, authorName, authorCla, victimName }]
      errorStats: {},
      logs: [],
      abateLog: [],
      chatAudit: (keepCampaignFrom && Array.isArray(keepCampaignFrom.chatAudit)) ? keepCampaignFrom.chatAudit.slice(-300) : [],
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
          clanChosen: !!old.clanChosen,
          cls: old.cls || "STRIKER",
          custom: old.custom || { visor: "cyan", hat: "visor", trail: "plasma" },
          aee: !!old.aee,
          pts: 0,
          campPts: (old.campPts || 0),
          ok: 0,
          tot: 0,
          cmb: 0,
          maxCmb: 0,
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
          ghostUntil: 0,
          ressurTried: false,
          authUid: old.authUid ? String(old.authUid).slice(0, 64) : "",
          activeAbateLogId: null,
          lastTargetId: null,
          debuff: null,
          detCooldownUntil: 0,
          unmasks: 0,
          paintHits: 0,
          lastSeenAt: old.lastSeenAt || 0,
          reclaimUnlocked: false,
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
    const preserveStability = st.status !== "LOBBY";
    let totalGoal = 0;
    CLANS.forEach(function (cid) {
      const nTeam = Math.max(2, counts[cid] || 0);
      const goal = nTeam * perStudent;
      st.clans[cid].tasksGoal = goal;
      if (!preserveStability) {
        st.clans[cid].stability = Math.min(100, Math.round((st.clans[cid].tasksDone / Math.max(1, goal)) * 100));
      }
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
    st.chatSessionId = (typeof st.chatSessionId === "string" && st.chatSessionId.length >= 4) ? st.chatSessionId.slice(0, 32) : createChatSessionId();
    st.pausedAt = Number(st.pausedAt) || 0;
    st.pausedFromStatus = (st.pausedFromStatus === "PAINTBALL") ? "PAINTBALL" : "ACTIVE";
    st.cmdSeq = Number(st.cmdSeq) || 0;
    st.rules = Object.assign(defaultRules(), st.rules || {}, {
      targetImmunitySec: IMUNIDADE_S,
      maxAbatesPorPartida: MAX_ABATES_POR_PARTIDA,
      fantasmaAutoSec: FANTASMA_AUTO_S,
      fantasmaPtsMult: FANTASMA_PTS_MULT,
      bonusRessurreicaoPts: BONUS_RESSURREICAO_PTS,
      bonusRessurreicaoEstab: BONUS_RESSURREICAO_ESTAB
    });
    if (TEXTOS_ALERTA_OPCOES.indexOf(st.rules.textoAlerta) === -1) st.rules.textoAlerta = TEXTO_ALERTA;
    st.rules.modoSeguro = st.rules.modoSeguro !== undefined ? !!st.rules.modoSeguro : MODO_SEGURO;
    st.rules.sabotagemLigada = st.rules.sabotagemLigada !== undefined ? !!st.rules.sabotagemLigada : true;
    st.rules.ocultarVitimaTelao = !!st.rules.ocultarVitimaTelao;
    st.rules.ocultarSabotadorTelao = !!st.rules.ocultarSabotadorTelao;
    st.rules.travarEquipe = st.rules.travarEquipe !== undefined ? !!st.rules.travarEquipe : TRAVAR_EQUIPE_PADRAO;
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
      p.clanChosen = !!p.clanChosen;
      p.cls = p.cls || "STRIKER";
      p.custom = sanitizeCustom(p.custom);
      p.aee = !!p.aee;
      p.pts = Number(p.pts) || 0;
      p.campPts = Number(p.campPts) || 0;
      p.ok = Number(p.ok) || 0;
      p.tot = Number(p.tot) || 0;
      p.cmb = Number(p.cmb) || 0;
      p.maxCmb = Math.max(Number(p.maxCmb) || 0, p.cmb);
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
      p.ghostUntil = Number(p.ghostUntil) || 0;
      p.ressurTried = !!p.ressurTried;
      p.activeAbateLogId = p.activeAbateLogId ? String(p.activeAbateLogId) : null;
      p.lastTargetId = p.lastTargetId ? String(p.lastTargetId) : null;
      p.debuff = p.debuff || null;
      p.detCooldownUntil = Number(p.detCooldownUntil) || 0;
      p.unmasks = Number(p.unmasks) || 0;
      p.paintHits = Number(p.paintHits) || 0;
      p.lastSeenAt = Number(p.lastSeenAt) || 0;
      p.reclaimUnlocked = !!p.reclaimUnlocked;
      p.authUid = p.authUid ? String(p.authUid).slice(0, 64) : "";
      p.badges = Array.isArray(p.badges) ? p.badges : [];
    });
    st.supersededIds = (st.supersededIds && typeof st.supersededIds === "object") ? st.supersededIds : {};
    st.reclaimRejects = (st.reclaimRejects && typeof st.reclaimRejects === "object") ? st.reclaimRejects : {};
    st.ghostAlert = (st.ghostAlert && typeof st.ghostAlert === "object") ? st.ghostAlert : null;
    st.privateCases = (st.privateCases && typeof st.privateCases === "object") ? st.privateCases : {};
    Object.keys(st.privateCases).forEach(function (cid) {
      if (st.privateCases[cid] && !st.privateCases[cid].triedBy) st.privateCases[cid].triedBy = {};
    });
    st.revealedCases = Array.isArray(st.revealedCases) ? st.revealedCases : [];
    st.errorStats = (st.errorStats && typeof st.errorStats === "object") ? st.errorStats : {};
    st.logs = Array.isArray(st.logs) ? st.logs : [];
    st.abateLog = Array.isArray(st.abateLog) ? st.abateLog : [];
    st.chatAudit = Array.isArray(st.chatAudit) ? st.chatAudit : [];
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
    if (st.abateLog && st.abateLog.length > 600) st.abateLog = st.abateLog.slice(-600);
    try {
      localStorage.setItem(LS_ROOM_PREFIX + st.sala, JSON.stringify(st));
    } catch (e) {}
  }

  const BADGE_CATALOG = {
    SNIPER_3:        { id: "SNIPER_3",        nome: "Sniper ×3",            icone: "🎯", desc: "3 acertos seguidos na missão" },
    SNIPER_5:        { id: "SNIPER_5",        nome: "Sniper Cirúrgico",     icone: "🔥", desc: "5 acertos seguidos sem errar" },
    QUEBRA_CODIGO:   { id: "QUEBRA_CODIGO",   nome: "Quebra-Código",        icone: "🔐", desc: "Destravou uma Trava Binária" },
    FENIX:           { id: "FENIX",           nome: "Fênix Rápida",         icone: "✨", desc: "Ressuscitou antes dos 25s" },
    DETETIVE:        { id: "DETETIVE",        nome: "Detetive de Elite",    icone: "🕵️", desc: "Desmascarou um sabotador" },
    GUARDIAO_EQUIPE: { id: "GUARDIAO_EQUIPE", nome: "Guardião da Equipe",   icone: "🛡️", desc: "Ativou Escudo ou Pista para a equipe" },
    PITAGORAS_D10:   { id: "PITAGORAS_D10",   nome: "Mestre de Pitágoras",  icone: "📐", desc: "Acertou bônus D10 na Fase Final" }
  };

  function awardBadge(st, player, badgeId) {
    if (!player || !BADGE_CATALOG[badgeId]) return false;
    if (!Array.isArray(player.badges)) player.badges = [];
    if (player.badges.indexOf(badgeId) !== -1) return false;
    player.badges.push(badgeId);
    const meta = BADGE_CATALOG[badgeId];
    addFeed(st, "badge", meta.icone + " CONQUISTA: " + player.n + " desbloqueou [" + meta.nome + "]!", player.cla);
    return true;
  }

  function checkClanStabilityMilestone(st, cid, prevStab, now) {
    const clan = st.clans && st.clans[cid];
    if (!clan) return;
    if (prevStab < 100 && clan.stability >= 100) {
      clan.score += 250;
      addFeed(st, "victory", "✅ MÓDULO BLINDADO! Equipe " + clan.nome + " atingiu 100% de Estabilidade da Estação (+250 pts)!", cid);
    }
    if (st.status === "ACTIVE") {
      const counts = countByClan(st, null);
      const activeClans = CLANS.filter(function (k) { return counts[k] > 0; });
      if (activeClans.length > 0 && activeClans.every(function (k) { return st.clans[k].stability >= 100; })) {
        st.status = "VICTORY";
        st.timer.remainingSec = calcRemaining(st, now);
        st.timer.startedAt = 0;
        addFeed(st, "victory", "ESTAÇÃO TOTALMENTE SALVA! Todas as equipes estabilizaram seus setores!", cid);
      }
    }
  }

  function sanitizeDetectiveFeedText(txt) {
    if (typeof txt !== "string" || txt.indexOf("desmascarou ") === -1) return txt;
    return txt.replace(
      /(\[(?:Vórtice|Eclipse|Bio-Forja|Raijin)\]\s+desmascarou\s+).+\s+\[Equipe\s+(Vórtice|Eclipse|Bio-Forja|Raijin)\](\s+\(-80 pts ao autor)/,
      "$1sabotagem da Equipe $2$3"
    );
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

  function getPlayerLifeState(p, now) {
    if (!p) return "ativo";
    if (p.ghostUntil && now < p.ghostUntil) return "fantasma";
    if (p.immuneUntil && now < p.immuneUntil) return "imune";
    return "ativo";
  }

  function isEligibleTarget(author, cand, now) {
    if (!author || !cand) return false;
    if (cand.id === author.id) return false;
    if (cand.cla === author.cla) return false;
    if (cand.ghostUntil && now < cand.ghostUntil) return false;
    if (cand.immuneUntil && now < cand.immuneUntil) return false;
    if (cand.debuff && now < cand.debuff.until) return false;
    if (author.lastTargetId && cand.id === author.lastTargetId) return false;
    return true;
  }

  function shiftTimestampsForPause(st, pausedMs) {
    if (!st || !pausedMs || pausedMs <= 0) return;
    if (st.chaos && st.chaos.endsAt) st.chaos.endsAt += pausedMs;
    if (st.ghostAlert) {
      if (st.ghostAlert.t) st.ghostAlert.t += pausedMs;
      if (st.ghostAlert.expiresAt) st.ghostAlert.expiresAt += pausedMs;
    }
    CLANS.forEach(function (cid) {
      if (st.clans && st.clans[cid] && st.clans[cid].pistaBoostUntil) {
        st.clans[cid].pistaBoostUntil += pausedMs;
      }
      const c = st.privateCases && st.privateCases[cid];
      if (c) {
        if (c.createdAt) c.createdAt += pausedMs;
        if (c.expiresAt) c.expiresAt += pausedMs;
      }
    });
    Object.keys(st.players || {}).forEach(function (pid) {
      const p = st.players[pid];
      if (!p) return;
      if (p.ghostUntil) p.ghostUntil += pausedMs;
      if (p.immuneUntil) p.immuneUntil += pausedMs;
      if (p.debuff && p.debuff.until) p.debuff.until += pausedMs;
      if (p.lastSabAt) p.lastSabAt += pausedMs;
      if (p.detCooldownUntil) p.detCooldownUntil += pausedMs;
    });
  }

  function updateAbateLogResult(st, player, resultado) {
    if (!st || !player || !Array.isArray(st.abateLog)) return;
    let entry = null;
    if (player.activeAbateLogId) {
      for (let i = st.abateLog.length - 1; i >= 0; i--) {
        if (st.abateLog[i] && st.abateLog[i].id === player.activeAbateLogId) {
          entry = st.abateLog[i];
          break;
        }
      }
    }
    if (!entry) {
      for (let i = st.abateLog.length - 1; i >= 0; i--) {
        const it = st.abateLog[i];
        if (it && it.alvoId === player.id && it.resultado === "em_andamento") {
          entry = it;
          break;
        }
      }
    }
    if (entry) entry.resultado = resultado;
    player.activeAbateLogId = null;
  }

  function housekeep(st, now) {
    let stateChanged = false;
    const m = epMeta(st.episodio);
    if (m && st.station) {
      st.station.bossNome = m.bossNome;
      st.station.bossTitulo = m.bossTitulo;
      st.station.threatName = THREAT_NAMES[m.numero] || "Ameaça Orbital";
    }
    if (st.status === "PAUSED_BOARD" || st.status === "VICTORY" || st.status === "DEFEAT") return false;
    if (st.chaos && st.chaos.endsAt && now >= st.chaos.endsAt) { st.chaos = null; stateChanged = true; }
    if (st.ghostAlert && st.ghostAlert.expiresAt && now >= st.ghostAlert.expiresAt) { st.ghostAlert = null; stateChanged = true; }
    if (st.reclaimRejects && typeof st.reclaimRejects === "object") {
      Object.keys(st.reclaimRejects).forEach(function (rk) {
        const rr = st.reclaimRejects[rk];
        if (!rr || (rr.expiresAt && now >= rr.expiresAt)) {
          delete st.reclaimRejects[rk];
          stateChanged = true;
        }
      });
    }

    CLANS.forEach(function (cid) {
      if (st.clans[cid].pistaBoostUntil && now >= st.clans[cid].pistaBoostUntil) {
        st.clans[cid].pistaBoostUntil = 0;
        stateChanged = true;
      }
      const c = st.privateCases && st.privateCases[cid];
      if (c && (now >= c.expiresAt || c.attemptsLeft <= 0)) {
        delete st.privateCases[cid];
        stateChanged = true;
      }
    });

    const immMs = (Number(st.rules && st.rules.targetImmunitySec) || IMUNIDADE_S) * 1000;
    Object.keys(st.players || {}).forEach(function (pid) {
      const p = st.players[pid];
      if (p.debuff && now >= p.debuff.until) { p.debuff = null; stateChanged = true; }
      if (p.ghostUntil && now >= p.ghostUntil) {
        p.ghostUntil = 0;
        p.ressurTried = false;
        p.immuneUntil = now + immMs;
        updateAbateLogResult(st, p, "voltou_25s");
        stateChanged = true;
      } else if (p.immuneUntil && now >= p.immuneUntil) {
        p.immuneUntil = 0;
        stateChanged = true;
      }
    });

    const rem = calcRemaining(st, now);
    if (st.status === "ACTIVE" && rem <= 240 && rem > 0 && !st.climax) {
      st.climax = true;
      st.station.furyActive = true;
      addFeed(st, "chaos", "🚨 CLÍMAX DA ESTAÇÃO (ÚLTIMOS 4 MIN): Estabilidade das Tasks vale 1,5×! Evitem o colapso!", null);
      stateChanged = true;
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
      stateChanged = true;
    }
    return stateChanged;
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

  function normalizeNameKey(name) {
    return String(name || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }

  function sanitizeCustom(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const cleanStr = function (v, def) {
      const s = String(v || "").trim().slice(0, 16);
      return s || def;
    };
    const body = cleanStr(src.body || src.visor, "cyan");
    return {
      body: body,
      visor: body,
      face: cleanStr(src.face, "happy"),
      hat: cleanStr(src.hat, "crown"),
      trail: cleanStr(src.trail, "plasma")
    };
  }

  function ensurePlayerInState(st, pid, profileData, quiet) {
    const cleanPid = String(pid || "").slice(0, 36);
    if (!cleanPid) return null;
    const prof = (profileData && typeof profileData === "object") ? profileData : {};
    let p = st.players[cleanPid];
    if (p) {
      p.lastSeenAt = Date.now();
      if (prof.nome || prof.n) p.n = String(prof.nome || prof.n).slice(0, 26);
      if (prof.classe || prof.cls) p.cls = prof.classe || prof.cls;
      if (prof.custom) p.custom = sanitizeCustom(prof.custom);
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
      clanChosen: false,
      cls: prof.classe || prof.cls || "STRIKER",
      custom: sanitizeCustom(prof.custom),
      aee: !!(prof.modoAee != null ? prof.modoAee : prof.aee),
      pts: 0, campPts: 0, ok: 0, tot: 0, cmb: 0, maxCmb: 0, tasksDone: 0, campTasks: 0,
      eng: 30, sup: 0,
      sabProgress: 0, sabCharges: 0, lastSabAt: 0, sabUsed: 0,
      sabReceived: 0, immuneUntil: 0, ghostUntil: 0, ressurTried: false, activeAbateLogId: null, lastTargetId: null, debuff: null,
      detCooldownUntil: 0, unmasks: 0, paintHits: 0, lastSeenAt: Date.now(), reclaimUnlocked: false, authUid: "", badges: []
    };
    st.players[cleanPid] = p;
    memberClansDirty = true;
    if (!quiet) addFeed(st, "join", p.n + " conectou na Estação (Equipe " + CLAN_NAMES[preferredCla] + ").", preferredCla);
    return p;
  }

  function bindPlayerAuthUid(st, player, verifiedAuthUid) {
    if (!st || !player || typeof verifiedAuthUid !== "string") return false;
    const cleanUid = verifiedAuthUid.trim().slice(0, 64);
    if (cleanUid.length < 6) return false;
    let changed = false;
    Object.keys(st.players || {}).forEach(function (oid) {
      const other = st.players[oid];
      if (other && other.id !== player.id && other.authUid === cleanUid) {
        other.authUid = "";
        changed = true;
      }
    });
    if (player.authUid !== cleanUid) {
      player.authUid = cleanUid;
      changed = true;
    }
    if (changed) memberClansDirty = true;
    return changed;
  }

  function isHostOnlyAction(type) {
    return type === "HOST_CMD" || type === "AUTO_BALANCE" || type === "HOST_MOVE_PLAYER" || type === "HOST_UNLOCK_RECLAIM" || type === "HOST_RESTORE_BACKUP";
  }

  function applyActionOnState(st, action, isHostOrigin, verifiedAuthUid) {
    normalizeState(st);
    const now = Date.now();
    housekeep(st, now);
    const type = action.type;

    if (isHostOnlyAction(type) && !isHostOrigin) {
      return { ok: false, erro: "Ação exclusiva do Telão." };
    }

    if (!isHostOnlyAction(type) && action.alunoId && st.supersededIds && st.supersededIds[action.alunoId]) {
      return { ok: false, superseded: true, erro: "Sua sessão foi retomada em outro dispositivo." };
    }
    if (!isHostOnlyAction(type) && action.alunoId && st.players && st.players[action.alunoId]) {
      st.players[action.alunoId].lastSeenAt = now;
      if (verifiedAuthUid) bindPlayerAuthUid(st, st.players[action.alunoId], verifiedAuthUid);
    }

    if (type === "HEARTBEAT") {
      return { ok: true, silent: true };
    }

    if (type === "LINK_CHAT_UID") {
      const pLink = st.players && st.players[action.alunoId];
      if (!pLink) return { ok: false, erro: "Tripulante não encontrado." };
      const linked = verifiedAuthUid ? bindPlayerAuthUid(st, pLink, verifiedAuthUid) : false;
      return { ok: true, silent: true, linked: linked };
    }

    if (type === "JOIN_LOBBY") {
      const pid = String(action.alunoId || "").slice(0, 36);
      if (!pid) return { ok: false, erro: "ID ausente." };
      if (!st.players[pid]) {
        const wantedKey = normalizeNameKey(action.nome || "");
        if (wantedKey) {
          const existingId = Object.keys(st.players || {}).find(function (oid) {
            return normalizeNameKey(st.players[oid] && st.players[oid].n) === wantedKey;
          });
          if (existingId) {
            const ex = st.players[existingId];
            return { ok: false, duplicateName: true, targetId: ex.id, targetName: ex.n, erro: "Já existe " + ex.n + " na sala." };
          }
        }
      }
      const pJoined = ensurePlayerInState(st, pid, action, false);
      if (verifiedAuthUid && pJoined) bindPlayerAuthUid(st, pJoined, verifiedAuthUid);
      memberClansDirty = true;
      if (st.status === "LOBBY") recalcGoals(st);
      return { ok: true };
    }

    if (type === "RECLAIM_PLAYER") {
      const newId = String(action.alunoId || "").slice(0, 36);
      const targetId = String(action.targetId || "").slice(0, 36);
      const target = st.players && st.players[targetId];
      if (!newId || !target) return { ok: false, erro: "Jogador original não encontrado na sala." };
      if (target.id === newId) {
        target.lastSeenAt = now;
        target.reclaimUnlocked = false;
        return { ok: true, reclaimed: true, alunoId: newId };
      }
      const wantedKey = normalizeNameKey(action.nome || "");
      if (wantedKey && wantedKey !== normalizeNameKey(target.n)) {
        return { ok: false, erro: "Nome incompatível para retomada." };
      }
      if (!target.reclaimUnlocked && target.lastSeenAt && (now - target.lastSeenAt) < RETOMADA_BLOQUEIO_S * 1000) {
        const msg = "Esse nome está em uso agora. Se é você em outro aparelho, peça ao professor para liberar.";
        st.reclaimRejects[newId] = { t: now, expiresAt: now + 15000, erro: msg };
        st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
        return { ok: false, activeLock: true, erro: msg };
      }
      if (st.reclaimRejects && st.reclaimRejects[newId]) delete st.reclaimRejects[newId];
      const oldId = target.id;
      target.id = newId;
      target.lastSeenAt = now;
      target.reclaimUnlocked = false;
      target.authUid = "";
      if (verifiedAuthUid) bindPlayerAuthUid(st, target, verifiedAuthUid);
      memberClansDirty = true;
      if (action.classe) target.cls = action.classe;
      if (action.custom) target.custom = sanitizeCustom(action.custom);
      if (action.modoAee !== undefined) target.aee = !!(action.modoAee != null ? action.modoAee : target.aee);
      st.players[newId] = target;
      delete st.players[oldId];
      st.supersededIds[oldId] = { by: newId, t: now };
      Object.keys(st.privateCases || {}).forEach(function (cid) {
        const c = st.privateCases[cid];
        if (!c) return;
        if (c.victimId === oldId) c.victimId = newId;
        if (c.authorId === oldId) c.authorId = newId;
        if (c.triedBy && c.triedBy[oldId]) {
          c.triedBy[newId] = c.triedBy[oldId];
          delete c.triedBy[oldId];
        }
      });
      Object.keys(st.players || {}).forEach(function (pid) {
        if (st.players[pid] && st.players[pid].lastTargetId === oldId) st.players[pid].lastTargetId = newId;
      });
      st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
      addFeed(st, "join", target.n + " retomou sua sessão na Equipe " + CLAN_NAMES[target.cla] + ".", target.cla);
      return { ok: true, reclaimed: true, alunoId: newId };
    }

    if (type === "CHOOSE_CLAN") {
      if (st.status !== "LOBBY") return { ok: false, erro: "As equipes já foram travadas para esta partida!" };
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!p || !CLAN_NAMES[action.cla]) return { ok: false, erro: "Tripulante ou equipe inválida." };
      if (st.rules && st.rules.travarEquipe && p.clanChosen) {
        return { ok: false, erro: "Só o professor pode mudar sua equipe." };
      }
      if (!canSelectClan(st, p.id, action.cla)) {
        const cap = getTeamCap(st, false);
        return { ok: false, erro: "Equipe " + CLAN_NAMES[action.cla] + " atingiu o limite atual (" + cap + "). Escolha outra equipe para equilibrar!" };
      }
      p.cla = action.cla;
      p.clanChosen = true;
      if (verifiedAuthUid) bindPlayerAuthUid(st, p, verifiedAuthUid);
      memberClansDirty = true;
      recalcGoals(st);
      addFeed(st, "info", p.n + " entrou na Equipe " + CLAN_NAMES[p.cla] + ".", p.cla);
      return { ok: true };
    }

    if (type === "AUTO_BALANCE") {
      runAutoBalance(st);
      memberClansDirty = true;
      st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
      addFeed(st, "sys", "Professor balanceou automaticamente as 4 equipes (limite ⌈N/4⌉)!", null);
      return { ok: true };
    }

    if (type === "HOST_MOVE_PLAYER") {
      if (!isHostOrigin) return { ok: false, erro: "Ação exclusiva do Telão." };
      if (st.status !== "LOBBY" && st.status !== "ACTIVE") {
        return { ok: false, erro: "Mudança manual disponível apenas no Lobby ou com a partida ativa." };
      }
      const p = st.players && st.players[action.alunoId];
      if (!p) return { ok: false, erro: "Aluno não encontrado na sala." };
      if (!CLAN_NAMES[action.cla]) return { ok: false, erro: "Equipe inválida." };
      if (p.cla === action.cla) return { ok: true, unchanged: true };
      const oldCla = p.cla;
      p.cla = action.cla;
      p.clanChosen = true;
      memberClansDirty = true;
      if (st.status === "ACTIVE" && st.privateCases && st.privateCases[oldCla] && st.privateCases[oldCla].victimId === p.id) {
        delete st.privateCases[oldCla];
      }
      // Em ACTIVE: p.pts/p.campPts, clans[oldCla].score, ghostUntil/immuneUntil/debuff/lastTargetId
      // e casos em que p é autor continuam intactos; próximos acertos contam para a nova equipe.
      recalcGoals(st);
      st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
      addFeed(st, "info", "Professor moveu " + p.n + " para a Equipe " + CLAN_NAMES[p.cla] + ".", p.cla);
      return { ok: true, alunoId: p.id, oldCla: oldCla, cla: p.cla };
    }

    if (type === "HOST_UNLOCK_RECLAIM") {
      if (!isHostOrigin) return { ok: false, erro: "Ação exclusiva do Telão." };
      const p = st.players && st.players[action.alunoId];
      if (!p) return { ok: false, erro: "Aluno não encontrado na sala." };
      p.reclaimUnlocked = true;
      p.lastSeenAt = 0;
      st.cmdSeq = (Number(st.cmdSeq) || 0) + 1;
      addFeed(st, "sys", "Professor liberou a retomada de sessão para " + p.n + ".", p.cla);
      return { ok: true, alunoId: p.id };
    }

    if (type === "SUBMIT_TASK") {
      let p = st.players[action.alunoId];
      if (!p && action.profile) {
        p = ensurePlayerInState(st, action.alunoId, action.profile, false);
        recalcGoals(st);
      }
      if (!p || st.status !== "ACTIVE") return { ok: false, erro: "A partida não está em andamento." };
      const dupKey = action.questaoId ? String(action.questaoId) : "";
      if (dupKey) {
        if (!p.recentTaskSubs || typeof p.recentTaskSubs !== "object") p.recentTaskSubs = {};
        const prevSubAt = Number(p.recentTaskSubs[dupKey]) || 0;
        if (prevSubAt && (now - prevSubAt) < SUBMIT_DUP_GUARD_MS) {
          return { ok: false, duplicate: true, erro: "Resposta duplicada ignorada." };
        }
        p.recentTaskSubs[dupKey] = now;
        Object.keys(p.recentTaskSubs).forEach(function (k) {
          if (now - p.recentTaskSubs[k] >= SUBMIT_DUP_GUARD_MS) delete p.recentTaskSubs[k];
        });
      }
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
      const isGhost = getPlayerLifeState(p, now) === "fantasma";

      if (action.acertou) {
        p.ok++;
        p.cmb++;
        if (p.cmb > (p.maxCmb || 0)) p.maxCmb = p.cmb;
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
        const ghostFactor = isGhost ? (Number(st.rules.fantasmaPtsMult) || FANTASMA_PTS_MULT) : 1.0;
        const climaxFactor = st.climax ? 1.5 : 1.0;
        const chaosFactor = (st.chaos && st.chaos.id === "OVERCLOCK_2X") ? 2.0 : 1.0;
        const pitaFactor = (action.bonusPitagoras && st.episodio === 6) ? 2.5 : 1.0;

        let basePts = isBinaryTask ? 180 : 100;
        if (!isBinaryTask && Number(action.dificuldade) === 3) basePts += 40;
        if (action.usedHint) basePts = Math.max(60, basePts - 20);
        pts = Math.round((basePts + Math.min(60, p.cmb * 10)) * debuffFactor * ghostFactor * chaosFactor * pitaFactor);

        p.pts += pts;
        p.campPts = (p.campPts || 0) + pts;
        p.eng = Math.min(100, (p.eng || 0) + 28 + (action.bonusEnergia || 0));
        clan.score += pts;
        clan.tasksDone++;
        st.station.tasksDone++;

        if (p.cmb >= 3) awardBadge(st, p, "SNIPER_3");
        if (p.cmb >= 5) awardBadge(st, p, "SNIPER_5");
        if (isBinaryTask) awardBadge(st, p, "QUEBRA_CODIGO");
        if (action.bonusPitagoras && st.episodio === 6) awardBadge(st, p, "PITAGORAS_D10");

        const unitStab = (100 / Math.max(6, clan.tasksGoal || 24)) * (isBinaryTask ? 1.5 : 1.0);
        stabGain = Math.max(1, Math.round(unitStab * debuffFactor * ghostFactor * climaxFactor));
        const prevStab = clan.stability || 0;
        clan.stability = Math.min(100, prevStab + stabGain);

        checkClanStabilityMilestone(st, p.cla, prevStab, now);
      } else {
        p.cmb = 0;
        // IMPORTANTE: p.sabProgress NÃO zera em erro (garante que todo aluno alcance o poder a cada 2 tasks concluídas!)
      }

      st.logs.push([
        new Date(now).toISOString(), st.sala, st.episodio, p.id, p.n, CLAN_NAMES[p.cla],
        p.cls, action.questaoId || action.taskKind || "TASK", action.descritor || "",
        action.acertou ? "SIM" : "NAO", pts, action.tempoMs || 0
      ]);

      return { ok: true, acertou: !!action.acertou, pts: pts, stabGain: stabGain, gainedSab: gainedSab, isGhost: isGhost };
    }

    if (type === "USE_SABOTAGE") {
      let author = st.players[action.alunoId];
      if (!author && action.profile) author = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!author || st.status !== "ACTIVE") return { ok: false, erro: "A partida não está ativa." };
      if (st.rules && st.rules.sabotagemLigada === false) {
        return { ok: false, erro: "Sabotagem desativada nesta partida (Modo Revisão)." };
      }
      if (getPlayerLifeState(author, now) === "fantasma") {
        return { ok: false, erro: "Aguarde sair do Modo Fantasma para usar o poder." };
      }
      const maxAbates = Number(st.rules.maxAbatesPorPartida) || MAX_ABATES_POR_PARTIDA;
      if ((author.sabUsed || 0) >= maxAbates) {
        return { ok: false, erro: "Você atingiu o limite de " + maxAbates + " abates nesta partida." };
      }
      if ((author.sabCharges || 0) < 1) return { ok: false, erro: "Sem Poder de Sabotagem disponível." };

      const cdMs = (Number(st.rules.sabCooldownSec) || 25) * 1000;
      if (author.lastSabAt && (now - author.lastSabAt) < cdMs) {
        const waitS = Math.ceil((cdMs - (now - author.lastSabAt)) / 1000);
        return { ok: false, erro: "Aguarde " + waitS + "s de recarga antes de sabotar novamente." };
      }

      let victim = null;
      let targetCla = action.targetCla;
      if (action.targetId) {
        victim = st.players[action.targetId] || null;
        if (!victim || victim.cla === author.cla || !st.clans[victim.cla]) {
          return { ok: false, erro: "Escolha um rival válido de outra equipe." };
        }
        if (author.lastTargetId && victim.id === author.lastTargetId) {
          return { ok: false, erro: "Você não pode escolher o mesmo colega duas vezes seguidas." };
        }
        if (victim.ghostUntil && now < victim.ghostUntil) {
          return { ok: false, erro: victim.n + " já está no Modo Fantasma." };
        }
        if (victim.immuneUntil && now < victim.immuneUntil) {
          return { ok: false, erro: victim.n + " está em imunidade temporária." };
        }
        if (victim.debuff && now < victim.debuff.until) {
          return { ok: false, erro: victim.n + " já está sob interferência agora." };
        }
        if (!isEligibleTarget(author, victim, now)) {
          return { ok: false, erro: "Alvo não elegível no momento." };
        }
        targetCla = victim.cla;
      } else {
        if (!targetCla || targetCla === author.cla || !st.clans[targetCla]) {
          return { ok: false, erro: "Escolha uma equipe rival válida." };
        }
        const candidates = Object.keys(st.players)
          .map(function (pid) { return st.players[pid]; })
          .filter(function (cand) { return cand.cla === targetCla && isEligibleTarget(author, cand, now); })
          .sort(function (a, b) { return (a.sabReceived || 0) - (b.sabReceived || 0); });
        if (!candidates.length) {
          return { ok: false, erro: "Nenhum rival elegível em " + st.clans[targetCla].nome + " agora. Escolha outro alvo!" };
        }
        victim = candidates[0];
      }

      const tClan = st.clans[targetCla];
      // Verifica escudo da equipe alvo
      if (tClan.shields > 0) {
        tClan.shields--;
        author.sabCharges--;
        author.lastSabAt = now;
        st.abateLog.push({
          id: "AB_" + now + "_" + Math.random().toString(36).slice(2, 6),
          t: now,
          horario: new Date(now).toISOString(),
          autor: author.n,
          autorId: author.id,
          equipeAutor: CLAN_NAMES[author.cla] || author.cla,
          equipeAutorId: author.cla,
          alvo: victim.n,
          alvoId: victim.id,
          equipeAlvo: CLAN_NAMES[targetCla] || targetCla,
          equipeAlvoId: targetCla,
          resultado: "escudo"
        });
        addFeed(st, "shield", "🛡️ ESCUDO ATIVADO! Uma tentativa de sabotagem contra a Equipe " + tClan.nome + " foi neutralizada!", targetCla);
        return { ok: true, blockedByShield: true };
      }

      const modoSeguro = !!st.rules.modoSeguro;
      const durMs = (Number(st.rules.sabDurationSec) || 20) * 1000;
      const immMs = (Number(st.rules.targetImmunitySec) || IMUNIDADE_S) * 1000;
      const ghostMs = (Number(st.rules.fantasmaAutoSec) || FANTASMA_AUTO_S) * 1000;
      const sabKind = modoSeguro ? (action.sabKind === "DRENO" ? "DRENO" : "NEBLINA") : "FANTASMA";

      author.sabCharges--;
      author.lastSabAt = now;
      author.sabUsed = (author.sabUsed || 0) + 1;
      author.lastTargetId = victim.id;
      author.pts += 60;
      author.campPts = (author.campPts || 0) + 60;
      st.clans[author.cla].sabDealt++;
      st.clans[author.cla].score += 60;

      const abateEntry = {
        id: "AB_" + now + "_" + Math.random().toString(36).slice(2, 6),
        t: now,
        horario: new Date(now).toISOString(),
        autor: author.n,
        autorId: author.id,
        equipeAutor: CLAN_NAMES[author.cla] || author.cla,
        equipeAutorId: author.cla,
        alvo: victim.n,
        alvoId: victim.id,
        equipeAlvo: CLAN_NAMES[targetCla] || targetCla,
        equipeAlvoId: targetCla,
        resultado: modoSeguro ? "modo_seguro" : "em_andamento"
      };
      st.abateLog.push(abateEntry);

      victim.sabReceived = (victim.sabReceived || 0) + 1;
      if (modoSeguro) {
        victim.ghostUntil = 0;
        victim.ressurTried = false;
        victim.activeAbateLogId = null;
        victim.debuff = { kind: victim.aee ? "DRENO" : sabKind, until: now + durMs };
        victim.immuneUntil = now + immMs;
      } else {
        victim.debuff = null;
        victim.ghostUntil = now + ghostMs;
        victim.immuneUntil = 0;
        victim.ressurTried = false;
        victim.activeAbateLogId = abateEntry.id;
        const alertTitle = (st.rules && st.rules.textoAlerta) || TEXTO_ALERTA;
        const hideVictim = !!(st.rules && st.rules.ocultarVitimaTelao);
        st.ghostAlert = {
          id: "GA_" + now + "_" + Math.random().toString(36).slice(2, 5),
          t: now,
          expiresAt: now + 10000,
          title: alertTitle,
          victimCla: targetCla,
          clanName: tClan.nome
        };
        if (!hideVictim) st.ghostAlert.victimName = victim.n;
      }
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
      const hideVictimFeed = !!(st.rules && st.rules.ocultarVitimaTelao);
      const feedTarget = hideVictimFeed ? ("Equipe " + tClan.nome) : (victim.n + " (Equipe " + tClan.nome + ")");
      const feedMsg = modoSeguro
        ? ("⚠️ Algo suspeito aconteceu no setor da Equipe " + tClan.nome + "! Investigação aberta.")
        : (((st.rules && st.rules.textoAlerta) || TEXTO_ALERTA) + " — " + feedTarget + "! Investigação aberta.");
      addFeed(st, "hack", feedMsg, targetCla);
      return { ok: true, targetId: victim.id, targetCla: targetCla, mode: modoSeguro ? "SEGURO" : "FANTASMA" };
    }

    if (type === "RESOLVE_RESURRECTION") {
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, false);
      if (!p || st.status !== "ACTIVE") return { ok: false, erro: "Partida inativa." };
      if (getPlayerLifeState(p, now) !== "fantasma") {
        return { ok: false, expired: true, erro: "O tempo de fantasma já terminou — você já voltou!" };
      }
      if (p.ressurTried) {
        return { ok: false, erro: "Você já usou sua tentativa de ressurreição neste abate." };
      }

      p.ressurTried = true;
      p.tot++;
      if (action.questaoId) {
        if (!st.errorStats[action.questaoId]) st.errorStats[action.questaoId] = [0, 0];
        st.errorStats[action.questaoId][0]++;
        if (!action.acertou) st.errorStats[action.questaoId][1]++;
      }

      if (action.acertou) {
        p.ok++;
        p.ghostUntil = 0;
        p.ressurTried = false;
        updateAbateLogResult(st, p, "voltou_cedo");
        const immMs = (Number(st.rules.targetImmunitySec) || IMUNIDADE_S) * 1000;
        p.immuneUntil = now + immMs;
        const bonusPts = Number(st.rules.bonusRessurreicaoPts) || BONUS_RESSURREICAO_PTS;
        const bonusEstab = Number(st.rules.bonusRessurreicaoEstab) || BONUS_RESSURREICAO_ESTAB;
        p.pts += bonusPts;
        p.campPts = (p.campPts || 0) + bonusPts;
        const clan = st.clans[p.cla];
        if (clan) {
          const prevStab = clan.stability || 0;
          clan.score += bonusPts;
          clan.stability = Math.min(100, prevStab + bonusEstab);
          checkClanStabilityMilestone(st, p.cla, prevStab, now);
        }
        awardBadge(st, p, "FENIX");
        addFeed(st, "victory", "✨ RESSURREIÇÃO! " + p.n + " [" + CLAN_NAMES[p.cla] + "] voltou antes do tempo (+" + bonusPts + " pts)!", p.cla);
        st.logs.push([
          new Date(now).toISOString(), st.sala, st.episodio, p.id, p.n, CLAN_NAMES[p.cla],
          p.cls, action.questaoId || "RESSURREICAO", action.descritor || "RESSURREICAO",
          "SIM", bonusPts, action.tempoMs || 0
        ]);
        return { ok: true, resurrected: true, bonusPts: bonusPts, bonusEstab: bonusEstab };
      } else {
        p.cmb = 0;
        st.logs.push([
          new Date(now).toISOString(), st.sala, st.episodio, p.id, p.n, CLAN_NAMES[p.cla],
          p.cls, action.questaoId || "RESSURREICAO", action.descritor || "RESSURREICAO",
          "NAO", 0, action.tempoMs || 0
        ]);
        return { ok: true, resurrected: false, remainingGhostSec: Math.max(1, Math.ceil((p.ghostUntil - now) / 1000)) };
      }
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
        const prevDetStab = st.clans[det.cla].stability || 0;
        st.clans[det.cla].stability = Math.min(100, prevDetStab + 4);
        checkClanStabilityMilestone(st, det.cla, prevDetStab, now);
        awardBadge(st, det, "DETETIVE");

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

        const hideSaboteur = !!(st.rules && st.rules.ocultarSabotadorTelao);
        const authorLabel = hideSaboteur
          ? ("Sabotador da Equipe " + CLAN_NAMES[revObj.authorCla])
          : (revObj.authorName + " [Equipe " + CLAN_NAMES[revObj.authorCla] + "]");
        const feedDesmascarou = hideSaboteur
          ? ("sabotagem da Equipe " + CLAN_NAMES[revObj.authorCla])
          : authorLabel;
        addFeed(st, "binary", "🕵️ DETETIVE! " + det.n + " [" + CLAN_NAMES[det.cla] + "] desmascarou " + feedDesmascarou + " (-80 pts ao autor, +" + detBonus + " pts)!", det.cla);
        return { ok: true, revealed: true, authorLabel: authorLabel, authorHidden: hideSaboteur, bonus: detBonus };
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
      if (!p || st.status !== "ACTIVE") return { ok: false, erro: "Partida inativa." };
      const clan = st.clans[p.cla];
      if (action.kind === "ESCUDO") {
        if (p.eng < 80) return { ok: false, erro: "Energia insuficiente (precisa de 80)." };
        if (clan.shields >= 3) return { ok: false, erro: "Sua equipe já está no máximo de 3 escudos ativos." };
        p.eng -= 80; clan.shields = Math.min(3, clan.shields + 1); p.sup++;
        p.pts += 80; p.campPts = (p.campPts || 0) + 80; clan.score += 80;
        awardBadge(st, p, "GUARDIAO_EQUIPE");
        addFeed(st, "shield", "🛡️ " + p.n + " ergueu Escudo Anti-Sabotagem para a Equipe " + clan.nome + "!", p.cla);
        return { ok: true, kind: "ESCUDO", shields: clan.shields };
      } else if (action.kind === "PISTA") {
        if (p.eng < 70) return { ok: false, erro: "Energia insuficiente (precisa de 70)." };
        p.eng -= 70; clan.pistaBoostUntil = now + 75000; p.sup++;
        p.pts += 75; p.campPts = (p.campPts || 0) + 75; clan.score += 75;
        awardBadge(st, p, "GUARDIAO_EQUIPE");
        addFeed(st, "shield", "💡 " + p.n + " liberou Cápsula de Pista para a Equipe " + clan.nome + "!", p.cla);
        return { ok: true, kind: "PISTA" };
      }
      return { ok: false, erro: "Suporte inválido." };
    }

    if (type === "PAINT_SPLAT") {
      // ESTRITAMENTE RECREATIVO — zero impacto em p.pts, clan.score, campPts ou NotaSugerida!
      let p = st.players[action.alunoId];
      if (!p && action.profile) p = ensurePlayerInState(st, action.alunoId, action.profile, true);
      if (!p || st.status !== "PAINTBALL") return { ok: false };
      const hits = Math.max(1, Math.min(5, Number(action.hits) || 1));
      p.paintHits = (p.paintHits || 0) + hits;
      st.clans[p.cla].paintSplats = (st.clans[p.cla].paintSplats || 0) + hits;
      if (action.eliminated && action.targetName && (now - (p.lastPaintFeedAt || 0) >= 2500)) {
        p.lastPaintFeedAt = now;
        const tgtClaName = action.targetCla && CLAN_NAMES[action.targetCla] ? " [" + CLAN_NAMES[action.targetCla] + "]" : "";
        addFeed(st, "victory", "🎨 " + p.n + " [" + CLAN_NAMES[p.cla] + "] pintou " + String(action.targetName).slice(0, 24) + tgtClaName + " no Paintball!", p.cla);
      }
      return { ok: true };
    }

    if (type === "HOST_CMD") {
      const cmd = action.cmd;
      const prevSeq = Number(st.cmdSeq) || 0;
      if (cmd === "RESET_ROOM") {
        const keepCamp = action.keepCampaign !== false ? st : null;
        const nextSt = createRoomState(st.sala, action.episodio || st.episodio, action.duracaoMin || 35, keepCamp);
        nextSt.chatSessionId = createChatSessionId();
        Object.keys(st).forEach(function (k) { delete st[k]; });
        Object.assign(st, nextSt);
        memberClansDirty = true;
      } else if (cmd === "SELECT_EPISODE") {
        const mDurMin = Math.max(10, Math.round((st.timer.matchDurationSec || 2100) / 60));
        const nextSt = createRoomState(st.sala, action.episodio, mDurMin, st);
        Object.keys(st).forEach(function (k) { delete st[k]; });
        Object.assign(st, nextSt);
        addFeed(st, "sys", "Episódio " + st.episodio + " carregado mantendo equipes, campanha e poderes guardados!", null);
      } else if (cmd === "UPDATE_RULES") {
        if (action.rules && typeof action.rules === "object") {
          if (action.rules.tasksPerSab !== undefined) {
            st.rules.tasksPerSab = Math.max(1, Math.min(6, Number(action.rules.tasksPerSab) || 2));
          }
          if (action.rules.tasksPerStudentGoal !== undefined) {
            st.rules.tasksPerStudentGoal = Math.max(4, Math.min(20, Number(action.rules.tasksPerStudentGoal) || 12));
            recalcGoals(st);
          }
          if (action.rules.sabCooldownSec !== undefined) {
            st.rules.sabCooldownSec = Math.max(10, Math.min(90, Number(action.rules.sabCooldownSec) || 25));
          }
          if (action.rules.maxSabCharges !== undefined) {
            st.rules.maxSabCharges = Math.max(1, Math.min(4, Number(action.rules.maxSabCharges) || 2));
          }
          if (action.rules.detAttempts !== undefined) {
            st.rules.detAttempts = Math.max(1, Math.min(3, Number(action.rules.detAttempts) || 1));
          }
          if (typeof action.rules.textoAlerta === "string" && TEXTOS_ALERTA_OPCOES.indexOf(action.rules.textoAlerta) !== -1) {
            st.rules.textoAlerta = action.rules.textoAlerta;
          }
          if (action.rules.ocultarVitimaTelao !== undefined) {
            st.rules.ocultarVitimaTelao = !!action.rules.ocultarVitimaTelao;
            if (st.rules.ocultarVitimaTelao && st.ghostAlert) delete st.ghostAlert.victimName;
          }
          if (action.rules.ocultarSabotadorTelao !== undefined) {
            st.rules.ocultarSabotadorTelao = !!action.rules.ocultarSabotadorTelao;
            if (st.rules.ocultarSabotadorTelao && Array.isArray(st.feed)) {
              st.feed.forEach(function (item) {
                if (item && item.tipo === "binary" && typeof item.txt === "string") {
                  item.txt = sanitizeDetectiveFeedText(item.txt);
                }
              });
            }
          }
          if (action.rules.travarEquipe !== undefined) {
            st.rules.travarEquipe = !!action.rules.travarEquipe;
          }
          if (action.rules.sabotagemLigada !== undefined) {
            st.rules.sabotagemLigada = !!action.rules.sabotagemLigada;
          }
          if (action.rules.modoSeguro !== undefined) {
            st.rules.modoSeguro = !!action.rules.modoSeguro;
          }
          const presetTag = action.presetName ? (" [Preset: " + String(action.presetName).slice(0, 24) + "]") : "";
          const sabTxt = st.rules.sabotagemLigada === false ? "Sabotagem DESLIGADA (Revisão)" : (st.rules.tasksPerSab + " tasks/poder · CD " + st.rules.sabCooldownSec + "s");
          addFeed(st, "sys", "Regras calibradas ao vivo" + presetTag + ": " + sabTxt + " · meta " + st.rules.tasksPerStudentGoal + " tasks/aluno.", null);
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
        if (action.autoBalance) {
          runAutoBalance(st);
          memberClansDirty = true;
        }
        if (st.status === "PAUSED_BOARD" && st.pausedAt) {
          const pausedMs = Math.max(0, now - st.pausedAt);
          if (pausedMs > 0) shiftTimestampsForPause(st, pausedMs);
        } else if (st.status === "PAINTBALL" || st.status === "VICTORY" || st.status === "DEFEAT" || calcRemaining(st, now) <= 60) {
          const mDur = Math.max(180, st.timer.matchDurationSec || 2100);
          st.timer.durationSec = mDur;
          st.timer.remainingSec = mDur;
          st.climax = false;
          st.station.furyActive = false;
        }
        recalcGoals(st);
        st.status = "ACTIVE";
        st.pausedAt = 0;
        st.projectedQuestionId = null;
        st.timer.startedAt = now;
        addFeed(st, "sys", "🚀 ESTAÇÃO EM CRISE INICIADA! Concluam Tasks para estabilizar sua equipe — cada " + st.rules.tasksPerSab + " Tasks = 1 Poder de Sabotagem!", null);
      } else if (cmd === "ACCELERATE_CLIMAX") {
        if (st.status === "PAUSED_BOARD" && st.pausedAt) {
          const pausedMs = Math.max(0, now - st.pausedAt);
          if (pausedMs > 0) shiftTimestampsForPause(st, pausedMs);
        }
        const cur = calcRemaining(st, now);
        st.timer.remainingSec = Math.min(cur, 180); // Antecipa para 3:00 finais de Clímax!
        st.timer.startedAt = now;
        st.status = "ACTIVE";
        st.pausedAt = 0;
        st.projectedQuestionId = null;
        st.climax = true;
        st.station.furyActive = true;
        addFeed(st, "chaos", "⏩ CLÍMAX ANTECIPADO PELO PROFESSOR (03:00 FINAIS)! Estabilidade 1,5× para fechar a missão!", null);
      } else if (cmd === "START_PAINTBALL") {
        const pDur = Math.max(120, Math.min(180, Number(action.duracaoSeg) || 150)); // 2 a 3 min (padrão 2m30s)
        st.status = "PAINTBALL";
        st.pausedAt = 0;
        st.projectedQuestionId = null;
        st.ghostAlert = null;
        st.timer.durationSec = pDur;
        st.timer.remainingSec = pDur;
        st.timer.startedAt = now;
        CLANS.forEach(function (cid) { st.clans[cid].paintSplats = 0; });
        Object.keys(st.players).forEach(function (pid) { st.players[pid].debuff = null; st.players[pid].ghostUntil = 0; st.players[pid].ressurTried = false; st.players[pid].paintHits = 0; });
        addFeed(st, "victory", "🎨 RODADA BÔNUS RECREATIVA (SEM NOTA): Paintball 3D ativado por " + Math.round(pDur / 60 * 10) / 10 + " min!", null);
      } else if (cmd === "RETURN_TO_LOBBY") {
        const mDurMin = Math.max(10, Math.round((st.timer.matchDurationSec || 2100) / 60));
        const nextSt = createRoomState(st.sala, st.episodio, mDurMin, st);
        Object.keys(nextSt.players || {}).forEach(function (pid) {
          nextSt.players[pid].sabProgress = 0;
          nextSt.players[pid].sabCharges = 0;
        });
        Object.keys(st).forEach(function (k) { delete st[k]; });
        Object.assign(st, nextSt);
        st.pausedAt = 0;
        st.pausedFromStatus = "ACTIVE";
        addFeed(st, "sys", "↩️ Professor retornou a sala ao Lobby (alunos e equipes mantidos; estado da partida zerado).", null);
      } else if (cmd === "TOGGLE_PAUSE") {
        if (st.status === "PAUSED_BOARD") {
          const pausedMs = st.pausedAt ? Math.max(0, now - st.pausedAt) : 0;
          if (pausedMs > 0) shiftTimestampsForPause(st, pausedMs);
          st.status = (st.pausedFromStatus === "PAINTBALL") ? "PAINTBALL" : "ACTIVE";
          st.pausedAt = 0;
          st.projectedQuestionId = null;
          st.timer.startedAt = now;
          addFeed(st, "sys", "▶️ Partida retomada pelo professor!", null);
        } else if (st.status === "ACTIVE" || st.status === "PAINTBALL") {
          st.timer.remainingSec = calcRemaining(st, now);
          st.timer.startedAt = 0;
          st.pausedAt = now;
          st.pausedFromStatus = st.status;
          st.status = "PAUSED_BOARD";
          addFeed(st, "sys", "⏸️ Partida pausada pelo professor.", null);
        }
      } else if (cmd === "PROJECT_QUESTION") {
        st.projectedQuestionId = action.questaoId || null;
        if (st.projectedQuestionId && st.status === "ACTIVE") {
          st.timer.remainingSec = calcRemaining(st, now);
          st.timer.startedAt = 0;
          st.pausedAt = now;
          st.pausedFromStatus = "ACTIVE";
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
        st.pausedAt = 0;
        st.projectedQuestionId = null;
        st.status = "VICTORY";
        addFeed(st, "victory", "Partida encerrada pelo Professor — Pódio, Detetives e Raio-X liberados!", null);
      }
      st.cmdSeq = prevSeq + 1;
      return { ok: true };
    }

    if (type === "HOST_RESTORE_BACKUP") {
      if (!isHostOrigin) return { ok: false, erro: "Ação exclusiva do Telão." };
      const check = validateRoomBackup(action.backup, st.sala);
      if (!check.ok) return check;
      const prevSeq = Number(st.cmdSeq) || 0;
      const nextSeq = Math.max(prevSeq, Number(check.state.cmdSeq) || 0) + 1;
      Object.keys(st).forEach(function (k) { delete st[k]; });
      Object.assign(st, check.state);
      st.cmdSeq = nextSeq;
      st.updatedAt = now;
      memberClansDirty = true;
      if ((st.status === "ACTIVE" || st.status === "PAINTBALL") && st.timer && st.timer.remainingSec > 0 && !st.timer.startedAt) {
        st.timer.startedAt = now;
      }
      housekeep(st, now);
      addFeed(st, "sys", "♻️ Estado da sala restaurado de backup pelo Professor.", null);
      return { ok: true, players: Object.keys(st.players || {}).length, status: st.status };
    }

    return { ok: false, erro: "Ação desconhecida." };
  }

  /* ------------------------------------------------------------------
     Projeção Pública Sanitizada (NUNCA expõe authorId/authorName aberto!)
     ------------------------------------------------------------------ */
  function buildPublicBase(st, now) {
    normalizeState(st);
    housekeep(st, now);
    const effNow = (st.status === "PAUSED_BOARD" && st.pausedAt) ? st.pausedAt : now;
    const playersArr = Object.keys(st.players || {}).map(function (k) { return st.players[k]; });
    const rosterByClan = { VORTICE: [], ECLIPSE: [], FORJA: [], RAIJIN: [] };
    const publicPlayers = {};

    playersArr.forEach(function (p) {
      const hasDebuff = !!(p.debuff && effNow < p.debuff.until);
      const item = {
        id: p.id, n: p.n, cla: p.cla, clanChosen: !!p.clanChosen, cls: p.cls, custom: p.custom, aee: !!p.aee,
        pts: p.pts, campPts: p.campPts || 0, ok: p.ok, tot: p.tot, cmb: p.cmb, maxCmb: Number(p.maxCmb) || 0,
        tasksDone: p.tasksDone || 0, campTasks: p.campTasks || 0,
        eng: p.eng || 0, sup: p.sup || 0,
        sabProgress: p.sabProgress || 0, sabCharges: p.sabCharges || 0,
        sabUsed: p.sabUsed || 0,
        sabCooldownLeft: p.lastSabAt ? Math.max(0, Math.ceil(((st.rules.sabCooldownSec * 1000) - (effNow - p.lastSabAt)) / 1000)) : 0,
        lifeState: getPlayerLifeState(p, effNow),
        ghostUntil: (p.ghostUntil && effNow < p.ghostUntil) ? p.ghostUntil : 0,
        ressurTried: !!p.ressurTried,
        immuneUntil: (p.immuneUntil && effNow < p.immuneUntil) ? p.immuneUntil : 0,
        debuff: hasDebuff ? p.debuff : null,
        detCooldownLeft: p.detCooldownUntil ? Math.max(0, Math.ceil((p.detCooldownUntil - effNow) / 1000)) : 0,
        unmasks: p.unmasks || 0, paintHits: p.paintHits || 0,
        badges: Array.isArray(p.badges) ? p.badges.slice(0, 8) : []
      };
      publicPlayers[p.id] = item;
      if (rosterByClan[p.cla]) rosterByClan[p.cla].push({ id: p.id, n: p.n, cls: p.cls, custom: p.custom });
    });

    const openCasesByClan = {};
    Object.keys(st.privateCases || {}).forEach(function (cid) {
      const c = st.privateCases[cid];
      if (c && effNow < c.expiresAt && c.attemptsLeft > 0) {
        openCasesByClan[cid] = {
          caseId: c.caseId,
          victimId: c.victimId,
          victimName: c.victimName,
          partialClue: c.partialClue,
          attemptsLeft: c.attemptsLeft,
          triedIds: Object.keys(c.triedBy || {}),
          expiresInSec: Math.max(0, Math.ceil((c.expiresAt - effNow) / 1000))
        };
      }
    });

    let pubGhostAlert = null;
    if (st.ghostAlert && effNow < st.ghostAlert.expiresAt) {
      pubGhostAlert = {
        id: st.ghostAlert.id,
        t: st.ghostAlert.t,
        expiresAt: st.ghostAlert.expiresAt,
        title: st.ghostAlert.title,
        victimCla: st.ghostAlert.victimCla,
        clanName: st.ghostAlert.clanName
      };
      if (!(st.rules && st.rules.ocultarVitimaTelao) && st.ghostAlert.victimName) {
        pubGhostAlert.victimName = st.ghostAlert.victimName;
      }
    }

    const activeRejects = {};
    Object.keys(st.reclaimRejects || {}).forEach(function (rk) {
      const rr = st.reclaimRejects[rk];
      if (rr && now < rr.expiresAt) activeRejects[rk] = rr;
    });

    const publicRevealedCases = (st.revealedCases || []).slice(0, 8).map(function (rc) {
      return {
        t: rc.t,
        detName: rc.detName,
        detCla: rc.detCla,
        authorCla: rc.authorCla,
        victimName: rc.victimName
      };
    });

    const hideSaboteurPub = !!(st.rules && st.rules.ocultarSabotadorTelao);
    const publicFeed = (st.feed || []).slice(0, 14).map(function (item) {
      if (!hideSaboteurPub || !item || item.tipo !== "binary" || typeof item.txt !== "string") return item;
      const cleanTxt = sanitizeDetectiveFeedText(item.txt);
      return cleanTxt === item.txt ? item : Object.assign({}, item, { txt: cleanTxt });
    });

    return {
      ok: true,
      now: effNow,
      sala: st.sala,
      episodio: st.episodio,
      status: st.status,
      chatSessionId: st.chatSessionId,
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
      ghostAlert: pubGhostAlert,
      supersededIds: st.supersededIds || {},
      reclaimRejects: activeRejects,
      clans: st.clans,
      rosterByClan: rosterByClan,
      publicPlayers: publicPlayers,
      openCasesByClan: openCasesByClan,
      revealedCases: publicRevealedCases,
      totalPlayers: playersArr.length,
      topPlayers: Object.keys(publicPlayers).map(function (k) { return publicPlayers[k]; }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 8),
      errorStats: st.errorStats,
      feed: publicFeed
    };
  }

  function normalizePublicSnap(pub) {
    if (!pub || typeof pub !== "object") return null;
    const out = Object.assign({}, pub);
    out.rules = Object.assign(defaultRules(), out.rules || {});
    out.ghostAlert = (out.ghostAlert && typeof out.ghostAlert === "object") ? out.ghostAlert : null;
    out.supersededIds = (out.supersededIds && typeof out.supersededIds === "object") ? out.supersededIds : {};
    out.reclaimRejects = (out.reclaimRejects && typeof out.reclaimRejects === "object") ? out.reclaimRejects : {};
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

  async function ensureClientAuth() {
    const apiKey = getEffectiveClientApiKey();
    if (!apiKey) return null;
    const now = Date.now();
    if (clientAuth.idToken && clientAuth.uid && clientAuth.expiresAt > now + 60000) {
      return clientAuth;
    }
    if (clientAuthPromise) return clientAuthPromise;
    clientAuthPromise = (async function () {
      try {
        if (clientAuth.refreshToken) {
          try {
            const r = await fetchWithTimeout("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(apiKey), {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(clientAuth.refreshToken)
            }, 8000);
            if (r.ok) {
              const d = await r.json();
              clientAuth = {
                idToken: d.id_token,
                refreshToken: d.refresh_token,
                uid: d.user_id,
                expiresAt: Date.now() + (Number(d.expires_in) || 3600) * 1000
              };
              try { localStorage.setItem(LS_CLIENT_AUTH_KEY, JSON.stringify(clientAuth)); } catch (e) {}
              return clientAuth;
            }
          } catch (e) {}
        }
        const r2 = await fetchWithTimeout("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(apiKey), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ returnSecureToken: true })
        }, 8000);
        if (!r2.ok) return null;
        const d2 = await r2.json();
        clientAuth = {
          idToken: d2.idToken,
          refreshToken: d2.refreshToken,
          uid: d2.localId,
          expiresAt: Date.now() + (Number(d2.expiresIn) || 3600) * 1000
        };
        try { localStorage.setItem(LS_CLIENT_AUTH_KEY, JSON.stringify(clientAuth)); } catch (e) {}
        return clientAuth;
      } catch (e) {
        return null;
      } finally {
        clientAuthPromise = null;
      }
    })();
    return clientAuthPromise;
  }

  async function syncMemberClansNow(skipWaitReady) {
    if (role !== "host" || !state || !fbCfg.dbUrl || !fbCfg.apiKey) return false;
    if (!skipWaitReady && hostReadyPromise) {
      await hostReadyPromise.catch(function () {});
    }
    if (memberClansInFlight) return false;
    memberClansInFlight = true;
    try {
      const base = trimSlash(fbCfg.dbUrl);
      const map = {};
      Object.keys(state.players || {}).forEach(function (pid) {
        const p = state.players[pid];
        if (p && p.authUid && CLAN_NAMES[p.cla]) {
          map[p.authUid] = { cla: p.cla, n: String(p.n || "Tripulante").slice(0, 26), pid: p.id };
        }
      });
      for (let attempt = 0; attempt < 2; attempt++) {
        const token = await ensureHostIdToken();
        const r = await fetchWithTimeout(base + "/rooms/" + state.sala + "/memberClans.json?auth=" + encodeURIComponent(token), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(map)
        }, 8000);
        if (r.ok) {
          memberClansDirty = false;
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
      memberClansInFlight = false;
    }
  }

  async function claimHostAuthOnly(room, token) {
    const base = trimSlash(fbCfg.dbUrl);
    const pin = String(fbCfg.profPin || "").trim();
    if (pin.length < 6) {
      throw new Error("Defina um PIN do Professor (mínimo 6 caracteres) em Rede / Sheets.");
    }
    const pinHash = await sha256Hex("overpass_pin_v2::" + pin);
    const ra = await fetchWithTimeout(base + "/rooms/" + room + "/hostAuth.json?auth=" + encodeURIComponent(token), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: hostAuth.uid, pinHash: pinHash, updatedAt: Date.now() })
    }, 8000);
    if (!ra.ok) {
      if (ra.status === 401 || ra.status === 403) {
        const err = new Error("Esta sala já tem outro PIN. Use o PIN anterior ou apague /rooms/" + room + "/hostAuth no Firebase Console.");
        err.pinMismatch = true;
        throw err;
      }
      throw new Error("Falha ao reivindicar hostAuth (HTTP " + ra.status + ")");
    }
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
      let token = await ensureHostIdToken();
      const base = trimSlash(fbCfg.dbUrl);
      try {
        await claimHostAuthOnly(room, token);
      } catch (authErr) {
        if (authErr && authErr.pinMismatch) {
          token = await recoverHostAuth(room, token);
        } else {
          throw authErr;
        }
      }

      // Tenta retomar estado persistido na nuvem apenas se o professor ainda não interagiu após abrir/trocar a sala
      const res = await fetchWithTimeout(base + "/rooms/" + room + "/privateState.json?auth=" + encodeURIComponent(token), { cache: "no-store" }, 8000);
      if (res.ok) {
        const saved = await res.json();
        if (saved && saved.version === 2 && saved.sala === room && !hostUserMutated) {
          normalizeState(saved);
          const nowResume = Date.now();
          if ((saved.status === "ACTIVE" || saved.status === "PAINTBALL") && saved.timer && saved.timer.remainingSec > 0 && !saved.timer.startedAt) {
            saved.timer.startedAt = nowResume;
          }
          housekeep(saved, nowResume);
          state = saved;
          resumedFromCloud = true;
          saveLocal(state);
          memberClansDirty = true;
          await syncMemberClansNow(true);
          await publishPublicNow(true);
          notifyListeners();
          return true;
        }
      }
      memberClansDirty = true;
      await syncMemberClansNow(true);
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
        if (memberClansDirty) syncMemberClansNow(true);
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
          if (m && m.type) {
            const verifiedUid = (typeof m.authUid === "string" && m.authUid.length >= 6) ? m.authUid.slice(0, 64) : "";
            batch.push({ aid: aid, mid: mid, ts: m.ts || 0, authUid: verifiedUid, action: m.payload || m });
          }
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
          if (!isHostOnlyAction(act.type)) {
            try {
              applyActionOnState(state, act, false, item.authUid);
              if (act.type !== "HEARTBEAT" && act.type !== "LINK_CHAT_UID") mutated = true;
            } catch (actErr) {
              console.warn("[Overpass Host action]", act.type, actErr);
            }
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
      if (memberClansDirty) syncMemberClansNow(true);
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
    hostAuditedClans = {};
    memberClansDirty = true;
    stopTeamChatSync();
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
          let res;
          if (isHostOnlyAction(ev.data.action.type)) {
            res = { ok: false, erro: "Ação exclusiva do Telão." };
          } else {
            res = applyActionOnState(state, ev.data.action, false);
            if (ev.data.action.type !== "HEARTBEAT") scheduleHostBroadcast(false);
          }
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
      const changed = housekeep(state, now);
      if (changed || state.status !== prevStatus || !!state.climax !== prevClimax) {
        scheduleHostBroadcast(true);
      }
    }, 1000);

    if (fbCfg.dbUrl && fbCfg.apiKey) {
      if (String(fbCfg.profPin || "").trim().length < 6) {
        hostSyncStatus = "error";
        hostSyncErr = "Defina um PIN do Professor (mínimo 6 caracteres) em Rede / Sheets.";
      } else {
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
      pub.rules.detAttempts,
      pub.rules.textoAlerta,
      pub.rules.ocultarVitimaTelao ? 1 : 0,
      pub.rules.ocultarSabotadorTelao ? 1 : 0,
      pub.rules.travarEquipe ? 1 : 0,
      pub.rules.sabotagemLigada !== false ? 1 : 0,
      pub.rules.modoSeguro ? 1 : 0
    ].join(":") : "";
    return [
      pub.cmdSeq || 0,
      pub.updatedAt || 0,
      pub.status,
      pub.chatSessionId || "",
      pub.episodio,
      pub.totalPlayers || 0,
      !!pub.climax,
      chaosEnd,
      rulesSig,
      pub.projectedQuestionId || "",
      f0
    ].join("|");
  }

  function setClientConnState(next) {
    if (next === clientConnState) return;
    clientConnState = next;
    if (role === "client") notifyListeners();
  }

  function noteClientNetOk() {
    clientConsecFail = 0;
    setClientConnState("online");
  }

  function noteClientNetFail() {
    clientConsecFail++;
    const navOff = (typeof navigator !== "undefined" && navigator.onLine === false);
    setClientConnState((navOff || clientConsecFail >= 2) ? "offline" : "reconnecting");
  }

  function bindClientOnlineEvents() {
    if (clientNetEventsBound || typeof window === "undefined" || !window.addEventListener) return;
    clientNetEventsBound = true;
    window.addEventListener("offline", function () {
      if (role === "client" && fbCfg.dbUrl) setClientConnState("offline");
    });
    window.addEventListener("online", function () {
      if (role === "client" && fbCfg.dbUrl) {
        clientConsecFail = 0;
        setClientConnState("reconnecting");
      }
    });
  }

  function startClientRemoteSync() {
    clientSyncGen++;
    const myGen = clientSyncGen;
    if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
    if (clientPollTimer) { clearInterval(clientPollTimer); clientPollTimer = null; }
    if (sseReconnectTimer) { clearTimeout(sseReconnectTimer); sseReconnectTimer = null; }
    clientPullNowFn = null;
    lastRemoteSig = "";
    if (!fbCfg.dbUrl) return;
    bindClientOnlineEvents();
    clientConsecFail = 0;
    clientConnState = (typeof navigator !== "undefined" && navigator.onLine === false) ? "offline" : "reconnecting";

    const roomNow = currentRoom;
    const url = trimSlash(fbCfg.dbUrl) + "/rooms/" + roomNow + "/public.json";
    const applyRemote = function (pub) {
      if (myGen !== clientSyncGen || !myId) return;
      if (!pub || !pub.sala) return;
      const sig = makeRemoteSig(pub);
      if (sig === lastRemoteSig) return;
      lastRemoteSig = sig;
      remotePublicSnap = pub;
      notifyListeners();
    };

    const pullOnce = function () {
      if (myGen !== clientSyncGen || !myId) return;
      fetchWithTimeout(url, { cache: "no-store" }, 7000)
        .then(function (r) {
          if (myGen !== clientSyncGen || !myId) return null;
          if (r && r.ok) {
            noteClientNetOk();
            return r.json();
          }
          noteClientNetFail();
          return null;
        })
        .then(applyRemote)
        .catch(function () {
          if (myGen !== clientSyncGen || !myId) return;
          noteClientNetFail();
        });
    };
    clientPullNowFn = pullOnce;

    function connectSse() {
      if (myGen !== clientSyncGen || !myId || role !== "client" || !fbCfg.dbUrl || currentRoom !== roomNow) return;
      if (typeof EventSource === "undefined") return;
      if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
      try {
        clientSse = new EventSource(url);
        clientSse.addEventListener("open", function () {
          if (myGen !== clientSyncGen || !myId) return;
          noteClientNetOk();
        });
        clientSse.addEventListener("put", function (ev) {
          if (myGen !== clientSyncGen || !myId) return;
          noteClientNetOk();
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
          if (myGen !== clientSyncGen || !myId) return;
          const navOff = (typeof navigator !== "undefined" && navigator.onLine === false);
          setClientConnState(navOff ? "offline" : "reconnecting");
          if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
          if (!sseReconnectTimer && role === "client" && fbCfg.dbUrl && currentRoom === roomNow && myGen === clientSyncGen) {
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

  function stopClientSync() {
    clientSyncGen++;
    stopTeamChatSync();
    if (clientSse) { try { clientSse.close(); } catch (e) {} clientSse = null; }
    if (clientPollTimer) { clearInterval(clientPollTimer); clientPollTimer = null; }
    if (sseReconnectTimer) { clearTimeout(sseReconnectTimer); sseReconnectTimer = null; }
    if (role === "client" && bc) { try { bc.onmessage = null; } catch (e) {} }
    clientPullNowFn = null;
    remotePublicSnap = null;
    lastRemoteSig = "";
    myId = null;
    clientConsecFail = 0;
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
          if (chatCtx.listeners.length) pullTeamChatOnce();
        } else if (ev.data.kind === "TEAM_CHAT") {
          if (chatCtx.listeners.length && ev.data.cla === chatCtx.cla) {
            pullTeamChatOnce();
          }
        }
      };
    }

    if (fbCfg.dbUrl && alunoId) {
      ensureClientClaim(currentRoom, alunoId);
      if (getEffectiveClientApiKey()) ensureClientAuth();
      startClientRemoteSync();
    }
    notifyListeners();
  }

  function dispatch(action, cb) {
    action.sala = currentRoom;

    // 1. Se sou Host: executo direto com autoridade total
    if (role === "host") {
      if (!state || state.sala !== currentRoom) state = loadLocal(currentRoom);
      const res = applyActionOnState(state, action, true);
      const critical = isHostOnlyAction(action.type);
      if (critical) hostUserMutated = true;
      scheduleHostBroadcast(critical);
      const snap = decorateForViewer(buildPublicBase(state, Date.now()), myId);
      if (cb) cb(res, snap);
      return;
    }

    if (isHostOnlyAction(action.type)) {
      if (cb) cb({ ok: false, erro: "Ação exclusiva do Telão." });
      return;
    }

    // 2. Se sou Cliente com Firebase configurado: aguardo claim write-once e gravo em /inbox/$alunoId/$msgId
    if (fbCfg.dbUrl && myId) {
      Promise.all([
        ensureClientClaim(currentRoom, myId),
        getEffectiveClientApiKey() ? ensureClientAuth().catch(function () { return null; }) : Promise.resolve(null)
      ]).then(function (pair) {
        const authInfo = pair[1];
        const msgId = "M_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
        const body = {
          ck: clientSecret,
          type: String(action.type || "ACT").slice(0, 32),
          ts: Date.now(),
          payload: action
        };
        let authQuery = "";
        if (authInfo && authInfo.idToken && authInfo.uid) {
          body.authUid = authInfo.uid;
          authQuery = "?auth=" + encodeURIComponent(authInfo.idToken);
        }
        return fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + currentRoom + "/inbox/" + encodeURIComponent(myId) + "/" + msgId + ".json" + authQuery, {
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
        if (r && r.ok) {
          noteClientNetOk();
          if (clientPullNowFn && action.type !== "HEARTBEAT" && action.type !== "LINK_CHAT_UID") {
            setTimeout(clientPullNowFn, 900);
          }
        } else {
          noteClientNetFail();
        }
        if (cb) cb({ ok: !!(r && r.ok), status: r ? r.status : 0, erro: (r && r.ok) ? null : ("Erro HTTP " + (r ? r.status : 0)) });
      }).catch(function () {
        noteClientNetFail();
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
    if (action.type !== "HEARTBEAT") notifyListeners();
    if (cb) cb(resLocal, snapLocal);
  }

  /* ------------------------------------------------------------------
     Ponte Google Sheets (Code.gs) & Diagnóstico de Rede Escolar (Condição 4)
     ------------------------------------------------------------------ */
  async function syncSheetsReport(room) {
    if (!fbCfg.sheetsUrl) return { ok: false, erro: "URL do Google Sheets (Code.gs) não configurada." };
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (role === "host" && state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    const descRep = role === "host" ? buildDescriptorReport(targetRoom) : null;
    // Snapshot operacional leve e sanitizado para Estado_Sala (sem abateLog, privateCases ou logs extensos)
    const cleanSnapshot = {
      version: st.version,
      sala: st.sala,
      episodio: st.episodio,
      status: st.status,
      chatSessionId: st.chatSessionId,
      climax: !!st.climax,
      updatedAt: st.updatedAt || Date.now(),
      timer: st.timer,
      station: st.station,
      clans: st.clans,
      errorStats: st.errorStats,
      totalPlayers: Object.keys(st.players || {}).length
    };
    const payload = {
      action: "SYNC_CRISIS_REPORT",
      sala: st.sala,
      episodio: st.episodio,
      snapshot: cleanSnapshot,
      logs: (st.logs || []).slice(-300),
      abateLog: role === "host" ? (st.abateLog || []).slice(-600) : [],
      descriptorReport: descRep ? descRep.descriptors : [],
      players: Object.keys(st.players || {}).map(function (pid) {
        const p = st.players[pid];
        return {
          id: p.id, n: p.n, cla: p.cla, cls: p.cls,
          pts: p.pts || 0, campPts: p.campPts || 0,
          ok: p.ok || 0, tot: p.tot || 0, tasksDone: p.tasksDone || 0,
          sup: p.sup || 0, badges: Array.isArray(p.badges) ? p.badges.slice() : []
        };
      })
    };
    const r = await fetch(fbCfg.sheetsUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) return { ok: false, status: r.status, erro: "HTTP " + r.status };
    let data = null;
    try {
      if (typeof r.json === "function") data = await r.json();
    } catch (e) {}
    if (data && typeof data === "object" && data.ok === false) {
      return { ok: false, status: r.status, erro: data.erro || "Falha ao gravar na planilha." };
    }
    return Object.assign({ ok: true, status: r.status }, (data && typeof data === "object") ? data : {});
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
        const diagPin = String(cfg.profPin || "").trim();
        if (diagPin.length < 6) {
          steps.push({ name: "3. Gravação Protegida do Estado", ok: false, ms: 0, detail: "Defina um PIN do Professor (mínimo 6 caracteres)." });
        } else {
          const pinHash = await sha256Hex("overpass_pin_v2::" + diagPin);
          const ra = await fetch(base + "/rooms/DIAG_TEST/hostAuth.json?auth=" + encodeURIComponent(tok), {
            method: "PUT", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ uid: hostAuth.uid, pinHash: pinHash, updatedAt: Date.now() })
          });
          if (ra.status === 401 || ra.status === 403) {
            steps.push({ name: "3. Gravação Protegida do Estado", ok: false, ms: Math.round(performance.now() - t3), detail: "Esta sala já tem outro PIN. Use o PIN anterior ou apague /rooms/DIAG_TEST/hostAuth no Firebase Console." });
          } else {
            const rp = await fetch(base + "/rooms/DIAG_TEST/privateState.json?auth=" + encodeURIComponent(tok), {
              method: "PUT", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ probe: Date.now() })
            });
            const ms3 = Math.round(performance.now() - t3);
            steps.push({ name: "3. Gravação Protegida do Estado", ok: ra.ok && rp.ok, ms: ms3, detail: (ra.ok && rp.ok) ? "Regras de segurança OK (" + ms3 + " ms)" : "Permissão negada (" + rp.status + ")" });
          }
        }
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

  function buildAbateLogCsv(room) {
    if (role !== "host") return null;
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    const rows = [[
      "Horario", "Autor", "EquipeAutor", "Alvo", "EquipeAlvo", "Resultado"
    ]];
    (st.abateLog || []).forEach(function (e) {
      if (!e) return;
      rows.push([
        e.horario || (e.t ? new Date(e.t).toISOString() : ""),
        e.autor || "",
        e.equipeAutor || "",
        e.alvo || "",
        e.equipeAlvo || "",
        e.resultado || ""
      ]);
    });
    return rows.map(function (r) {
      return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
  }

  function exportAbateLogCsv(room) {
    if (role !== "host") return { ok: false, erro: "Log de abates disponível apenas no Telão." };
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    const csvTxt = buildAbateLogCsv(targetRoom);
    const filename = "Log_Abates_" + st.sala + "_Ep" + st.episodio + ".csv";
    if (typeof document !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
      const blob = new Blob(["\uFEFF" + csvTxt], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return { ok: true, filename: filename, csv: csvTxt, count: (st.abateLog || []).length };
  }

  function buildPostMatchSummary(room) {
    if (role !== "host") return null;
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    if (!st) return null;
    const abateLog = Array.isArray(st.abateLog) ? st.abateLog : [];
    const playersArr = Object.keys(st.players || {}).map(function (pid) { return st.players[pid]; }).filter(Boolean);

    const teamMap = {};
    CLANS.forEach(function (cid) {
      const c = (st.clans && st.clans[cid]) || {};
      teamMap[cid] = {
        id: cid,
        nome: CLAN_NAMES[cid],
        stability: Math.min(100, Math.round(Number(c.stability) || 0)),
        score: Number(c.score) || 0,
        tarefas: Number(c.tasksDone) || 0,
        tasksGoal: Number(c.tasksGoal) || 0,
        acertos: 0,
        tentativas: 0,
        acertoPct: 0,
        abatesDados: 0,
        abatesSofridos: 0,
        escudosBloqueados: 0,
        ressurreicoesCedo: 0,
        ressurreicoesAuto: 0,
        unmasks: Number(c.unmasks) || 0
      };
    });

    playersArr.forEach(function (p) {
      const tm = teamMap[p.cla];
      if (!tm) return;
      tm.acertos += Number(p.ok) || 0;
      tm.tentativas += Number(p.tot) || 0;
    });

    let totalAbates = 0;
    let totalCedo = 0;
    let totalAuto = 0;
    let totalEscudos = 0;
    abateLog.forEach(function (e) {
      if (!e) return;
      if (e.resultado === "escudo") {
        totalEscudos++;
        if (teamMap[e.equipeAlvoId]) teamMap[e.equipeAlvoId].escudosBloqueados++;
        return;
      }
      totalAbates++;
      if (teamMap[e.equipeAutorId]) teamMap[e.equipeAutorId].abatesDados++;
      if (teamMap[e.equipeAlvoId]) {
        teamMap[e.equipeAlvoId].abatesSofridos++;
        if (e.resultado === "voltou_cedo") {
          teamMap[e.equipeAlvoId].ressurreicoesCedo++;
          totalCedo++;
        } else if (e.resultado === "voltou_25s") {
          teamMap[e.equipeAlvoId].ressurreicoesAuto++;
          totalAuto++;
        }
      }
    });

    let totalTasks = 0;
    let totalAcertos = 0;
    let totalTent = 0;
    const teams = CLANS.map(function (cid) {
      const tm = teamMap[cid];
      tm.acertoPct = tm.tentativas > 0 ? Math.round((tm.acertos / tm.tentativas) * 100) : 0;
      totalTasks += tm.tarefas;
      totalAcertos += tm.acertos;
      totalTent += tm.tentativas;
      return tm;
    }).sort(function (a, b) {
      return (b.stability - a.stability) || (b.score - a.score);
    });

    // MVPs sem qualquer referência a sabotagens ou nomes de sabotadores
    const mvps = playersArr
      .slice()
      .sort(function (a, b) { return (b.pts - a.pts) || ((b.tasksDone || 0) - (a.tasksDone || 0)); })
      .slice(0, 5)
      .map(function (p) {
        const tot = Number(p.tot) || 0;
        const ok = Number(p.ok) || 0;
        return {
          n: p.n,
          cla: p.cla,
          cls: p.cls || "STRIKER",
          custom: p.custom || null,
          clanNome: CLAN_NAMES[p.cla] || p.cla,
          pts: Number(p.pts) || 0,
          tasksDone: Number(p.tasksDone) || 0,
          acertoPct: tot > 0 ? Math.round((ok / tot) * 100) : 0,
          unmasks: Number(p.unmasks) || 0
        };
      });

    return {
      sala: st.sala,
      episodio: st.episodio,
      status: st.status,
      teams: teams,
      mvps: mvps,
      totais: {
        tarefas: totalTasks,
        acertos: totalAcertos,
        tentativas: totalTent,
        acertoPct: totalTent > 0 ? Math.round((totalAcertos / totalTent) * 100) : 0,
        abates: totalAbates,
        ressurreicoesCedo: totalCedo,
        ressurreicoesAuto: totalAuto,
        escudos: totalEscudos
      }
    };
  }

  /* ------------------------------------------------------------------
     Fase 2D — Relatório Consolidado por Descritor SAEB/SAVEAL (Host-Only)
     ------------------------------------------------------------------ */
  function buildDescriptorReport(room) {
    if (role !== "host") return null;
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    if (!st) return null;

    const qById = {};
    const bById = {};
    if (typeof OVERPASS_BANK !== "undefined") {
      (OVERPASS_BANK.questoes || []).forEach(function (q) { if (q && q.id) qById[q.id] = q; });
      (OVERPASS_BANK.travasBinarias || []).forEach(function (b) { if (b && b.id) bById[b.id] = b; });
    }

    // Agrega tempos médios reais a partir de st.logs (quando disponíveis)
    const timeAgg = {}; // descritor -> { sumMs, count }
    (st.logs || []).forEach(function (row) {
      if (!Array.isArray(row) || row.length < 12) return;
      const qid = String(row[7] || "");
      const qMeta = qById[qid];
      const desc = (qMeta && qMeta.descritor) || (bById[qid] ? "TRAVA_BINARIA" : "") || String(row[8] || "").trim();
      const tMs = Number(row[11]) || 0;
      if (!desc || tMs <= 0) return;
      if (!timeAgg[desc]) timeAgg[desc] = { sumMs: 0, count: 0 };
      timeAgg[desc].sumMs += tMs;
      timeAgg[desc].count++;
    });

    const descMap = {};
    const errStats = st.errorStats || {};
    Object.keys(errStats).forEach(function (qid) {
      const pair = errStats[qid];
      if (!Array.isArray(pair)) return;
      const tot = Number(pair[0]) || 0;
      const err = Number(pair[1]) || 0;
      if (tot <= 0) return;
      const ok = Math.max(0, tot - err);
      const qMeta = qById[qid];
      const bMeta = bById[qid];
      const desc = (qMeta && qMeta.descritor) || (bMeta ? "TRAVA_BINARIA" : "OUTRO");
      const topico = (qMeta && qMeta.topico) || (bMeta && bMeta.titulo) || qid;
      const ep = (qMeta && Number(qMeta.episodio)) || (bMeta && Number(bMeta.episodio)) || Number(st.episodio) || 1;

      if (!descMap[desc]) {
        descMap[desc] = {
          descritor: desc,
          topicosSet: {},
          episodiosSet: {},
          questoes: [],
          tentativas: 0,
          acertos: 0,
          erros: 0
        };
      }
      const bucket = descMap[desc];
      if (topico) bucket.topicosSet[topico] = true;
      bucket.episodiosSet[ep] = true;
      bucket.tentativas += tot;
      bucket.acertos += ok;
      bucket.erros += err;
      bucket.questoes.push({
        id: qid,
        topico: topico,
        episodio: ep,
        isBinary: !!bMeta,
        tentativas: tot,
        erros: err,
        acertoPct: Math.round((ok / tot) * 100)
      });
    });

    let totalTent = 0;
    let totalOk = 0;
    let totalErr = 0;
    const descriptors = Object.keys(descMap).map(function (dk) {
      const d = descMap[dk];
      const pct = d.tentativas > 0 ? Math.round((d.acertos / d.tentativas) * 100) : 0;
      const nivel = pct < 50 ? "Crítico" : (pct < 75 ? "Atenção" : "Consolidado");
      const ta = timeAgg[dk];
      const tempoMedioMs = (ta && ta.count > 0) ? Math.round(ta.sumMs / ta.count) : null;
      const qCrit = d.questoes.slice().sort(function (a, b) {
        return (b.erros - a.erros) || (a.acertoPct - b.acertoPct);
      }).slice(0, 3);

      totalTent += d.tentativas;
      totalOk += d.acertos;
      totalErr += d.erros;

      return {
        descritor: dk,
        topicos: Object.keys(d.topicosSet),
        episodios: Object.keys(d.episodiosSet).map(Number).sort(function (a, b) { return a - b; }),
        questoesTestadas: d.questoes.length,
        tentativas: d.tentativas,
        acertos: d.acertos,
        erros: d.erros,
        acertoPct: pct,
        tempoMedioMs: tempoMedioMs,
        nivel: nivel,
        questoesCriticas: qCrit
      };
    }).sort(function (a, b) {
      return (a.acertoPct - b.acertoPct) || (b.erros - a.erros) || String(a.descritor).localeCompare(String(b.descritor));
    });

    return {
      sala: st.sala,
      episodio: st.episodio,
      status: st.status,
      descriptors: descriptors,
      totais: {
        descritoresAvaliados: descriptors.length,
        criticos: descriptors.filter(function (x) { return x.nivel === "Crítico"; }).length,
        atencao: descriptors.filter(function (x) { return x.nivel === "Atenção"; }).length,
        consolidados: descriptors.filter(function (x) { return x.nivel === "Consolidado"; }).length,
        tentativas: totalTent,
        acertos: totalOk,
        erros: totalErr,
        acertoPct: totalTent > 0 ? Math.round((totalOk / totalTent) * 100) : 0
      }
    };
  }

  function buildDescriptorReportCsv(room) {
    if (role !== "host") return null;
    const rep = buildDescriptorReport(room);
    if (!rep) return null;
    const rows = [[
      "Sala", "Episodio", "Descritor", "Topicos", "QuestoesTestadas",
      "Tentativas", "Acertos", "Erros", "AcertoPct", "TempoMedioSeg",
      "Nivel", "QuestoesCriticas"
    ]];
    (rep.descriptors || []).forEach(function (d) {
      const critStr = (d.questoesCriticas || [])
        .filter(function (q) { return q.erros > 0; })
        .map(function (q) { return q.id + " (" + q.erros + "/" + q.tentativas + " err)"; })
        .join("; ");
      rows.push([
        rep.sala,
        rep.episodio,
        d.descritor,
        (d.topicos || []).join(" / "),
        d.questoesTestadas,
        d.tentativas,
        d.acertos,
        d.erros,
        d.acertoPct + "%",
        d.tempoMedioMs != null ? (Math.round(d.tempoMedioMs / 100) / 10) : "",
        d.nivel,
        critStr
      ]);
    });
    return rows.map(function (r) {
      return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
  }

  function exportDescriptorReportCsv(room) {
    if (role !== "host") return { ok: false, erro: "Relatório por descritor disponível apenas no Telão." };
    const targetRoom = cleanRoom(room || currentRoom);
    const rep = buildDescriptorReport(targetRoom);
    if (!rep) return { ok: false, erro: "Estado indisponível." };
    const csvTxt = buildDescriptorReportCsv(targetRoom);
    const filename = "Relatorio_Descritores_" + rep.sala + "_Ep" + rep.episodio + ".csv";
    if (typeof document !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
      const blob = new Blob(["\uFEFF" + csvTxt], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return { ok: true, filename: filename, csv: csvTxt, count: (rep.descriptors || []).length };
  }

  const BACKUP_STATE_KEYS = [
    "version", "sala", "episodio", "status", "chatSessionId", "pausedAt", "pausedFromStatus", "climax", "cmdSeq", "projectedQuestionId",
    "updatedAt", "rules", "timer", "station", "chaos", "ghostAlert", "supersededIds",
    "reclaimRejects", "clans", "players", "privateCases", "revealedCases", "errorStats",
    "logs", "abateLog", "chatAudit", "feed"
  ];
  const VALID_ROOM_STATUSES = ["LOBBY", "ACTIVE", "PAINTBALL", "PAUSED_BOARD", "VICTORY", "DEFEAT"];

  function pickBackupState(src) {
    const picked = {};
    BACKUP_STATE_KEYS.forEach(function (k) {
      if (src[k] !== undefined) picked[k] = src[k];
    });
    const cloned = JSON.parse(JSON.stringify(picked));
    if (cloned.players && typeof cloned.players === "object") {
      Object.keys(cloned.players).forEach(function (pid) {
        if (cloned.players[pid] && typeof cloned.players[pid] === "object") {
          delete cloned.players[pid].authUid;
        }
      });
    }
    return cloned;
  }

  function buildRoomBackup(room) {
    if (role !== "host") return null;
    const targetRoom = cleanRoom(room || currentRoom);
    const src = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    if (!src) return null;
    const now = Date.now();
    const cleanSt = pickBackupState(src);
    normalizeState(cleanSt);
    if (cleanSt.players && typeof cleanSt.players === "object") {
      Object.keys(cleanSt.players).forEach(function (pid) {
        if (cleanSt.players[pid]) delete cleanSt.players[pid].authUid;
      });
    }
    if (cleanSt.status === "ACTIVE" || cleanSt.status === "PAINTBALL") {
      cleanSt.timer = Object.assign({}, cleanSt.timer, {
        remainingSec: calcRemaining(src, now),
        startedAt: now
      });
    }
    return {
      format: "overpass_room_backup",
      backupVersion: 1,
      exportedAt: now,
      sala: cleanSt.sala,
      state: cleanSt
    };
  }

  function validateRoomBackup(raw, expectedRoom) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, erro: "Arquivo inválido: formato JSON não reconhecido." };
    }
    let srcState = raw;
    if (raw.format !== undefined || raw.backupVersion !== undefined || raw.state !== undefined) {
      if (raw.format && raw.format !== "overpass_room_backup") {
        return { ok: false, erro: "Arquivo inválido: formato incompatível (" + String(raw.format) + ")." };
      }
      if (Number(raw.backupVersion) !== 1) {
        return { ok: false, erro: "Versão de backup incompatível (esperado backupVersion = 1)." };
      }
      srcState = raw.state;
    }
    if (!srcState || typeof srcState !== "object" || Array.isArray(srcState)) {
      return { ok: false, erro: "Backup inválido: objeto de estado da sala ausente." };
    }
    if (Number(srcState.version) !== 2) {
      return { ok: false, erro: "Versão de estado incompatível (esperado version = 2)." };
    }
    const targetRoom = cleanRoom(expectedRoom || currentRoom);
    if (!srcState.sala || cleanRoom(srcState.sala) !== targetRoom) {
      return {
        ok: false,
        erro: "Backup pertence à sala " + cleanRoom(srcState.sala || "?") + " (sala atual: " + targetRoom + ")."
      };
    }
    if (VALID_ROOM_STATUSES.indexOf(srcState.status) === -1) {
      return { ok: false, erro: "Backup inválido: status da partida desconhecido." };
    }
    if (!srcState.clans || typeof srcState.clans !== "object" || !srcState.players || typeof srcState.players !== "object" ||
        !srcState.timer || typeof srcState.timer !== "object" || !srcState.rules || typeof srcState.rules !== "object") {
      return { ok: false, erro: "Backup incompleto: faltam clans, players, timer ou rules." };
    }
    const cleanSt = pickBackupState(srcState);
    normalizeState(cleanSt);
    return { ok: true, state: cleanSt };
  }

  function exportRoomBackup(room) {
    if (role !== "host") return { ok: false, erro: "Backup disponível apenas no Telão." };
    const payload = buildRoomBackup(room);
    if (!payload) return { ok: false, erro: "Estado da sala indisponível para backup." };
    const d = new Date(payload.exportedAt);
    const pad2 = function (n) { return String(n).padStart(2, "0"); };
    const stamp = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "_" + pad2(d.getHours()) + "-" + pad2(d.getMinutes());
    const filename = "backup_" + payload.sala + "_" + stamp + ".json";
    if (typeof document !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return { ok: true, filename: filename, payload: payload };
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

  async function findPlayerByName(room, nome, excludeId) {
    const clean = cleanRoom(room);
    const wanted = normalizeNameKey(nome);
    if (!wanted) return null;
    let pub = null;
    if (fbCfg.dbUrl) {
      try {
        const r = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + clean + "/public.json", { cache: "no-store" }, 5000);
        if (r.ok) pub = await r.json();
      } catch (e) {}
    }
    if (!pub) {
      const stSrc = (role === "host" && state && state.sala === clean) ? state : loadLocal(clean);
      if (stSrc) pub = buildPublicBase(stSrc, Date.now());
    }
    if (!pub || !pub.publicPlayers) return null;
    let found = null;
    Object.keys(pub.publicPlayers).some(function (pid) {
      const p = pub.publicPlayers[pid];
      if (!p || p.id === excludeId) return false;
      if (normalizeNameKey(p.n) === wanted) {
        found = {
          id: p.id,
          n: p.n,
          cla: p.cla,
          pts: p.pts || 0
        };
        return true;
      }
      return false;
    });
    return found;
  }

  function getHostOnlineStats() {
    if (role !== "host" || !state || !state.players) return { online: 0, total: 0 };
    const now = Date.now();
    const ids = Object.keys(state.players);
    let online = 0;
    ids.forEach(function (pid) {
      const p = state.players[pid];
      if (p && p.lastSeenAt && (now - p.lastSeenAt) <= ONLINE_WINDOW_S * 1000) online++;
    });
    return { online: online, total: ids.length };
  }

  function getHostOfflinePlayers() {
    if (role !== "host" || !state || !state.players) return [];
    const now = Date.now();
    const out = [];
    Object.keys(state.players).forEach(function (pid) {
      const p = state.players[pid];
      if (!p) return;
      const elapsedMs = p.lastSeenAt ? (now - p.lastSeenAt) : Infinity;
      if (!p.lastSeenAt || elapsedMs > ONLINE_WINDOW_S * 1000) {
        out.push({
          id: p.id,
          n: p.n,
          cla: p.cla,
          offlineSec: p.lastSeenAt ? Math.floor(elapsedMs / 1000) : null,
          reclaimUnlocked: !!p.reclaimUnlocked
        });
      }
    });
    out.sort(function (a, b) { return String(a.n || "").localeCompare(String(b.n || "")); });
    return out;
  }

  /* ------------------------------------------------------------------
     Chat Privado por Equipe (Isolamento Firebase + Supervisão Docente Auditada)
     ------------------------------------------------------------------ */
  function loadLocalRoomChats(room) {
    const clean = cleanRoom(room || currentRoom);
    try {
      const raw = localStorage.getItem(LS_CHAT_PREFIX + clean);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {}
    return {};
  }

  function saveLocalRoomChats(room, data) {
    const clean = cleanRoom(room || currentRoom);
    try {
      localStorage.setItem(LS_CHAT_PREFIX + clean, JSON.stringify(data || {}));
    } catch (e) {}
  }

  function normalizeChatList(rawObjOrArr) {
    const list = [];
    if (Array.isArray(rawObjOrArr)) {
      rawObjOrArr.forEach(function (m) { if (m && typeof m === "object") list.push(m); });
    } else if (rawObjOrArr && typeof rawObjOrArr === "object") {
      Object.keys(rawObjOrArr).forEach(function (mid) {
        const m = rawObjOrArr[mid];
        if (m && typeof m === "object") list.push(Object.assign({ id: mid }, m));
      });
    }
    return list
      .filter(function (m) { return typeof m.txt === "string" && m.txt.trim().length > 0; })
      .map(function (m) {
        return {
          id: String(m.id || ("C_" + (m.ts || 0))),
          uid: String(m.uid || ""),
          pid: String(m.pid || ""),
          n: String(m.n || "Tripulante").slice(0, 28),
          txt: String(m.txt || "").slice(0, CHAT_MAX_LEN),
          ts: Number(m.ts) || 0
        };
      })
      .sort(function (a, b) { return (a.ts - b.ts) || a.id.localeCompare(b.id); })
      .slice(-CHAT_HISTORY_LIMIT);
  }

  function getCurrentClientSnap() {
    if (role === "host" && state) return decorateForViewer(buildPublicBase(state, Date.now()), null);
    const baseSnap = (fbCfg.dbUrl && remotePublicSnap && remotePublicSnap.sala === currentRoom)
      ? normalizePublicSnap(remotePublicSnap)
      : buildPublicBase(loadLocal(currentRoom), Date.now());
    return decorateForViewer(baseSnap, myId);
  }

  function isChatAvailable() {
    if (!fbCfg.dbUrl) return { ok: true, mode: "local", reason: "" };
    if (!getEffectiveClientApiKey()) {
      return {
        ok: false,
        mode: "firebase",
        reason: "Chat da equipe indisponível neste link (peça ao professor o link da sala com chat)."
      };
    }
    return { ok: true, mode: "firebase", reason: "" };
  }

  function canSendTeamChat(snap) {
    const s = snap || getCurrentClientSnap();
    const avail = isChatAvailable();
    if (!avail.ok) return { ok: false, reason: avail.reason };
    if (fbCfg.dbUrl && clientConnState === "offline") {
      return { ok: false, reason: "Sem conexão — envio temporariamente indisponível." };
    }
    if (!s || !s.me || !CLAN_NAMES[s.me.cla]) {
      return { ok: false, reason: "Conecte-se em uma equipe para usar o chat." };
    }
    if (s.status === "PAUSED_BOARD") {
      return { ok: false, reason: "Partida pausada pelo professor — envio bloqueado." };
    }
    if (s.status === "VICTORY" || s.status === "DEFEAT") {
      return { ok: false, reason: "Partida encerrada — histórico somente leitura." };
    }
    if (s.status === "PAINTBALL") {
      return { ok: false, reason: "Chat pausado durante o bônus Paintball." };
    }
    if (s.status !== "LOBBY" && s.status !== "ACTIVE") {
      return { ok: false, reason: "Envio indisponível neste estado da sala." };
    }
    return { ok: true, reason: "" };
  }

  function getTeamChatSnapshot() {
    const snap = getCurrentClientSnap();
    const avail = isChatAvailable();
    const sendCheck = canSendTeamChat(snap);
    const cdLeft = Math.max(0, CHAT_COOLDOWN_MS - (Date.now() - (chatCtx.lastSentAt || 0)));
    return {
      cla: chatCtx.cla || (snap && snap.me && snap.me.cla) || "",
      claNome: CLAN_NAMES[chatCtx.cla || (snap && snap.me && snap.me.cla)] || "",
      sessionId: chatCtx.sessionId || (snap && snap.chatSessionId) || "",
      messages: chatCtx.messages.slice(),
      unreadCount: chatCtx.open ? 0 : (chatCtx.unreadCount || 0),
      open: !!chatCtx.open,
      available: avail.ok,
      mode: avail.mode,
      canSend: sendCheck.ok,
      lockReason: sendCheck.ok ? "" : sendCheck.reason,
      sending: !!chatCtx.sending,
      cooldownMs: cdLeft,
      lastErr: chatCtx.lastErr || "",
      myChatUid: fbCfg.dbUrl ? (clientAuth.uid || "") : (myId || "")
    };
  }

  function notifyChatListeners() {
    const snap = getTeamChatSnapshot();
    chatCtx.listeners.forEach(function (fn) {
      try { fn(snap); } catch (e) {}
    });
  }

  function applyPulledChatMessages(msgs, myChatUid) {
    const clean = normalizeChatList(msgs);
    chatCtx.messages = clean;
    if (chatCtx.open) {
      if (clean.length) chatCtx.lastSeenTs = Math.max(chatCtx.lastSeenTs || 0, clean[clean.length - 1].ts || 0);
      chatCtx.unreadCount = 0;
    } else {
      let unread = 0;
      clean.forEach(function (m) {
        if ((m.ts || 0) > (chatCtx.lastSeenTs || 0) && m.uid !== myChatUid) unread++;
      });
      chatCtx.unreadCount = unread;
    }
    notifyChatListeners();
  }

  async function pullTeamChatOnce() {
    if (role !== "client" || !myId) return null;
    const myGen = chatCtx.gen;
    const snap = getCurrentClientSnap();
    const nextCla = (snap && snap.me && CLAN_NAMES[snap.me.cla]) ? snap.me.cla : "";
    const nextSid = (snap && snap.chatSessionId) ? String(snap.chatSessionId) : "";
    if (!nextCla || !nextSid) {
      chatCtx.messages = [];
      chatCtx.unreadCount = 0;
      notifyChatListeners();
      return null;
    }
    if (chatCtx.cla !== nextCla || chatCtx.sessionId !== nextSid) {
      chatCtx.cla = nextCla;
      chatCtx.sessionId = nextSid;
      chatCtx.messages = [];
      chatCtx.unreadCount = 0;
      chatCtx.lastSeenTs = 0;
      chatCtx.lastErr = "";
    }

    if (!fbCfg.dbUrl) {
      const store = loadLocalRoomChats(currentRoom);
      const list = (store[nextSid] && store[nextSid][nextCla]) ? store[nextSid][nextCla] : [];
      applyPulledChatMessages(list, myId);
      return chatCtx.messages;
    }

    if (!getEffectiveClientApiKey()) {
      notifyChatListeners();
      return null;
    }
    if (chatCtx.pullInFlight) return null;
    chatCtx.pullInFlight = true;
    try {
      const auth = await ensureClientAuth();
      if (myGen !== chatCtx.gen || !myId) return null;
      if (!auth || !auth.idToken || !auth.uid) {
        chatCtx.lastErr = "Autenticando chat da equipe...";
        notifyChatListeners();
        return null;
      }
      const linkKey = currentRoom + ":" + nextSid + ":" + nextCla + ":" + auth.uid;
      if (chatCtx.linkSentFor !== linkKey) {
        chatCtx.linkSentFor = linkKey;
        dispatch({ type: "LINK_CHAT_UID", alunoId: myId });
      }
      const url = trimSlash(fbCfg.dbUrl) + "/rooms/" + currentRoom + "/teamChats/" +
        encodeURIComponent(nextSid) + "/" + encodeURIComponent(nextCla) +
        '.json?orderBy=%22ts%22&limitToLast=' + CHAT_HISTORY_LIMIT + "&auth=" + encodeURIComponent(auth.idToken);
      const r = await fetchWithTimeout(url, { cache: "no-store" }, 7000);
      if (myGen !== chatCtx.gen || !myId) return null;
      if (r.ok) {
        const data = await r.json();
        chatCtx.lastErr = "";
        applyPulledChatMessages(data, auth.uid);
        return chatCtx.messages;
      }
      if (r.status === 401 || r.status === 403) {
        // Telão ainda pode estar processando memberClans após entrada/troca de equipe
        chatCtx.linkSentFor = "";
        chatCtx.lastErr = "Sincronizando permissão da equipe com o Telão...";
        notifyChatListeners();
      }
      return null;
    } catch (e) {
      return null;
    } finally {
      chatCtx.pullInFlight = false;
    }
  }

  function rescheduleTeamChatPoll() {
    if (chatCtx.timer) { clearInterval(chatCtx.timer); chatCtx.timer = null; }
    if (role !== "client" || !myId || !chatCtx.listeners.length) return;
    if (!fbCfg.dbUrl) return; // Modo local usa BroadcastChannel + pull direto
    const ms = chatCtx.open ? CHAT_POLL_OPEN_MS : CHAT_POLL_CLOSED_MS;
    chatCtx.timer = setInterval(pullTeamChatOnce, ms);
  }

  function startTeamChatSync(onChatUpdate) {
    if (onChatUpdate && chatCtx.listeners.indexOf(onChatUpdate) === -1) {
      chatCtx.listeners.push(onChatUpdate);
    }
    rescheduleTeamChatPoll();
    pullTeamChatOnce();
    notifyChatListeners();
  }

  function stopTeamChatSync() {
    chatCtx.gen++;
    if (chatCtx.timer) { clearInterval(chatCtx.timer); chatCtx.timer = null; }
    chatCtx.cla = "";
    chatCtx.sessionId = "";
    chatCtx.messages = [];
    chatCtx.unreadCount = 0;
    chatCtx.open = false;
    chatCtx.lastSeenTs = 0;
    chatCtx.sending = false;
    chatCtx.lastErr = "";
    chatCtx.linkSentFor = "";
    chatCtx.pullInFlight = false;
    chatCtx.listeners = [];
  }

  function setTeamChatOpen(isOpen) {
    const nextOpen = !!isOpen;
    if (chatCtx.open === nextOpen) return;
    chatCtx.open = nextOpen;
    if (nextOpen) {
      if (chatCtx.messages.length) {
        chatCtx.lastSeenTs = Math.max(chatCtx.lastSeenTs || 0, chatCtx.messages[chatCtx.messages.length - 1].ts || 0);
      } else {
        chatCtx.lastSeenTs = Date.now();
      }
      chatCtx.unreadCount = 0;
      pullTeamChatOnce();
    }
    rescheduleTeamChatPoll();
    notifyChatListeners();
  }

  async function sendTeamChatMessage(rawText) {
    if (role !== "client" || !myId) {
      return { ok: false, erro: "Apenas alunos conectados podem enviar mensagens." };
    }
    const cleanTxt = String(rawText || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
    if (!cleanTxt) return { ok: false, erro: "Digite uma mensagem antes de enviar." };
    if (cleanTxt.length > CHAT_MAX_LEN) {
      return { ok: false, erro: "Limite máximo de " + CHAT_MAX_LEN + " caracteres." };
    }
    if (chatCtx.sending) return { ok: false, erro: "Envio em andamento..." };
    const now = Date.now();
    if (chatCtx.lastSentAt && (now - chatCtx.lastSentAt) < CHAT_COOLDOWN_MS) {
      const waitSec = Math.ceil((CHAT_COOLDOWN_MS - (now - chatCtx.lastSentAt)) / 1000);
      return { ok: false, rateLimited: true, erro: "Aguarde " + waitSec + "s antes de enviar outra mensagem." };
    }

    const snap = getCurrentClientSnap();
    const check = canSendTeamChat(snap);
    if (!check.ok) return { ok: false, erro: check.reason };

    const cla = snap.me.cla;
    const sessionId = snap.chatSessionId;
    const senderName = String(snap.me.n || "Tripulante").slice(0, 26);

    // Modo Local / Preview Offline (valida autoridade no estado local da sala!)
    if (!fbCfg.dbUrl) {
      const authSt = loadLocal(currentRoom);
      const authPlayer = authSt && authSt.players && authSt.players[myId];
      if (!authPlayer || authPlayer.cla !== cla) {
        return { ok: false, erro: "Permissão negada: equipe divergente do servidor." };
      }
      if (authSt.status !== "LOBBY" && authSt.status !== "ACTIVE") {
        return { ok: false, erro: "Envio bloqueado neste estado da partida." };
      }
      const prevRate = Number(localChatRates[myId]) || 0;
      if (prevRate && (now - prevRate) < 2000) {
        return { ok: false, rateLimited: true, erro: "Aguarde alguns segundos antes de enviar novamente." };
      }
      localChatRates[myId] = now;
      const msgId = "C_" + now + "_" + Math.random().toString(36).slice(2, 7);
      const msg = {
        id: msgId,
        uid: myId,
        pid: myId,
        n: String(authPlayer.n || senderName).slice(0, 26),
        txt: cleanTxt,
        ts: now
      };
      const store = loadLocalRoomChats(currentRoom);
      const sid = authSt.chatSessionId || sessionId;
      if (!store[sid]) store[sid] = {};
      if (!Array.isArray(store[sid][cla])) store[sid][cla] = [];
      store[sid][cla].push(msg);
      if (store[sid][cla].length > CHAT_HISTORY_LIMIT) {
        store[sid][cla] = store[sid][cla].slice(-CHAT_HISTORY_LIMIT);
      }
      saveLocalRoomChats(currentRoom, store);
      chatCtx.lastSentAt = now;
      chatCtx.lastErr = "";
      chatCtx.cla = cla;
      chatCtx.sessionId = sid;
      applyPulledChatMessages(store[sid][cla], myId);
      if (bc) bc.postMessage({ kind: "TEAM_CHAT", sala: currentRoom, sessionId: sid, cla: cla });
      return { ok: true, id: msgId, msg: msg };
    }

    // Modo Firebase: multi-path PATCH atômico (mensagem imutável + chatRate/$uid)
    chatCtx.sending = true;
    notifyChatListeners();
    try {
      const auth = await ensureClientAuth();
      if (!auth || !auth.idToken || !auth.uid) {
        return { ok: false, erro: "Não foi possível autenticar no chat. Tente novamente." };
      }
      const msgId = "C_" + now + "_" + Math.random().toString(36).slice(2, 7);
      const patchBody = {};
      patchBody["teamChats/" + sessionId + "/" + cla + "/" + msgId] = {
        uid: auth.uid,
        pid: myId,
        n: senderName,
        txt: cleanTxt,
        ts: { ".sv": "timestamp" }
      };
      patchBody["chatRate/" + auth.uid] = { ".sv": "timestamp" };

      const r = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + currentRoom + ".json?auth=" + encodeURIComponent(auth.idToken), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody)
      }, 8000);
      if (r.ok) {
        chatCtx.lastSentAt = Date.now();
        chatCtx.lastErr = "";
        noteClientNetOk();
        await pullTeamChatOnce();
        return { ok: true, id: msgId };
      }
      if (r.status === 401 || r.status === 403) {
        chatCtx.linkSentFor = "";
        dispatch({ type: "LINK_CHAT_UID", alunoId: myId });
        const errTxt = "Envio bloqueado pelo servidor (aguarde 2s, verifique se a partida está ativa ou se mudou de equipe).";
        chatCtx.lastErr = errTxt;
        return { ok: false, status: r.status, erro: errTxt };
      }
      noteClientNetFail();
      return { ok: false, status: r.status, erro: "Falha ao enviar mensagem (HTTP " + r.status + ")." };
    } catch (e) {
      noteClientNetFail();
      return { ok: false, erro: "Não foi possível enviar. Verifique a conexão e tente de novo." };
    } finally {
      chatCtx.sending = false;
      notifyChatListeners();
    }
  }

  async function readHostTeamChatRaw(targetRoom, sessionId, cla) {
    if (!fbCfg.dbUrl || !fbCfg.apiKey) {
      const store = loadLocalRoomChats(targetRoom);
      const list = (store[sessionId] && store[sessionId][cla]) ? store[sessionId][cla] : [];
      return { ok: true, messages: normalizeChatList(list) };
    }
    try {
      let token = await ensureHostIdToken();
      const url = trimSlash(fbCfg.dbUrl) + "/rooms/" + targetRoom + "/teamChats/" +
        encodeURIComponent(sessionId) + "/" + encodeURIComponent(cla) +
        '.json?orderBy=%22ts%22&limitToLast=' + CHAT_HISTORY_LIMIT + "&auth=" + encodeURIComponent(token);
      let r = await fetchWithTimeout(url, { cache: "no-store" }, 8000);
      if (r.status === 401 || r.status === 403) {
        token = await recoverHostAuth(targetRoom, token);
        r = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + targetRoom + "/teamChats/" +
          encodeURIComponent(sessionId) + "/" + encodeURIComponent(cla) +
          '.json?orderBy=%22ts%22&limitToLast=' + CHAT_HISTORY_LIMIT + "&auth=" + encodeURIComponent(token), { cache: "no-store" }, 8000);
      }
      if (!r.ok) return { ok: false, erro: "Não foi possível ler a conversa (HTTP " + r.status + ")." };
      const data = await r.json();
      return { ok: true, messages: normalizeChatList(data) };
    } catch (e) {
      return { ok: false, erro: "Falha de rede ao consultar conversa." };
    }
  }

  async function openTeacherChatAudit(room, cla, profIdent) {
    if (role !== "host") return { ok: false, erro: "Supervisão de chat disponível apenas no Telão do Professor." };
    const targetRoom = cleanRoom(room || currentRoom);
    if (!CLAN_NAMES[cla]) return { ok: false, erro: "Equipe inválida." };
    const cleanProf = String(profIdent || "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 48);
    if (cleanProf.length < 2) return { ok: false, erro: "Informe a identificação do professor (mínimo 2 caracteres)." };

    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    normalizeState(st);
    const now = Date.now();
    const logId = "AUD_" + now + "_" + Math.random().toString(36).slice(2, 7);
    const hostUidNow = (fbCfg.dbUrl && fbCfg.apiKey) ? (hostAuth.uid || "HOST_PENDING") : "HOST_LOCAL";
    const auditEntry = {
      id: logId,
      sala: st.sala,
      chatSessionId: st.chatSessionId,
      cla: cla,
      claNome: CLAN_NAMES[cla],
      profIdent: cleanProf,
      profUid: hostUidNow,
      openedAt: now,
      isoTime: new Date(now).toISOString()
    };

    if (fbCfg.dbUrl && fbCfg.apiKey) {
      try {
        let token = await ensureHostIdToken();
        auditEntry.profUid = hostAuth.uid || hostUidNow;
        const payload = {
          sala: auditEntry.sala,
          chatSessionId: auditEntry.chatSessionId,
          cla: auditEntry.cla,
          claNome: auditEntry.claNome,
          profIdent: auditEntry.profIdent,
          profUid: auditEntry.profUid,
          openedAt: { ".sv": "timestamp" }
        };
        let ra = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + targetRoom + "/chatAudit/" + logId + ".json?auth=" + encodeURIComponent(token), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }, 8000);
        if (ra.status === 401 || ra.status === 403) {
          token = await recoverHostAuth(targetRoom, token);
          payload.profUid = hostAuth.uid || auditEntry.profUid;
          auditEntry.profUid = payload.profUid;
          ra = await fetchWithTimeout(trimSlash(fbCfg.dbUrl) + "/rooms/" + targetRoom + "/chatAudit/" + logId + ".json?auth=" + encodeURIComponent(token), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }, 8000);
        }
        if (!ra.ok) {
          return { ok: false, erro: "Falha ao gravar registro de auditoria no Firebase (HTTP " + ra.status + "). Consulta bloqueada." };
        }
      } catch (e) {
        return { ok: false, erro: "Sem conexão para registrar auditoria no Firebase. Consulta bloqueada." };
      }
    }

    st.chatAudit.push(auditEntry);
    if (st.chatAudit.length > 500) st.chatAudit = st.chatAudit.slice(-500);
    saveLocal(st);
    hostDirtyPrivate = true;
    hostAuditedClans[st.chatSessionId + ":" + cla] = true;

    const readRes = await readHostTeamChatRaw(targetRoom, st.chatSessionId, cla);
    if (!readRes.ok) return readRes;
    return {
      ok: true,
      sala: st.sala,
      sessionId: st.chatSessionId,
      cla: cla,
      claNome: CLAN_NAMES[cla],
      auditEntry: auditEntry,
      messages: readRes.messages
    };
  }

  async function refreshTeacherChatReadOnly(room, cla) {
    if (role !== "host") return { ok: false, erro: "Supervisão de chat disponível apenas no Telão do Professor." };
    const targetRoom = cleanRoom(room || currentRoom);
    if (!CLAN_NAMES[cla]) return { ok: false, erro: "Equipe inválida." };
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    normalizeState(st);
    if (!hostAuditedClans[st.chatSessionId + ":" + cla]) {
      return { ok: false, erro: "Registre o acesso administrativo antes de consultar esta conversa." };
    }
    return readHostTeamChatRaw(targetRoom, st.chatSessionId, cla);
  }

  function getChatAuditLog(room) {
    if (role !== "host") return [];
    const targetRoom = cleanRoom(room || currentRoom);
    const st = (state && state.sala === targetRoom) ? state : loadLocal(targetRoom);
    if (!st || !Array.isArray(st.chatAudit)) return [];
    return st.chatAudit.slice().reverse();
  }

  function exportChatAuditCsv(room) {
    if (role !== "host") return { ok: false, erro: "Log de auditoria disponível apenas no Telão." };
    const targetRoom = cleanRoom(room || currentRoom);
    const entries = getChatAuditLog(targetRoom);
    const rows = [["Sala", "SessaoChat", "Horario", "Equipe", "Professor", "HostUid"]];
    entries.forEach(function (e) {
      const dt = new Date(Number(e.openedAt) || 0);
      const pad2 = function (n) { return String(n).padStart(2, "0"); };
      const ts = isNaN(dt.getTime()) ? "" : (pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1) + "/" + dt.getFullYear() + " " + pad2(dt.getHours()) + ":" + pad2(dt.getMinutes()) + ":" + pad2(dt.getSeconds()));
      rows.push([e.sala || targetRoom, e.chatSessionId || "", ts, e.claNome || e.cla || "", e.profIdent || "", e.profUid || ""]);
    });
    const csvTxt = rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    const filename = "Log_Chat_Auditoria_" + targetRoom + ".csv";
    if (typeof document !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
      const blob = new Blob(["\uFEFF" + csvTxt], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return { ok: true, filename: filename, csv: csvTxt, count: entries.length };
  }

  function buildStudentJoinUrl(room, baseHref) {
    const targetRoom = cleanRoom(room || currentRoom);
    let base = String(baseHref || "").trim();
    if (!base && typeof window !== "undefined" && window.location) {
      base = window.location.origin + window.location.pathname.replace(/telao(_local)?\.html$/i, "index.html");
    }
    if (!base) base = "index.html";
    const cleanBase = base.split("?")[0].split("#")[0];
    const params = ["sala=" + encodeURIComponent(targetRoom)];
    const k = getEffectiveClientApiKey();
    if (k) params.push("k=" + encodeURIComponent(k));
    return cleanBase + "?" + params.join("&");
  }

  function getHostRevealedCases() {
    if (role !== "host" || !state || !Array.isArray(state.revealedCases)) return [];
    const hideSaboteur = !!(state.rules && state.rules.ocultarSabotadorTelao);
    return state.revealedCases.slice(0, 8).map(function (rc) {
      if (!rc || typeof rc !== "object") return rc;
      if (!hideSaboteur) return Object.assign({}, rc);
      return {
        t: rc.t,
        detName: rc.detName,
        detCla: rc.detCla,
        authorCla: rc.authorCla,
        authorHidden: true
      };
    });
  }

  return {
    initHost: initHost,
    initClient: initClient,
    stopClientSync: stopClientSync,
    dispatch: dispatch,
    findPlayerByName: findPlayerByName,
    isReclaimUnlocked: function (pid) {
      return !!(role === "host" && state && state.players && state.players[pid] && state.players[pid].reclaimUnlocked);
    },
    getClientConnState: function () { return clientConnState; },
    getHostOnlineStats: getHostOnlineStats,
    getHostOfflinePlayers: getHostOfflinePlayers,
    getHostRevealedCases: getHostRevealedCases,
    isChatAvailable: isChatAvailable,
    canSendTeamChat: canSendTeamChat,
    getTeamChatSnapshot: getTeamChatSnapshot,
    startTeamChatSync: startTeamChatSync,
    stopTeamChatSync: stopTeamChatSync,
    setTeamChatOpen: setTeamChatOpen,
    sendTeamChatMessage: sendTeamChatMessage,
    pullTeamChatOnce: pullTeamChatOnce,
    openTeacherChatAudit: openTeacherChatAudit,
    refreshTeacherChatReadOnly: refreshTeacherChatReadOnly,
    getChatAuditLog: getChatAuditLog,
    exportChatAuditCsv: exportChatAuditCsv,
    buildStudentJoinUrl: buildStudentJoinUrl,
    CHAT_MAX_LEN: CHAT_MAX_LEN,
    CHAT_HISTORY_LIMIT: CHAT_HISTORY_LIMIT,
    RULE_PRESETS: RULE_PRESETS,
    BADGE_CATALOG: BADGE_CATALOG,
    exportCsv: exportCsv,
    buildAbateLogCsv: buildAbateLogCsv,
    exportAbateLogCsv: exportAbateLogCsv,
    buildPostMatchSummary: buildPostMatchSummary,
    buildDescriptorReport: buildDescriptorReport,
    buildDescriptorReportCsv: buildDescriptorReportCsv,
    exportDescriptorReportCsv: exportDescriptorReportCsv,
    buildRoomBackup: buildRoomBackup,
    validateRoomBackup: validateRoomBackup,
    exportRoomBackup: exportRoomBackup,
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
