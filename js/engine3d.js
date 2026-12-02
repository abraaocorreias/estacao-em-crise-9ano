/* ============================================================================
   OPERAÇÃO OVERPASS — Motor 3D v3 (HiDPI Retina · Sem Pressão · Mouse + Teclado)
   6 Jogabilidades 3D Acessíveis por Aula + Trava de Leitura + Telão Orbital
   Zero dependências externas · 100% offline para Chromebooks SEDUC-AL
   ============================================================================ */
const OVERPASS_3D_MODES = {
  1: {
    id: "starfox",
    nome: "Star Fox 3D — Anéis de Saturno",
    controles: "← → / A D ou Mouse: Escolher Portal (A–D) · Espaço ou Clique: Disparar Laser",
    objetivo: "Leia com calma, escolha o Portal 3D (A–D) certo e dispare o laser com Espaço ou Clique!"
  },
  2: {
    id: "runner",
    nome: "Pista Turbo 3D — 4 Faixas",
    controles: "← → / A D ou Mouse: Trocar Faixa (A–D) · Espaço ou Clique: Turbo no Portal",
    objetivo: "Troque para a faixa certa (A–D) e acione o Turbo com Espaço ou Clique no portal!"
  },
  3: {
    id: "fallguys_platforms",
    nome: "Fall Guys 3D — Ponte do Abismo",
    controles: "← → / A D ou Mouse: Ir à Plataforma (A–D) · Espaço ou Clique: Travar Plataforma",
    objetivo: "Leve seu tripulante à Plataforma (A–D) certa e aperte Espaço ou Clique para travar!"
  },
  4: {
    id: "orbital_radar",
    nome: "Radar Orbital 3D — Mira Satélite",
    controles: "← → / A D ou Mouse: Mirar Satélite (A–D) · Espaço ou Clique: Disparar Feixe",
    objetivo: "Alinhe a mira cartesiana no Satélite (A–D) correto e dispare o feixe com Espaço ou Clique!"
  },
  5: {
    id: "crystal_dome",
    nome: "Domo de Cristais 3D — Forja Geométrica",
    controles: "← → / A D ou Mouse: Escolher Cristal (A–D) · Espaço ou Clique: Energizar Domo",
    objetivo: "Selecione o Cristal Geométrico (A–D) correto e energize o Domo com Espaço ou Clique!"
  },
  6: {
    id: "starfox_finale",
    nome: "Assalto Final 3D — Portal de Saturno",
    controles: "← → / A D ou Mouse: Escolher Portal (A–D) · Espaço ou Clique: Mega-Laser",
    objetivo: "Ataque final nos Anéis de Saturno! Escolha o Portal (A–D) correto e dispare o Mega-Laser!"
  }
};

const OVERPASS_AVATAR_CUSTOM = {
  visors: [
    { id: "cyan",    nome: "Ciano",   cor: "#00F0FF" },
    { id: "magenta", nome: "Magenta", cor: "#FF2A85" },
    { id: "green",   nome: "Ácido",   cor: "#39FF88" },
    { id: "gold",    nome: "Ouro",    cor: "#FFB800" },
    { id: "violet",  nome: "Arcano",  cor: "#B388FF" },
    { id: "white",   nome: "Polar",   cor: "#F8FAFC" }
  ],
  hats: [
    { id: "visor",   nome: "Visor Cyber" },
    { id: "wings",   nome: "Asas Neon" },
    { id: "crown",   nome: "Coroa Orbital" },
    { id: "hood",    nome: "Capuz Sombra" }
  ],
  trails: [
    { id: "plasma",  nome: "Plasma" },
    { id: "voxel",   nome: "Voxel" },
    { id: "bolt",    nome: "Relâmpago" },
    { id: "star",    nome: "Estelar" }
  ]
};

function getVisorHex(visorId) {
  const f = OVERPASS_AVATAR_CUSTOM.visors.find(function (v) { return v.id === visorId; });
  return f ? f.cor : "#00F0FF";
}

/* ============================================================================
   ENGINE 3D DO ALUNO (HiDPI + Partículas 3D + Colisões e Mecânicas Aprimoradas)
   ============================================================================ */
