/* ============================================================
   입체 카드 (index.html 전용)
     1) 01 도입의 미리보기 카드 — 아래 긴 설명대로 동작합니다.
     2) 카드 세 묶음(01 경로 · 03 취향 · 08 요약) — 파일 끝의 짧은 코드가
        [data-card3d] 를 마우스에 맞춰 기울입니다.

   01 도입 — 입체 미리보기 카드

   두 가지를 합니다.
     1) 마우스를 따라 카드를 기울입니다. 카드 안쪽 줄은 data-z 만큼
        앞에 떠 있어서, 기울일 때 줄마다 다른 속도로 밀립니다(시차).
     2) 카드 겉면에 홀로그램 포일을 깝니다.
        WebGL 이 되면 셰이더가, 안 되면 CSS 그라데이션이 그립니다.

   스크롤에 따라 카드가 정면으로 펴지는 부분은 여기 없습니다 —
   그건 js/main.js 의 스크럽(--p)이 몰고 가고, CSS 가 --enter 로 받습니다.
   그래서 이 파일이 통째로 빠져도 카드는 평범한 정면 카드로 남습니다.

   켜지는 조건: 마우스가 있는 기기 · 900px 이상 · 동작 줄이기 아님.
   ============================================================ */
(() => {
  'use strict';

  const stage = document.querySelector('[data-tilt]');
  const inner = document.querySelector('[data-tilt-inner]');
  if (!stage || !inner) return;

  /* data-z 를 CSS 가 읽을 수 있는 --z 로 옮깁니다.
     HTML 에 숫자만 적어 두고 단위는 CSS 가 붙이게 하려는 것입니다. */
  document.querySelectorAll('[data-z]').forEach(el => {
    el.style.setProperty('--z', el.dataset.z);
  });
  /* 막대마다 순번. --lit 이 이 번호를 지날 때 그 칸이 켜집니다. */
  const bars = document.querySelector('[data-hero-bars]');
  if (bars) [...bars.children].forEach((b, i) => b.style.setProperty('--i', i));

  const fine = window.matchMedia('(pointer: fine)');
  const wide = window.matchMedia('(min-width: 900px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canTilt = () => fine.matches && wide.matches && !still.matches;

  /* ---------- 1. 기울이기 ---------- */
  const MAX_Y = 15, MAX_X = 10;      /* 도 단위. 이보다 크면 글자가 읽기 어려워집니다. */
  let tx = 0, ty = 0;                /* 목표 */
  let cx = 0, cy = 0;                /* 지금 값 */
  let running = false, active = false;

  function frame() {
    /* 목표를 향해 매 프레임 18% 씩 다가갑니다. 그래서 손을 멈춰도 한 박자 더 흐릅니다. */
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    inner.style.setProperty('--tilt-rx', cx.toFixed(3) + 'deg');
    inner.style.setProperty('--tilt-ry', cy.toFixed(3) + 'deg');
    /* 겉면 반사와 포일이 같은 값을 보고 움직입니다. */
    inner.style.setProperty('--glare', (cy / MAX_Y * 36).toFixed(2));
    foil.tilt(cy / MAX_Y, cx / MAX_X);

    if (Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01 || active) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      inner.style.removeProperty('--tilt-rx');
      inner.style.removeProperty('--tilt-ry');
      inner.style.removeProperty('--glare');
      foil.tilt(0, 0);
    }
  }
  const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  /* 카드 위가 아니라 무대 전체에서 받습니다. 카드 바로 옆에서도 반응해야
     '카드가 공간에 떠 있다'는 느낌이 납니다. */
  const area = stage.closest('.hero-stage') || stage;

  area.addEventListener('pointermove', ev => {
    if (ev.pointerType !== 'mouse' || !canTilt()) return;
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    /* -1 ~ 1. 카드 끝에서 거의 1 이 되도록 반폭으로 나눕니다.
       (전체 폭으로 나누면 카드 안에서는 0.5 까지밖에 안 가 기울기가 반만 납니다.) */
    const nx = (ev.clientX - (r.left + r.width / 2)) / (r.width * 0.56);
    const ny = (ev.clientY - (r.top + r.height / 2)) / (r.height * 0.56);
    const clamp = v => (v < -1 ? -1 : v > 1 ? 1 : v);
    ty =  clamp(nx) * MAX_Y;          /* 좌우 → rotateY */
    tx = -clamp(ny) * MAX_X;          /* 위아래 → rotateX (부호 반대라야 따라오는 느낌) */
    active = true;
    inner.removeAttribute('data-settle');
    run();
  }, { passive: true });

  /* 손을 떼면 제자리로. 이때만 CSS 전환을 걸어 부드럽게 돌아갑니다. */
  const rest = () => {
    if (!active) return;
    active = false; tx = 0; ty = 0;
    inner.setAttribute('data-settle', '');
    run();
  };
  area.addEventListener('pointerleave', rest);
  window.addEventListener('blur', rest);
  fine.addEventListener('change', rest);
  wide.addEventListener('change', rest);

  /* ---------- 2. 홀로그램 포일 ---------- */
  /* 만들지 못하면 tilt() 가 아무것도 안 하는 껍데기를 돌려줍니다.
     위쪽 기울이기 코드는 포일이 있든 없든 그대로 돕니다. */
  const foil = makeFoil(document.querySelector('[data-foil]'));

  function makeFoil(cv) {
    const off = { tilt() {} };
    if (!cv || still.matches) { if (cv) cv.remove(); return off; }

    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false })
            || cv.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) {
      /* WebGL 이 없으면 CSS 그라데이션으로 내려갑니다. 같은 --glare 를 보고 움직입니다. */
      cv.classList.add('is-flat', 'is-on');
      return off;
    }

    const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}';
    /* 흰 카드 위의 포일. mix-blend-mode:multiply 로 합성되므로
       흰색(1,1,1)은 '아무 일도 안 함', 옅은 색은 '그만큼 물들임'이 됩니다.
       그래서 띠 안쪽만 색을 주고 바깥은 알파 0 으로 둡니다. */
    const FS = [
      'precision mediump float;',
      'varying vec2 uv;',
      'uniform vec2 t;',            /* 기울기 -1~1 */
      'uniform float s;',           /* 세로/가로 비 (띠 기울기 보정용) */
      'void main(){',
      '  vec2 p = uv;',
      /* 비스듬한 축 위의 위치(-1~1). 기울이면 띠가 통째로 미끄러집니다. */
      '  float d = dot(vec2(p.x - 0.5, (p.y - 0.5) * s), normalize(vec2(0.80, 0.60))) * 2.2;',
      '  float sweep = d - t.x * 0.62 - t.y * 0.30;',
      /* 가운데 띠 하나 + 그 양옆에 얇은 무지개 가장자리 */
      '  float band = exp(-sweep * sweep * 48.0);',
      '  float fringe = exp(-pow(abs(sweep) - 0.30, 2.0) * 420.0);',
      '  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.00, 0.33, 0.66) + sweep * 2.2));',
      /* 흰색에서 무지개 쪽으로 아주 조금만. 많이 가면 카드가 탁해집니다. */
      '  vec3 c = mix(vec3(1.0), iri, 0.40);',
      '  float a = band * 0.24 + fringe * 0.16;',
      '  gl_FragColor = vec4(c, a);',
      '}'
    ].join('\n');

    const sh = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src); gl.compileShader(o);
      return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { cv.classList.add('is-flat', 'is-on'); return off; }

    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.classList.add('is-flat', 'is-on'); return off; }
    gl.useProgram(pr);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uT = gl.getUniformLocation(pr, 't');
    const uS = gl.getUniformLocation(pr, 's');
    /* 화면을 한 번만 덮어 쓰므로 GL 안에서 섞을 일이 없습니다.
       색을 미리 알파로 곱하지 않은 채 그대로 내보내야
       CSS 의 mix-blend-mode 가 의도대로 받습니다. */
    gl.disable(gl.BLEND);

    let w = 0, h = 0;
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.round(cv.clientWidth * dpr), nh = Math.round(cv.clientHeight * dpr);
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = cv.width = nw; h = cv.height = nh;
      gl.viewport(0, 0, w, h);
    }
    let tiltX = 0, tiltY = 0;
    function draw() {
      size();
      if (!w || !h) return;
      gl.uniform2f(uT, tiltX, tiltY);
      gl.uniform1f(uS, h / w);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* 한 번 그려 두면 기울이지 않아도 포일이 보입니다. */
    requestAnimationFrame(() => { draw(); cv.classList.add('is-on'); });
    window.addEventListener('resize', () => { w = h = 0; draw(); }, { passive: true });

    return { tilt(x, y) { tiltX = x; tiltY = y; draw(); } };
  }

  /* ---------- 3. 카드 세 묶음 기울이기 ---------- */
  /* 히어로 카드와 달리 보간하지 않습니다. 작은 카드는 손가락에 바로 붙는 편이
     더 단단하게 느껴지고, 카드가 아홉 개라 매 프레임 계산을 돌릴 이유도 없습니다. */
  /* LIFT(앞으로 띄우기)는 뺐습니다. 카드를 1.4% 키워 제 상자를 벗어나게 했고,
     뜬 느낌은 CSS 의 그림자가 대신 냅니다. */
  const CARD_Y = 8, CARD_X = 6;

  document.querySelectorAll('[data-card3d]').forEach(card => {
    const set = (rx, ry, on) => {
      card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      card.style.setProperty('--on', on);
    };

    card.addEventListener('pointermove', ev => {
      if (ev.pointerType !== 'mouse' || !canTilt()) return;
      const r = card.getBoundingClientRect();
      if (!r.width) return;
      const nx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const ny = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const clamp = v => (v < -1 ? -1 : v > 1 ? 1 : v);
      card.removeAttribute('data-settle');
      set(-clamp(ny) * CARD_X, clamp(nx) * CARD_Y, 1);
    }, { passive: true });

    /* 손을 떼면 이때만 전환을 걸어 제자리로 눕습니다. */
    const off = () => {
      if (!card.style.getPropertyValue('--on')) return;
      card.setAttribute('data-settle', '');
      set(0, 0, 0);
    };
    card.addEventListener('pointerleave', off);
    card.addEventListener('blur', off, true);
  });
})();
