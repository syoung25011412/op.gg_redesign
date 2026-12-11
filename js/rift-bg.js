/* ============================================================
   Party Night — 소환사의 협곡 배경 (Canvas 2D)

   경기 화면처럼 보이도록 세 겹으로 그립니다.
     1) 지형(한 번만 그려 두고 매 프레임 복사)
        흙길 세 라인 · 물이 흐르는 강 · 정글 벽(바위 덩어리) · 부쉬 · 양 팀 기지 발판
     2) 유닛(매 프레임)
        포탑(사거리 원) · 넥서스 · 미니언(체력 막대) ·
        챔피언 열 명 — Riot 공개 데이터의 챔피언 초상, 팀 색 테두리, 체력·마나 막대, 레벨
        드래곤·바론 둥지, 스킬 궤적, 피해 숫자, 골드 획득, 처치·부활
     3) HUD(위 캔버스)
        위 가운데 킬 스코어·경기 시간 · 오른쪽 처치 알림 · 아래 가운데 스킬 바(Q W E R / D F 재사용 대기)

   좌표는 지도 기준 0~1 입니다. 파랑 기지는 왼쪽 아래, 빨강 기지는 오른쪽 위.
   화면에는 45° 돌리고 세로로 눕혀(원근) 파랑 기지가 아래, 빨강 기지가 위에 오게 그립니다.
   동작 줄이기: 한 장면만 그리고 멈춥니다. 탭이 숨으면 멈춥니다.
   ============================================================ */
