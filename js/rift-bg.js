/* ============================================================
   Party Night — 소환사의 협곡 배경 (Canvas 2D)

   예전 배경(떠다니는 유리 조각)은 경기와 관계가 없어 보였습니다.
   지금은 화면 뒤에 '비스듬히 눕힌 소환사의 협곡'이 깔리고, 그 위에서 경기가 돌아갑니다.
     · 세 라인(탑·미드·봇)과 강, 양 팀 포탑·넥서스, 드래곤·바론 둥지, 정글 캠프
     · 양쪽 넥서스에서 미니언 웨이브가 나와 라인 가운데서 부딪힙니다.
     · 열 명의 챔피언(파랑 5 · 빨강 5)이 라인과 정글을 오가고,
       몇 초마다 드래곤·바론·미드에 모여 한타를 벌입니다(스킬 궤적·핑).
   좌표는 지도 기준 0~1 입니다. 파랑 기지는 왼쪽 아래, 빨강 기지는 오른쪽 위.
   화면에는 45° 돌리고 세로로 눕혀(원근) 파랑 기지가 아래, 빨강 기지가 위에 오게 그립니다.

   동작 줄이기: 한 장면만 그리고 멈춥니다. 탭이 숨으면 멈춥니다.
   ============================================================ */
(() => {
  'use strict';
  const cv = document.querySelector('[data-rift]');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BLUE = '#69A8FF', RED = '#FF6B91', GOLD = '#FFD166', VIOLET = '#9C86FF';
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  /* ---------- 지도 ---------- */
  const BASE = { blue: [0.1, 0.9], red: [0.9, 0.1] };
  const LANES = {
    top: [BASE.blue, [0.1, 0.1], BASE.red],
    mid: [BASE.blue, BASE.red],
    bot: [BASE.blue, [0.9, 0.9], BASE.red]
  };
  /* 폴리라인 위 t(0=파랑 기지, 1=빨강 기지) 지점 */
  const laneLen = {};
  Object.keys(LANES).forEach(k => {
    const p = LANES[k]; let L = 0; const seg = [];
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      seg.push(d); L += d;
    }
    laneLen[k] = { seg, L };
  });
  function lanePt(k, t) {
    const p = LANES[k], { seg, L } = laneLen[k];
    let d = Math.max(0, Math.min(1, t)) * L;
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) {
        const r = seg[i] ? d / seg[i] : 0;
        return [p[i][0] + (p[i + 1][0] - p[i][0]) * r, p[i][1] + (p[i + 1][1] - p[i][1]) * r];
      }
      d -= seg[i];
    }
    return p[p.length - 1];
  }

  const TOWER_T = [0.13, 0.27, 0.4];
  const DRAGON = [0.69, 0.71], BARON = [0.31, 0.29];
  const CAMPS = [
    [0.25, 0.47], [0.27, 0.6], [0.36, 0.67], [0.45, 0.78], [0.55, 0.66],   /* 파랑 정글 */
    [0.75, 0.53], [0.73, 0.4], [0.64, 0.33], [0.55, 0.22], [0.45, 0.34]    /* 빨강 정글 */
  ];

  /* ---------- 화면 투영 ---------- */
  let W = 0, H = 0, DPR = 1, S = 1, CX = 0, CY = 0;
  const TILT = 0.6;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    /* 두 기지(위·아래)와 탑·봇 모서리(좌·우)가 화면 안에 들어오는 크기 */
    S = Math.min(Math.max(W * 0.6, H * 1.2), W * 0.85);
    CX = W / 2; CY = H * 0.52;
  }
  /* 지도 (x,y) → 화면. 스크롤에 따라 아주 천천히 돌아 깊이감을 줍니다. */
  let spin = 0;
  function P(pt) {
    const u = pt[0] - 0.5, v = pt[1] - 0.5;
    const c = Math.cos(Math.PI / 4 + spin), s = Math.sin(Math.PI / 4 + spin);
    const Xr = u * c + v * s;            /* 45° 돌려 파랑 기지가 아래로 */
    const Yr = -u * s + v * c;
    return [CX + Xr * S, CY + Yr * S * TILT];
  }
  /* 가까울수록(화면 아래) 조금 크게 */
  const depth = pt => { const y = P(pt)[1]; return 0.75 + 0.5 * Math.max(0, Math.min(1, y / H)); };

  /* ---------- 경기 상태 ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* 미니언 웨이브 — 라인마다 양쪽에서 나와 가운데서 부딪힙니다. */
  const waves = [];
  function spawnWaves(now) {
    ['top', 'mid', 'bot'].forEach((lane, i) => {
      waves.push({ lane, team: 'blue', born: now + i * 400, meet: rnd(0.44, 0.5) });
      waves.push({ lane, team: 'red', born: now + i * 400, meet: rnd(0.5, 0.56) });
    });
  }
  const WAVE_TRAVEL = 7000, WAVE_FIGHT = 2600;

  /* 챔피언 */
  const ROLES = ['top', 'jg', 'mid', 'bot', 'sup'];
  const champs = [];
  ['blue', 'red'].forEach(team => ROLES.forEach(role => {
    const c = { team, role, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hp: 1, next: 0, ring: 0 };
    champs.push(c);
  }));
  function homeSpot(c) {
    const f = c.team === 'blue' ? rnd(0.3, 0.46) : rnd(0.54, 0.7);
    if (c.role === 'jg') {
      const camps = c.team === 'blue' ? CAMPS.slice(0, 5) : CAMPS.slice(5);
      return camps[Math.floor(Math.random() * camps.length)];
    }
    const lane = c.role === 'sup' ? 'bot' : c.role;
    const p = lanePt(lane, f);
    return [p[0] + rnd(-0.02, 0.02), p[1] + rnd(-0.02, 0.02)];
  }
  champs.forEach(c => { const h = homeSpot(c); c.x = c.tx = h[0]; c.y = c.ty = h[1]; });

  /* 한타 */
  let fight = null;
  const shots = [];      /* 스킬 궤적 */
  const pings = [];      /* 퍼지는 고리 */
  const sparks = [];     /* 불꽃 */
  let nextFight = 0;
  const SPOTS = [
    { at: DRAGON, kind: 'dragon' },
    { at: BARON, kind: 'baron' },
    { at: [0.5, 0.5], kind: 'mid' },
    { at: lanePt('bot', 0.5), kind: 'lane' },
    { at: lanePt('top', 0.5), kind: 'lane' }
  ];
  let objFlash = { dragon: 0, baron: 0 };

  function startFight(now) {
    const s = SPOTS[Math.floor(Math.random() * SPOTS.length)];
    fight = { at: s.at, kind: s.kind, start: now, end: now + 5200 };
    pings.push({ x: s.at[0], y: s.at[1], born: now, color: GOLD, r: 0.09 });
    champs.forEach(c => {
      const side = c.team === 'blue' ? 1 : -1;
      c.tx = s.at[0] + rnd(-0.05, 0.05) - side * 0.03;
      c.ty = s.at[1] + rnd(-0.05, 0.05) + side * 0.03;
      c.hp = 1;
    });
  }
  function endFight(now) {
    const winner = Math.random() < 0.5 ? 'blue' : 'red';
    if (fight.kind === 'dragon' || fight.kind === 'baron') {
      objFlash[fight.kind] = now;
      pings.push({ x: fight.at[0], y: fight.at[1], born: now, color: winner === 'blue' ? BLUE : RED, r: 0.14 });
    }
    champs.forEach(c => { const h = homeSpot(c); c.tx = h[0]; c.ty = h[1]; c.next = now + rnd(2500, 5000); });
    fight = null;
    nextFight = now + rnd(6000, 9000);
  }

  function shoot(now) {
    const a = champs[Math.floor(Math.random() * champs.length)];
    const foes = champs.filter(c => c.team !== a.team);
    const b = foes[Math.floor(Math.random() * foes.length)];
    shots.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, born: now, dur: rnd(380, 620), color: a.team === 'blue' ? BLUE : RED, target: b });
  }

  /* ---------- 그리기 ---------- */
  function line(pts, w, color) {
    ctx.beginPath();
    pts.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke();
  }
  function diamondAt(pt, r, fill, glow) {
    const q = P(pt); const k = depth(pt);
    ctx.save();
    ctx.translate(q[0], q[1]);
    ctx.shadowColor = glow; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -r * k); ctx.lineTo(r * k * 0.8, 0); ctx.lineTo(0, r * k * 0.7); ctx.lineTo(-r * k * 0.8, 0); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
  }

  function drawMap(now) {
    /* 협곡 바닥 — 마름모 */
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(P);
    const g = ctx.createLinearGradient(0, corners[0][1], 0, corners[2][1]);
    ctx.beginPath(); corners.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
    g.addColorStop(0, 'rgba(255,107,145,.05)'); g.addColorStop(.5, 'rgba(120,96,255,.05)'); g.addColorStop(1, 'rgba(105,168,255,.07)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(201,166,255,.16)'; ctx.stroke();

    /* 바닥 격자 */
    for (let i = 1; i < 10; i++) {
      line([[i / 10, 0], [i / 10, 1]], 1, 'rgba(201,166,255,.04)');
      line([[0, i / 10], [1, i / 10]], 1, 'rgba(201,166,255,.04)');
    }

    /* 강 — 왼쪽 위에서 오른쪽 아래로, 물결이 흐릅니다 */
    const river = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const off = Math.sin(t * Math.PI * 3 + now / 2400) * 0.012;
      river.push([t + off, t - off]);
    }
    line(river, 26 * S / 1000, 'rgba(110,190,255,.07)');
    ctx.setLineDash([3, 14]); ctx.lineDashOffset = -now / 40;
    line(river, 2, 'rgba(150,210,255,.28)');
    ctx.setLineDash([]);

    /* 라인 — 넓은 빛 + 가는 심 */
    Object.keys(LANES).forEach(k => {
      line(LANES[k], 22 * S / 1000, 'rgba(156,134,255,.10)');
      line(LANES[k], 2, 'rgba(201,166,255,.5)');
    });

    /* 정글 캠프 */
    CAMPS.forEach((c, i) => {
      const q = P(c); const k = depth(c);
      const a = 0.25 + 0.15 * Math.sin(now / 900 + i);
      ctx.beginPath(); ctx.arc(q[0], q[1], 3.2 * k, 0, Math.PI * 2);
      ctx.fillStyle = rgba(i < 5 ? BLUE : RED, a); ctx.fill();
    });

    /* 드래곤 · 바론 둥지 */
    [[DRAGON, '#FF9F5A', 'dragon'], [BARON, '#B57BFF', 'baron']].forEach(([pt, col, key]) => {
      const q = P(pt); const k = depth(pt);
      const flash = Math.max(0, 1 - (now - objFlash[key]) / 1800);
      const r = (18 + 3 * Math.sin(now / 700)) * k * S / 1000 * 1.6;
      ctx.save();
      ctx.translate(q[0], q[1]); ctx.scale(1, TILT);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = rgba(col, 0.08 + flash * 0.35); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(col, 0.45 + flash * 0.5);
      ctx.setLineDash([6, 8]); ctx.lineDashOffset = now / (key === 'baron' ? -60 : 60);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      /* 가운데 문장 */
      ctx.save(); ctx.translate(q[0], q[1]);
      ctx.shadowColor = col; ctx.shadowBlur = 14 + flash * 30;
      ctx.fillStyle = rgba(col, 0.75);
      ctx.beginPath();
      if (key === 'dragon') { ctx.moveTo(0, -7 * k); ctx.lineTo(6 * k, 4 * k); ctx.lineTo(-6 * k, 4 * k); }
      else { ctx.moveTo(-7 * k, 3 * k); ctx.lineTo(-4 * k, -6 * k); ctx.lineTo(0, 0); ctx.lineTo(4 * k, -6 * k); ctx.lineTo(7 * k, 3 * k); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    });

    /* 포탑 */
    Object.keys(LANES).forEach(k => {
      TOWER_T.forEach(t => {
        diamondAt(lanePt(k, t), 6, rgba(BLUE, 0.85), BLUE);
        diamondAt(lanePt(k, 1 - t), 6, rgba(RED, 0.85), RED);
      });
    });

    /* 넥서스 */
    [['blue', BLUE], ['red', RED]].forEach(([team, col]) => {
      const pt = BASE[team]; const q = P(pt); const k = depth(pt);
      const pulse = 1 + 0.12 * Math.sin(now / 600 + (team === 'red' ? 2 : 0));
      ctx.save(); ctx.translate(q[0], q[1]);
      ctx.shadowColor = col; ctx.shadowBlur = 30;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i + now / 4000;
        const r = 13 * k * pulse;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * TILT);
      }
      ctx.closePath(); ctx.fillStyle = rgba(col, 0.75); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 34 * k * pulse, 34 * k * pulse * TILT, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(col, 0.35); ctx.stroke();
      ctx.restore();
    });
  }

  function drawWaves(now) {
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      const age = now - w.born;
      if (age < 0) continue;
      const travel = Math.min(1, age / WAVE_TRAVEL);
      const fighting = age > WAVE_TRAVEL;
      const fade = fighting ? 1 - (age - WAVE_TRAVEL) / WAVE_FIGHT : 1;
      if (fade <= 0) { waves.splice(i, 1); continue; }
      const head = w.team === 'blue' ? lerp(0.06, w.meet, travel) : lerp(0.94, w.meet, travel);
      const col = w.team === 'blue' ? BLUE : RED;
      const count = fighting ? Math.max(1, Math.ceil(6 * fade)) : 6;
      for (let m = 0; m < count; m++) {
        const back = (w.team === 'blue' ? -1 : 1) * m * 0.011;
        const pt = lanePt(w.lane, head + back);
        const jit = fighting ? Math.sin(now / 80 + m) * 1.5 : 0;
        const q = P(pt); const k = depth(pt);
        ctx.beginPath(); ctx.arc(q[0] + jit, q[1], 2.4 * k, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.85 * fade); ctx.fill();
      }
      if (fighting && w.team === 'blue' && Math.random() < 0.35) {
        const pt = lanePt(w.lane, 0.5 * (w.meet + (waves.find(o => o !== w && o.lane === w.lane && o.team === 'red' && Math.abs(o.born - w.born) < 10) || { meet: w.meet }).meet));
        sparks.push({ x: pt[0], y: pt[1], vx: rnd(-1, 1), vy: rnd(-1.5, -0.3), born: now, col: GOLD });
      }
    }
  }

  function drawChamps(now, dt) {
    champs.forEach(c => {
      if (!fight && now > c.next) { const h = homeSpot(c); c.tx = h[0]; c.ty = h[1]; c.next = now + rnd(3000, 6000); }
      const sp = fight ? 0.0042 : 0.0016;
      const k1 = 1 - Math.pow(1 - sp, dt / 16);
      c.x += (c.tx - c.x) * k1; c.y += (c.ty - c.y) * k1;
      if (fight) { c.tx += rnd(-0.003, 0.003); c.ty += rnd(-0.003, 0.003); }

      const q = P([c.x, c.y]); const k = depth([c.x, c.y]);
      const col = c.team === 'blue' ? BLUE : RED;
      const hit = Math.max(0, 1 - (now - c.ring) / 300);
      ctx.save(); ctx.translate(q[0], q[1]);
      ctx.shadowColor = col; ctx.shadowBlur = 14 + hit * 20;
      ctx.beginPath(); ctx.arc(0, 0, 6.5 * k, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(14,8,38,.9)'; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = hit ? '#fff' : col; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(0, 0, 2.4 * k, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      /* 체력 막대 */
      const bw = 16 * k;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-bw / 2, -13 * k, bw, 2.6);
      ctx.fillStyle = c.team === 'blue' ? '#7BE38C' : '#FF7A7A';
      ctx.fillRect(-bw / 2, -13 * k, bw * c.hp, 2.6);
      ctx.restore();
    });
  }

  function drawFx(now) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; const t = (now - s.born) / s.dur;
      if (t >= 1) {
        s.target.ring = now; s.target.hp = Math.max(0.15, s.target.hp - rnd(0.08, 0.2));
        sparks.push({ x: s.bx, y: s.by, vx: rnd(-1, 1), vy: rnd(-1.4, -0.2), born: now, col: s.color });
        shots.splice(i, 1); continue;
      }
      const hx = lerp(s.ax, s.bx, t), hy = lerp(s.ay, s.by, t);
      const tx = lerp(s.ax, s.bx, Math.max(0, t - 0.35)), ty = lerp(s.ay, s.by, Math.max(0, t - 0.35));
      const a = P([tx, ty]), b = P([hx, hy]);
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(1, rgba(s.color, 0.95));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.stroke();
      ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    }
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i]; const t = (now - p.born) / 1400;
      if (t >= 1) { pings.splice(i, 1); continue; }
      const q = P([p.x, p.y]); const r = p.r * S * (0.3 + t * 0.7);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, TILT);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(p.color, (1 - t) * 0.8); ctx.stroke();
      ctx.restore();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; const t = (now - s.born) / 700;
      if (t >= 1) { sparks.splice(i, 1); continue; }
      const q = P([s.x, s.y]);
      ctx.beginPath(); ctx.arc(q[0] + s.vx * t * 18, q[1] + s.vy * t * 18 + t * t * 10, 1.8 * (1 - t) + 0.4, 0, Math.PI * 2);
      ctx.fillStyle = rgba(s.col, 1 - t); ctx.fill();
    }
  }

  /* ---------- 루프 ---------- */
  let last = performance.now(), nextWave = 0, nextShot = 0, raf = 0, acc = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - last);
    acc += dt; last = now;
    if (acc < 33) return;                 /* 30fps 정도면 배경으로 충분합니다 */
    const step = acc; acc = 0;

    const sy = window.scrollY || 0;
    spin = Math.sin(sy / 2600) * 0.12;

    if (now > nextWave) { spawnWaves(now); nextWave = now + 9000; }
    if (!fight && now > nextFight) startFight(now);
    if (fight) {
      if (now > nextShot && now > fight.start + 1200) { shoot(now); nextShot = now + rnd(90, 260); }
      if (now > fight.end) endFight(now);
    } else if (now > nextShot) {
      /* 라인전 — 가끔 견제 한 발 */
      if (Math.random() < 0.5) {
        const lanes = ['top', 'mid', 'bot'];
        const ln = lanes[Math.floor(Math.random() * 3)];
        const a = champs.find(c => c.team === 'blue' && (c.role === ln || (ln === 'bot' && c.role === 'sup')));
        const b = champs.find(c => c.team === 'red' && c.role === ln);
        if (a && b) {
          const [s, t] = Math.random() < 0.5 ? [a, b] : [b, a];
          shots.push({ ax: s.x, ay: s.y, bx: t.x, by: t.y, born: now, dur: 520, color: s.team === 'blue' ? BLUE : RED, target: t });
        }
      }
      nextShot = now + rnd(700, 1600);
      champs.forEach(c => { c.hp = Math.min(1, c.hp + 0.03); });
    }

    ctx.clearRect(0, 0, W, H);
    drawMap(now);
    drawWaves(now);
    drawChamps(now, step);
    drawFx(now);
  }

  function still() {
    const now = 3000;
    ctx.clearRect(0, 0, W, H);
    drawMap(now);
    champs.forEach(c => {
      const q = P([c.x, c.y]); const k = depth([c.x, c.y]);
      ctx.beginPath(); ctx.arc(q[0], q[1], 6 * k, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = c.team === 'blue' ? BLUE : RED; ctx.stroke();
    });
  }

  resize();
  window.addEventListener('resize', () => { resize(); if (reduce) still(); });
  cv.classList.add('is-on');

  if (reduce) { still(); return; }
  nextFight = performance.now() + 3500;
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
})();
