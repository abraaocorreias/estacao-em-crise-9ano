/* ============================================================================
   OPERAÇÃO OVERPASS — Motor 3D v2 (HiDPI Retina · Iluminação 3D · 60 FPS)
   5 Jogabilidades 3D por Aula + Saturno 3D Ocluído em Duas Camadas no Telão
   Zero dependências externas · 100% offline para Chromebooks SEDUC-AL
   ============================================================================ */
const OVERPASS_3D_MODES = {
  1: {
    id: "starfox",
    nome: "Star Fox 3D — Anéis de Saturno",
    controles: "WASD/Setas: Pilotar · Espaço: Laser (meteoros = +Energia!) · Shift: Barrel Roll",
    objetivo: "Destrua meteoros para ganhar Energia e atire/atravesse o Portão 3D (A–D) com a resposta certa!"
  },
  2: {
    id: "runner",
    nome: "Overpass Runner 3D (Subway / Crash)",
    controles: "← →/AD: Pistas · ↑/Espaço: Pular TNT · ↓/S: Deslizar Laser · Shift: Giro Crash",
    objetivo: "Pule TNT, deslize sob lasers, gire (Shift) nas Caixas ⚡ (+Energia) e cruze o Portal certo (A–D)!"
  },
  3: {
    id: "fallguys_platforms",
    nome: "Fall Guys 3D — Ponte do Abismo",
    controles: "WASD/Setas: Correr · Espaço: Pular · Shift: Travar Plataforma Agora (+15 Energia!)",
    objetivo: "Corra para a Plataforma (A–D) correta antes da queda — aperte Shift se já souber para ganhar bônus!"
  },
  4: {
    id: "fallguys_carry",
    nome: "Fall Guys 3D — Corrida de Blocos",
    controles: "WASD/Setas: Correr · Espaço: Pegar/Entregar Cubo · Shift: Pular Barra Giratória",
    objetivo: "Pegue o Cubo certo (A–D), pule a barra giratória com Shift e entregue na Zona do seu Clã!"
  },
  5: {
    id: "voxel_forge",
    nome: "Voxel Forge 3D (Estilo Minecraft)",
    controles: "WASD/Setas: Andar na Ilha Voxel · Q/E: Girar Câmera 3D · Espaço: Picareta Neon",
    objetivo: "Caminhe com seu construtor 3D até o Pilar Voxel (A–D) correto e minere com Espaço!"
  },
  6: {
    id: "starfox_finale",
    nome: "Assalto Final 3D — Portal de Saturno",
    controles: "WASD/Setas: Pilotar · Espaço: Mega-Laser · Shift: Barrel Roll",
    objetivo: "Ataque final nos Anéis de Saturno! Rompa os núcleos e ative a Ruptura Pitagórica (D10 · 3×)!"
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
  let keydownFn = null;
  let keyupFn = null;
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
      for (let i = 0; i < 110; i++) {
        stars.push({ x: (Math.random() - 0.5) * 48, y: (Math.random() - 0.5) * 28, z: 2 + Math.random() * 48 });
      }
      const meteors = [];
      for (let m = 0; m < 9; m++) {
        meteors.push({ x: (Math.random() - 0.5) * 13, y: (Math.random() - 0.5) * 5.2, z: 11 + m * 4.2, r: 0.55 + Math.random() * 0.3, rot: Math.random() * 6 });
      }
      return {
        shipX: 0, shipY: -0.9, roll: 0, barrelT: 0,
        lasers: [], stars: stars, meteors: meteors, exhaust: [], sparks: [],
        gatesZ: 35, answeredLock: false, shotCd: 0, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail,
        finale: modeId === "starfox_finale"
      };
    }

    if (modeId === "runner") {
      const obstacles = [];
      for (let k = 0; k < 7; k++) {
        const r = k % 3;
        obstacles.push({
          lane: Math.floor(Math.random() * 4),
          z: 10 + k * 4.8,
          kind: r === 0 ? "tnt" : (r === 1 ? "energy" : "laser_high"),
          hit: false
        });
      }
      return {
        lane: 1, laneX: -1.2, y: 0, vy: 0, slideT: 0, spinT: 0,
        runPhase: 0, trackOffset: 0, speed: 13.0, obstacles: obstacles, sparks: [],
        portalZ: 40, answeredLock: false, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
      };
    }

    if (modeId === "fallguys_platforms") {
      return {
        px: 0, pz: 6.4, py: 0, vy: 0, walkPhase: 0,
        roundTimer: 11.5, collapsed: false, collapseDrop: 0,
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

    if (modeId === "fallguys_carry") {
      return {
        px: 0, pz: 5.2, py: 0, vy: 0, walkPhase: 0, carrying: -1,
        cubes: [
          { pos: 0, x: -4.2, z: 10.6 },
          { pos: 1, x: -1.4, z: 11.9 },
          { pos: 2, x: 1.4,  z: 11.9 },
          { pos: 3, x: 4.2,  z: 10.6 }
        ],
        rivals: [
          { x: -2.5, z: 9.2, vx: 2.1, cor: "#FF2A85" },
          { x: 2.5,  z: 10.2, vx: -1.9, cor: "#00F0FF" }
        ],
        sweeperAng: 0, stunT: 0, sparks: [], answeredLock: false, energyBonus: 0,
        flashMsg: "", flashT: 0, visor: visor, hat: hat, trail: trail
      };
    }

    // voxel_forge (Minecraft 3D com personagem andando pela ilha!)
    return {
      px: -3.6, pz: -1.1, walkPhase: 0,
      selIdx: 0, camAng: 0.32,
      mineAnim: 0, sparks: [],
      answeredLock: false, energyBonus: 0, flashMsg: "", flashT: 0,
      visor: visor, hat: hat, trail: trail
    };
  }

  function triggerOption(posIdx, extraEnergy) {
    if (!state || state.answeredLock || !currentQuestion) return;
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
     1 & 6. STAR FOX 3D — Anéis de Saturno (Meteoros Destrutíveis + Mira Lock-On)
     ------------------------------------------------------------------ */
  function stepStarFox(dt, w, h) {
    const s = state;
    const spd = 8.2;
    if (keys.ArrowLeft || keys.KeyA) { s.shipX -= spd * dt; s.roll = Math.max(-0.58, s.roll - 3.8 * dt); }
    else if (keys.ArrowRight || keys.KeyD) { s.shipX += spd * dt; s.roll = Math.min(0.58, s.roll + 3.8 * dt); }
    else { s.roll *= Math.pow(0.06, dt); }

    if (keys.ArrowUp || keys.KeyW) s.shipY += spd * 0.72 * dt;
    if (keys.ArrowDown || keys.KeyS) s.shipY -= spd * 0.72 * dt;
    s.shipX = Math.max(-5.8, Math.min(5.8, s.shipX));
    s.shipY = Math.max(-2.5, Math.min(2.3, s.shipY));

    if ((keys.ShiftLeft || keys.ShiftRight) && s.barrelT <= 0) {
      s.barrelT = 0.52;
      AlunoSFX.play("crate");
    }
    if (s.barrelT > 0) s.barrelT = Math.max(0, s.barrelT - dt);

    s.shotCd = Math.max(0, s.shotCd - dt);
    if (keys.Space && s.shotCd <= 0 && !s.answeredLock) {
      s.shotCd = 0.19;
      s.lasers.push({ x: s.shipX - 0.58, y: s.shipY - 0.05, z: 3.5 });
      s.lasers.push({ x: s.shipX + 0.58, y: s.shipY - 0.05, z: 3.5 });
      AlunoSFX.play("laser");
    }

    // Céu profundo com nebulosa + Saturno 3D ocluído (metade traseira do anel -> planeta -> metade frontal!)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, s.finale ? "#150622" : "#040814");
    grad.addColorStop(0.55, s.finale ? "#200C33" : "#0A142D");
    grad.addColorStop(1, "#070E20");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const sx = w * 0.5, sy = h * 0.28, pRad = s.finale ? 56 : 44;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.21);
    // Metade traseira dos anéis
    ctx.strokeStyle = s.finale ? "rgba(255,184,0,0.55)" : "rgba(0,240,255,0.42)";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.55, pRad * 0.52, 0, Math.PI, Math.PI * 2); ctx.stroke();
    // Globo esférico 3D de Saturno
    const pg = ctx.createRadialGradient(-pRad * 0.35, -pRad * 0.35, 6, 0, 0, pRad);
    pg.addColorStop(0, "#FFE082");
    pg.addColorStop(0.55, s.finale ? "#D97706" : "#C28538");
    pg.addColorStop(1, "#1E1638");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(0, 0, pRad, 0, Math.PI * 2); ctx.fill();
    // Metade frontal dos anéis passando NA FRENTE do planeta!
    ctx.strokeStyle = s.finale ? "rgba(255,184,0,0.9)" : "rgba(0,240,255,0.78)";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.55, pRad * 0.52, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = "rgba(255,42,133,0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, pRad * 2.88, pRad * 0.60, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();

    // Estrelas com linhas de velocidade warp
    ctx.strokeStyle = "#E2E8F0";
    for (let i = 0; i < s.stars.length; i++) {
      const st = s.stars[i];
      const prevZ = st.z;
      st.z -= 28 * dt;
      if (st.z < 1.1) { st.z = 48; st.x = (Math.random() - 0.5) * 48; st.y = (Math.random() - 0.5) * 28; continue; }
      const p1 = project(st.x, st.y, st.z, w, h, 430, 0.45);
      const p2 = project(st.x, st.y, prevZ + 0.8, w, h, 430, 0.45);
      if (p1 && p2) {
        ctx.globalAlpha = Math.min(0.9, 1.15 - st.z / 48);
        ctx.lineWidth = Math.max(1, 3.2 - st.z * 0.06);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Meteoros 3D octogonais (destrutíveis por laser -> +5 Energia!)
    for (let m = 0; m < s.meteors.length; m++) {
      const mt = s.meteors[m];
      mt.z -= 11.5 * dt;
      mt.rot += 1.8 * dt;
      if (mt.z < 1.6) {
        mt.z = 43; mt.x = (Math.random() - 0.5) * 13; mt.y = (Math.random() - 0.5) * 5.2;
      }
      if (Math.abs(mt.z - 3.3) < 0.75 && Math.hypot(mt.x - s.shipX, mt.y - s.shipY) < 0.95) {
        if (s.barrelT > 0) {
          spawn3DSparks(s, mt.x, mt.y, mt.z, "#00F0FF", 14);
          s.energyBonus += 5;
          s.flashMsg = "BARREL ROLL DEFLECT! (+5 ENERGIA)";
          s.flashT = 0.9;
        } else {
          s.shipX += (s.shipX >= mt.x ? 0.9 : -0.9);
          s.flashMsg = "IMPACTO DE METEORO — USE SHIFT PARA BARREL ROLL!";
          s.flashT = 1.0;
          AlunoSFX.play("thud");
        }
        mt.z = 44;
      }
      const pm = project(mt.x, mt.y, mt.z, w, h, 430, 0.45);
      if (pm) {
        const rad = Math.max(4, mt.r * pm.s);
        ctx.save();
        ctx.translate(pm.x, pm.y);
        ctx.rotate(mt.rot);
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 1.6;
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

    // 4 Portões 3D (A, B, C, D) — se o jogador passar longe das bordas sem escolher, recicla a aproximação!
    const gateXs = [-4.2, -1.4, 1.4, 4.2];
    let lockedGate = -1;
    for (let g = 0; g < 4; g++) {
      if (Math.abs(s.shipX - gateXs[g]) < 1.18 && Math.abs(s.shipY - 0.0) < 1.65) lockedGate = g;
    }

    if (!s.answeredLock) {
      s.gatesZ -= (s.finale ? 4.3 : 3.7) * dt;
      if (s.gatesZ < 3.4) {
        if (lockedGate >= 0) {
          triggerOption(lockedGate, s.energyBonus + 8);
        } else {
          s.gatesZ = 34;
          s.flashMsg = "ALINHE A NAVE OU ATIRE (ESPAÇO) NUM PORTÃO A–D!";
          s.flashT = 1.1;
        }
      }
    }

    // Renderiza Portões 3D com profundidade dupla (túnel 3D)
    for (let g = 0; g < 4; g++) {
      const gx = gateXs[g];
      const gz = Math.max(3.6, s.gatesZ);
      const col = OPT_COLORS[g];
      const isAimed = g === lockedGate;
      const hw = 1.12, hh = 1.52;
      drawQuad3D([[gx - hw, -hh, gz + 1.8], [gx + hw, -hh, gz + 1.8], [gx + hw, hh, gz + 1.8], [gx - hw, hh, gz + 1.8]], null, col + "55", w, h, 430, 0.45, 1.2);
      drawQuad3D([[gx - hw, -hh, gz], [gx + hw, -hh, gz], [gx + hw, hh, gz], [gx - hw, hh, gz]], isAimed ? col + "44" : col + "20", isAimed ? "#FFFFFF" : col, w, h, 430, 0.45, isAimed ? 3.2 : 2.2);
      const center = project(gx, 0.05, gz, w, h, 430, 0.45);
      if (center) {
        const fs = Math.max(15, Math.min(36, center.s * 1.05));
        ctx.font = "900 " + Math.round(fs) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(LETTERS[g], center.x, center.y);
      }
    }

    // Lasers 3D colidindo tanto com Meteoros (+5 Energia!) quanto com os Portões!
    for (let l = s.lasers.length - 1; l >= 0; l--) {
      const lz = s.lasers[l];
      lz.z += 46 * dt;
      let hitMeteor = false;
      for (let m = 0; m < s.meteors.length; m++) {
        const mt = s.meteors[m];
        if (Math.abs(lz.z - mt.z) < 1.5 && Math.hypot(lz.x - mt.x, lz.y - mt.y) < 0.95) {
          spawn3DSparks(s, mt.x, mt.y, mt.z, "#FFB800", 14);
          mt.z = 45;
          s.energyBonus += 5;
          s.flashMsg = "METEORO DESTRUÍDO! (+5 ENERGIA)";
          s.flashT = 0.8;
          hitMeteor = true;
          break;
        }
      }
      if (hitMeteor) { s.lasers.splice(l, 1); continue; }

      if (lz.z >= s.gatesZ - 0.9 && !s.answeredLock) {
        let hitGate = false;
        for (let g = 0; g < 4; g++) {
          if (Math.abs(lz.x - gateXs[g]) < 1.18 && Math.abs(lz.y) < 1.65) {
            spawn3DSparks(s, gateXs[g], lz.y, s.gatesZ, OPT_COLORS[g], 22);
            s.lasers.splice(l, 1);
            triggerOption(g, s.energyBonus + 10);
            hitGate = true;
            break;
          }
        }
        if (hitGate) continue;
      }
      if (lz.z > 48) { s.lasers.splice(l, 1); continue; }
      const p1 = project(lz.x, lz.y, lz.z, w, h, 430, 0.45);
      const p2 = project(lz.x, lz.y, lz.z + 2.6, w, h, 430, 0.45);
      if (p1 && p2) {
        ctx.strokeStyle = s.visor;
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }

    stepSparks(s, dt, w, h, 430, 0.45);

    // Retícula HUD Lock-On
    const aim = project(s.shipX, s.shipY, Math.max(6, s.gatesZ), w, h, 430, 0.45);
    if (aim) {
      ctx.strokeStyle = lockedGate >= 0 ? "#39FF88" : s.visor;
      ctx.lineWidth = lockedGate >= 0 ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, lockedGate >= 0 ? 16 : 12, 0, Math.PI * 2);
      ctx.moveTo(aim.x - 20, aim.y); ctx.lineTo(aim.x + 20, aim.y);
      ctx.moveTo(aim.x, aim.y - 20); ctx.lineTo(aim.x, aim.y + 20);
      ctx.stroke();
      if (lockedGate >= 0) {
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#39FF88";
        ctx.fillText("MIRA TRAVADA [" + LETTERS[lockedGate] + "]", aim.x, aim.y - 22);
      }
    }

    // Nave Starfighter 3D sombreada em múltiplas facetas (Arwing Cyber)
    const sp = project(s.shipX, s.shipY, 3.2, w, h, 430, 0.45);
    if (sp) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      const rot = s.barrelT > 0 ? (s.barrelT / 0.52) * Math.PI * 2 : s.roll;
      ctx.rotate(rot);
      // Escudo cilíndrico durante Barrel Roll
      if (s.barrelT > 0) {
        ctx.strokeStyle = "rgba(0,240,255,0.75)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
      }
      // Asa esquerda e direita com sombreamento diferencial
      ctx.fillStyle = "#1E293B";
      ctx.strokeStyle = s.visor;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-58, 18); ctx.lineTo(-16, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(58, 18); ctx.lineTo(16, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Winglets azuis estilo Star Fox
      ctx.fillStyle = s.visor;
      ctx.beginPath(); ctx.moveTo(-42, 6); ctx.lineTo(-52, -10); ctx.lineTo(-34, 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(42, 6); ctx.lineTo(52, -10); ctx.lineTo(34, 12); ctx.closePath(); ctx.fill();
      // Fuselagem central e canopy translúcido
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(13, 14); ctx.lineTo(0, 22); ctx.lineTo(-13, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.visor;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(7, 4); ctx.lineTo(0, 11); ctx.lineTo(-7, 4); ctx.closePath(); ctx.fill();
      // Chama dupla de pós-combustão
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
     2. OVERPASS RUNNER 3D — Subway Surfers + Crash Bandicoot (TNT + Laser Alto + Giro!)
     ------------------------------------------------------------------ */
  function stepRunner(dt, w, h) {
    const s = state;
    const laneXs = [-3.6, -1.2, 1.2, 3.6];
    s.laneX += (laneXs[s.lane] - s.laneX) * Math.min(1, dt * 15);
    s.runPhase += dt * 15;
    s.trackOffset = (s.trackOffset + s.speed * dt) % 4;

    if (s.y > 0 || s.vy !== 0) {
      s.y += s.vy * dt;
      s.vy -= 28 * dt;
      if (s.y <= 0) { s.y = 0; s.vy = 0; }
    }
    if (s.slideT > 0) s.slideT = Math.max(0, s.slideT - dt);
    if (s.spinT > 0) s.spinT = Math.max(0, s.spinT - dt);

    // Horizonte Synthwave / Cyberpunk
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#08091A");
    bg.addColorStop(0.45, "#1E1038");
    bg.addColorStop(1, "#0B1224");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sol listrado cyber no horizonte
    ctx.save();
    ctx.fillStyle = "rgba(255,42,133,0.28)";
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, 48, Math.PI, 0); ctx.fill();
    ctx.restore();

    // Pista 3D de 4 faixas + travessas de velocidade
    drawQuad3D([[-5.2, -2.0, 2.0], [5.2, -2.0, 2.0], [5.2, -2.0, 44], [-5.2, -2.0, 44]], "#0F172A", "#00F0FF", w, h, 430, 0.42, 2.2);
    for (let l = 0; l < 4; l++) {
      const lx1 = -4.8 + l * 2.4, lx2 = lx1 + 2.4;
      drawQuad3D([[lx1, -1.98, 2.0], [lx2, -1.98, 2.0], [lx2, -1.98, 44], [lx1, -1.98, 44]], OPT_COLORS[l] + "14", OPT_COLORS[l] + "55", w, h, 430, 0.42, 1.1);
    }
    ctx.strokeStyle = "rgba(0,240,255,0.22)";
    ctx.lineWidth = 1.5;
    for (let tz = 4 - s.trackOffset; tz < 42; tz += 4) {
      if (tz < 2.2) continue;
      const pL = project(-5.0, -1.97, tz, w, h, 430, 0.42);
      const pR = project(5.0, -1.97, tz, w, h, 430, 0.42);
      if (pL && pR) { ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke(); }
    }

    // Obstáculos 3D: TNT (Pular), Caixa ⚡ (Quebrar/Girar) e Feixe Laser Alto (Deslizar ↓!)
    s.obstacles.sort(function (a, b) { return b.z - a.z; });
    for (let i = 0; i < s.obstacles.length; i++) {
      const c = s.obstacles[i];
      c.z -= s.speed * dt;
      if (c.z < 1.8) {
        c.z = 36 + Math.random() * 6;
        c.lane = Math.floor(Math.random() * 4);
        const r = Math.random();
        c.kind = r < 0.34 ? "tnt" : (r < 0.68 ? "energy" : "laser_high");
        c.hit = false;
      }
      const cx = laneXs[c.lane];
      if (!c.hit && Math.abs(c.z - 3.6) < 0.85 && c.lane === s.lane) {
        if (c.kind === "energy") {
          c.hit = true;
          const bonus = s.spinT > 0 ? 15 : 10;
          s.energyBonus += bonus;
          spawn3DSparks(s, cx, -1.2, 3.8, "#FFB800", 16);
          s.flashMsg = "+" + bonus + " ENERGIA (CAIXA CRASH QUEBRADA!)";
          s.flashT = 0.9;
          AlunoSFX.play("crate");
        } else if (c.kind === "tnt" && s.y < 0.85) {
          c.hit = true;
          spawn3DSparks(s, cx, -1.2, 3.8, "#FF3B5C", 18);
          s.flashMsg = "BOOM! PULE AS CAIXAS TNT COM ↑ OU ESPAÇO!";
          s.flashT = 1.0;
          AlunoSFX.play("thud");
        } else if (c.kind === "laser_high" && s.slideT <= 0) {
          c.hit = true;
          s.flashMsg = "FEIXE LASER ALTO! DESLIZE COM ↓ OU S!";
          s.flashT = 1.0;
          AlunoSFX.play("thud");
        }
      }
      if (!c.hit) {
        if (c.kind === "tnt") {
          drawCube3D(cx, -1.35, c.z, 1.2, 1.2, 1.2, "#FF5252", "#D32F2F", "#8E1B1B", w, h, 430, 0.42, "TNT");
        } else if (c.kind === "energy") {
          drawCube3D(cx, -1.35, c.z, 1.2, 1.2, 1.2, "#FFE082", "#FFB800", "#B27A00", w, h, 430, 0.42, "⚡");
        } else {
          // Barreira Laser Alta (passa deslizando por baixo!)
          drawQuad3D([[cx - 1.05, -0.55, c.z], [cx + 1.05, -0.55, c.z], [cx + 1.05, 0.45, c.z], [cx - 1.05, 0.45, c.z]], "rgba(255,42,133,0.42)", "#FF2A85", w, h, 430, 0.42, 2.5);
        }
      }
    }

    // Muralha de Portais 3D (A, B, C, D)
    if (!s.answeredLock) {
      s.portalZ -= (s.speed * 0.33) * dt;
      if (s.portalZ < 3.6) {
        spawn3DSparks(s, laneXs[s.lane], -0.8, 4.0, OPT_COLORS[s.lane], 20);
        triggerOption(s.lane, s.energyBonus);
      }
    }
    const pz = Math.max(3.8, s.portalZ);
    for (let g = 0; g < 4; g++) {
      const gx = laneXs[g];
      const col = OPT_COLORS[g];
      const activeLane = g === s.lane;
      drawQuad3D([[gx - 1.06, -2.0, pz], [gx + 1.06, -2.0, pz], [gx + 1.06, 1.45, pz], [gx - 1.06, 1.45, pz]], activeLane ? col + "42" : col + "22", activeLane ? "#FFFFFF" : col, w, h, 430, 0.42, activeLane ? 3.0 : 2.0);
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

    const bob = s.y === 0 ? Math.abs(Math.sin(s.runPhase)) * 0.16 : 0;
    drawCustomCharacter(s.laneX, -1.6 + s.y + bob, 3.6, {
      hScale: s.slideT > 0 ? 0.52 : 1.0,
      visor: s.visor, hat: s.hat,
      walkPhase: s.y === 0 ? s.runPhase : 0,
      spinT: s.spinT
    }, w, h, 430, 0.42);
  }

  /* ------------------------------------------------------------------
     3. FALL GUYS 3D — Ponte do Abismo (Tremor + Travar Rápido com Shift!)
     ------------------------------------------------------------------ */
  function stepFallGuysPlatforms(dt, w, h) {
    const s = state;
    const spd = 6.5;
    let moving = false;
    if (!s.collapsed) {
      if (keys.ArrowLeft || keys.KeyA) { s.px -= spd * dt; moving = true; }
      if (keys.ArrowRight || keys.KeyD) { s.px += spd * dt; moving = true; }
      if (keys.ArrowUp || keys.KeyW) { s.pz += spd * dt; moving = true; }
      if (keys.ArrowDown || keys.KeyS) { s.pz -= spd * dt; moving = true; }
      s.px = Math.max(-5.6, Math.min(5.6, s.px));
      s.pz = Math.max(4.6, Math.min(14.0, s.pz));
      if (keys.Space && s.py === 0) { s.vy = 10.8; AlunoSFX.play("laser"); }
    }
    if (moving) s.walkPhase += dt * 14;
    if (s.py > 0 || s.vy !== 0) {
      s.py += s.vy * dt;
      s.vy -= 26 * dt;
      if (s.py <= 0) { s.py = 0; s.vy = 0; }
    }

    const platCenters = [-4.2, -1.4, 1.4, 4.2];
    let curPlat = 0, minD = 99;
    for (let i = 0; i < 4; i++) {
      const d = Math.abs(s.px - platCenters[i]);
      if (d < minD) { minD = d; curPlat = i; }
    }

    if (!s.collapsed && !s.answeredLock) {
      s.roundTimer = Math.max(0, s.roundTimer - dt);
      if (s.roundTimer <= 0) {
        s.collapsed = true;
        triggerOption(curPlat, 8);
      }
    } else if (s.collapsed) {
      s.collapseDrop += 15 * dt;
    }

    // Abismo Neon Slime (Fall Guys aesthetic)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#14092E");
    bg.addColorStop(0.75, "#0B1026");
    bg.addColorStop(1, "#2A0934");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const correctPos = currentQuestion ? currentOrder.indexOf(Number(currentQuestion.correta)) : 0;
    const warningShake = (!s.collapsed && s.roundTimer < 3.0) ? Math.sin(performance.now() * 0.06) * 0.08 : 0;

    for (let p = 0; p < 4; p++) {
      const cx = platCenters[p] + (p !== correctPos ? warningShake : 0);
      const dropY = (s.collapsed && p !== correctPos) ? -s.collapseDrop : 0;
      const col = OPT_COLORS[p];
      const isPlayerOn = p === curPlat;
      // Espessura 3D da plataforma
      drawCube3D(cx, -2.05 + dropY, 9.4, 2.45, 0.45, 9.2, isPlayerOn ? col + "66" : col + "33", col + "88", "#1E293B", w, h, 420, 0.36, "");
      const cp = project(cx, -1.72 + dropY, 8.8, w, h, 420, 0.36);
      if (cp) {
        ctx.font = "900 30px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(LETTERS[p], cp.x, cp.y);
      }
    }

    // Bots da turma correndo e escolhendo plataformas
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

    ctx.fillStyle = "rgba(9,11,20,0.86)";
    ctx.fillRect(w * 0.5 - 175, 10, 350, 32);
    ctx.strokeStyle = s.roundTimer < 3.5 ? "#FF3B5C" : "#FFB800";
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.5 - 175, 10, 350, 32);
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = s.roundTimer < 3.5 ? "#FF3B5C" : "#FFB800";
    ctx.fillText(
      s.collapsed ? "PLATAFORMAS DESABANDO!" : ("QUEDA EM " + s.roundTimer.toFixed(1) + "s · PLATAFORMA [" + LETTERS[curPlat] + "] · SHIFT TRAVA JÁ!"),
      w * 0.5, 30
    );
  }

  /* ------------------------------------------------------------------
     4. FALL GUYS 3D — Corrida de Blocos (Colisão Real com Barra Giratória + Pulo Shift!)
     ------------------------------------------------------------------ */
  function stepFallGuysCarry(dt, w, h) {
    const s = state;
    s.sweeperAng += dt * 1.55;
    if (s.stunT > 0) s.stunT = Math.max(0, s.stunT - dt);

    if (s.py > 0 || s.vy !== 0) {
      s.py += s.vy * dt;
      s.vy -= 26 * dt;
      if (s.py <= 0) { s.py = 0; s.vy = 0; }
    }

    const spd = s.carrying >= 0 ? 5.4 : 7.0;
    let moving = false;
    if (s.stunT <= 0 && !s.answeredLock) {
      if (keys.ArrowLeft || keys.KeyA) { s.px -= spd * dt; moving = true; }
      if (keys.ArrowRight || keys.KeyD) { s.px += spd * dt; moving = true; }
      if (keys.ArrowUp || keys.KeyW) { s.pz += spd * dt; moving = true; }
      if (keys.ArrowDown || keys.KeyS) { s.pz -= spd * dt; moving = true; }
      s.px = Math.max(-5.5, Math.min(5.5, s.px));
      s.pz = Math.max(4.2, Math.min(13.8, s.pz));
      if ((keys.ShiftLeft || keys.ShiftRight) && s.py === 0) {
        s.vy = 10.5;
        AlunoSFX.play("laser");
      }
    }
    if (moving) s.walkPhase += dt * 14;

    // Colisão real com a barra giratória rosa (pule com Shift para não ser derrubado!)
    const bx = Math.cos(s.sweeperAng) * 4.6;
    const bz = Math.sin(s.sweeperAng) * 1.5;
    // Distância do jogador (px, pz) ao segmento [(-bx, 8.4-bz), (bx, 8.4+bz)]
    const segLen2 = (2 * bx) * (2 * bx) + (2 * bz) * (2 * bz);
    if (segLen2 > 0.1 && s.py < 0.7 && s.stunT <= 0 && !s.answeredLock) {
      const tProj = Math.max(0, Math.min(1, ((s.px + bx) * (2 * bx) + (s.pz - (8.4 - bz)) * (2 * bz)) / segLen2));
      const nearX = -bx + tProj * (2 * bx);
      const nearZ = (8.4 - bz) + tProj * (2 * bz);
      if (Math.hypot(s.px - nearX, s.pz - nearZ) < 0.62) {
        s.stunT = 0.75;
        s.pz = Math.max(4.3, s.pz - 1.1);
        s.flashMsg = "DERRUBADO PELA BARRA! USE SHIFT PARA PULAR POR CIMA!";
        s.flashT = 1.0;
        AlunoSFX.play("thud");
      }
    }

    ctx.fillStyle = "#080D1C";
    ctx.fillRect(0, 0, w, h);

    // Tabuleiro 3D com grade cartesiana
    drawQuad3D([[-6, -2, 3.8], [6, -2, 3.8], [6, -2, 14.5], [-6, -2, 14.5]], "#0E172E", "#00F0FF", w, h, 420, 0.34, 2);
    ctx.strokeStyle = "rgba(0,240,255,0.16)";
    ctx.lineWidth = 1;
    for (let gx = -4; gx <= 4; gx += 2) {
      const g1 = project(gx, -1.98, 4.0, w, h, 420, 0.34);
      const g2 = project(gx, -1.98, 14.2, w, h, 420, 0.34);
      if (g1 && g2) { ctx.beginPath(); ctx.moveTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y); ctx.stroke(); }
    }

    // Zona de Entrega do Clã
    drawQuad3D([[-3.2, -1.95, 4.0], [3.2, -1.95, 4.0], [3.2, -1.95, 6.2], [-3.2, -1.95, 6.2]], "rgba(57,255,136,0.28)", "#39FF88", w, h, 420, 0.34, 2.6);
    const dz = project(0, -1.88, 5.0, w, h, 420, 0.34);
    if (dz) {
      ctx.font = "800 12.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#39FF88";
      ctx.fillText("ZONA DE ENTREGA DO CLÃ (ESPAÇO)", dz.x, dz.y);
    }

    // Poste central + Barra Giratória 3D
    drawCube3D(0, -1.35, 8.4, 0.55, 1.2, 0.55, "#FFB800", "#D97706", "#92400E", w, h, 420, 0.34, "");
    const pA = project(-bx, -1.15, 8.4 - bz, w, h, 420, 0.34);
    const pB = project(bx, -1.15, 8.4 + bz, w, h, 420, 0.34);
    if (pA && pB) {
      ctx.strokeStyle = "#FF2A85";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
    }

    // Rivais patrulhando
    s.rivals.forEach(function (rv) {
      rv.x += rv.vx * dt;
      if (rv.x > 4.6 || rv.x < -4.6) rv.vx *= -1;
      drawCustomCharacter(rv.x, -1.38, rv.z, { scale: 0.85, visor: rv.cor, hat: "hood", walkPhase: performance.now() * 0.01 }, w, h, 420, 0.34);
    });

    // Cubos 3D (A, B, C, D)
    s.cubes.forEach(function (cb) {
      const cx = s.carrying === cb.pos ? s.px : cb.x;
      const cz = s.carrying === cb.pos ? s.pz : cb.z;
      const cy = s.carrying === cb.pos ? (0.45 + s.py) : -1.35;
      drawCube3D(cx, cy, cz, 1.25, 1.25, 1.25, OPT_COLORS[cb.pos], OPT_COLORS[cb.pos], "#1E293B", w, h, 420, 0.34, LETTERS[cb.pos]);
    });

    stepSparks(s, dt, w, h, 420, 0.34);

    drawCustomCharacter(s.px, -1.38 + s.py, s.pz, {
      visor: s.visor, hat: s.hat, walkPhase: s.walkPhase, stunned: s.stunT > 0
    }, w, h, 420, 0.34);

    ctx.fillStyle = "rgba(9,11,20,0.86)";
    ctx.fillRect(14, 10, 410, 28);
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#00F0FF";
    ctx.fillText(
      s.carrying >= 0
        ? "BLOCO [" + LETTERS[s.carrying] + "] NA MÃO — PULE A BARRA (SHIFT) E ENTREGUE NO VERDE (ESPAÇO)!"
        : "CORRA ATÉ UM BLOCO (A–D) E APERTE ESPAÇO · SHIFT PULA A BARRA ROSA!",
      22, 28
    );
  }

  /* ------------------------------------------------------------------
     5. VOXEL FORGE 3D — Minecraft (Personagem c/ Picareta andando na Ilha Voxel!)
     ------------------------------------------------------------------ */
  function stepVoxelForge(dt, w, h) {
    const s = state;
    if (keys.KeyQ) s.camAng -= 1.45 * dt;
    if (keys.KeyE) s.camAng += 1.45 * dt;
    if (s.mineAnim > 0) s.mineAnim = Math.max(0, s.mineAnim - dt * 3.8);

    // Movimento livre em 3D pela ilha com WASD/Setas!
    const spd = 6.0;
    let moving = false;
    if (!s.answeredLock) {
      if (keys.ArrowLeft || keys.KeyA) { s.px -= spd * dt; moving = true; }
      if (keys.ArrowRight || keys.KeyD) { s.px += spd * dt; moving = true; }
      if (keys.ArrowUp || keys.KeyW) { s.pz += spd * dt; moving = true; }
      if (keys.ArrowDown || keys.KeyS) { s.pz -= spd * dt; moving = true; }
      s.px = Math.max(-4.8, Math.min(4.8, s.px));
      s.pz = Math.max(-2.2, Math.min(2.2, s.pz));
    }
    if (moving) s.walkPhase += dt * 14;

    // Seleciona automaticamente o pilar mais próximo do construtor!
    const pillarXs = [-3.6, -1.2, 1.2, 3.6];
    let nearest = 0, bestD = 99;
    for (let i = 0; i < 4; i++) {
      const d = Math.hypot(s.px - pillarXs[i], s.pz - 0.3);
      if (d < bestD) { bestD = d; nearest = i; }
    }
    s.selIdx = nearest;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0D1B2E");
    bg.addColorStop(1, "#080E1A");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cosA = Math.cos(s.camAng), sinA = Math.sin(s.camAng);
    function rot(x, z) { return [x * cosA - z * sinA, x * sinA + z * cosA + 11.8]; }

    // Ilha composta de blocos Voxel 3D reais (camada de terra/grama cyber)
    const floorPts = [[-5.6, -2.8], [5.6, -2.8], [5.6, 2.8], [-5.6, 2.8]].map(function (pt) {
      const r = rot(pt[0], pt[1]);
      return [r[0], -2.0, r[1]];
    });
    drawQuad3D(floorPts, "#143328", "#39FF88", w, h, 430, 0.44, 2.2);

    // Árvore Voxel decorativa no canto da ilha
    const tr = rot(-4.8, 1.9);
    drawCube3D(tr[0], -1.4, tr[1], 0.65, 1.2, 0.65, "#92400E", "#78350F", "#451A03", w, h, 430, 0.44, "");
    drawCube3D(tr[0], -0.3, tr[1], 1.5, 1.2, 1.5, "#39FF88", "#10B981", "#047857", w, h, 430, 0.44, "");

    // 4 Pilares Voxel de Minério (A, B, C, D) ordenados por profundidade Z
    const items = pillarXs.map(function (lx, idx) {
      const r = rot(lx, 0.3);
      return { kind: "pillar", idx: idx, x: r[0], z: r[1] };
    });
    const prPlayer = rot(s.px, s.pz);
    items.push({ kind: "player", x: prPlayer[0], z: prPlayer[1] });
    items.sort(function (a, b) { return b.z - a.z; });

    items.forEach(function (it) {
      if (it.kind === "player") {
        drawCustomCharacter(it.x, -1.42, it.z, {
          visor: s.visor, hat: s.hat, walkPhase: s.walkPhase,
          pickaxe: true, mineAnim: s.mineAnim
        }, w, h, 430, 0.44);
        return;
      }
      const isSel = it.idx === s.selIdx;
      const col = OPT_COLORS[it.idx];
      const blocks = isSel ? 3 : 2;
      for (let b = 0; b < blocks; b++) {
        const lift = (isSel && b === blocks - 1) ? Math.sin(s.mineAnim * Math.PI) * 0.45 : 0;
        drawCube3D(it.x, -1.38 + b * 1.12 + lift, it.z, 1.1, 1.1, 1.1, col, isSel ? "#FFFFFF" : col + "CC", "#1E293B", w, h, 430, 0.44, b === blocks - 1 ? LETTERS[it.idx] : "");
      }
      if (isSel && currentQuestion) {
        const pTop = project(it.x, -1.38 + blocks * 1.12 + 0.95, it.z, w, h, 430, 0.44);
        if (pTop) {
          const alt = String(currentQuestion.alternativas[currentOrder[it.idx]] || "");
          ctx.font = "800 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText("[" + LETTERS[it.idx] + "] " + (alt.length > 26 ? alt.slice(0, 24) + "…" : alt), pTop.x, pTop.y);
        }
      }
    });

    stepSparks(s, dt, w, h, 430, 0.44);

    ctx.fillStyle = "rgba(9,11,20,0.86)";
    ctx.fillRect(14, 10, 415, 28);
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#39FF88";
    ctx.fillText("ALVO DA PICARETA: [" + LETTERS[s.selIdx] + "] · WASD ANDA · Q/E GIRA · ESPAÇO MINERA!", 22, 28);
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
    else if (mode === "fallguys_carry") stepFallGuysCarry(dt, w, h);
    else stepVoxelForge(dt, w, h);

    if (state && state.flashT > 0) {
      state.flashT = Math.max(0, state.flashT - dt);
      ctx.fillStyle = "rgba(9,11,20,0.90)";
      ctx.fillRect(w * 0.5 - 235, h - 44, 470, 32);
      ctx.strokeStyle = "#FFB800";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - 235, h - 44, 470, 32);
      ctx.font = "800 12.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(state.flashMsg, w * 0.5, h - 28);
    }

    rafId = requestAnimationFrame(frame);
  }

  function handleDiscreteKey(code) {
    if (!active || !state || state.answeredLock) return;
    if (mode === "runner") {
      if ((code === "ArrowLeft" || code === "KeyA") && state.lane > 0) state.lane--;
      if ((code === "ArrowRight" || code === "KeyD") && state.lane < 3) state.lane++;
      if ((code === "ArrowUp" || code === "KeyW" || code === "Space") && state.y === 0) {
        state.vy = 11.8; AlunoSFX.play("laser");
      }
      if (code === "ArrowDown" || code === "KeyS") state.slideT = 0.60;
      if (code === "ShiftLeft" || code === "ShiftRight") {
        state.spinT = 0.45; AlunoSFX.play("crate");
      }
    } else if (mode === "fallguys_platforms") {
      if (code === "ShiftLeft" || code === "ShiftRight") {
        const platCenters = [-4.2, -1.4, 1.4, 4.2];
        let curPlat = 0, minD = 99;
        for (let i = 0; i < 4; i++) {
          const d = Math.abs(state.px - platCenters[i]);
          if (d < minD) { minD = d; curPlat = i; }
        }
        state.collapsed = true;
        triggerOption(curPlat, 15);
      }
    } else if (mode === "fallguys_carry" && code === "Space") {
      if (state.carrying >= 0) {
        if (state.pz <= 6.5 && Math.abs(state.px) <= 3.4) {
          spawn3DSparks(state, state.px, -1.0, state.pz, "#39FF88", 22);
          triggerOption(state.carrying, 15);
        } else {
          const cb = state.cubes[state.carrying];
          cb.x = state.px; cb.z = state.pz;
          state.carrying = -1;
        }
      } else {
        for (let i = 0; i < state.cubes.length; i++) {
          const cb = state.cubes[i];
          if (Math.hypot(cb.x - state.px, cb.z - state.pz) < 1.95) {
            state.carrying = cb.pos;
            AlunoSFX.play("crate");
            break;
          }
        }
      }
    } else if (mode === "voxel_forge" && code === "Space") {
      state.mineAnim = 1;
      const cosA = Math.cos(state.camAng), sinA = Math.sin(state.camAng);
      const lx = [-3.6, -1.2, 1.2, 3.6][state.selIdx];
      spawn3DSparks(state, lx * cosA - 0.3 * sinA, 0.8, lx * sinA + 0.3 * cosA + 11.8, OPT_COLORS[state.selIdx], 20);
      triggerOption(state.selIdx, 12);
    }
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
    window.addEventListener("keydown", keydownFn);
    window.addEventListener("keyup", keyupFn);
    rafId = requestAnimationFrame(frame);
  }

  function unmount() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (keydownFn) window.removeEventListener("keydown", keydownFn);
    if (keyupFn) window.removeEventListener("keyup", keyupFn);
    keydownFn = null;
    keyupFn = null;
  }

  return { mount: mount, unmount: unmount };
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
