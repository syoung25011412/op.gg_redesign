/* ============================================================
   Party Night — 소환사의 협곡 배경 (Canvas 2D)

   경기 화면처럼 보이도록 세 겹으로 그립니다.
     1) 지형(한 번만 그려 두고 매 프레임 복사)
        돌판 깐 세 라인 · 모래톱과 깊은 물이 있는 강 · 나무와 바위로 된 정글 벽 · 잎사귀 부쉬 ·
        양 팀 기지(돌 고리·룬·우물) · 용·바론 둥지 · 두께 있는 지도 판 · 달빛과 안개
        + 매 프레임: 흐르는 물결과 반짝임, 숲 위 반딧불, 지나가는 구름 그림자
     2) 유닛(매 프레임)
        포탑(사거리 원·꼭대기 수정) · 억제기 · 넥서스(빛기둥·도는 고리) · 근접/원거리 미니언(체력 막대) ·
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
  /* 화질을 올리면서 바꾼 점
     - 라인·강을 화면 선이 아니라 지도 위 띠(면)로 그려, 원근에 맞게 눕습니다.
     - 라인은 돌판을 깔고 가장자리를 세웠고, 모서리는 둥글게 돌아갑니다.
     - 강은 모래톱 → 얕은 물 → 깊은 물 세 겹, 정글은 그림자 진 숲 바닥 위에 나무·바위를 깊이 순서대로 세웁니다.
     - 지도를 두께 있는 판처럼 띄우고, 달빛·먼 쪽 안개·가장자리 어둠을 얹습니다.
     매 프레임 그리는 건 그대로 복사 한 번이라, 화질을 올려도 프레임 비용은 거의 같습니다. */
  let terrain = null;
  const MAP = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const RIVER = [];
  for (let i = 0; i <= 48; i++) { const s = i / 48; const o = Math.sin(s * Math.PI * 3) * 0.012; RIVER.push([s + o, s - o]); }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const norm = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

  /* 모서리를 둥글게 깎은 라인 경로(그리기 전용) */
  function rounded(pts, r) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const c = pts[i], a = norm(sub(pts[i - 1], c)), b = norm(sub(pts[i + 1], c));
      const p0 = [c[0] + a[0] * r, c[1] + a[1] * r], p2 = [c[0] + b[0] * r, c[1] + b[1] * r];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10, m = 1 - t;
        out.push([m * m * p0[0] + 2 * m * t * c[0] + t * t * p2[0], m * m * p0[1] + 2 * m * t * c[1] + t * t * p2[1]]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  /* 지도 위 폭 w 짜리 띠를 다각형으로 */
  function ribbon(pts, w) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = norm(sub(p, pts[Math.max(0, i - 1)])), b = norm(sub(pts[Math.min(pts.length - 1, i + 1)], p));
      const d = norm([a[0] + b[0], a[1] + b[1]]);
      const n = [-d[1], d[0]];
      const ww = typeof w === 'function' ? w(i / (pts.length - 1)) : w;
      L.push([p[0] + n[0] * ww, p[1] + n[1] * ww]); R.push([p[0] - n[0] * ww, p[1] - n[1] * ww]);
    });
    return L.concat(R.reverse());
  }
  /* 지도 위 원 → 화면 타원 */
  function disc(c, cx, r) { const q = P(cx); c.beginPath(); c.ellipse(q[0], q[1], r * S, r * S * TILT, 0, 0, Math.PI * 2); }

  function buildTerrain() {
    terrain = document.createElement('canvas');
    terrain.width = cv.width; terrain.height = cv.height;
    const t = terrain.getContext('2d');
    t.setTransform(DPR, 0, 0, DPR, 0, 0);
    const u = unit();
    const poly = (pts, close) => { t.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? t.lineTo(q[0], q[1]) : t.moveTo(q[0], q[1]); }); if (close) t.closePath(); };
    const L = P([0, 0]), B = P([0, 1]), R = P([1, 1]), T = P([1, 0]);

    /* 판 두께 — 지도가 탁자 위에 놓인 판처럼 떠 보이게 */
    const th = 26 * u;
    t.save();
    t.filter = `blur(${Math.round(30 * u)}px)`;
    t.beginPath(); t.ellipse(B[0], B[1] + th * 2.4, S * 0.62, S * 0.07, 0, 0, Math.PI * 2);
    t.fillStyle = 'rgba(4,2,14,.85)'; t.fill();
    t.restore();
    t.beginPath(); t.moveTo(L[0], L[1]); t.lineTo(B[0], B[1]); t.lineTo(B[0], B[1] + th); t.lineTo(L[0], L[1] + th); t.closePath();
    let sg = t.createLinearGradient(0, L[1], 0, B[1] + th);
    sg.addColorStop(0, '#2A2052'); sg.addColorStop(1, '#130D2C');
    t.fillStyle = sg; t.fill();
    t.beginPath(); t.moveTo(B[0], B[1]); t.lineTo(R[0], R[1]); t.lineTo(R[0], R[1] + th); t.lineTo(B[0], B[1] + th); t.closePath();
    sg = t.createLinearGradient(0, R[1], 0, B[1] + th);
    sg.addColorStop(0, '#1C1540'); sg.addColorStop(1, '#0C0820');
    t.fillStyle = sg; t.fill();
    /* 옆면 돌 줄눈 */
    t.lineWidth = 1; t.strokeStyle = 'rgba(0,0,0,.28)';
    for (let i = 1; i < 14; i++) {
      [[L, B], [B, R]].forEach(([a, b]) => {
        const x = lerp(a[0], b[0], i / 14), y = lerp(a[1], b[1], i / 14);
        t.beginPath(); t.moveTo(x, y + (i % 2 ? 0 : th * 0.5)); t.lineTo(x, y + (i % 2 ? th * 0.5 : th)); t.stroke();
      });
    }
    t.beginPath(); t.moveTo(L[0], L[1] + th * 0.5); t.lineTo(B[0], B[1] + th * 0.5); t.lineTo(R[0], R[1] + th * 0.5); t.stroke();

    /* 여기부터는 지도 안쪽만 */
    t.save();
    poly(MAP, true); t.clip();

    /* 바닥 — 밤 풀밭. 먼 쪽(위)은 보랏빛, 가까운 쪽(아래)은 청록빛 */
    let g = t.createLinearGradient(0, T[1], 0, B[1]);
    g.addColorStop(0, '#221A48'); g.addColorStop(0.45, '#1A2546'); g.addColorStop(1, '#14303F');
    t.fillStyle = g; t.fillRect(0, 0, W, H);

    /* 풀빛 얼룩 — 넓고 부드러운 반점 */
    seed = 11;
    for (let i = 0; i < 180; i++) {
      const p = [srnd(), srnd()]; const q = P(p); const r = (0.03 + srnd() * 0.07) * S;
      const rg = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
      const c = srnd() < 0.55 ? '62,140,110' : (srnd() < 0.5 ? '110,86,190' : '10,8,28');
      rg.addColorStop(0, `rgba(${c},${c === '10,8,28' ? 0.35 : 0.13})`); rg.addColorStop(1, `rgba(${c},0)`);
      t.save(); t.translate(q[0], q[1]); t.scale(1, TILT); t.translate(-q[0], -q[1]);
      t.fillStyle = rg; t.fillRect(q[0] - r, q[1] - r, r * 2, r * 2);
      t.restore();
    }
    /* 풀잎 결 — 짧은 획을 잔뜩 */
    seed = 41;
    t.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const p = [srnd(), srnd()];
      if (riverDist(p) < 0.045) continue;
      const q = P(p); const k = depth(p); const h = (2 + srnd() * 3.2) * k;
      t.beginPath(); t.moveTo(q[0], q[1]); t.lineTo(q[0] + (srnd() - 0.5) * 2.4, q[1] - h);
      t.lineWidth = 1;
      t.strokeStyle = srnd() < 0.6 ? `rgba(120,200,160,${0.06 + srnd() * 0.08})` : `rgba(170,150,255,${0.05 + srnd() * 0.07})`;
      t.stroke();
    }

    /* 강 — 모래톱 · 얕은 물 · 깊은 물 · 가운데 물빛 */
    const rw = s => 0.044 + 0.006 * Math.sin(s * Math.PI * 5);
    poly(ribbon(RIVER, s => rw(s) + 0.012), true); t.fillStyle = '#3A3458'; t.fill();
    poly(ribbon(RIVER, s => rw(s) + 0.005), true); t.fillStyle = '#2B3D68'; t.fill();
    poly(ribbon(RIVER, rw), true);
    g = t.createLinearGradient(L[0], L[1], R[0], R[1]);
    g.addColorStop(0, '#1A4C8E'); g.addColorStop(0.5, '#1F5FAE'); g.addColorStop(1, '#1A4C8E');
    t.fillStyle = g; t.fill();
    poly(ribbon(RIVER, s => rw(s) * 0.62), true); t.fillStyle = 'rgba(14,40,96,.7)'; t.fill();
    poly(ribbon(RIVER, s => rw(s) * 0.2), true); t.fillStyle = 'rgba(120,200,255,.16)'; t.fill();
    /* 강가 돌·갈대 */
    seed = 51;
    for (let i = 0; i < 120; i++) {
      const s = srnd(); const c = RIVER[Math.floor(s * 48)]; const side = srnd() < 0.5 ? 1 : -1;
      const off = (rw(s) + 0.004 + srnd() * 0.008) * side / Math.SQRT2;
      const p = [c[0] - off, c[1] + off]; const q = P(p); const k = depth(p);
      if (srnd() < 0.55) {
        t.beginPath(); t.ellipse(q[0], q[1], (2 + srnd() * 3) * k, (1.2 + srnd() * 1.6) * k, 0, 0, Math.PI * 2);
        t.fillStyle = srnd() < 0.5 ? '#4E4874' : '#38335A'; t.fill();
      } else {
        for (let j = 0; j < 4; j++) {
          t.beginPath(); t.moveTo(q[0] + j * 1.4 * k, q[1]); t.lineTo(q[0] + j * 1.4 * k + (srnd() - 0.5) * 3, q[1] - (5 + srnd() * 5) * k);
          t.lineWidth = 1.1; t.strokeStyle = 'rgba(110,190,150,.55)'; t.stroke();
        }
      }
    }

    /* 라인 — 테두리 흙 → 돌길 → 돌판 → 가장자리 빛 */
    const laneDraw = {};
    Object.keys(LANES).forEach(k => { laneDraw[k] = rounded(LANES[k], 0.09); });
    Object.values(laneDraw).forEach(pts => { poly(ribbon(pts, 0.036), true); t.fillStyle = '#1A1430'; t.fill(); });
    Object.values(laneDraw).forEach(pts => { poly(ribbon(pts, 0.031), true); t.fillStyle = '#3A2F58'; t.fill(); });
    Object.values(laneDraw).forEach(pts => {
      poly(ribbon(pts, 0.026), true);
      g = t.createLinearGradient(0, T[1], 0, B[1]);
      g.addColorStop(0, '#4A3D6E'); g.addColorStop(1, '#5B4C7C');
      t.fillStyle = g; t.fill();
    });
    /* 돌판 — 지도 위 사각형을 그대로 눕혀 깝니다. 군데군데 빠져 있어 닳은 길처럼 */
    seed = 61;
    Object.keys(LANES).forEach(k => {
      const Ln = laneLen[k].L; const step = 0.017 / Ln;
      for (let tt = 0.04, row = 0; tt < 0.96; tt += step, row++) {
        const a = lanePt(k, tt), b = lanePt(k, tt + 0.002);
        const d = norm(sub(b, a)), n = [-d[1], d[0]];
        const cols = row % 2 ? [-0.0085, 0.0085] : [-0.017, 0, 0.017];
        cols.forEach(o => {
          if (srnd() < 0.22) return;
          const c = [a[0] + n[0] * o, a[1] + n[1] * o];
          const hl = 0.0072, hw = (row % 2 ? 0.0075 : 0.0072);
          const pts = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([x, y]) => [c[0] + d[0] * x + n[0] * y, c[1] + d[1] * x + n[1] * y]);
          poly(pts, true);
          const v = srnd();
          t.fillStyle = `rgba(${150 + v * 40 | 0},${130 + v * 30 | 0},${200 + v * 30 | 0},${0.1 + v * 0.12})`; t.fill();
          t.lineWidth = 0.8; t.strokeStyle = 'rgba(12,8,30,.35)'; t.stroke();
        });
      }
    });
    Object.values(laneDraw).forEach(pts => {
      const rb = ribbon(pts, 0.03); const half = rb.length / 2;
      [rb.slice(0, half), rb.slice(half)].forEach(edge => { poly(edge); t.lineWidth = 1.2; t.strokeStyle = 'rgba(214,196,255,.16)'; t.stroke(); });
    });

    /* 기지 — 바깥 돌 고리, 줄눈, 팀 빛 바닥, 룬 고리, 우물 */
    [['blue', BLUE, [0.035, 0.965]], ['red', RED, [0.965, 0.035]]].forEach(([team, col, fountain]) => {
      const c = BASE[team], q = P(c);
      t.save(); t.globalCompositeOperation = 'lighter';
      disc(t, c, 0.26); g = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 0.26 * S);
      g.addColorStop(0, rgba(col, 0.22)); g.addColorStop(1, rgba(col, 0));
      t.fillStyle = g; t.fill(); t.restore();
      disc(t, c, 0.165); t.fillStyle = '#16112C'; t.fill();
      disc(t, c, 0.155); t.fillStyle = '#2A2350'; t.fill();
      t.lineWidth = 1; t.strokeStyle = 'rgba(0,0,0,.35)';
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const p1 = P([c[0] + Math.cos(a) * 0.112, c[1] + Math.sin(a) * 0.112]);
        const p2 = P([c[0] + Math.cos(a) * 0.155, c[1] + Math.sin(a) * 0.155]);
        t.beginPath(); t.moveTo(p1[0], p1[1]); t.lineTo(p2[0], p2[1]); t.stroke();
      }
      disc(t, c, 0.112);
      g = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 0.112 * S);
      g.addColorStop(0, rgba(col, 0.42)); g.addColorStop(0.7, rgba(col, 0.14)); g.addColorStop(1, '#1D1840');
      t.fillStyle = g; t.fill();
      t.lineWidth = 2; t.strokeStyle = rgba(col, 0.5); t.stroke();
      disc(t, c, 0.085); t.setLineDash([3, 5]); t.lineWidth = 1.4; t.strokeStyle = rgba(col, 0.55); t.stroke(); t.setLineDash([]);
      disc(t, c, 0.155); t.lineWidth = 1.5; t.strokeStyle = rgba(col, 0.3); t.stroke();
      /* 우물 */
      const fq = P(fountain);
      disc(t, fountain, 0.04); t.fillStyle = '#16112C'; t.fill();
      disc(t, fountain, 0.032);
      g = t.createRadialGradient(fq[0], fq[1], 0, fq[0], fq[1], 0.032 * S);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0.15));
      t.fillStyle = g; t.fill();
    });

    /* 용·바론 둥지 — 돌 테두리, 꺼진 바닥, 안쪽 기운 */
    [[DRAGON, '#FF9F5A', '#4A2216'], [BARON, '#B57BFF', '#34195A']].forEach(([c, col, core]) => {
      const q = P(c);
      disc(t, c, 0.074); t.fillStyle = '#16112C'; t.fill();
      disc(t, c, 0.068); t.fillStyle = '#3A3260'; t.fill();
      seed = c === DRAGON ? 71 : 73;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + srnd() * 0.1;
        const p = [c[0] + Math.cos(a) * 0.064, c[1] + Math.sin(a) * 0.064]; const pq = P(p);
        t.beginPath(); t.ellipse(pq[0], pq[1], 0.009 * S, 0.006 * S * TILT, a, 0, Math.PI * 2);
        t.fillStyle = srnd() < 0.5 ? '#4E4580' : '#433B70'; t.fill();
      }
      disc(t, c, 0.056);
      g = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 0.056 * S);
      g.addColorStop(0, core); g.addColorStop(1, '#0E0A1E');
      t.fillStyle = g; t.fill();
      t.save(); t.globalCompositeOperation = 'lighter';
      disc(t, c, 0.05);
      g = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 0.05 * S);
      g.addColorStop(0, rgba(col, 0.3)); g.addColorStop(1, rgba(col, 0));
      t.fillStyle = g; t.fill();
      t.restore();
      /* 바닥 갈라짐 */
      t.lineWidth = 1; t.strokeStyle = rgba(col, 0.28);
      for (let i = 0; i < 7; i++) {
        let a = srnd() * Math.PI * 2, r = 0.008;
        t.beginPath(); let p = P([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); t.moveTo(p[0], p[1]);
        for (let j = 0; j < 4; j++) { r += 0.009; a += (srnd() - 0.5) * 0.6; p = P([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); t.lineTo(p[0], p[1]); }
        t.stroke();
      }
    });

    /* 정글 캠프 — 숲 사이 작은 빈터 */
    CAMPS.forEach((c, i) => {
      const q = P(c);
      disc(t, c, 0.03);
      g = t.createRadialGradient(q[0], q[1], 0, q[0], q[1], 0.03 * S);
      g.addColorStop(0, 'rgba(70,90,120,.45)'); g.addColorStop(1, 'rgba(70,90,120,0)');
      t.fillStyle = g; t.fill();
      disc(t, c, 0.016); t.setLineDash([2, 4]); t.lineWidth = 1; t.strokeStyle = rgba(i < 5 ? BLUE : RED, 0.3); t.stroke(); t.setLineDash([]);
    });

    /* 정글 — 숲 바닥 그림자 위에 나무·바위·부쉬를 깊이 순서로 */
    seed = 3;
    const props = [];
    for (let gy = 0.03; gy < 0.98; gy += 0.025) {
      for (let gx = 0.03; gx < 0.98; gx += 0.025) {
        const p = [gx + (srnd() - 0.5) * 0.02, gy + (srnd() - 0.5) * 0.02];
        if (laneDist(p) < 0.058 || riverDist(p) < 0.062) continue;
        if (Math.hypot(p[0] - BASE.blue[0], p[1] - BASE.blue[1]) < 0.2) continue;
        if (Math.hypot(p[0] - BASE.red[0], p[1] - BASE.red[1]) < 0.2) continue;
        if (CAMPS.some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.04)) continue;
        if (Math.hypot(p[0] - DRAGON[0], p[1] - DRAGON[1]) < 0.085) continue;
        if (Math.hypot(p[0] - BARON[0], p[1] - BARON[1]) < 0.085) continue;
        /* 정글 안 오솔길 — 몇 줄은 비워 둡니다 */
        const path = Math.abs(Math.sin(p[0] * 13 + p[1] * 7)) < 0.16 || Math.abs(Math.sin(p[0] * 5 - p[1] * 11)) < 0.12;
        if (path && srnd() < 0.85) continue;
        if (srnd() < 0.18) continue;
        props.push({ p, kind: srnd() < 0.1 ? 'rock' : 'tree', r: 0.6 + Math.pow(srnd(), 1.5) * 0.75, v: srnd() });
      }
    }
    seed = 21;
    for (let i = 0; i < 60; i++) {
      const lane = pickSeed(['top', 'mid', 'bot', 'river', 'river']);
      let p;
      if (lane === 'river') { const s = 0.15 + srnd() * 0.7; const side = srnd() < 0.5 ? 1 : -1; p = [s - 0.07 * side, s + 0.07 * side]; }
      else { const b = lanePt(lane, 0.18 + srnd() * 0.64); p = [b[0] + (srnd() - 0.5) * 0.11, b[1] + (srnd() - 0.5) * 0.11]; }
      if (laneDist(p) < 0.046 || riverDist(p) < 0.06) continue;
      props.push({ p, kind: 'bush', r: 0.8 + srnd() * 0.5, v: srnd() });
    }
    /* 숲 바닥 — 나무 밑을 어둡게 눌러 숲 덩어리가 땅에 붙어 보이게 */
    props.forEach(o => {
      if (o.kind === 'bush') return;
      const q = P(o.p); const r = 0.034 * S * o.r;
      t.beginPath(); t.ellipse(q[0] + r * 0.25, q[1] + r * 0.12, r, r * TILT, 0, 0, Math.PI * 2);
      t.fillStyle = 'rgba(6,6,18,.28)'; t.fill();
    });
    props.sort((a, b) => P(a.p)[1] - P(b.p)[1]);
    /* 지역마다 숲 빛깔이 조금씩 다르게 — 청록 숲과 보라 숲이 섞입니다 */
    const TREE = [
      ['#4FA08A', '#20544D', '#0A1D24'],
      ['#7A68C8', '#30296A', '#100C26'],
      ['#4F86C2', '#1F3A6A', '#0A1228']
    ];
    props.forEach(o => {
      const q = P(o.p); const k = depth(o.p); const rr = 15 * u * 1.6 * k * o.r;
      if (o.kind === 'tree') {
        const f = Math.sin(o.p[0] * 6.3) + Math.cos(o.p[1] * 5.1) + (o.v - 0.5);
        const pal = f > 0.55 ? TREE[1] : f < -0.6 ? TREE[2] : TREE[0];
        /* 달빛 그림자는 오른쪽 아래로 */
        t.beginPath(); t.ellipse(q[0] + rr * 0.55, q[1] + rr * 0.1, rr * 1.05, rr * 0.42, -0.15, 0, Math.PI * 2);
        t.fillStyle = 'rgba(4,3,14,.5)'; t.fill();
        t.fillStyle = '#140E22'; t.fillRect(q[0] - rr * 0.09, q[1] - rr * 0.5, rr * 0.18, rr * 0.5);
        const blobs = o.v < 0.5
          ? [[-0.4, -0.6, 0.58], [0.4, -0.56, 0.56], [0, -1.02, 0.62]]
          : [[0, -0.62, 0.78], [-0.2, -1.12, 0.46]];
        blobs.forEach(([bx, by, br]) => {
          const cx = q[0] + bx * rr, cy = q[1] + by * rr, R0 = br * rr;
          const rg = t.createRadialGradient(cx - R0 * 0.35, cy - R0 * 0.45, R0 * 0.05, cx, cy, R0);
          rg.addColorStop(0, pal[0]); rg.addColorStop(0.55, pal[1]); rg.addColorStop(1, pal[2]);
          t.beginPath(); t.arc(cx, cy, R0, 0, Math.PI * 2); t.fillStyle = rg; t.fill();
        });
        /* 위쪽 테두리 달빛 */
        t.beginPath(); t.arc(q[0] - rr * 0.05, q[1] - rr * 1.05, rr * 0.6, Math.PI * 1.08, Math.PI * 1.7);
        t.lineWidth = 1.2; t.strokeStyle = 'rgba(214,226,255,.22)'; t.stroke();
      } else if (o.kind === 'rock') {
        t.beginPath(); t.ellipse(q[0] + rr * 0.4, q[1] + rr * 0.15, rr, rr * 0.4, 0, 0, Math.PI * 2);
        t.fillStyle = 'rgba(4,3,14,.5)'; t.fill();
        const n = 7, pts = [], top = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2; const r = rr * (0.75 + ((i * 37 + o.v * 100) % 10) / 40);
          pts.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * 0.55]);
          top.push([q[0] + Math.cos(a) * r * 0.78, q[1] - rr * 0.55 + Math.sin(a) * r * 0.42]);
        }
        t.beginPath();
        pts.forEach((p, i) => i ? t.lineTo(p[0], p[1]) : t.moveTo(p[0], p[1]));
        for (let i = n - 1; i >= 0; i--) t.lineTo(top[i][0], top[i][1]);
        t.fillStyle = '#1E1938'; t.fill();
        t.beginPath(); top.forEach((p, i) => i ? t.lineTo(p[0], p[1]) : t.moveTo(p[0], p[1])); t.closePath();
        const rg = t.createLinearGradient(q[0] - rr, q[1] - rr, q[0] + rr, q[1]);
        rg.addColorStop(0, '#6C64A0'); rg.addColorStop(1, '#2E2852');
        t.fillStyle = rg; t.fill();
        t.lineWidth = 1; t.strokeStyle = 'rgba(220,214,255,.18)'; t.stroke();
      } else {
        /* 부쉬 — 뾰족한 잎사귀 다발 */
        const br = rr * 0.55;
        t.beginPath(); t.ellipse(q[0], q[1] + br * 0.1, br * 1.3, br * 0.5, 0, 0, Math.PI * 2);
        t.fillStyle = 'rgba(4,10,14,.45)'; t.fill();
        for (let j = 0; j < 14; j++) {
          const a = -Math.PI / 2 + (j / 13 - 0.5) * 2.6;
          const len = br * (0.9 + ((j * 13) % 7) / 10);
          const x0 = q[0] + (j / 13 - 0.5) * br * 1.8, y0 = q[1];
          const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.95;
          t.beginPath(); t.moveTo(x0 - br * 0.14, y0); t.quadraticCurveTo(x0 + (x1 - x0) * 0.3 - br * 0.25, y0 + (y1 - y0) * 0.6, x1, y1);
          t.quadraticCurveTo(x0 + (x1 - x0) * 0.3 + br * 0.25, y0 + (y1 - y0) * 0.6, x0 + br * 0.14, y0); t.closePath();
          t.fillStyle = j % 3 === 0 ? '#2F8E68' : j % 3 === 1 ? '#22704F' : '#1A573F'; t.fill();
        }
        t.beginPath(); t.arc(q[0] - br * 0.2, q[1] - br * 0.7, br * 0.5, Math.PI * 1.1, Math.PI * 1.6);
        t.lineWidth = 1; t.strokeStyle = 'rgba(170,255,200,.3)'; t.stroke();
      }
    });
    terrainProps = props;

    /* 빛 — 왼쪽 위 달빛, 먼 쪽 안개 */
    t.save(); t.globalCompositeOperation = 'lighter';
    g = t.createRadialGradient(CX - S * 0.4, CY - S * 0.35, 0, CX - S * 0.4, CY - S * 0.35, S * 0.95);
    g.addColorStop(0, 'rgba(110,120,220,.16)'); g.addColorStop(1, 'rgba(110,120,220,0)');
    t.fillStyle = g; t.fillRect(0, 0, W, H);
    t.restore();
    g = t.createLinearGradient(0, T[1], 0, CY);
    g.addColorStop(0, 'rgba(30,16,70,.55)'); g.addColorStop(1, 'rgba(30,16,70,0)');
    t.fillStyle = g; t.fillRect(0, 0, W, H);
    t.restore();                                   /* 지도 잘라내기 끝 */

    /* 지도 테두리 빛 */
    poly(MAP, true);
    t.lineWidth = 2; t.strokeStyle = 'rgba(201,166,255,.32)'; t.stroke();
    t.save(); t.globalCompositeOperation = 'lighter';
    t.beginPath(); t.moveTo(L[0], L[1]); t.lineTo(B[0], B[1]); t.lineTo(R[0], R[1]);
    t.lineWidth = 1; t.strokeStyle = 'rgba(220,200,255,.35)'; t.stroke();
    t.restore();

    /* 화면 가장자리 어둠 */
    g = t.createRadialGradient(CX, CY, S * 0.3, CX, CY, Math.max(W, H) * 0.85);
    g.addColorStop(0, 'rgba(8,4,24,0)'); g.addColorStop(1, 'rgba(8,4,24,.6)');
    t.fillStyle = g; t.fillRect(0, 0, W, H);
  }
  let terrainProps = [];

  /* 빛 번짐 그림 — shadowBlur 대신 미리 그린 원을 복사해 가볍게 */
  const glowCache = {};
  function glow(hex) {
    if (glowCache[hex]) return glowCache[hex];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(hex, 1)); g.addColorStop(0.22, rgba(hex, 0.5)); g.addColorStop(0.55, rgba(hex, 0.12)); g.addColorStop(1, rgba(hex, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (glowCache[hex] = c);
  }
  function bloom(hex, x, y, r, a) {
    ctx.globalAlpha = a; ctx.drawImage(glow(hex), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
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
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, v), h);
    if (h >= 3) { ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x, y, w * Math.max(0, v), 1); }
  }
  const shade = (x, y, rx, ry, a) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(4,2,14,${a})`; ctx.fill(); };

  /* 억제기 자리 — 기지에서 라인으로 나가는 길목 */
  const INHIB = [];
  ['top', 'mid', 'bot'].forEach(k => {
    const f = 0.135 / laneLen[k].L;
    INHIB.push({ pt: lanePt(k, f), col: BLUE }, { pt: lanePt(k, 1 - f), col: RED });
  });

  /* 강 물빛 반짝임·반딧불 자리(고정 난수) */
  seed = 91;
  const GLINTS = Array.from({ length: 34 }, () => {
    const s = srnd(); const c = RIVER[Math.floor(s * 48)]; const o = (srnd() - 0.5) * 0.06;
    return { p: [c[0] - o, c[1] + o], ph: srnd() * 6.28, sp: 0.6 + srnd() };
  });
  const FLIES = Array.from({ length: 46 }, () => ({ i: srnd(), ph: srnd() * 6.28, sp: 0.5 + srnd() * 0.8, col: srnd() < 0.7 ? '#D8FF9C' : '#BFA8FF' }));

  /* 땅 위 움직이는 것들 — 흐르는 물결, 구름 그림자, 반딧불 */
  function drawAmbient(now) {
    const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); };
    ctx.save();
    poly(MAP); ctx.closePath(); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    [[-0.022, 40, 'rgba(150,210,255,.22)', [3, 22]], [0, 28, 'rgba(190,230,255,.32)', [2, 14]], [0.02, 50, 'rgba(150,210,255,.2)', [4, 26]]].forEach(([o, sp, col, dash]) => {
      ctx.setLineDash(dash); ctx.lineDashOffset = -now / sp;
      poly(RIVER.map(([x, y]) => [x - o, y + o]));
      ctx.lineWidth = 1.6; ctx.strokeStyle = col; ctx.stroke();
    });
    ctx.setLineDash([]);
    GLINTS.forEach(g => {
      const a = Math.pow(Math.max(0, Math.sin(now / 520 * g.sp + g.ph)), 10);
      if (a < 0.02) return;
      const q = P(g.p); bloom('#CFEFFF', q[0], q[1], 7, a);
    });
    /* 반딧불 — 숲 위를 천천히 떠다닙니다 */
    if (terrainProps.length) {
      FLIES.forEach(f => {
        const o = terrainProps[Math.floor(f.i * terrainProps.length)];
        const x = o.p[0] + Math.sin(now / 2300 * f.sp + f.ph) * 0.014, y = o.p[1] + Math.cos(now / 1900 * f.sp + f.ph * 1.3) * 0.014;
        const q = P([x, y]); const a = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(now / 700 * f.sp + f.ph)), 2);
        bloom(f.col, q[0], q[1] - 18 * depth(o.p), 6, a);
      });
    }
    ctx.globalCompositeOperation = 'source-over';
    /* 구름 그림자 — 큰 그늘이 지도를 천천히 지나갑니다 */
    for (let i = 0; i < 3; i++) {
      const R0 = S * (0.22 + i * 0.05);
      const span = W + R0 * 2;
      const x = ((now / (60 + i * 25) + i * span / 3) % span) - R0;
      const y = CY + (i - 1) * S * 0.16;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R0);
      g.addColorStop(0, 'rgba(4,2,16,.2)'); g.addColorStop(1, 'rgba(4,2,16,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1.6, 0.6); ctx.translate(-x, -y);
      ctx.fillStyle = g; ctx.fillRect(x - R0, y - R0, R0 * 2, R0 * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawTower(q, s, col, now, ph) {
    const pulse = 0.85 + 0.15 * Math.sin(now / 520 + ph);
    ctx.beginPath(); ctx.ellipse(q[0], q[1], 55 * unit() * s, 55 * unit() * s * TILT, 0, 0, Math.PI * 2);
    ctx.setLineDash([4, 6]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.2); ctx.stroke(); ctx.setLineDash([]);
    shade(q[0] + 4 * s, q[1] + 1.5 * s, 11 * s, 4.4 * s, 0.55);
    /* 받침 */
    ctx.beginPath(); ctx.ellipse(q[0], q[1], 8.5 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2B2450'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.45); ctx.stroke();
    /* 기둥 — 왼쪽 밝은 면, 오른쪽 어두운 면 */
    const bw = 5 * s, tw = 3.4 * s, h = 17 * s;
    ctx.beginPath(); ctx.moveTo(q[0] - bw, q[1]); ctx.lineTo(q[0] - tw, q[1] - h); ctx.lineTo(q[0], q[1] - h); ctx.lineTo(q[0], q[1] + 1.5 * s); ctx.closePath();
    ctx.fillStyle = '#4A4180'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(q[0], q[1] + 1.5 * s); ctx.lineTo(q[0], q[1] - h); ctx.lineTo(q[0] + tw, q[1] - h); ctx.lineTo(q[0] + bw, q[1]); ctx.closePath();
    ctx.fillStyle = '#211B40'; ctx.fill();
    ctx.fillStyle = rgba(col, 0.55); ctx.fillRect(q[0] - bw * 0.85, q[1] - h * 0.45, bw * 1.7, 1.4 * s);
    ctx.beginPath(); ctx.ellipse(q[0], q[1] - h, 5 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#5C52A0'; ctx.fill();
    /* 꼭대기 수정 */
    ctx.globalCompositeOperation = 'lighter';
    bloom(col, q[0], q[1] - h - 7 * s, 18 * s, 0.75 * pulse);
    ctx.globalCompositeOperation = 'source-over';
    const cy = q[1] - h - 7 * s + Math.sin(now / 700 + ph) * 1.2;
    ctx.beginPath(); ctx.moveTo(q[0], cy - 7 * s); ctx.lineTo(q[0] + 4.5 * s, cy); ctx.lineTo(q[0], cy + 4 * s); ctx.lineTo(q[0] - 4.5 * s, cy); ctx.closePath();
    const g = ctx.createLinearGradient(q[0] - 4 * s, cy - 7 * s, q[0] + 4 * s, cy + 4 * s);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, col); g.addColorStop(1, rgba(col, 0.6));
    ctx.fillStyle = g; ctx.fill();
  }

  function drawStructures(now) {
    const u = unit();
    /* 포탑 */
    let ph = 0;
    Object.keys(LANES).forEach(k => {
      TOWER_T.forEach(tt => {
        [[lanePt(k, tt), BLUE], [lanePt(k, 1 - tt), RED]].forEach(([pt, col]) => { drawTower(P(pt), depth(pt), col, now, ph += 1.7); });
      });
    });
    /* 억제기 — 고리 위에 떠서 도는 수정 */
    INHIB.forEach((ib, i) => {
      const q = P(ib.pt), s = depth(ib.pt);
      shade(q[0], q[1], 9 * s, 3.8 * s, 0.5);
      ctx.beginPath(); ctx.ellipse(q[0], q[1], 7.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2B2450'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(ib.col, 0.7); ctx.stroke();
      const spin = Math.cos(now / 900 + i), y = q[1] - 11 * s + Math.sin(now / 600 + i) * 1.5;
      ctx.globalCompositeOperation = 'lighter'; bloom(ib.col, q[0], y, 16 * s, 0.7); ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath(); ctx.moveTo(q[0], y - 6 * s); ctx.lineTo(q[0] + 4 * s * spin, y); ctx.lineTo(q[0], y + 6 * s); ctx.lineTo(q[0] - 4 * s * spin, y); ctx.closePath();
      ctx.fillStyle = rgba(ib.col, 0.95); ctx.fill();
      ctx.beginPath(); ctx.moveTo(q[0], y - 6 * s); ctx.lineTo(q[0] + 4 * s * spin, y); ctx.lineTo(q[0], y + 6 * s); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    });
    /* 넥서스 — 도는 고리, 위로 솟는 빛기둥, 면이 나뉜 큰 수정 */
    [['blue', BLUE], ['red', RED]].forEach(([team, col]) => {
      const pt = BASE[team]; const q = P(pt); const s = depth(pt);
      const off = team === 'red' ? 2 : 0;
      const pulse = 1 + 0.08 * Math.sin(now / 600 + off);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, TILT);
      ctx.setLineDash([10 * s, 7 * s]); ctx.lineDashOffset = now / 60;
      ctx.beginPath(); ctx.arc(0, 0, 26 * s, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = rgba(col, 0.55); ctx.stroke();
      ctx.setLineDash([3 * s, 9 * s]); ctx.lineDashOffset = -now / 80;
      ctx.beginPath(); ctx.arc(0, 0, 34 * s, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(col, 0.4); ctx.stroke();
      ctx.restore(); ctx.setLineDash([]);
      shade(q[0] + 4 * s, q[1] + 2 * s, 18 * s, 7 * s, 0.5);
      ctx.beginPath(); ctx.ellipse(q[0], q[1], 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#2E2656'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(col, 0.6); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(0, q[1] - 140 * s, 0, q[1] - 10 * s);
      beam.addColorStop(0, rgba(col, 0)); beam.addColorStop(1, rgba(col, 0.28));
      ctx.fillStyle = beam; ctx.fillRect(q[0] - 7 * s, q[1] - 140 * s, 14 * s, 130 * s);
      bloom(col, q[0], q[1] - 22 * s, 58 * s, 0.75 * pulse);
      ctx.globalCompositeOperation = 'source-over';
      const cy = q[1] - 24 * s + Math.sin(now / 800 + off) * 2.5;
      const hT = 22 * s * pulse, hB = 14 * s, w = 13 * s;
      const faces = [
        [[0, -hT], [-w, 0], [0, hB], '#FFFFFF', col],
        [[0, -hT], [w, 0], [0, hB], col, rgba(col, 0.55)]
      ];
      faces.forEach(([a, b, c, c1, c2]) => {
        ctx.beginPath(); ctx.moveTo(q[0] + a[0], cy + a[1]); ctx.lineTo(q[0] + b[0], cy + b[1]); ctx.lineTo(q[0] + c[0], cy + c[1]); ctx.closePath();
        const g = ctx.createLinearGradient(q[0] - w, cy - hT, q[0] + w, cy + hB);
        g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fill();
      });
      ctx.beginPath(); ctx.moveTo(q[0], cy - hT); ctx.lineTo(q[0] - w * 0.35, cy - hT * 0.2); ctx.lineTo(q[0], cy + hB * 0.3); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      /* 주위를 도는 작은 조각 */
      for (let i = 0; i < 3; i++) {
        const a = now / 1100 + i * 2.09 + off;
        const x = q[0] + Math.cos(a) * 20 * s, y = cy + Math.sin(a) * 7 * s;
        ctx.beginPath(); ctx.moveTo(x, y - 3.5 * s); ctx.lineTo(x + 2.2 * s, y); ctx.lineTo(x, y + 3.5 * s); ctx.lineTo(x - 2.2 * s, y); ctx.closePath();
        ctx.fillStyle = Math.sin(a) > 0 ? col : rgba(col, 0.5); ctx.fill();
      }
    });
    /* 둥지 안 몬스터 — 날갯짓하는 드래곤, 촉수가 흔들리는 바론 */
    [[DRAGON, '#FF9F5A', 'dragon'], [BARON, '#B57BFF', 'baron']].forEach(([pt, col, key]) => {
      const q = P(pt); const s = depth(pt) * 1.15;
      const flash = Math.max(0, 1 - (now - objFlash[key]) / 2000);
      const bob = Math.sin(now / 500) * 2;
      const x = q[0], y = q[1] - 6 * s + bob;
      shade(q[0], q[1] + 2, 16 * s, 5 * s, 0.55);
      ctx.globalCompositeOperation = 'lighter';
      bloom(col, x, y, (30 + flash * 40) * s, 0.55 + flash * 0.45);
      ctx.globalCompositeOperation = 'source-over';
      if (key === 'dragon') {
        const flap = Math.sin(now / 260) * 0.35;
        [-1, 1].forEach(side => {
          ctx.save(); ctx.translate(x + side * 3 * s, y - 2 * s); ctx.rotate(side * (0.25 + flap)); ctx.scale(side, 1);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10 * s, -14 * s, 20 * s, -6 * s);
          ctx.lineTo(15 * s, -2 * s); ctx.lineTo(17 * s, 2 * s); ctx.lineTo(11 * s, 1 * s); ctx.lineTo(10 * s, 5 * s); ctx.closePath();
          const g = ctx.createLinearGradient(0, -14 * s, 0, 5 * s);
          g.addColorStop(0, '#FFC58A'); g.addColorStop(1, '#B8542A'); ctx.fillStyle = g; ctx.fill();
          ctx.restore();
        });
        ctx.beginPath(); ctx.ellipse(x, y, 5.5 * s, 8 * s, 0, 0, Math.PI * 2);
        let g = ctx.createLinearGradient(x - 5 * s, y - 8 * s, x + 5 * s, y + 8 * s);
        g.addColorStop(0, '#FFD3A0'); g.addColorStop(1, '#C0582C'); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 7 * s); ctx.lineTo(x, y - 14 * s); ctx.lineTo(x + 3 * s, y - 7 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFF2B0'; ctx.fillRect(x - 2.2 * s, y - 10 * s, 1.4 * s, 1.4 * s); ctx.fillRect(x + 0.8 * s, y - 10 * s, 1.4 * s, 1.4 * s);
        ctx.beginPath(); ctx.moveTo(x, y + 7 * s); ctx.quadraticCurveTo(x + 8 * s, y + 12 * s + Math.sin(now / 300) * 2, x + 12 * s, y + 8 * s);
        ctx.lineWidth = 2.2 * s; ctx.strokeStyle = '#C0582C'; ctx.lineCap = 'round'; ctx.stroke();
      } else {
        for (let i = 0; i < 4; i++) {
          const bx = x + (i - 1.5) * 7 * s, sw = Math.sin(now / 420 + i * 1.3) * 4 * s;
          ctx.beginPath(); ctx.moveTo(bx, y + 4 * s); ctx.quadraticCurveTo(bx + sw, y - 6 * s, bx + sw * 0.4 + (i - 1.5) * 3 * s, y - 16 * s);
          ctx.lineWidth = 3 * s; ctx.lineCap = 'round'; ctx.strokeStyle = '#6A3FB0'; ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(x - 13 * s, y + 6 * s); ctx.quadraticCurveTo(x - 13 * s, y - 10 * s, x, y - 11 * s); ctx.quadraticCurveTo(x + 13 * s, y - 10 * s, x + 13 * s, y + 6 * s); ctx.closePath();
        const g = ctx.createLinearGradient(x, y - 11 * s, x, y + 6 * s);
        g.addColorStop(0, '#C9A0FF'); g.addColorStop(1, '#4A2490'); ctx.fillStyle = g; ctx.fill();
        [-1, 1].forEach(side => {
          ctx.beginPath(); ctx.moveTo(x + side * 7 * s, y - 8 * s); ctx.quadraticCurveTo(x + side * 14 * s, y - 14 * s, x + side * 12 * s, y - 20 * s);
          ctx.quadraticCurveTo(x + side * 10 * s, y - 13 * s, x + side * 4 * s, y - 9 * s); ctx.closePath();
          ctx.fillStyle = '#E2CCFF'; ctx.fill();
        });
        ctx.globalCompositeOperation = 'lighter';
        bloom('#FF7BD8', x - 4 * s, y - 3 * s, 5 * s, 1); bloom('#FF7BD8', x + 4 * s, y - 3 * s, 5 * s, 1);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#FFE6FA'; ctx.fillRect(x - 5 * s, y - 4 * s, 2 * s, 2 * s); ctx.fillRect(x + 3 * s, y - 4 * s, 2 * s, 2 * s);
      }
      bar(q[0] - 18 * s, q[1] - 32 * s, 36 * s, 3, flash ? 0 : 1, '#E9D27A');
    });
    /* 정글 몬스터 — 빈터에 웅크린 작은 몬스터, 빛나는 눈 */
    CAMPS.forEach((c, i) => {
      const q = P(c); const s = depth(c);
      const by = Math.sin(now / 650 + i) * 0.8;
      shade(q[0], q[1] + 1, 7 * s, 2.6 * s, 0.5);
      ctx.beginPath(); ctx.ellipse(q[0], q[1] - 4 * s + by, 5.5 * s, 4.5 * s, 0, 0, Math.PI * 2);
      const g = ctx.createLinearGradient(q[0], q[1] - 9 * s, q[0], q[1]);
      g.addColorStop(0, i % 2 ? '#8C7AB8' : '#6E9A8A'); g.addColorStop(1, '#231C3E');
      ctx.fillStyle = g; ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const blink = Math.sin(now / 1300 + i * 2) > 0.96 ? 0.1 : 1;
      bloom('#FFC861', q[0] - 2 * s, q[1] - 5 * s + by, 3 * s, blink); bloom('#FFC861', q[0] + 2 * s, q[1] - 5 * s + by, 3 * s, blink);
      ctx.globalCompositeOperation = 'source-over';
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
      const dark = w.team === 'blue' ? '#1F3F8A' : '#7A1E36';
      const count = fighting ? Math.max(1, Math.ceil(6 * fade)) : 6;
      for (let m = 0; m < count; m++) {
        const back = (w.team === 'blue' ? -1 : 1) * m * 0.012;
        const side = (m % 2 ? 1 : -1) * 0.006;
        const pt = lanePt(w.lane, head + back);
        const q = P([pt[0] + side, pt[1] - side]); const s = depth(pt);
        const jit = fighting ? Math.sin(now / 70 + m) * 1.4 : 0;
        const step = fighting ? 0 : Math.abs(Math.sin(now / 140 + m)) * 1.2;
        const x = q[0] + jit, y = q[1] - 3 * s - step;
        shade(q[0], q[1], 4 * s, 1.6 * s, 0.55);
        if (m < 3) {
          /* 근접 미니언 — 둥근 몸에 빛 받는 면 */
          const g = ctx.createRadialGradient(x - 1.2 * s, y - 1.4 * s, 0.3, x, y, 3.6 * s);
          g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, col); g.addColorStop(1, dark);
          ctx.beginPath(); ctx.arc(x, y, 3.6 * s, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
        } else {
          /* 원거리 미니언 — 마름모 몸 + 머리 위 작은 구슬 */
          ctx.beginPath(); ctx.moveTo(x, y - 4 * s); ctx.lineTo(x + 3.2 * s, y); ctx.lineTo(x, y + 3 * s); ctx.lineTo(x - 3.2 * s, y); ctx.closePath();
          const g = ctx.createLinearGradient(x - 3 * s, y - 4 * s, x + 3 * s, y + 3 * s);
          g.addColorStop(0, col); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          bloom(col, x, y - 6.5 * s + Math.sin(now / 300 + m), 3.4 * s, 0.9);
          ctx.globalCompositeOperation = 'source-over';
        }
        const hp = fighting ? fade : 1;
        bar(q[0] - 5 * s, q[1] - 11 * s, 10 * s, 1.6, hp, w.team === 'blue' ? '#7BE38C' : '#FF6B6B');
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
    sorted.forEach((c, idx) => {
      if (c.dead) return;
      const q = P([c.x, c.y]); const s = depth([c.x, c.y]);
      const col = c.team === 'blue' ? BLUE : RED;
      const R = 11 * s;
      const hit = Math.max(0, 1 - (now - c.hit) / 260);
      const gy = q[1] + R * 0.95;
      /* 발밑 — 그림자, 팀 빛, 천천히 도는 점선 고리 */
      shade(q[0] + 2, gy + 1, R * 1.2, R * 0.42, 0.55);
      ctx.save(); ctx.translate(q[0], gy); ctx.scale(1, 0.4);
      const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.3);
      fg.addColorStop(0, rgba(col, 0.35)); fg.addColorStop(1, rgba(col, 0));
      ctx.beginPath(); ctx.arc(0, 0, R * 1.3, 0, Math.PI * 2); ctx.fillStyle = fg; ctx.fill();
      ctx.setLineDash([R * 0.5, R * 0.3]); ctx.lineDashOffset = now / 40 + idx * 5;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = rgba(col, 0.85); ctx.stroke();
      ctx.restore(); ctx.setLineDash([]);
      /* 초상 — 금테 + 팀 색 고리 */
      ctx.globalCompositeOperation = 'lighter';
      bloom(col, q[0], q[1], R * (2 + hit), 0.5 + hit * 0.5);
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath(); ctx.arc(q[0], q[1], R + 2, 0, Math.PI * 2);
      const rg = ctx.createLinearGradient(q[0], q[1] - R, q[0], q[1] + R);
      rg.addColorStop(0, '#F0E0B0'); rg.addColorStop(0.5, '#C8AA6E'); rg.addColorStop(1, '#6E5A30');
      ctx.fillStyle = rg; ctx.fill();
      ctx.beginPath(); ctx.arc(q[0], q[1], R, 0, Math.PI * 2); ctx.fillStyle = '#0E0826'; ctx.fill();
      if (c.ok) {
        ctx.save();
        ctx.beginPath(); ctx.arc(q[0], q[1], R - 1, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(c.img, q[0] - R, q[1] - R, R * 2, R * 2);
        const sh = ctx.createLinearGradient(q[0], q[1] - R, q[0], q[1] + R);
        sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
        ctx.fillStyle = sh; ctx.fillRect(q[0] - R, q[1] - R, R * 2, R * 2);
        if (hit) { ctx.fillStyle = `rgba(255,255,255,${hit * 0.45})`; ctx.fillRect(q[0] - R, q[1] - R, R * 2, R * 2); }
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(q[0], q[1], R, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
      /* 체력·마나·레벨 — 게임처럼 어두운 틀 안에 */
      const bw = 36 * s, bx = q[0] - bw / 2, by = q[1] - R - 14;
      ctx.fillStyle = 'rgba(8,4,20,.82)'; ctx.fillRect(bx - 14, by - 2, bw + 16, 11);
      ctx.strokeStyle = 'rgba(200,170,110,.55)'; ctx.lineWidth = 1; ctx.strokeRect(bx - 14 + 0.5, by - 2 + 0.5, bw + 15, 10);
      bar(bx, by, bw, 4, c.hp, c.team === 'blue' ? '#62D46F' : '#E54B5E');
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      for (let k = 1; k < 5; k++) ctx.fillRect(bx + (bw * k) / 5, by, 1, 4);
      bar(bx, by + 5, bw, 2, c.mp, '#4C8DFF');
      ctx.fillStyle = '#E8DFFF'; ctx.font = `700 8px Pretendard, system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(c.lv), bx - 7, by + 3.5);
    });
  }

  const bursts = [];
  function drawFx(now) {
    ctx.globalCompositeOperation = 'lighter';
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
        bursts.push({ x: s.bx, y: s.by, born: now, col: s.color });
        shots.splice(i, 1); continue;
      }
      const hx = lerp(s.ax, s.bx, t), hy = lerp(s.ay, s.by, t);
      const tx = lerp(s.ax, s.bx, Math.max(0, t - 0.45)), ty = lerp(s.ay, s.by, Math.max(0, t - 0.45));
      const a = P([tx, ty]), b = P([hx, hy]);
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(1, rgba(s.color, 0.8));
      ctx.beginPath(); ctx.moveTo(a[0], a[1] - 8); ctx.lineTo(b[0], b[1] - 8);
      ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = g; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
      bloom(s.color, b[0], b[1] - 8, 16, 1);
      bloom('#FFFFFF', b[0], b[1] - 8, 5, 1);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const f = bursts[i]; const t = (now - f.born) / 380;
      if (t >= 1) { bursts.splice(i, 1); continue; }
      const q = P([f.x, f.y]);
      ctx.save(); ctx.translate(q[0], q[1] - 6); ctx.scale(1, 0.55);
      ctx.beginPath(); ctx.arc(0, 0, 4 + t * 16, 0, Math.PI * 2);
      ctx.lineWidth = 2.5 * (1 - t); ctx.strokeStyle = rgba(f.col, 1 - t); ctx.stroke();
      ctx.restore();
      bloom(f.col, q[0], q[1] - 6, 14 * (1 - t) + 4, 1 - t);
    }
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i]; const t = (now - p.born) / 1400;
      if (t >= 1) { pings.splice(i, 1); continue; }
      const q = P([p.x, p.y]); const r = p.r * S * (0.3 + t * 0.7);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(1, TILT);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = rgba(p.color, (1 - t) * 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(p.color, (1 - t) * 0.5); ctx.stroke();
      ctx.restore();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; const t = (now - s.born) / 700;
      if (t >= 1) { sparks.splice(i, 1); continue; }
      const q = P([s.x, s.y]);
      bloom(s.col, q[0] + s.vx * t * 20, q[1] + s.vy * t * 20 + t * t * 12, 5 * (1 - t) + 1.5, 1 - t);
    }
    ctx.globalCompositeOperation = 'source-over';
    /* 떠오르는 숫자 — 피해·골드 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; const t = (now - f.born) / 1100;
      if (t >= 1) { floats.splice(i, 1); continue; }
      const q = P([f.x, f.y]);
      const pop = t < 0.12 ? 1 + (0.12 - t) * 3 : 1;
      ctx.font = `900 ${Math.round(f.size * pop)}px Pretendard, system-ui, sans-serif`;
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
    drawAmbient(now);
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