(() => {
  'use strict';
  const cv = document.querySelector('[data-rift]');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const hudCv = document.querySelector('[data-rift-hud]');
  const hud = hudCv && hudCv.getContext ? hudCv.getContext('2d') : null;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BLUE = '#5AA2FF', RED = '#FF5C7A', GOLD = '#FFD166';
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];

  /* 같은 지형이 매번 같게 나오도록 고정 난수를 씁니다. */
  let seed = 7;
  const srnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  /* ---------- 지도 ---------- */
  const BASE = { blue: [0.1, 0.9], red: [0.9, 0.1] };
  const LANES = {
    top: [BASE.blue, [0.1, 0.1], BASE.red],
    mid: [BASE.blue, BASE.red],
    bot: [BASE.blue, [0.9, 0.9], BASE.red]
  };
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
  /* 점과 선분 사이 거리 */
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  }
  function laneDist(p) {
    let m = 9;
    Object.values(LANES).forEach(pts => { for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(p, pts[i - 1], pts[i])); });
    return m;
  }
  const riverDist = p => Math.abs(p[0] - p[1]) / Math.SQRT2;

  const TOWER_T = [0.13, 0.27, 0.4];
  const DRAGON = [0.69, 0.71], BARON = [0.31, 0.29];
  const CAMPS = [
    [0.25, 0.47], [0.27, 0.6], [0.36, 0.67], [0.45, 0.78], [0.55, 0.66],
    [0.75, 0.53], [0.73, 0.4], [0.64, 0.33], [0.55, 0.22], [0.45, 0.34]
  ];

  /* ---------- 화면 투영 ---------- */
  let W = 0, H = 0, DPR = 1, S = 1, CX = 0, CY = 0;
  const TILT = 0.6;
  const COS = Math.cos(Math.PI / 4), SIN = Math.sin(Math.PI / 4);
  function P(pt) {
    const u = pt[0] - 0.5, v = pt[1] - 0.5;
    return [CX + (u * COS + v * SIN) * S, CY + (-u * SIN + v * COS) * S * TILT];
  }
  /* 화면 아래(가까운 쪽)일수록 조금 크게 */
  const depth = pt => 0.78 + 0.44 * Math.max(0, Math.min(1, P(pt)[1] / H));
  const unit = () => S / 1000;

  /* ---------- 1) 지형 ---------- */
  let terrain = null;
  function buildTerrain() {
    terrain = document.createElement('canvas');
    terrain.width = cv.width; terrain.height = cv.height;
    const t = terrain.getContext('2d');
    t.setTransform(DPR, 0, 0, DPR, 0, 0);
    const u = unit();
    const poly = (pts, close) => { t.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? t.lineTo(q[0], q[1]) : t.moveTo(q[0], q[1]); }); if (close) t.closePath(); };

    /* 바닥 */
    poly([[0, 0], [1, 0], [1, 1], [0, 1]], true);
    const g = t.createLinearGradient(0, P([1, 0])[1], 0, P([0, 1])[1]);
    g.addColorStop(0, '#24123F'); g.addColorStop(0.5, '#1D1A44'); g.addColorStop(1, '#1A2350');
    t.fillStyle = g; t.fill();
    t.lineWidth = 2; t.strokeStyle = 'rgba(201,166,255,.25)'; t.stroke();

    /* 바닥 얼룩 — 평평한 단색을 깨 줍니다 */
    seed = 11;
    for (let i = 0; i < 260; i++) {
      const p = [srnd(), srnd()]; const q = P(p);
      t.beginPath(); t.ellipse(q[0], q[1], (6 + srnd() * 26) * u * 2, (6 + srnd() * 26) * u * 2 * TILT, 0, 0, Math.PI * 2);
      t.fillStyle = srnd() < 0.5 ? 'rgba(80,60,140,.10)' : 'rgba(20,10,40,.16)'; t.fill();
    }

    /* 강 */
    const river = [];
    for (let i = 0; i <= 40; i++) { const s = i / 40; const o = Math.sin(s * Math.PI * 3) * 0.012; river.push([s + o, s - o]); }
    t.lineCap = 'round'; t.lineJoin = 'round';
    poly(river); t.lineWidth = 70 * u; t.strokeStyle = '#1B3A78'; t.stroke();
    poly(river); t.lineWidth = 50 * u; t.strokeStyle = '#25539C'; t.stroke();
    poly(river); t.lineWidth = 22 * u; t.strokeStyle = 'rgba(120,190,255,.25)'; t.stroke();

    /* 라인 — 흙길 */
    Object.values(LANES).forEach(pts => {
      poly(pts); t.lineWidth = 64 * u; t.strokeStyle = '#3B2C5E'; t.stroke();
      poly(pts); t.lineWidth = 50 * u; t.strokeStyle = '#4D3B73'; t.stroke();
      poly(pts); t.lineWidth = 2; t.strokeStyle = 'rgba(232,214,255,.22)'; t.stroke();
    });

    /* 정글 벽 — 라인·강·기지를 피해 바위 덩어리를 쌓습니다 */
    seed = 3;
    const rocks = [];
    for (let gy = 0.04; gy < 0.97; gy += 0.028) {
      for (let gx = 0.04; gx < 0.97; gx += 0.028) {
        const p = [gx + (srnd() - 0.5) * 0.02, gy + (srnd() - 0.5) * 0.02];
        if (laneDist(p) < 0.055 || riverDist(p) < 0.05) continue;
        if (Math.hypot(p[0] - BASE.blue[0], p[1] - BASE.blue[1]) < 0.17) continue;
        if (Math.hypot(p[0] - BASE.red[0], p[1] - BASE.red[1]) < 0.17) continue;
        if (CAMPS.some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.035)) continue;
        if (Math.hypot(p[0] - DRAGON[0], p[1] - DRAGON[1]) < 0.06) continue;
        if (Math.hypot(p[0] - BARON[0], p[1] - BARON[1]) < 0.06) continue;
        /* 정글 안에 빈 길이 남도록 몇 칸은 비웁니다 */
        if (srnd() < 0.33) continue;
        rocks.push([p, 13 + srnd() * 12]);
      }
    }
    rocks.sort((a, b) => P(a[0])[1] - P(b[0])[1]);
    rocks.forEach(([p, r]) => {
      const q = P(p); const k = depth(p); const rr = r * u * 1.6 * k;
      t.beginPath(); t.ellipse(q[0], q[1] + rr * 0.35, rr, rr * TILT, 0, 0, Math.PI * 2);
      t.fillStyle = '#0B0720'; t.fill();                                 /* 그림자 */
      t.beginPath(); t.ellipse(q[0], q[1], rr, rr * TILT * 1.05, 0, 0, Math.PI * 2);
      const rg = t.createLinearGradient(0, q[1] - rr, 0, q[1] + rr);
      rg.addColorStop(0, '#3A2E66'); rg.addColorStop(1, '#17112F');
      t.fillStyle = rg; t.fill();
    });

    /* 부쉬 — 라인 옆과 강가에 */
    seed = 21;
    for (let i = 0; i < 46; i++) {
      const lane = pickSeed(['top', 'mid', 'bot', 'river']);
      let p;
      if (lane === 'river') { const s = 0.2 + srnd() * 0.6; p = [s + 0.06 * (srnd() < 0.5 ? 1 : -1), s]; }
      else { const b = lanePt(lane, 0.2 + srnd() * 0.6); p = [b[0] + (srnd() - 0.5) * 0.1, b[1] + (srnd() - 0.5) * 0.1]; }
      if (laneDist(p) < 0.04) continue;
      for (let j = 0; j < 5; j++) {
        const q = P([p[0] + (srnd() - 0.5) * 0.02, p[1] + (srnd() - 0.5) * 0.02]);
        t.beginPath(); t.ellipse(q[0], q[1], 7 * u * 1.6, 7 * u * 1.6 * TILT, 0, 0, Math.PI * 2);
        t.fillStyle = srnd() < 0.5 ? '#2F6A55' : '#255746'; t.fill();
      }
    }

    /* 기지 발판 */
    [['blue', BLUE], ['red', RED]].forEach(([team, col]) => {
      const q = P(BASE[team]);
      t.beginPath(); t.ellipse(q[0], q[1], 150 * u, 150 * u * TILT, 0, 0, Math.PI * 2);
      const bg = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 150 * u);
      bg.addColorStop(0, rgba(col, 0.35)); bg.addColorStop(1, rgba(col, 0));
      t.fillStyle = bg; t.fill();
      t.beginPath(); t.ellipse(q[0], q[1], 95 * u, 95 * u * TILT, 0, 0, Math.PI * 2);
      t.lineWidth = 2; t.strokeStyle = rgba(col, 0.45); t.stroke();
    });

    /* 정글 캠프 자리 */
    CAMPS.forEach((c, i) => {
      const q = P(c);
      t.beginPath(); t.ellipse(q[0], q[1], 14 * u * 1.6, 14 * u * 1.6 * TILT, 0, 0, Math.PI * 2);
      t.fillStyle = 'rgba(0,0,0,.28)'; t.fill();
      t.lineWidth = 1; t.strokeStyle = rgba(i < 5 ? BLUE : RED, 0.25); t.stroke();
    });

    /* 둥지 */
    [[DRAGON, '#FF9F5A'], [BARON, '#B57BFF']].forEach(([pt, col]) => {
      const q = P(pt);
      t.beginPath(); t.ellipse(q[0], q[1], 46 * u * 1.6, 46 * u * 1.6 * TILT, 0, 0, Math.PI * 2);
      t.fillStyle = '#120C2A'; t.fill();
      t.lineWidth = 3; t.strokeStyle = rgba(col, 0.35); t.stroke();
    });
  }
  function pickSeed(arr) { return arr[Math.floor(srnd() * arr.length)]; }

  /* ---------- 챔피언 ---------- */
  const DD = 'https://ddragon.leagueoflegends.com';
  let ddVer = '16.24.1';
  const ROSTER = {
    blue: [['top', 'Aatrox', '아트록스'], ['jg', 'LeeSin', '리 신'], ['mid', 'Orianna', '오리아나'], ['bot', 'Xayah', '자야'], ['sup', 'Janna', '잔나']],
    red:  [['top', 'Renekton', '레넥톤'], ['jg', 'Graves', '그레이브즈'], ['mid', 'Syndra', '신드라'], ['bot', 'MissFortune', '미스 포츈'], ['sup', 'Thresh', '쓰레쉬']]
  };
  const champs = [];
  Object.keys(ROSTER).forEach(team => ROSTER[team].forEach(([role, key, ko]) => {
    const img = new Image();
    img.decoding = 'async';
    const c = { team, role, key, ko, img, ok: false, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5,
      hp: 1, mp: 1, lv: Math.floor(rnd(9, 13)), next: 0, hit: 0, dead: 0 };
    img.onload = () => { c.ok = true; };
    champs.push(c);
  }));
  function loadIcons() {
    champs.forEach(c => { c.ok = false; c.img.src = `${DD}/cdn/${ddVer}/img/champion/${c.key}.png`; });
  }
  fetch(`${DD}/api/versions.json`).then(r => r.ok ? r.json() : null)
    .then(v => { if (Array.isArray(v) && v[0]) ddVer = v[0]; })
    .catch(() => {})
    .finally(loadIcons);

  function homeSpot(c) {
    const f = c.team === 'blue' ? rnd(0.3, 0.45) : rnd(0.55, 0.7);
    if (c.role === 'jg') {
      const camps = c.team === 'blue' ? CAMPS.slice(0, 5) : CAMPS.slice(5);
      return pickOne(camps);
    }
    const lane = c.role === 'sup' ? 'bot' : c.role;
    const p = lanePt(lane, f);
    return [p[0] + rnd(-0.018, 0.018), p[1] + rnd(-0.018, 0.018)];
  }
  champs.forEach(c => { const h = homeSpot(c); c.x = c.tx = h[0]; c.y = c.ty = h[1]; });

  /* ---------- 경기 상태 ---------- */
  const waves = [];
  const WAVE_TRAVEL = 7000, WAVE_FIGHT = 3000;
  function spawnWaves(now) {
    ['top', 'mid', 'bot'].forEach((lane, i) => {
      const meet = rnd(0.46, 0.54);
      waves.push({ lane, team: 'blue', born: now + i * 400, meet: meet - 0.02, paid: false });
      waves.push({ lane, team: 'red', born: now + i * 400, meet: meet + 0.02, paid: false });
    });
  }

  let fight = null, nextFight = 0, nextShot = 0, nextWave = 0;
  const shots = [], pings = [], sparks = [], floats = [], feed = [];
  const score = { blue: 0, red: 0 };
  const objFlash = { dragon: 0, baron: 0 };
  const SPOTS = [
    { at: DRAGON, kind: 'dragon' }, { at: BARON, kind: 'baron' }, { at: [0.5, 0.5], kind: 'mid' },
    { at: lanePt('bot', 0.5), kind: 'lane' }, { at: lanePt('top', 0.5), kind: 'lane' }
  ];
  const alive = c => !c.dead;

  function startFight(now) {
    const s = pickOne(SPOTS);
    fight = { at: s.at, kind: s.kind, start: now, end: now + 5600 };
    pings.push({ x: s.at[0], y: s.at[1], born: now, color: GOLD, r: 0.08 });
    champs.filter(alive).forEach(c => {
      const side = c.team === 'blue' ? 1 : -1;
      c.tx = s.at[0] + rnd(-0.045, 0.045) - side * 0.03;
      c.ty = s.at[1] + rnd(-0.045, 0.045) + side * 0.03;
    });
  }
  function kill(now, killer, victim) {
    victim.dead = now; victim.hp = 0;
    score[killer.team] += 1;
    feed.unshift({ born: now, killer, victim });
    if (feed.length > 4) feed.pop();
    floats.push({ x: victim.x, y: victim.y, born: now, text: '+300', color: GOLD, size: 15 });
    for (let i = 0; i < 10; i++) sparks.push({ x: victim.x, y: victim.y, vx: rnd(-1.6, 1.6), vy: rnd(-2, -0.4), born: now, col: killer.team === 'blue' ? BLUE : RED });
  }
  function endFight(now) {
    const winner = Math.random() < 0.5 ? 'blue' : 'red';
    const loser = winner === 'blue' ? 'red' : 'blue';
    const victims = champs.filter(c => c.team === loser && alive(c)).sort(() => Math.random() - 0.5).slice(0, Math.floor(rnd(1, 3.4)));
    const killers = champs.filter(c => c.team === winner && alive(c));
    victims.forEach((v, i) => { if (killers.length) setTimeout(() => kill(performance.now(), pickOne(killers), v), i * 380); });
    if (fight.kind === 'dragon' || fight.kind === 'baron') {
      objFlash[fight.kind] = now;
      pings.push({ x: fight.at[0], y: fight.at[1], born: now, color: winner === 'blue' ? BLUE : RED, r: 0.12 });
      floats.push({ x: fight.at[0], y: fight.at[1] - 0.03, born: now, text: fight.kind === 'dragon' ? '드래곤 처치' : '바론 처치', color: winner === 'blue' ? '#BFDBFF' : '#FFC2CF', size: 14 });
    }
    champs.forEach(c => { if (alive(c)) { const h = homeSpot(c); c.tx = h[0]; c.ty = h[1]; c.next = now + rnd(2500, 5000); } });
    fight = null;
    nextFight = now + rnd(7000, 10000);
  }
  function shoot(now, a, b, dur) {
    shots.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, born: now, dur: dur || rnd(360, 600), color: a.team === 'blue' ? BLUE : RED, target: b });
  }

  /* ---------- 2) 유닛 그리기 ---------- */
  function bar(x, y, w, h, v, col) {
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, v), h);
  }

  function drawStructures(now) {
    const u = unit();
    /* 포탑 */
    Object.keys(LANES).forEach(k => {
      TOWER_T.forEach(tt => {
        [[lanePt(k, tt), BLUE], [lanePt(k, 1 - tt), RED]].forEach(([pt, col]) => {
          const q = P(pt); const s = depth(pt);
          ctx.beginPath(); ctx.ellipse(q[0], q[1], 55 * u * s, 55 * u * s * TILT, 0, 0, Math.PI * 2);
          ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.18); ctx.stroke();
          ctx.save(); ctx.translate(q[0], q[1]);
          ctx.fillStyle = '#0E0A22'; ctx.fillRect(-5 * s, -14 * s, 10 * s, 14 * s);
          ctx.shadowColor = col; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.moveTo(0, -22 * s); ctx.lineTo(6 * s, -14 * s); ctx.lineTo(0, -9 * s); ctx.lineTo(-6 * s, -14 * s); ctx.closePath();
          ctx.fillStyle = col; ctx.fill();
          ctx.restore();
        });
      });
    });
    /* 넥서스 */
    [['blue', BLUE], ['red', RED]].forEach(([team, col]) => {
      const pt = BASE[team]; const q = P(pt); const s = depth(pt);
      const pulse = 1 + 0.1 * Math.sin(now / 600 + (team === 'red' ? 2 : 0));
      ctx.save(); ctx.translate(q[0], q[1] - 8 * s);
      ctx.shadowColor = col; ctx.shadowBlur = 34;
      ctx.beginPath();
      ctx.moveTo(0, -24 * s * pulse); ctx.lineTo(14 * s, -4 * s); ctx.lineTo(0, 10 * s); ctx.lineTo(-14 * s, -4 * s); ctx.closePath();
      const g = ctx.createLinearGradient(0, -24 * s, 0, 10 * s);
      g.addColorStop(0, '#fff'); g.addColorStop(1, col);
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
    });
    /* 둥지 안 몬스터 */
    [[DRAGON, '#FF9F5A', 'dragon'], [BARON, '#B57BFF', 'baron']].forEach(([pt, col, key]) => {
      const q = P(pt); const s = depth(pt);
      const flash = Math.max(0, 1 - (now - objFlash[key]) / 2000);
      const bob = Math.sin(now / 500) * 2;
      ctx.save(); ctx.translate(q[0], q[1] + bob);
      ctx.shadowColor = col; ctx.shadowBlur = 18 + flash * 40;
      ctx.fillStyle = rgba(col, 0.85);
      ctx.beginPath();
      if (key === 'dragon') {
        ctx.moveTo(0, -12 * s); ctx.lineTo(16 * s, -2 * s); ctx.lineTo(6 * s, 2 * s); ctx.lineTo(0, 8 * s); ctx.lineTo(-6 * s, 2 * s); ctx.lineTo(-16 * s, -2 * s);
      } else {
        ctx.moveTo(-14 * s, 6 * s); ctx.lineTo(-9 * s, -12 * s); ctx.lineTo(-3 * s, -3 * s); ctx.lineTo(3 * s, -3 * s); ctx.lineTo(9 * s, -12 * s); ctx.lineTo(14 * s, 6 * s);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      bar(q[0] - 16 * s, q[1] - 22 * s, 32 * s, 3, flash ? 0 : 1, '#E9D27A');
    });
    /* 정글 몬스터 */
    CAMPS.forEach((c, i) => {
      const q = P(c); const s = depth(c);
      ctx.beginPath(); ctx.arc(q[0], q[1] - 3, 4 * s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(214,190,140,.8)'; ctx.fill();
      void i;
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
        const back = (w.team === 'blue' ? -1 : 1) * m * 0.012;
        const side = (m % 2 ? 1 : -1) * 0.006;
        const pt = lanePt(w.lane, head + back);
        const q = P([pt[0] + side, pt[1] - side]); const s = depth(pt);
        const jit = fighting ? Math.sin(now / 70 + m) * 1.4 : 0;
        ctx.beginPath();
        if (m < 3) ctx.arc(q[0] + jit, q[1], 3.2 * s, 0, Math.PI * 2);
        else ctx.rect(q[0] + jit - 3 * s, q[1] - 3 * s, 6 * s, 6 * s);
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.stroke();
        const hp = fighting ? fade : 1;
        bar(q[0] - 5 * s, q[1] - 8 * s, 10 * s, 1.6, hp, w.team === 'blue' ? '#7BE38C' : '#FF6B6B');
      }
      if (fighting && w.team === 'blue') {
        const pt = lanePt(w.lane, w.meet + 0.02);
        if (Math.random() < 0.3) sparks.push({ x: pt[0], y: pt[1], vx: rnd(-1, 1), vy: rnd(-1.5, -0.3), born: now, col: GOLD });
        if (!w.paid && fade < 0.5) {
          w.paid = true;
          floats.push({ x: pt[0], y: pt[1], born: now, text: '+21', color: GOLD, size: 12 });
        }
      }
    }
  }

  function drawChamps(now, dt) {
    const sorted = champs.slice().sort((a, b) => a.y - a.x - (b.y - b.x));
    champs.forEach(c => {
      if (c.dead) {
        if (now - c.dead > 6500) {          /* 부활 */
          c.dead = 0; c.hp = 1; c.mp = 1;
          const b = BASE[c.team]; c.x = b[0]; c.y = b[1];
          const h = homeSpot(c); c.tx = h[0]; c.ty = h[1];
        }
        return;
      }
      if (!fight && now > c.next) { const h = homeSpot(c); c.tx = h[0]; c.ty = h[1]; c.next = now + rnd(3000, 6000); }
      const sp = fight ? 0.0045 : 0.0018;
      const k1 = 1 - Math.pow(1 - sp, dt / 16);
      c.x += (c.tx - c.x) * k1; c.y += (c.ty - c.y) * k1;
      if (fight) { c.tx += rnd(-0.003, 0.003); c.ty += rnd(-0.003, 0.003); }
    });
    sorted.forEach(c => {
      if (c.dead) return;
      const q = P([c.x, c.y]); const s = depth([c.x, c.y]);
      const col = c.team === 'blue' ? BLUE : RED;
      const R = 11 * s;
      const hit = Math.max(0, 1 - (now - c.hit) / 260);
      /* 발밑 원 */
      ctx.beginPath(); ctx.ellipse(q[0], q[1] + R * 0.9, R * 1.1, R * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(col, 0.25); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(col, 0.8); ctx.stroke();
      /* 초상 */
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 10 + hit * 16;
      ctx.beginPath(); ctx.arc(q[0], q[1], R, 0, Math.PI * 2);
      ctx.fillStyle = '#0E0826'; ctx.fill();
      ctx.restore();
      if (c.ok) {
        ctx.save();
        ctx.beginPath(); ctx.arc(q[0], q[1], R - 1, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(c.img, q[0] - R, q[1] - R, R * 2, R * 2);
        if (hit) { ctx.fillStyle = `rgba(255,255,255,${hit * 0.45})`; ctx.fillRect(q[0] - R, q[1] - R, R * 2, R * 2); }
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(q[0], q[1], R, 0, Math.PI * 2);
      ctx.lineWidth = 2.2; ctx.strokeStyle = col; ctx.stroke();
      /* 체력·마나·레벨 */
      const bw = 34 * s, bx = q[0] - bw / 2, by = q[1] - R - 12;
      bar(bx, by, bw, 4, c.hp, c.team === 'blue' ? '#62D46F' : '#E54B5E');
      bar(bx, by + 5, bw, 2, c.mp, '#4C8DFF');
      ctx.fillStyle = '#0E0826'; ctx.fillRect(bx - 12, by - 1, 11, 9);
      ctx.fillStyle = '#E8DFFF'; ctx.font = `700 8px Pretendard, system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(c.lv), bx - 6.5, by + 3.5);
    });
  }

  function drawFx(now) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; const t = (now - s.born) / s.dur;
      if (t >= 1) {
        const tg = s.target;
        if (alive(tg)) {
          tg.hit = now; const dmg = Math.round(rnd(60, 240));
          tg.hp = Math.max(0.12, tg.hp - dmg / 1400);
          floats.push({ x: tg.x + rnd(-0.01, 0.01), y: tg.y, born: now, text: String(dmg), color: dmg > 180 ? '#FFB547' : '#FFFFFF', size: dmg > 180 ? 14 : 11 });
        }
        sparks.push({ x: s.bx, y: s.by, vx: rnd(-1, 1), vy: rnd(-1.4, -0.2), born: now, col: s.color });
        shots.splice(i, 1); continue;
      }
      const hx = lerp(s.ax, s.bx, t), hy = lerp(s.ay, s.by, t);
      const tx = lerp(s.ax, s.bx, Math.max(0, t - 0.4)), ty = lerp(s.ay, s.by, Math.max(0, t - 0.4));
      const a = P([tx, ty]), b = P([hx, hy]);
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(1, rgba(s.color, 0.95));
      ctx.beginPath(); ctx.moveTo(a[0], a[1] - 6); ctx.lineTo(b[0], b[1] - 6);
      ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.stroke();
      ctx.beginPath(); ctx.arc(b[0], b[1] - 6, 3.4, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    }
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i]; const t = (now - p.born) / 1400;
      if (t >= 1) { pings.splice(i, 1); continue; }
      const q = P([p.x, p.y]); const r = p.r * S * (0.3 + t * 0.7);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, TILT);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = rgba(p.color, (1 - t) * 0.9); ctx.stroke();
      ctx.restore();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; const t = (now - s.born) / 700;
      if (t >= 1) { sparks.splice(i, 1); continue; }
      const q = P([s.x, s.y]);
      ctx.beginPath(); ctx.arc(q[0] + s.vx * t * 20, q[1] + s.vy * t * 20 + t * t * 12, 2 * (1 - t) + 0.4, 0, Math.PI * 2);
      ctx.fillStyle = rgba(s.col, 1 - t); ctx.fill();
    }
    /* 떠오르는 숫자 — 피해·골드 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; const t = (now - f.born) / 1100;
      if (t >= 1) { floats.splice(i, 1); continue; }
      const q = P([f.x, f.y]);
      ctx.font = `900 ${f.size}px Pretendard, system-ui, sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = `rgba(10,4,30,${0.8 * (1 - t)})`;
      const y = q[1] - 26 - t * 26;
      ctx.strokeText(f.text, q[0], y);
      ctx.fillStyle = f.color; ctx.globalAlpha = 1 - t * t;
      ctx.fillText(f.text, q[0], y);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 3) HUD ---------- */
  const T0 = performance.now();
  const START_SEC = 14 * 60 + 23;
  const skills = ['Q', 'W', 'E', 'R', 'D', 'F'].map((k, i) => ({ k, cd: [6, 10, 8, 60, 180, 300][i], used: -1e9 }));
  let nextCast = 0;

  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function icon(c, ch, x, y, r) {
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = '#0E0826'; c.fill();
    if (ch.ok) { c.clip(); c.drawImage(ch.img, x - r, y - r, r * 2, r * 2); }
    c.restore();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.lineWidth = 2; c.strokeStyle = ch.team === 'blue' ? BLUE : RED; c.stroke();
  }

  function drawHud(now) {
    if (!hud) return;
    hud.clearRect(0, 0, W, H);
    const top = 84;

    /* 킬 스코어 · 경기 시간 */
    const sec = START_SEC + Math.floor((now - T0) / 1000);
    const time = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    const bw = 230, bx = W / 2 - bw / 2;
    roundRect(hud, bx, top, bw, 38, 10);
    hud.fillStyle = 'rgba(10,6,28,.82)'; hud.fill();
    hud.lineWidth = 1; hud.strokeStyle = 'rgba(201,166,255,.35)'; hud.stroke();
    hud.textBaseline = 'middle'; hud.textAlign = 'center';
    hud.font = '900 18px Pretendard, system-ui, sans-serif';
    hud.fillStyle = BLUE; hud.fillText(String(score.blue), bx + 40, top + 19);
    hud.fillStyle = RED; hud.fillText(String(score.red), bx + bw - 40, top + 19);
    hud.font = '700 10px Pretendard, system-ui, sans-serif'; hud.fillStyle = '#9484BE';
    hud.fillText('⚔', bx + bw / 2, top + 11);
    hud.font = '800 13px Pretendard, system-ui, sans-serif'; hud.fillStyle = '#F3EDFF';
    hud.fillText(time, bx + bw / 2, top + 25);

    /* 처치 알림 — 오른쪽 위 */
    feed.forEach((f, i) => {
      const age = now - f.born;
      if (age > 7000) return;
      const a = Math.min(1, age / 200) * Math.min(1, (7000 - age) / 600);
      const y = top + 8 + i * 40, x = W - 24 - 236;
      hud.globalAlpha = a;
      roundRect(hud, x, y, 236, 34, 8);
      hud.fillStyle = f.killer.team === 'blue' ? 'rgba(30,60,130,.78)' : 'rgba(120,24,52,.78)'; hud.fill();
      icon(hud, f.killer, x + 20, y + 17, 12);
      icon(hud, f.victim, x + 236 - 20, y + 17, 12);
      hud.textAlign = 'left'; hud.font = '700 11px Pretendard, system-ui, sans-serif'; hud.fillStyle = '#fff';
      hud.fillText(f.killer.ko, x + 38, y + 17);
      hud.textAlign = 'right';
      hud.fillText(f.victim.ko, x + 236 - 38, y + 17);
      hud.textAlign = 'center'; hud.fillStyle = GOLD; hud.font = '900 12px Pretendard, system-ui, sans-serif';
      hud.fillText('⚔', x + 118, y + 17);
      hud.globalAlpha = 1;
    });

    /* 스킬 바 — 아래 가운데. 내 챔피언은 파랑 미드(오리아나)로 둡니다. */
    if (W < 700) return;
    const me = champs.find(c => c.team === 'blue' && c.role === 'mid');
    if (now > nextCast) {
      const ready = skills.filter(s => (now - s.used) / 1000 > s.cd && s.k !== 'F');
      if (ready.length) pickOne(ready).used = now;
      nextCast = now + rnd(900, 2200);
    }
    const slot = 40, gap = 6, n = skills.length;
    const w = 54 + n * slot + (n - 1) * gap + 22 + 16;
    const x0 = W / 2 - w / 2, y0 = H - 82;
    roundRect(hud, x0, y0, w, 64, 14);
    hud.fillStyle = 'rgba(10,6,28,.84)'; hud.fill();
    hud.lineWidth = 1; hud.strokeStyle = 'rgba(201,166,255,.35)'; hud.stroke();
    icon(hud, me, x0 + 32, y0 + 26, 20);
    hud.fillStyle = '#0E0826'; hud.fillRect(x0 + 22, y0 + 44, 20, 13);
    hud.fillStyle = '#F3EDFF'; hud.font = '800 10px Pretendard, system-ui, sans-serif'; hud.textAlign = 'center';
    hud.fillText(String(me.lv), x0 + 32, y0 + 51);
    skills.forEach((s, i) => {
      const sx = x0 + 62 + i * (slot + gap) + (i >= 4 ? 16 : 0), sy = y0 + 8;
      roundRect(hud, sx, sy, slot, slot - 6, 7);
      const g = hud.createLinearGradient(0, sy, 0, sy + slot);
      g.addColorStop(0, i === 3 ? '#5B3FB5' : '#2B2160'); g.addColorStop(1, '#160F38');
      hud.fillStyle = g; hud.fill();
      hud.lineWidth = 1.2; hud.strokeStyle = i === 3 ? '#C9A6FF' : 'rgba(201,166,255,.45)'; hud.stroke();
      const left = s.cd - (now - s.used) / 1000;
      if (left <= 0) {
        hud.fillStyle = '#F3EDFF'; hud.font = '900 14px Pretendard, system-ui, sans-serif';
        hud.fillText(s.k, sx + slot / 2, sy + (slot - 6) / 2);
      } else {
        /* 재사용 대기 중에는 숫자를 가운데, 키 글자는 오른쪽 아래 작게 */
        hud.fillStyle = 'rgba(243,237,255,.55)'; hud.font = '800 8px Pretendard, system-ui, sans-serif';
        hud.fillText(s.k, sx + slot - 6, sy + slot - 12);
      }
      if (left > 0) {
        const fr = left / s.cd;
        hud.save(); roundRect(hud, sx, sy, slot, slot - 6, 7); hud.clip();
        hud.beginPath(); hud.moveTo(sx + slot / 2, sy + (slot - 6) / 2);
        hud.arc(sx + slot / 2, sy + (slot - 6) / 2, slot, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr);
        hud.closePath(); hud.fillStyle = 'rgba(5,2,16,.68)'; hud.fill();
        hud.restore();
        hud.fillStyle = '#FFD166'; hud.font = '800 11px Pretendard, system-ui, sans-serif';
        hud.fillText(left > 9.5 ? String(Math.ceil(left)) : left.toFixed(1), sx + slot / 2, sy + (slot - 6) / 2);
      }
    });
    /* 체력·마나 */
    const bx2 = x0 + 62, bw2 = w - 62 - 14;
    bar(bx2, y0 + 44, bw2, 7, me.dead ? 0 : me.hp, '#4FC25C');
    bar(bx2, y0 + 53, bw2, 4, me.mp, '#3D7CF0');
  }

  /* ---------- 루프 ---------- */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    [cv, hudCv].forEach(c => {
      if (!c) return;
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
      c.style.width = W + 'px'; c.style.height = H + 'px';
    });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (hud) hud.setTransform(DPR, 0, 0, DPR, 0, 0);
    /* 두 기지(위·아래)와 탑·봇 모서리(좌·우)가 화면 안에 들어오는 크기 */
    S = Math.min(Math.max(W * 0.6, H * 1.2), W * 0.92);
    CX = W / 2; CY = H * 0.53;
    buildTerrain();
  }

  function paint(now, step) {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(terrain, 0, 0, W, H);
    /* 강물이 흐르는 반짝임 */
    ctx.save();
    ctx.setLineDash([2, 16]); ctx.lineDashOffset = -now / 40;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const s = i / 40; const o = Math.sin(s * Math.PI * 3) * 0.012; const q = P([s + o, s - o]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(170,220,255,.4)'; ctx.stroke();
    ctx.restore();
    drawStructures(now);
    drawWaves(now);
    drawChamps(now, step);
    drawFx(now);
    drawHud(now);
  }

  let last = performance.now(), raf = 0, acc = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - last);
    acc += dt; last = now;
    if (acc < 33) return;                 /* 30fps 정도면 배경으로 충분합니다 */
    const step = acc; acc = 0;

    if (now > nextWave) { spawnWaves(now); nextWave = now + 9000; }
    if (!fight && now > nextFight) startFight(now);
    if (fight) {
      if (now > nextShot && now > fight.start + 1300) {
        const a = pickOne(champs.filter(alive));
        const foes = champs.filter(c => alive(c) && c.team !== a.team);
        if (foes.length) shoot(now, a, pickOne(foes));
        nextShot = now + rnd(90, 240);
      }
      if (now > fight.end) endFight(now);
    } else if (now > nextShot) {
      /* 라인전 — 가끔 견제 한 발 */
      const ln = pickOne(['top', 'mid', 'bot']);
      const a = champs.find(c => alive(c) && c.team === 'blue' && c.role === ln);
      const b = champs.find(c => alive(c) && c.team === 'red' && c.role === ln);
      if (a && b) { const [s, t] = Math.random() < 0.5 ? [a, b] : [b, a]; shoot(now, s, t, 520); }
      nextShot = now + rnd(600, 1400);
      champs.forEach(c => { c.hp = Math.min(1, c.hp + 0.02); c.mp = Math.max(0.2, Math.min(1, c.mp + rnd(-0.06, 0.05))); });
    }
    paint(now, step);
  }

  resize();
  window.addEventListener('resize', () => { resize(); if (reduce) paint(3000, 0); });
  cv.classList.add('is-on');
  if (hudCv) hudCv.classList.add('is-on');

  if (reduce) {
    /* 정지 화면 — 아이콘이 들어오면 한 번 더 그립니다. */
    paint(3000, 0);
    champs.forEach(c => c.img.addEventListener('load', () => paint(3000, 0)));
    return;
  }
  nextFight = performance.now() + 3500;
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
})();