const Overpass3D = (function () {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let active = false;
  let mode = "starfox";
  let keys = {};
  let callbacks = {};
  let currentQuestion = null;
  let currentOrder = [0, 1, 2, 3];
  let profile = null;
  let lastTs = 0;
  let state = null;
  let readLocked = false;
  let hoverIdx = -1;
  let keydownFn = null;
  let keyupFn = null;
  let mousemoveFn = null;
  let mouseleaveFn = null;
  let clickFn = null;
  let logicalW = 760;
  let logicalH = 400;

  const OPT_COLORS = ["#00F0FF", "#FF2A85", "#39FF88", "#FFB800"];
  const LETTERS = ["A", "B", "C", "D"];

  function syncHiDpi() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 120 ? Math.round(rect.width) : 760;
    const cssH = Math.round(cssW * (9 / 16));
    logicalW = cssW;
    logicalH = cssH;
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z, w, h, fov, camY) {
    if (z <= 0.28) return null;
    const scale = (fov || 430) / z;
    return { x: w * 0.5 + x * scale, y: h * (camY || 0.46) - y * scale, s: scale };
  }

  function drawQuad3D(pts3, fill, stroke, w, h, fov, camY, lw) {
    const pts2 = [];
    for (let i = 0; i < pts3.length; i++) {
      const p = project(pts3[i][0], pts3[i][1], pts3[i][2], w, h, fov, camY);
      if (!p) return false;
      pts2.push(p);
    }
    ctx.beginPath();
    ctx.moveTo(pts2[0].x, pts2[0].y);
    for (let j = 1; j < pts2.length; j++) ctx.lineTo(pts2[j].x, pts2[j].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
    return true;
  }

  function drawCube3D(cx, cy, cz, sx, sy, sz, topCol, frontCol, sideCol, w, h, fov, camY, label) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    if (cx > 0.15) {
      drawQuad3D([
        [cx - hx, cy - hy, cz - hz], [cx - hx, cy + hy, cz - hz],
        [cx - hx, cy + hy, cz + hz], [cx - hx, cy - hy, cz + hz]
      ], sideCol, "rgba(255,255,255,0.22)", w, h, fov, camY, 1);
    } else if (cx < -0.15) {
      drawQuad3D([
        [cx + hx, cy - hy, cz - hz], [cx + hx, cy + hy, cz - hz],
        [cx + hx, cy + hy, cz + hz], [cx + hx, cy - hy, cz + hz]
      ], sideCol, "rgba(255,255,255,0.22)", w, h, fov, camY, 1);
    }
    drawQuad3D([
      [cx - hx, cy + hy, cz - hz], [cx + hx, cy + hy, cz - hz],
      [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz]
    ], topCol, "rgba(255,255,255,0.38)", w, h, fov, camY, 1);
    const ok = drawQuad3D([
      [cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz],
      [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz]
    ], frontCol, "rgba(255,255,255,0.48)", w, h, fov, camY, 1.4);

    if (ok && label) {
      const c2 = project(cx, cy, cz - hz, w, h, fov, camY);
      if (c2) {
        const fs = Math.max(11, Math.min(28, c2.s * Math.min(sx, sy) * 0.48));
        ctx.font = "900 " + Math.round(fs) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#090B14";
        ctx.fillText(label, c2.x, c2.y);
      }
    }
  }

  function spawn3DSparks(s, x, y, z, col, n) {
    if (!s.sparks) s.sparks = [];
    for (let i = 0; i < (n || 12); i++) {
      s.sparks.push({
        x: x, y: y, z: z,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.2) * 6,
        vz: (Math.random() - 0.5) * 4,
        col: col || "#FFB800",
        life: 0.7 + Math.random() * 0.3
      });
    }
  }

  function stepSparks(s, dt, w, h, fov, camY) {
    if (!s.sparks) return;
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const p = s.sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 9 * dt;
      p.life -= dt * 1.6;
      if (p.life <= 0 || p.z < 0.8) { s.sparks.splice(i, 1); continue; }
      const pr = project(p.x, p.y, p.z, w, h, fov, camY);
      if (pr) {
        const sz = Math.max(2, pr.s * 0.14);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.col;
        ctx.fillRect(pr.x - sz * 0.5, pr.y - sz * 0.5, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCustomCharacter(x, y, z, opts, w, h, fov, camY) {
    const p = project(x, y, z, w, h, fov, camY);
    if (!p) return;
    const sc = Math.max(0.5, Math.min(1.55, p.s / 110)) * (opts.scale || 1);
    const hScale = opts.hScale || 1;
    const visor = opts.visor || "#00F0FF";
    const hat = opts.hat || "visor";
    const walk = opts.walkPhase || 0;
    const spin = opts.spinT || 0;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(sc, sc * hScale);
    if (spin > 0) ctx.rotate(spin * Math.PI * 6);

    // Sombra elíptica ancorada no chão
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.beginPath();
    ctx.ellipse(0, 26, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas animadas em corrida
    const legL = Math.sin(walk) * 6;
    const legR = -legL;
    ctx.fillStyle = "#0F172A";
    ctx.strokeStyle = visor;
    ctx.lineWidth = 2;
    ctx.fillRect(-10, 12 + legL * 0.4, 7, 12);
    ctx.strokeRect(-10, 12 + legL * 0.4, 7, 12);
    ctx.fillRect(3, 12 + legR * 0.4, 7, 12);
    ctx.strokeRect(3, 12 + legR * 0.4, 7, 12);

    // Torso blindado cyber
    const bodyGrad = ctx.createLinearGradient(-14, -18, 14, 16);
    bodyGrad.addColorStop(0, "#26334D");
    bodyGrad.addColorStop(1, "#0F172A");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-14, -16, 28, 30, 8);
    ctx.fill();
    ctx.stroke();

    // Núcleo energético no peito
    ctx.fillStyle = visor;
    ctx.beginPath();
    ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Picareta Neon (modo Voxel Forge)
    if (opts.pickaxe) {
      ctx.save();
      ctx.translate(16, -6);
      ctx.rotate(-0.4 + Math.sin((opts.mineAnim || 0) * Math.PI) * 1.3);
      ctx.strokeStyle = "#A16207";
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(12, -12); ctx.stroke();
      ctx.strokeStyle = "#00F0FF";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(4, -16); ctx.lineTo(19, -7); ctx.stroke();
      ctx.restore();
    }

    // Cabeça + Visor luminoso
    ctx.fillStyle = "#131C31";
    ctx.beginPath();
    ctx.arc(0, -27, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = visor;
    ctx.fillRect(-9, -31, 18, 5.5);

    // Acessórios customizados
    if (hat === "crown") {
      ctx.fillStyle = "#FFB800";
      ctx.beginPath();
      ctx.moveTo(-10, -38); ctx.lineTo(-6, -48); ctx.lineTo(0, -41); ctx.lineTo(6, -48); ctx.lineTo(10, -38);
      ctx.closePath(); ctx.fill();
    } else if (hat === "wings") {
      ctx.strokeStyle = visor; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -8); ctx.lineTo(-32, -22); ctx.lineTo(-24, -2);
      ctx.moveTo(14, -8); ctx.lineTo(32, -22); ctx.lineTo(24, -2);
      ctx.stroke();
    } else if (hat === "hood") {
      ctx.strokeStyle = "#FF2A85"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, -27, 15.5, Math.PI * 0.95, Math.PI * 0.05); ctx.stroke();
    }

    // Estrelas de atordoamento (Fall Guys sweeper hit)
    if (opts.stunned) {
      ctx.fillStyle = "#FFB800";
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★  ★  ★", 0, -48);
    }
    ctx.restore();
  }

  function makeInitialState(modeId) {
    const visor = getVisorHex(profile && profile.custom && profile.custom.visor);
    const hat = (profile && profile.custom && profile.custom.hat) || "visor";
    const trail = (profile && profile.custom && profile.custom.trail) || "plasma";

    if (modeId === "starfox" || modeId === "starfox_finale") {
      const stars = [];
      for (let i = 0; i < 95; i++) {
        stars.push({ x: (Math.random() - 0.5) * 48, y: (Math.random() - 0.5) * 28, z: 2 + Math.random() * 48 });
      }
      const meteors = [];
      for (let m = 0; m < 6; m++) {
        meteors.push({ x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 5.2, z: 12 + m * 6.0, r: 0.48 + Math.random() * 0.25, rot: Math.random() * 6 });
      }
      return {
        shipX: -4.2, targetLane: 0, shipY: -0.6, roll: 0, barrelT: 0,
        lasers: [], stars: stars, meteors: meteors, exhaust: [], sparks: [],
        gatesZ: 15.0, answeredLock: false, shotCd: 0, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail,
        finale: modeId === "starfox_finale"
      };
    }

    if (modeId === "runner") {
      const orbs = [];
      for (let k = 0; k < 6; k++) {
        orbs.push({ lane: k % 4, z: 9 + k * 5.5, collected: false });
      }
      return {
        lane: 0, laneX: -3.6, runPhase: 0, trackOffset: 0, speed: 12.0,
        orbs: orbs, sparks: [], turboAnim: 0, chosenLane: -1,
        portalZ: 15.5, answeredLock: false, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
      };
    }

    if (modeId === "fallguys_platforms") {
      return {
        px: -4.2, targetPlat: 0, pz: 8.6, py: 0, vy: 0, walkPhase: 0,
        collapsed: false, collapseDrop: 0, chosenPlat: -1,
        bots: [
          { x: -3.6, z: 8.0, tx: -4.0, tz: 8.5, cor: "#00F0FF", ph: 0 },
          { x: 2.6,  z: 9.2, tx: 1.4,  tz: 9.5, cor: "#FF2A85", ph: 1.5 },
          { x: -1.1, z: 10.6, tx: -1.4, tz: 10.8, cor: "#39FF88", ph: 3.1 },
          { x: 3.9,  z: 7.8, tx: 4.2,  tz: 8.2, cor: "#FFB800", ph: 4.4 }
        ],
        sparks: [], answeredLock: false, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
      };
    }

    if (modeId === "orbital_radar") {
      return {
        selIdx: 0, aimX: -4.2, pulseT: 0, beamT: 0, chosenIdx: -1,
        sparks: [], answeredLock: false, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
      };
    }

    // crystal_dome (Domo de Cristais 3D — Ep. 5)
    return {
      selIdx: 0, camPhase: 0, beamT: 0, chosenIdx: -1,
      sparks: [], answeredLock: false, energyBonus: 0,
      flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
    };
  }

  function triggerOption(posIdx, extraEnergy) {
    if (!state || state.answeredLock || readLocked || !currentQuestion) return;
    state.answeredLock = true;
    const origIdx = currentOrder[posIdx];
    const ok = origIdx === Number(currentQuestion.correta);
    const rightLetter = LETTERS[currentOrder.indexOf(Number(currentQuestion.correta))];
    state.flashMsg = ok
      ? "ACERTO 3D CONFIRMADO! [" + LETTERS[posIdx] + "]" + (extraEnergy > 0 ? " · +" + extraEnergy + " ENERGIA!" : "")
      : "RESPOSTA INCORRETA — O PORTAL CERTO ERA [" + rightLetter + "]";
    state.flashT = 2.5;
    if (callbacks.onAnswer) {
      callbacks.onAnswer(origIdx, posIdx, Math.min(35, extraEnergy || 0));
    }
  }

  /* ------------------------------------------------------------------
     1 & 6. STAR FOX 3D — Anéis de Saturno (Portais Estáveis + Mira Assistida)
     ------------------------------------------------------------------ */
  function stepStarFox(dt, w, h) {
    const s = state;
    const gateXs = [-4.2, -1.4, 1.4, 4.2];
    const spd = 8.4;

    if (!s.answeredLock) {
      if (hoverIdx >= 0 && hoverIdx <= 3 && !readLocked) s.targetLane = hoverIdx;
      const targetX = gateXs[s.targetLane || 0];
      const dx = targetX - s.shipX;
      s.shipX += dx * Math.min(1, dt * 11);
      s.roll = Math.max(-0.55, Math.min(0.55, -dx * 0.25));

      if (keys.ArrowUp || keys.KeyW) s.shipY += spd * 0.65 * dt;
      if (keys.ArrowDown || keys.KeyS) s.shipY -= spd * 0.65 * dt;
      s.shipX = Math.max(-5.5, Math.min(5.5, s.shipX));
      s.shipY = Math.max(-2.2, Math.min(2.0, s.shipY));
    }

    if ((keys.ShiftLeft || keys.ShiftRight) && s.barrelT <= 0 && !readLocked) {
      s.barrelT = 0.52;
      AlunoSFX.play("crate");
    }
    if (s.barrelT > 0) s.barrelT = Math.max(0, s.barrelT - dt);

    s.shotCd = Math.max(0, s.shotCd - dt);

    // Céu profundo com nebulosa + Saturno 3D ocluído
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, s.finale ? "#150622" : "#040814");
    grad.addColorStop(0.55, s.finale ? "#200C33" : "#0A142D");
    grad.addColorStop(1, "#070E20");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const sx = w * 0.5, sy = h * 0.27, pRad = s.finale ? 56 : 44;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.21);
    ctx.strokeStyle = s.finale ? "rgba(255,184,0,0.55)" : "rgba(0,240,255,0.42)";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.55, pRad * 0.52, 0, Math.PI, Math.PI * 2); ctx.stroke();
    const pg = ctx.createRadialGradient(-pRad * 0.35, -pRad * 0.35, 6, 0, 0, pRad);
    pg.addColorStop(0, "#FFE082");
    pg.addColorStop(0.55, s.finale ? "#D97706" : "#C28538");
    pg.addColorStop(1, "#1E1638");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(0, 0, pRad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = s.finale ? "rgba(255,184,0,0.9)" : "rgba(0,240,255,0.78)";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.55, pRad * 0.52, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = "rgba(255,42,133,0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.88, pRad * 0.60, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();

    // Estrelas em warp suave
    ctx.strokeStyle = "#E2E8F0";
    for (let i = 0; i < s.stars.length; i++) {
      const st = s.stars[i];
      const prevZ = st.z;
      st.z -= 20 * dt;
      if (st.z < 1.1) { st.z = 48; st.x = (Math.random() - 0.5) * 48; st.y = (Math.random() - 0.5) * 28; continue; }
      const p1 = project(st.x, st.y, st.z, w, h, 430, 0.45);
      const p2 = project(st.x, st.y, prevZ + 0.8, w, h, 430, 0.45);
      if (p1 && p2) {
        ctx.globalAlpha = Math.min(0.85, 1.1 - st.z / 48);
        ctx.lineWidth = Math.max(1, 3.0 - st.z * 0.06);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Meteoros decorativos de fundo (sem punir/empurrar a nave!)
    for (let m = 0; m < s.meteors.length; m++) {
      const mt = s.meteors[m];
      mt.z -= 8.0 * dt;
      mt.rot += 1.4 * dt;
      if (mt.z < 1.6) {
        mt.z = 44; mt.x = (Math.random() - 0.5) * 14; mt.y = (Math.random() - 0.5) * 5.2;
      }
      const pm = project(mt.x, mt.y, mt.z, w, h, 430, 0.45);
      if (pm) {
        const rad = Math.max(4, mt.r * pm.s);
        ctx.save();
        ctx.translate(pm.x, pm.y);
        ctx.rotate(mt.rot);
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let v = 0; v < 7; v++) {
          const a = (v / 7) * Math.PI * 2;
          const rr = rad * (v % 2 === 0 ? 1 : 0.78);
          if (v === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }

    // Mira travada sempre no portal A–D selecionado (nunca força colisão antes do disparo!)
    const lockedGate = Math.max(0, Math.min(3, s.targetLane || 0));

    // Renderiza Portões 3D estáveis no horizonte esperando confirmação voluntária
    for (let g = 0; g < 4; g++) {
      const gx = gateXs[g];
      const gz = s.gatesZ;
      const col = OPT_COLORS[g];
      const isAimed = g === lockedGate && !readLocked;
      const hw = 1.12, hh = 1.52;
      drawQuad3D([[gx - hw, -hh, gz + 1.8], [gx + hw, -hh, gz + 1.8], [gx + hw, hh, gz + 1.8], [gx - hw, hh, gz + 1.8]], null, col + "55", w, h, 430, 0.45, 1.2);
      drawQuad3D([[gx - hw, -hh, gz], [gx + hw, -hh, gz], [gx + hw, hh, gz], [gx - hw, hh, gz]], isAimed ? col + "48" : col + "1C", isAimed ? "#FFFFFF" : col, w, h, 430, 0.45, isAimed ? 3.2 : 2.0);
      const center = project(gx, 0.05, gz, w, h, 430, 0.45);
      if (center) {
        const fs = Math.max(15, Math.min(34, center.s * 1.0));
        ctx.font = "900 " + Math.round(fs) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(LETTERS[g], center.x, center.y);
      }
    }

    // Lasers 3D de payoff visual
    for (let l = s.lasers.length - 1; l >= 0; l--) {
      const lz = s.lasers[l];
      lz.z += 52 * dt;
      if (lz.z > s.gatesZ + 3) { s.lasers.splice(l, 1); continue; }
      const p1 = project(lz.x, lz.y, lz.z, w, h, 430, 0.45);
      const p2 = project(lz.x, lz.y, lz.z + 2.6, w, h, 430, 0.45);
      if (p1 && p2) {
        ctx.strokeStyle = lz.col || s.visor;
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }

    stepSparks(s, dt, w, h, 430, 0.45);

    // Retícula HUD Lock-On
    const aim = project(gateXs[lockedGate], 0.05, s.gatesZ, w, h, 430, 0.45);
    if (aim && !readLocked) {
      ctx.strokeStyle = "#39FF88";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, 18, 0, Math.PI * 2);
      ctx.moveTo(aim.x - 23, aim.y); ctx.lineTo(aim.x + 23, aim.y);
      ctx.moveTo(aim.x, aim.y - 23); ctx.lineTo(aim.x, aim.y + 23);
      ctx.stroke();
      ctx.font = "800 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#39FF88";
      ctx.fillText("MIRA [" + LETTERS[lockedGate] + "] · ESPAÇO OU CLIQUE", aim.x, aim.y - 26);
    }

    // Nave Starfighter 3D
    const sp = project(s.shipX, s.shipY, 3.2, w, h, 430, 0.45);
    if (sp) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      const rot = s.barrelT > 0 ? (s.barrelT / 0.52) * Math.PI * 2 : s.roll;
      ctx.rotate(rot);
      if (s.barrelT > 0) {
        ctx.strokeStyle = "rgba(0,240,255,0.75)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "#1E293B";
      ctx.strokeStyle = s.visor;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-58, 18); ctx.lineTo(-16, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(58, 18); ctx.lineTo(16, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = s.visor;
      ctx.beginPath(); ctx.moveTo(-42, 6); ctx.lineTo(-52, -10); ctx.lineTo(-34, 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(42, 6); ctx.lineTo(52, -10); ctx.lineTo(34, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(13, 14); ctx.lineTo(0, 22); ctx.lineTo(-13, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.visor;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(7, 4); ctx.lineTo(0, 11); ctx.lineTo(-7, 4); ctx.closePath(); ctx.fill();
      const flameCol = s.trail === "voxel" ? "#39FF88" : (s.trail === "bolt" ? "#FFB800" : "#FF2A85");
      const fl = 8 + Math.sin(performance.now() * 0.04) * 3;
      ctx.fillStyle = flameCol;
      ctx.beginPath(); ctx.arc(-7, 19, fl * 0.65, 0, Math.PI * 2); ctx.arc(7, 19, fl * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.arc(-7, 19, fl * 0.3, 0, Math.PI * 2); ctx.arc(7, 19, fl * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------
     2. PISTA TURBO 3D — 4 Faixas (Sem TNT/Laser punitivo, Orbs ⚡ + Portais Fixos)
     ------------------------------------------------------------------ */
  function stepRunner(dt, w, h) {
    const s = state;
    const laneXs = [-3.6, -1.2, 1.2, 3.6];
    if (hoverIdx >= 0 && hoverIdx <= 3 && !readLocked && !s.answeredLock) s.lane = hoverIdx;
    s.laneX += (laneXs[s.lane] - s.laneX) * Math.min(1, dt * 14);
    s.runPhase += dt * (s.turboAnim > 0 ? 24 : 13);
    s.trackOffset = (s.trackOffset + s.speed * (s.turboAnim > 0 ? 1.8 : 1.0) * dt) % 4;
    if (s.turboAnim > 0) s.turboAnim = Math.max(0, s.turboAnim - dt);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#08091A");
    bg.addColorStop(0.45, "#1E1038");
    bg.addColorStop(1, "#0B1224");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = "rgba(255,42,133,0.28)";
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, 48, Math.PI, 0); ctx.fill();
    ctx.restore();

    drawQuad3D([[-5.2, -2.0, 2.0], [5.2, -2.0, 2.0], [5.2, -2.0, 44], [-5.2, -2.0, 44]], "#0F172A", "#00F0FF", w, h, 430, 0.42, 2.2);
    for (let l = 0; l < 4; l++) {
      const lx1 = -4.8 + l * 2.4, lx2 = lx1 + 2.4;
      const activeL = l === s.lane && !readLocked;
      drawQuad3D([[lx1, -1.98, 2.0], [lx2, -1.98, 2.0], [lx2, -1.98, 44], [lx1, -1.98, 44]], OPT_COLORS[l] + (activeL ? "2E" : "12"), OPT_COLORS[l] + "66", w, h, 430, 0.42, 1.2);
    }
    ctx.strokeStyle = "rgba(0,240,255,0.22)";
    ctx.lineWidth = 1.5;
    for (let tz = 4 - s.trackOffset; tz < 42; tz += 4) {
      if (tz < 2.2) continue;
      const pL = project(-5.0, -1.97, tz, w, h, 430, 0.42);
      const pR = project(5.0, -1.97, tz, w, h, 430, 0.42);
      if (pL && pR) { ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke(); }
    }

    // Orbs ⚡ de energia bônus opcionais (sem nenhum obstáculo negativo!)
    for (let i = 0; i < s.orbs.length; i++) {
      const ob = s.orbs[i];
      ob.z -= s.speed * 0.65 * dt;
      if (ob.z < 1.8) {
        ob.z = 30 + Math.random() * 6;
        ob.lane = Math.floor(Math.random() * 4);
        ob.collected = false;
      }
      const ox = laneXs[ob.lane];
      if (!ob.collected && !readLocked && Math.abs(ob.z - 3.6) < 0.8 && ob.lane === s.lane) {
        ob.collected = true;
        s.energyBonus = Math.min(20, s.energyBonus + 5);
        spawn3DSparks(s, ox, -1.2, 3.8, "#FFB800", 10);
        AlunoSFX.play("crate");
      }
      if (!ob.collected) {
        const po = project(ox, -1.25 + Math.sin(performance.now() * 0.006 + i) * 0.14, ob.z, w, h, 430, 0.42);
        if (po) {
          const r = Math.max(5, po.s * 0.35);
          ctx.fillStyle = "#FFB800";
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(po.x, po.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
    }

    // Portais 3D fixos no horizonte aguardando Espaço ou Clique
    const pz = s.turboAnim > 0 ? Math.max(4.0, s.portalZ - (0.65 - s.turboAnim) * 18) : s.portalZ;
    for (let g = 0; g < 4; g++) {
      const gx = laneXs[g];
      const col = OPT_COLORS[g];
      const activeLane = g === s.lane && !readLocked;
      drawQuad3D([[gx - 1.06, -2.0, pz], [gx + 1.06, -2.0, pz], [gx + 1.06, 1.45, pz], [gx - 1.06, 1.45, pz]], activeLane ? col + "48" : col + "20", activeLane ? "#FFFFFF" : col, w, h, 430, 0.42, activeLane ? 3.2 : 2.0);
      const cp = project(gx, -0.25, pz, w, h, 430, 0.42);
      if (cp) {
        const fs = Math.max(15, Math.min(32, cp.s * 1.0));
        ctx.font = "900 " + Math.round(fs) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(LETTERS[g], cp.x, cp.y);
      }
    }

    stepSparks(s, dt, w, h, 430, 0.42);

    const bob = Math.abs(Math.sin(s.runPhase)) * 0.14;
    drawCustomCharacter(s.laneX, -1.6 + bob, 3.6, {
      hScale: 1.0, visor: s.visor, hat: s.hat, walkPhase: s.runPhase, spinT: s.turboAnim > 0 ? s.turboAnim : 0
    }, w, h, 430, 0.42);

    if (!readLocked) {
      const hudTxt = "FAIXA [" + LETTERS[s.lane] + "] SELECIONADA · ← → TROCA · ESPAÇO OU CLIQUE TURBO!";
      ctx.font = "800 12px system-ui, sans-serif";
      const bw = Math.max(380, Math.ceil(ctx.measureText(hudTxt).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.88)";
      ctx.fillRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.strokeStyle = OPT_COLORS[s.lane];
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(hudTxt, w * 0.5, 29);
    }
  }

  /* ------------------------------------------------------------------
     3. FALL GUYS 3D — Ponte do Abismo (Estável até Espaço/Clique confirmar!)
     ------------------------------------------------------------------ */
  function stepFallGuysPlatforms(dt, w, h) {
    const s = state;
    const platCenters = [-4.2, -1.4, 1.4, 4.2];
    const spd = 7.2;
    let moving = false;

    if (!s.collapsed && !s.answeredLock) {
      if (hoverIdx >= 0 && hoverIdx <= 3 && !readLocked) s.targetPlat = hoverIdx;
      const tx = platCenters[s.targetPlat || 0];
      const dx = tx - s.px;
      if (Math.abs(dx) > 0.06) {
        s.px += dx * Math.min(1, dt * 11);
        moving = true;
      } else {
        s.px = tx;
      }
      if (keys.ArrowUp || keys.KeyW) { s.pz += spd * 0.7 * dt; moving = true; }
      if (keys.ArrowDown || keys.KeyS) { s.pz -= spd * 0.7 * dt; moving = true; }
      s.px = Math.max(-5.5, Math.min(5.5, s.px));
      s.pz = Math.max(5.0, Math.min(13.5, s.pz));
    } else if (s.collapsed) {
      s.collapseDrop += 15 * dt;
    }

    if (moving) s.walkPhase += dt * 14;
    const curPlat = Math.max(0, Math.min(3, s.targetPlat || 0));

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#14092E");
    bg.addColorStop(0.75, "#0B1026");
    bg.addColorStop(1, "#2A0934");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const correctPos = currentQuestion ? currentOrder.indexOf(Number(currentQuestion.correta)) : 0;

    for (let p = 0; p < 4; p++) {
      const cx = platCenters[p];
      const dropY = (s.collapsed && p !== correctPos) ? -s.collapseDrop : 0;
      const col = OPT_COLORS[p];
      const isPlayerOn = p === curPlat && !readLocked;
      drawCube3D(cx, -2.05 + dropY, 9.4, 2.45, 0.45, 9.2, isPlayerOn ? col + "6E" : col + "33", col + "88", "#1E293B", w, h, 420, 0.36, "");
      const cp = project(cx, -1.72 + dropY, 8.8, w, h, 420, 0.36);
      if (cp) {
        ctx.font = "900 30px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(LETTERS[p], cp.x, cp.y);
      }
    }

    s.bots.forEach(function (b) {
      if (!s.collapsed) {
        if (Math.random() < 0.025) b.tx = platCenters[Math.floor(Math.random() * 4)] + (Math.random() - 0.5) * 0.8;
        b.x += (b.tx - b.x) * dt * 2.4;
        b.ph += dt * 10;
      }
      const bPlat = [0, 1, 2, 3].reduce(function (best, idx) {
        return Math.abs(b.x - platCenters[idx]) < Math.abs(b.x - platCenters[best]) ? idx : best;
      }, 0);
      const bDrop = (s.collapsed && bPlat !== correctPos) ? -s.collapseDrop : 0;
      drawCustomCharacter(b.x, -1.42 + bDrop, b.tz, { scale: 0.84, visor: b.cor, hat: "visor", walkPhase: b.ph }, w, h, 420, 0.36);
    });

    const fallOffset = (s.collapsed && curPlat !== correctPos) ? -s.collapseDrop : 0;
    drawCustomCharacter(s.px, -1.42 + s.py + fallOffset, s.pz, {
      visor: s.visor, hat: s.hat, walkPhase: s.walkPhase
    }, w, h, 420, 0.36);

    if (!readLocked) {
      const hudTxt = s.collapsed ? "PLATAFORMAS ERRADAS DESABANDO!" : ("PLATAFORMA [" + LETTERS[curPlat] + "] SELECIONADA · ESPAÇO OU CLIQUE TRAVA!");
      ctx.font = "800 12.5px system-ui, sans-serif";
      const bw = Math.max(360, Math.ceil(ctx.measureText(hudTxt).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.88)";
      ctx.fillRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.strokeStyle = s.collapsed ? "#39FF88" : OPT_COLORS[curPlat];
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(hudTxt, w * 0.5, 29);
    }
  }

  /* ------------------------------------------------------------------
     4. RADAR ORBITAL 3D — Mira Satélite (Substitui Corrida de Blocos/Haste)
     ------------------------------------------------------------------ */
  function stepOrbitalRadar(dt, w, h) {
    const s = state;
    const satPos = [
      { x: -4.2, y: 1.05, z: 11.4 },
      { x: -1.4, y: 1.65, z: 12.4 },
      { x:  1.4, y: 1.65, z: 12.4 },
      { x:  4.2, y: 1.05, z: 11.4 }
    ];
    if (hoverIdx >= 0 && hoverIdx <= 3 && !readLocked && !s.answeredLock) s.selIdx = hoverIdx;
    s.pulseT += dt * 2.2;
    if (s.beamT > 0) s.beamT = Math.max(0, s.beamT - dt);
    const targetSat = satPos[s.selIdx];
    s.aimX += (targetSat.x - s.aimX) * Math.min(1, dt * 14);

    // Céu espacial + grade cartesiana holográfica em perspectiva 3D
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#050B18");
    bg.addColorStop(1, "#0C1830");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawQuad3D([[-6.2, -2.0, 3.8], [6.2, -2.0, 3.8], [6.2, -2.0, 15.5], [-6.2, -2.0, 15.5]], "#0A1429", "#00F0FF", w, h, 420, 0.42, 1.8);
    ctx.strokeStyle = "rgba(0,240,255,0.22)";
    ctx.lineWidth = 1;
    for (let gx = -4; gx <= 4; gx += 2) {
      const g1 = project(gx, -1.98, 4.0, w, h, 420, 0.42);
      const g2 = project(gx, -1.98, 15.2, w, h, 420, 0.42);
      if (g1 && g2) { ctx.beginPath(); ctx.moveTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y); ctx.stroke(); }
    }
    for (let gz = 5; gz <= 14; gz += 2.25) {
      const r1 = project(-6.0, -1.98, gz, w, h, 420, 0.42);
      const r2 = project(6.0, -1.98, gz, w, h, 420, 0.42);
      if (r1 && r2) { ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke(); }
    }

    // Feixe de varredura holográfica do radar
    const sweepR = ((s.pulseT * 1.4) % 1) * 5.2;
    const sc = project(0, -1.95, 9.6, w, h, 420, 0.42);
    if (sc) {
      ctx.strokeStyle = "rgba(0,240,255," + (0.45 * (1 - sweepR / 5.2)).toFixed(2) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sc.x, sc.y, sweepR * 26, sweepR * 7, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // 4 Satélites 3D A, B, C, D flutuando em quadrantes luminosos
    for (let i = 0; i < 4; i++) {
      const sp = satPos[i];
      const hoverY = sp.y + Math.sin(s.pulseT + i * 1.3) * 0.22;
      const col = OPT_COLORS[i];
      const isSel = i === s.selIdx && !readLocked;

      // Pedestal / feixe vertical na grade cartesiana
      const pBase = project(sp.x, -1.95, sp.z, w, h, 420, 0.42);
      const pSat = project(sp.x, hoverY, sp.z, w, h, 420, 0.42);
      if (pBase && pSat) {
        ctx.strokeStyle = isSel ? col : col + "44";
        ctx.lineWidth = isSel ? 2.5 : 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pBase.x, pBase.y); ctx.lineTo(pSat.x, pSat.y); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Painéis solares laterais do satélite
      drawQuad3D([
        [sp.x - 1.35, hoverY - 0.28, sp.z], [sp.x - 0.55, hoverY - 0.28, sp.z],
        [sp.x - 0.55, hoverY + 0.28, sp.z], [sp.x - 1.35, hoverY + 0.28, sp.z]
      ], "#1E293B", col, w, h, 420, 0.42, 1.4);
      drawQuad3D([
        [sp.x + 0.55, hoverY - 0.28, sp.z], [sp.x + 1.35, hoverY - 0.28, sp.z],
        [sp.x + 1.35, hoverY + 0.28, sp.z], [sp.x + 0.55, hoverY + 0.28, sp.z]
      ], "#1E293B", col, w, h, 420, 0.42, 1.4);

      drawCube3D(sp.x, hoverY, sp.z, 1.05, 1.05, 1.05, isSel ? "#FFFFFF" : col, col, "#0F172A", w, h, 420, 0.42, LETTERS[i]);

      if (isSel && pSat) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(pSat.x, pSat.y, 34 + Math.sin(s.pulseT * 3) * 3, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Canhão emissor inferior + feixe orbital ao confirmar
    const pTurret = project(s.aimX * 0.45, -1.65, 4.2, w, h, 420, 0.42);
    const pTarget = project(targetSat.x, targetSat.y + Math.sin(s.pulseT + s.selIdx * 1.3) * 0.22, targetSat.z, w, h, 420, 0.42);
    if (pTurret && pTarget) {
      if (s.beamT > 0) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(pTurret.x, pTurret.y); ctx.lineTo(pTarget.x, pTarget.y); ctx.stroke();
        ctx.strokeStyle = OPT_COLORS[s.chosenIdx >= 0 ? s.chosenIdx : s.selIdx];
        ctx.lineWidth = 14;
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.moveTo(pTurret.x, pTurret.y); ctx.lineTo(pTarget.x, pTarget.y); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "#0F172A";
      ctx.strokeStyle = s.visor;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(pTurret.x, pTurret.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    stepSparks(s, dt, w, h, 420, 0.42);

    if (!readLocked) {
      const hudTxt = "SATÉLITE [" + LETTERS[s.selIdx] + "] NA MIRA · ← → OU MOUSE MUDA · ESPAÇO/CLIQUE DISPARA!";
      ctx.font = "800 12px system-ui, sans-serif";
      const bw = Math.max(380, Math.ceil(ctx.measureText(hudTxt).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.88)";
      ctx.fillRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.strokeStyle = OPT_COLORS[s.selIdx];
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(hudTxt, w * 0.5, 29);
    }
  }

  /* ------------------------------------------------------------------
     5. DOMO DE CRISTAIS 3D — Forja Geométrica (Substitui Caixas Voxel + Câmera Q/E)
     ------------------------------------------------------------------ */
  function stepCrystalDome(dt, w, h) {
    const s = state;
    if (hoverIdx >= 0 && hoverIdx <= 3 && !readLocked && !s.answeredLock) s.selIdx = hoverIdx;
    s.camPhase += dt * 1.4;
    if (s.beamT > 0) s.beamT = Math.max(0, s.beamT - dt);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#091326");
    bg.addColorStop(1, "#0B192C");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Arco geodésico de vidro 3D ao fundo
    ctx.strokeStyle = "rgba(57,255,136,0.20)";
    ctx.lineWidth = 1.6;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.62, w * (0.20 + r * 0.12), h * (0.22 + r * 0.14), 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Piso geométrico em perspectiva
    drawQuad3D([[-6.0, -2.0, 4.2], [6.0, -2.0, 4.2], [6.0, -2.0, 15.0], [-6.0, -2.0, 15.0]], "#0D1E2E", "#39FF88", w, h, 420, 0.44, 2.0);

    // Núcleo central do Domo
    const pCore = project(0, 2.2, 11.6, w, h, 420, 0.44);
    if (pCore) {
      const grad = ctx.createRadialGradient(pCore.x, pCore.y, 4, pCore.x, pCore.y, 34);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.5, s.chosenIdx >= 0 ? OPT_COLORS[s.chosenIdx] : "#00F0FF");
      grad.addColorStop(1, "rgba(0,240,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(pCore.x, pCore.y, 34, 0, Math.PI * 2); ctx.fill();
    }

    // 4 Cristais Geométricos 3D (A, B, C, D) sobre pedestais luminosos
    const crystalXs = [-4.0, -1.35, 1.35, 4.0];
    const crystalZs = [10.4, 11.6, 11.6, 10.4];
    for (let i = 0; i < 4; i++) {
      const cx = crystalXs[i], cz = crystalZs[i];
      const col = OPT_COLORS[i];
      const isSel = i === s.selIdx && !readLocked;
      const cy = -0.35 + Math.sin(s.camPhase * 2 + i) * 0.18 + (isSel ? 0.25 : 0);

      // Pedestal
      drawCube3D(cx, -1.65, cz, 1.5, 0.6, 1.5, isSel ? col + "99" : "#1E293B", "#0F172A", "#090E1A", w, h, 420, 0.44, "");

      // Cristal facetado 3D (octaedro rotacionado)
      const pTop = project(cx, cy + 1.15, cz, w, h, 420, 0.44);
      const pBot = project(cx, cy - 0.95, cz, w, h, 420, 0.44);
      const pL = project(cx - 0.72, cy + 0.1, cz, w, h, 420, 0.44);
      const pR = project(cx + 0.72, cy + 0.1, cz, w, h, 420, 0.44);
      if (pTop && pBot && pL && pR) {
        ctx.fillStyle = isSel ? col : col + "BB";
        ctx.strokeStyle = isSel ? "#FFFFFF" : col;
        ctx.lineWidth = isSel ? 2.8 : 1.6;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.lineTo(pL.x, pL.y);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        const pMid = project(cx, cy + 0.1, cz, w, h, 420, 0.44);
        if (pMid) {
          ctx.font = "900 22px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#090B14";
          ctx.fillText(LETTERS[i], pMid.x, pMid.y);
        }

        if (s.beamT > 0 && i === s.chosenIdx && pCore) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pCore.x, pCore.y); ctx.stroke();
        }
      }
    }

    stepSparks(s, dt, w, h, 420, 0.44);

    if (!readLocked) {
      const hudTxt = "CRISTAL [" + LETTERS[s.selIdx] + "] SELECIONADO · ← → OU MOUSE ESCOLHE · ESPAÇO/CLIQUE ENERGIZA!";
      ctx.font = "800 12px system-ui, sans-serif";
      const bw = Math.max(390, Math.ceil(ctx.measureText(hudTxt).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.88)";
      ctx.fillRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.strokeStyle = OPT_COLORS[s.selIdx];
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(hudTxt, w * 0.5, 29);
    }
  }

  function confirmZone(idx) {
    if (!active || !state || state.answeredLock || readLocked) return;
    const z = Math.max(0, Math.min(3, Number(idx) || 0));
    if (mode === "starfox" || mode === "starfox_finale") {
      const gateXs = [-4.2, -1.4, 1.4, 4.2];
      state.shipX = gateXs[z];
      state.targetLane = z;
      state.lasers.push({ x: state.shipX - 0.52, y: state.shipY, z: 3.5, col: OPT_COLORS[z] });
      state.lasers.push({ x: state.shipX + 0.52, y: state.shipY, z: 3.5, col: OPT_COLORS[z] });
      spawn3DSparks(state, gateXs[z], 0.05, state.gatesZ, OPT_COLORS[z], 20);
      AlunoSFX.play("laser");
      triggerOption(z, state.energyBonus + 8);
    } else if (mode === "runner") {
      const laneXs = [-3.6, -1.2, 1.2, 3.6];
      state.lane = z;
      state.chosenLane = z;
      state.turboAnim = 0.65;
      spawn3DSparks(state, laneXs[z], -0.8, 5.2, OPT_COLORS[z], 20);
      AlunoSFX.play("crate");
      triggerOption(z, state.energyBonus + 5);
    } else if (mode === "fallguys_platforms") {
      const platCenters = [-4.2, -1.4, 1.4, 4.2];
      state.px = platCenters[z];
      state.targetPlat = z;
      state.chosenPlat = z;
      state.collapsed = true;
      spawn3DSparks(state, platCenters[z], -1.4, 9.4, OPT_COLORS[z], 20);
      AlunoSFX.play("crate");
      triggerOption(z, 10);
    } else if (mode === "orbital_radar") {
      const xs = [-4.2, -1.4, 1.4, 4.2];
      state.selIdx = z;
      state.chosenIdx = z;
      state.beamT = 0.65;
      spawn3DSparks(state, xs[z], 1.4, 11.8, OPT_COLORS[z], 22);
      AlunoSFX.play("laser");
      triggerOption(z, 10);
    } else {
      const xs = [-4.0, -1.35, 1.35, 4.0];
      state.selIdx = z;
      state.chosenIdx = z;
      state.beamT = 0.65;
      spawn3DSparks(state, xs[z], 0.4, 11.0, OPT_COLORS[z], 22);
      AlunoSFX.play("crate");
      triggerOption(z, 10);
    }
  }

  function frame(ts) {
    if (!active || !canvas || !ctx) return;
    syncHiDpi();
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    const w = logicalW, h = logicalH;

    if (mode === "starfox" || mode === "starfox_finale") stepStarFox(dt, w, h);
    else if (mode === "runner") stepRunner(dt, w, h);
    else if (mode === "fallguys_platforms") stepFallGuysPlatforms(dt, w, h);
    else if (mode === "orbital_radar") stepOrbitalRadar(dt, w, h);
    else stepCrystalDome(dt, w, h);

    if (readLocked && state && !state.answeredLock) {
      const lockTxt = "📖 LEIA A QUESTÃO ACIMA — COMANDOS LIBERAM EM BREVE";
      ctx.font = "800 12.5px system-ui, sans-serif";
      const bw = Math.max(380, Math.ceil(ctx.measureText(lockTxt).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.92)";
      ctx.fillRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.strokeStyle = "#FFB800";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - bw * 0.5, 10, bw, 30);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFB800";
      ctx.fillText(lockTxt, w * 0.5, 25);
    }

    if (state && state.flashT > 0) {
      state.flashT = Math.max(0, state.flashT - dt);
      ctx.font = "800 12.5px system-ui, sans-serif";
      const fbw = Math.max(460, Math.ceil(ctx.measureText(state.flashMsg).width) + 28);
      ctx.fillStyle = "rgba(9,11,20,0.90)";
      ctx.fillRect(w * 0.5 - fbw * 0.5, h - 44, fbw, 32);
      ctx.strokeStyle = "#FFB800";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - fbw * 0.5, h - 44, fbw, 32);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(state.flashMsg, w * 0.5, h - 28);
    }

    rafId = requestAnimationFrame(frame);
  }

  function handleDiscreteKey(code) {
    if (!active || !state || state.answeredLock) return;
    if (readLocked) return;
    if (mode === "starfox" || mode === "starfox_finale") {
      if ((code === "ArrowLeft" || code === "KeyA") && (state.targetLane || 0) > 0) { state.targetLane = (state.targetLane || 0) - 1; hoverIdx = -1; }
      if ((code === "ArrowRight" || code === "KeyD") && (state.targetLane || 0) < 3) { state.targetLane = (state.targetLane || 0) + 1; hoverIdx = -1; }
      if (code === "Space") confirmZone(state.targetLane || 0);
    } else if (mode === "runner") {
      if ((code === "ArrowLeft" || code === "KeyA") && state.lane > 0) { state.lane--; hoverIdx = -1; }
      if ((code === "ArrowRight" || code === "KeyD") && state.lane < 3) { state.lane++; hoverIdx = -1; }
      if (code === "Space") confirmZone(state.lane);
    } else if (mode === "fallguys_platforms") {
      if ((code === "ArrowLeft" || code === "KeyA") && (state.targetPlat || 0) > 0) { state.targetPlat = (state.targetPlat || 0) - 1; hoverIdx = -1; }
      if ((code === "ArrowRight" || code === "KeyD") && (state.targetPlat || 0) < 3) { state.targetPlat = (state.targetPlat || 0) + 1; hoverIdx = -1; }
      if (code === "Space" || code === "ShiftLeft" || code === "ShiftRight") {
        confirmZone(state.targetPlat || 0);
      }
    } else if (mode === "orbital_radar" || mode === "crystal_dome") {
      if ((code === "ArrowLeft" || code === "KeyA") && state.selIdx > 0) { state.selIdx--; hoverIdx = -1; }
      if ((code === "ArrowRight" || code === "KeyD") && state.selIdx < 3) { state.selIdx++; hoverIdx = -1; }
      if (code === "Space") confirmZone(state.selIdx);
    }
  }

  function zoneFromMouseEvent(e) {
    if (!canvas) return -1;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    return Math.max(0, Math.min(3, Math.floor(relX * 4)));
  }

  function mount(canvasEl, episodio, question, order, userProfile, cbs) {
    unmount();
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    const epInfo = OVERPASS_3D_MODES[Number(episodio)] || OVERPASS_3D_MODES[1];
    mode = epInfo.id;
    currentQuestion = question;
    currentOrder = order || [0, 1, 2, 3];
    profile = userProfile || {};
    callbacks = cbs || {};
    readLocked = !!callbacks.readLocked;
    hoverIdx = -1;
    keys = {};
    state = makeInitialState(mode);
    active = true;
    lastTs = 0;

    keydownFn = function (e) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) !== -1) {
        const tag = (e.target && e.target.tagName) || "";
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") e.preventDefault();
      }
      if (!keys[e.code]) handleDiscreteKey(e.code);
      keys[e.code] = true;
    };
    keyupFn = function (e) { keys[e.code] = false; };
    mousemoveFn = function (e) {
      if (!active || !state || state.answeredLock) return;
      hoverIdx = zoneFromMouseEvent(e);
    };
    mouseleaveFn = function () { hoverIdx = -1; };
    clickFn = function (e) {
      if (!active || !state || state.answeredLock || readLocked) return;
      const z = zoneFromMouseEvent(e);
      if (z >= 0) confirmZone(z);
    };

    window.addEventListener("keydown", keydownFn);
    window.addEventListener("keyup", keyupFn);
    canvas.addEventListener("mousemove", mousemoveFn);
    canvas.addEventListener("mouseleave", mouseleaveFn);
    canvas.addEventListener("click", clickFn);
    rafId = requestAnimationFrame(frame);
  }

  function unmount() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (keydownFn) window.removeEventListener("keydown", keydownFn);
    if (keyupFn) window.removeEventListener("keyup", keyupFn);
    if (canvas) {
      if (mousemoveFn) canvas.removeEventListener("mousemove", mousemoveFn);
      if (mouseleaveFn) canvas.removeEventListener("mouseleave", mouseleaveFn);
      if (clickFn) canvas.removeEventListener("click", clickFn);
    }
    keydownFn = null;
    keyupFn = null;
    mousemoveFn = null;
    mouseleaveFn = null;
    clickFn = null;
  }

  function setReadLocked(v) {
    readLocked = !!v;
  }

  return { mount: mount, unmount: unmount, setReadLocked: setReadLocked };
})();

/* ============================================================================
   TELÃO 3D SCENE v2 — HiDPI + Saturno 3D Ocluído + Esquadrilhas com Rastro
   ============================================================================ */
const Telao3DScene = (function () {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let angle = 0;
  let lasers = [];
  let stars = [];
  const CLAN_COLS = ["#00F0FF", "#FF2A85", "#39FF88", "#FFB800"];

  function init(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    stars = [];
    for (let i = 0; i < 80; i++) {
      stars.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 1.8 });
    }
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function fireClanVolley(clanCol) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 600, h = rect.height || 300;
    const side = Math.random() < 0.5 ? 0.10 : 0.90;
    const sy = h * (0.18 + Math.random() * 0.64);
    lasers.push({ x0: w * side, y0: sy, x1: w * 0.5, y1: h * 0.5, life: 1, col: clanCol || "#00F0FF" });
  }

  function loop() {
    if (!canvas || !ctx) { rafId = null; return; }
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(160, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isLight = document.documentElement.getAttribute("data-projector-light") === "true";
    ctx.clearRect(0, 0, w, h);
    angle += 0.014;

    ctx.fillStyle = isLight ? "rgba(15,23,42,0.20)" : "rgba(226,232,240,0.50)";
    stars.forEach(function (st) {
      st.x = (st.x + 0.0005 * st.z) % 1;
      ctx.fillRect(st.x * w, st.y * h, st.z * 1.5, st.z * 1.5);
    });

    // Anéis orbitais 3D com gradiente de profundidade + 4 Caças Estelares dos Clãs
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.18 + Math.sin(angle * 0.45) * 0.06);

    ctx.strokeStyle = isLight ? "rgba(168,100,0,0.30)" : "rgba(255,184,0,0.32)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.42, h * 0.22, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = isLight ? "rgba(0,102,204,0.24)" : "rgba(0,240,255,0.25)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.46, h * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 4; i++) {
      const a = angle + i * (Math.PI * 0.5);
      const nx = Math.cos(a) * w * 0.41;
      const ny = Math.sin(a) * h * 0.23;
      const depth = 0.78 + 0.34 * Math.sin(a);
      // Rastro luminoso orbital
      ctx.strokeStyle = CLAN_COLS[i] + "66";
      ctx.lineWidth = 2.5 * depth;
      ctx.beginPath();
      ctx.arc(0, 0, 1, a - 0.3, a); // marcador sutil
      ctx.moveTo(Math.cos(a - 0.24) * w * 0.41, Math.sin(a - 0.24) * h * 0.23);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.save();
      ctx.translate(nx, ny);
      ctx.scale(depth, depth);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = CLAN_COLS[i];
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -12); ctx.lineTo(10, 9); ctx.lineTo(0, 4); ctx.lineTo(-10, 9);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    for (let j = lasers.length - 1; j >= 0; j--) {
      const l = lasers[j];
      l.life -= 0.055;
      if (l.life <= 0) { lasers.splice(j, 1); continue; }
      ctx.save();
      ctx.globalAlpha = l.life;
      ctx.strokeStyle = l.col;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke();
      ctx.restore();
    }

    rafId = requestAnimationFrame(loop);
  }

  return { init: init, fireClanVolley: fireClanVolley };
})();

/* ============================================================================
   FASE BÔNUS RECREATIVA — MODO PAINTBALL 3D MULTIPLAYER (Sem questões!)
   Controles Teclado: WASD/Setas (Correr/Contornar Bunkers) · Shift (Dash) · Espaço (Tinta!)
   ============================================================================ */
const Paintball3D = (function () {
  let canvas = null, ctx = null, rafId = null, active = false;
  let keys = {}, keydownFn = null, keyupFn = null, lastTs = 0;
  let onSplatCb = null, myCla = "VORTICE", visor = "#00F0FF", hat = "visor";
  let st = null, lw = 760, lh = 420;

  const CLAN_HEX = { VORTICE: "#00F0FF", ECLIPSE: "#FF2A85", FORJA: "#39FF88", RAIJIN: "#FFB800" };
  const RIVAL_CLAS = ["VORTICE", "ECLIPSE", "FORJA", "RAIJIN"];

  function syncDpi() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    lw = r.width > 120 ? Math.round(r.width) : 760;
    lh = Math.round(lw * 0.54);
    if (canvas.width !== Math.round(lw * dpr) || canvas.height !== Math.round(lh * dpr)) {
      canvas.width = Math.round(lw * dpr);
      canvas.height = Math.round(lh * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function proj(x, y, z) {
    if (z <= 0.4) return null;
    const s = 410 / z;
    return { x: lw * 0.5 + x * s, y: lh * 0.38 - y * s, s: s };
  }

  function quad(pts, fill, stroke) {
    const p2 = [];
    for (let i = 0; i < pts.length; i++) {
      const p = proj(pts[i][0], pts[i][1], pts[i][2]);
      if (!p) return;
      p2.push(p);
    }
    ctx.beginPath();
    ctx.moveTo(p2[0].x, p2[0].y);
    for (let j = 1; j < p2.length; j++) ctx.lineTo(p2[j].x, p2[j].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
  }

  function initArena() {
    const rivals = RIVAL_CLAS.filter(function (c) { return c !== myCla; });
    const bots = [];
    for (let i = 0; i < 6; i++) {
      const rc = rivals[i % rivals.length];
      bots.push({
        id: i, cla: rc, col: CLAN_HEX[rc],
        x: (i % 2 === 0 ? -3.5 : 3.5) + (Math.random() - 0.5) * 2,
        z: 9.5 + (i % 3) * 2.4,
        vx: (i % 2 === 0 ? 1 : -1) * (2.6 + Math.random() * 1.5),
        shotT: 0.8 + Math.random() * 1.8,
        hitFlash: 0
      });
    }
    return {
      px: 0, pz: 4.8, dashT: 0, shotCd: 0, myHits: 0, screenSplatter: null,
      bunkers: [
        { x: -3.2, z: 7.4, w: 1.5, stains: [] },
        { x:  0.0, z: 8.6, w: 1.7, stains: [] },
        { x:  3.2, z: 7.4, w: 1.5, stains: [] }
      ],
      balls: [], stains: [], bots: bots
    };
  }

  function step(ts) {
    if (!active || !canvas || !ctx) return;
    syncDpi();
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    const myCol = CLAN_HEX[myCla] || "#00F0FF";

    const spd = (st.dashT > 0 ? 11.5 : 6.8);
    if (st.dashT > 0) st.dashT = Math.max(0, st.dashT - dt);
    if (keys.ArrowLeft || keys.KeyA) st.px -= spd * dt;
    if (keys.ArrowRight || keys.KeyD) st.px += spd * dt;
    if (keys.ArrowUp || keys.KeyW) st.pz += spd * dt;
    if (keys.ArrowDown || keys.KeyS) st.pz -= spd * dt;
    st.px = Math.max(-5.6, Math.min(5.6, st.px));
    st.pz = Math.max(4.0, Math.min(7.0, st.pz));

    st.shotCd = Math.max(0, st.shotCd - dt);
    if (keys.Space && st.shotCd <= 0) {
      st.shotCd = 0.17;
      st.balls.push({ x: st.px, y: -0.9, z: st.pz + 0.5, vx: 0, vz: 24, col: myCol, friendly: true });
      AlunoSFX.play("splat");
    }

    // Fundo Arena Paintball Neon
    const bg = ctx.createLinearGradient(0, 0, 0, lh);
    bg.addColorStop(0, "#100826");
    bg.addColorStop(1, "#091224");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, lw, lh);

    // Chão 3D da Arena
    quad([[-6.4, -2, 3.6], [6.4, -2, 3.6], [6.4, -2, 16.5], [-6.4, -2, 16.5]], "#111A30", "#00F0FF");

    // Manchas de tinta persistentes no chão!
    st.stains.forEach(function (sn) {
      const ps = proj(sn.x, -1.96, sn.z);
      if (ps) {
        ctx.fillStyle = sn.col + "AA";
        ctx.beginPath();
        ctx.ellipse(ps.x, ps.y, Math.max(5, ps.s * 0.42), Math.max(2.5, ps.s * 0.18), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Bots rivais movendo e atirando bolas de tinta!
    st.bots.forEach(function (b) {
      b.x += b.vx * dt;
      if (b.x < -5.2 || b.x > 5.2) b.vx *= -1;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.shotT -= dt;
      if (b.shotT <= 0) {
        b.shotT = 1.4 + Math.random() * 1.6;
        const angX = (st.px - b.x) * 1.2;
        st.balls.push({ x: b.x, y: -0.9, z: b.z - 0.4, vx: angX, vz: -14, col: b.col, friendly: false });
      }
    });

    // Atualiza bolas de tinta 3D + colisões com Bunkers, Bots e Jogador
    for (let i = st.balls.length - 1; i >= 0; i--) {
      const bl = st.balls[i];
      bl.x += bl.vx * dt;
      bl.z += bl.vz * dt;

      // Colisão com Bunkers de cobertura
      let blocked = false;
      for (let k = 0; k < st.bunkers.length; k++) {
        const bk = st.bunkers[k];
        if (Math.abs(bl.z - bk.z) < 0.55 && Math.abs(bl.x - bk.x) < bk.w * 0.55) {
          st.stains.push({ x: bl.x, z: bk.z - 0.25, col: bl.col });
          if (st.stains.length > 60) st.stains.shift();
          bk.stains.push({
            ox: (bl.x - bk.x) / bk.w,
            oy: -1.35 + (Math.random() - 0.5) * 0.45,
            r: 0.14 + Math.random() * 0.10,
            col: bl.col
          });
          if (bk.stains.length > 12) bk.stains.shift();
          blocked = true;
          break;
        }
      }
      if (blocked || bl.z > 16.5 || bl.z < 3.4) { st.balls.splice(i, 1); continue; }

      if (bl.friendly) {
        let hitBot = false;
        for (let j = 0; j < st.bots.length; j++) {
          const b = st.bots[j];
          if (Math.abs(bl.z - b.z) < 0.75 && Math.abs(bl.x - b.x) < 0.75) {
            b.hitFlash = 0.35;
            st.myHits++;
            st.stains.push({ x: b.x, z: b.z, col: myCol });
            if (st.stains.length > 55) st.stains.shift();
            b.x = (Math.random() - 0.5) * 9.5;
            AlunoSFX.play("impact");
            if (onSplatCb) onSplatCb(1);
            hitBot = true;
            break;
          }
        }
        if (hitBot) { st.balls.splice(i, 1); continue; }
      } else {
        if (Math.abs(bl.z - st.pz) < 0.65 && Math.abs(bl.x - st.px) < 0.65 && st.dashT <= 0) {
          st.screenSplatter = { col: bl.col, life: 1.0 };
          AlunoSFX.play("thud");
          st.balls.splice(i, 1);
          continue;
        }
      }
    }

    // Desenha objetos ordenados por profundidade Z (Bots, Bunkers, Bolas, Jogador)
    const renderables = [];
    st.bots.forEach(function (b) { renderables.push({ kind: "bot", z: b.z, obj: b }); });
    st.bunkers.forEach(function (bk) { renderables.push({ kind: "bunker", z: bk.z, obj: bk }); });
    st.balls.forEach(function (bl) { renderables.push({ kind: "ball", z: bl.z, obj: bl }); });
    renderables.push({ kind: "me", z: st.pz });
    renderables.sort(function (a, b) { return b.z - a.z; });

    renderables.forEach(function (r) {
      if (r.kind === "bunker") {
        const bk = r.obj;
        const hw = bk.w * 0.5;
        quad([[bk.x - hw, -2, bk.z], [bk.x + hw, -2, bk.z], [bk.x + hw, -0.75, bk.z], [bk.x - hw, -0.75, bk.z]], "#1E293B", "#94A3B8");
        (bk.stains || []).forEach(function (sb) {
          const ps = proj(bk.x + sb.ox * bk.w, sb.oy, bk.z - 0.03);
          if (ps) {
            ctx.fillStyle = sb.col + "DD";
            ctx.beginPath();
            ctx.arc(ps.x, ps.y, Math.max(4, ps.s * sb.r), 0, Math.PI * 2);
            ctx.fill();
          }
        });
      } else if (r.kind === "bot") {
        const b = r.obj;
        const p = proj(b.x, -1.35, b.z);
        if (p) {
          const sc = Math.max(0.45, p.s / 95);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(sc, sc);
          ctx.fillStyle = b.hitFlash > 0 ? "#FFFFFF" : "#1E293B";
          ctx.strokeStyle = b.col;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(-14, -18, 28, 34, 9); ctx.fill(); ctx.stroke();
          ctx.fillStyle = b.col;
          ctx.fillRect(-9, -12, 18, 6);
          ctx.restore();
        }
      } else if (r.kind === "ball") {
        const bl = r.obj;
        const p = proj(bl.x, bl.y, bl.z);
        if (p) {
          ctx.fillStyle = bl.col;
          ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, p.s * 0.22), 0, Math.PI * 2); ctx.fill();
        }
      } else if (r.kind === "me") {
        const p = proj(st.px, -1.45, st.pz);
        if (p) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = "#0F172A";
          ctx.strokeStyle = myCol;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(-16, -20, 32, 36, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = visor;
          ctx.fillRect(-10, -14, 20, 6);
          // Marcador de mira frontal
          ctx.strokeStyle = myCol;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -42); ctx.stroke();
          ctx.restore();
        }
      }
    });

    // Respingo de tinta na tela quando atingido!
    if (st.screenSplatter && st.screenSplatter.life > 0) {
      st.screenSplatter.life -= dt * 0.85;
      ctx.save();
      ctx.globalAlpha = Math.max(0, st.screenSplatter.life * 0.55);
      ctx.fillStyle = st.screenSplatter.col;
      ctx.beginPath();
      ctx.arc(lw * 0.82, lh * 0.24, 52, 0, Math.PI * 2);
      ctx.arc(lw * 0.86, lh * 0.32, 24, 0, Math.PI * 2);
      ctx.arc(lw * 0.76, lh * 0.30, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Placar local de Splats no canto (estritamente recreativo)
    const paintHudTxt = "PAINTBALL 3D RECREATIVO (SEM NOTA) · SPLATS: " + st.myHits + " · ESPAÇO ATIRA!";
    ctx.font = "800 12.5px system-ui, sans-serif";
    const hudBoxW = Math.max(460, Math.ceil(ctx.measureText(paintHudTxt).width) + 24);
    ctx.fillStyle = "rgba(9,11,20,0.88)";
    ctx.fillRect(12, 10, hudBoxW, 30);
    ctx.strokeStyle = myCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 10, hudBoxW, 30);
    ctx.fillStyle = myCol;
    ctx.fillText(paintHudTxt, 24, 30);

    rafId = requestAnimationFrame(step);
  }

  function mount(canvasEl, profile, onSplat) {
    unmount();
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    myCla = (profile && profile.cla) || "VORTICE";
    visor = getVisorHex(profile && profile.custom && profile.custom.visor);
    hat = (profile && profile.custom && profile.custom.hat) || "visor";
    onSplatCb = onSplat;
    keys = {};
    st = initArena();
    active = true;
    lastTs = 0;

    keydownFn = function (e) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) !== -1) {
        const tag = (e.target && e.target.tagName) || "";
        if (tag !== "INPUT") e.preventDefault();
      }
      if ((e.code === "ShiftLeft" || e.code === "ShiftRight") && st.dashT <= 0) {
        st.dashT = 0.28;
        AlunoSFX.play("laser");
      }
      keys[e.code] = true;
    };
    keyupFn = function (e) { keys[e.code] = false; };
    window.addEventListener("keydown", keydownFn);
    window.addEventListener("keyup", keyupFn);
    rafId = requestAnimationFrame(step);
  }

  function unmount() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (keydownFn) window.removeEventListener("keydown", keydownFn);
    if (keyupFn) window.removeEventListener("keyup", keyupFn);
    keydownFn = null; keyupFn = null;
  }

  return { mount: mount, unmount: unmount };
})();
