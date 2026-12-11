/* ============================================================
   WINTER BLUE — 포로의 선물 상자 (JS 로 그리는 상자)

   CSS 로 네모를 겹쳐 만든 상자를 SVG 로 다시 그립니다.
     · 앞면·옆면·윗면이 있는 2.5D 상자, 금색 리본과 매듭
     · 가만히 있을 때: 숨 쉬듯 들썩이고, 가끔 안에서 무언가 꿈틀거립니다.
     · 마우스를 올리면: 들뜬 듯 살짝 흔들립니다.
     · 누르면: 몸을 웅크렸다가 뚜껑이 튀어 오르고, 빛줄기와 눈송이·별·종이 조각이 터집니다.
     · 다시 누르면: 뚜껑이 내려와 닫혔다가 다시 열립니다.
   JS 가 꺼져 있으면 이 파일이 돌지 않아 예전 CSS 상자가 그대로 남습니다(fail open).
   동작 줄이기에서는 움직임 없이 열린 모습으로만 바뀝니다.

   window.GiftBox.mount(el) → { open(onPop): Promise, busy() }
   ============================================================ */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const EASE_OUT = 'cubic-bezier(.22,.61,.36,1)';
  const SPRING   = 'cubic-bezier(.34,1.56,.64,1)';

  /* 상자 그림. 좌표계 240×240, 상자 바닥 가운데가 (120,212) 근처입니다.
     뚜껑(lid)·몸통(body)을 따로 묶어 각각 움직입니다. */
  const SVG = `
<svg class="gb-svg" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="gbFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3D74EA"/><stop offset="1" stop-color="#1B3E96"/>
    </linearGradient>
    <linearGradient id="gbSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#244FB4"/><stop offset="1" stop-color="#112A69"/>
    </linearGradient>
    <linearGradient id="gbLidFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6A9BFF"/><stop offset="1" stop-color="#3666D6"/>
    </linearGradient>
    <linearGradient id="gbLidTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9CC0FF"/><stop offset="1" stop-color="#5B8DF4"/>
    </linearGradient>
    <linearGradient id="gbLidSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3C6CD8"/><stop offset="1" stop-color="#2450B0"/>
    </linearGradient>
    <linearGradient id="gbGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFE9A8"/><stop offset=".45" stop-color="#F2C35B"/><stop offset="1" stop-color="#C98F2A"/>
    </linearGradient>
    <linearGradient id="gbGoldDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D9A240"/><stop offset="1" stop-color="#A9741E"/>
    </linearGradient>
    <radialGradient id="gbGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFF6D6"/><stop offset=".45" stop-color="#FFD98A" stop-opacity=".85"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gbRay" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#FFE7A6" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7A6" stop-opacity="0"/>
    </linearGradient>
    <pattern id="gbDots" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M9 4.5 10.2 7.8 13.5 9 10.2 10.2 9 13.5 7.8 10.2 4.5 9 7.8 7.8Z" fill="#fff" opacity=".13"/>
    </pattern>
  </defs>

  <!-- 바닥 그림자 -->
  <ellipse class="gb-shadow" cx="122" cy="216" rx="92" ry="11" fill="#020A1C" opacity=".55"/>

  <!-- 열렸을 때 위로 뻗는 빛줄기 -->
  <g class="gb-rays" opacity="0">
    <g class="gb-rays-spin">
      ${[...Array(9)].map((_, i) => `<path d="M120 112 L${108 + 0} -10 L${132} -10Z" fill="url(#gbRay)" transform="rotate(${-64 + i * 16} 120 112)"/>`).join('')}
    </g>
  </g>

  <!-- 몸통 -->
  <g class="gb-body">
    <!-- 옆면 -->
    <path d="M178 118 L208 104 L208 194 Q208 200 202 203 L178 214Z" fill="url(#gbSide)"/>
    <!-- 앞면 -->
    <path d="M34 118 H178 V214 H44 Q34 214 34 204Z" fill="url(#gbFront)"/>
    <path d="M34 118 H178 V214 H44 Q34 214 34 204Z" fill="url(#gbDots)"/>
    <!-- 안쪽 그림자(뚜껑 바로 아래) -->
    <rect x="34" y="118" width="144" height="8" fill="#0B1E4E" opacity=".35"/>
    <!-- 리본 : 앞면 세로 / 옆면 세로 -->
    <rect x="96" y="118" width="20" height="96" fill="url(#gbGold)"/>
    <rect x="96" y="118" width="4" height="96" fill="#FFF3C9" opacity=".55"/>
    <path d="M188 113.4 L198 108.7 V198.4 L188 203.1Z" fill="url(#gbGoldDark)"/>
    <!-- 왼쪽 위 반사광 -->
    <path d="M42 128 V196" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".16"/>
  </g>

  <!-- 상자 안에서 새어 나오는 빛 -->
  <ellipse class="gb-glow" cx="122" cy="112" rx="86" ry="26" fill="url(#gbGlow)" opacity="0"/>

  <!-- 뚜껑 -->
  <g class="gb-lid">
    <!-- 윗면 -->
    <path d="M26 92 L58 76 H218 L186 92Z" fill="url(#gbLidTop)"/>
    <!-- 옆면 -->
    <path d="M186 92 L218 76 V104 L186 121Z" fill="url(#gbLidSide)"/>
    <!-- 앞면 -->
    <path d="M26 92 H186 V121 H32 Q26 121 26 115Z" fill="url(#gbLidFront)"/>
    <path d="M26 92 H186" stroke="#CFE0FF" stroke-width="1.4" opacity=".7"/>
    <!-- 리본 : 윗면 십자 -->
    <path d="M96 92 L128 76 H148 L116 92Z" fill="url(#gbGold)"/>
    <path d="M42 84 L74 84 H202 L202 84 L194 88 H34Z" fill="url(#gbGold)" opacity=".95"/>
    <!-- 리본 : 앞면·옆면 -->
    <rect x="96" y="92" width="20" height="29" fill="url(#gbGold)"/>
    <path d="M196 87.2 L206 82.3 V110.6 L196 115.7Z" fill="url(#gbGoldDark)"/>

    <!-- 매듭 -->
    <g class="gb-bow"><g transform="translate(123 84) scale(1.3) translate(-123 -84)">
      <!-- 꼬리 -->
      <path d="M122 84 L104 104 L110 105 L114 99 L118 103Z" fill="url(#gbGoldDark)"/>
      <path d="M124 84 L146 102 L140 104 L137 98 L132 102Z" fill="url(#gbGoldDark)"/>
      <!-- 고리 -->
      <path d="M122 82 C104 58 78 60 82 74 C85 86 106 86 122 82Z" fill="url(#gbGold)"/>
      <path d="M122 82 C104 66 90 68 92 75" stroke="#A9741E" stroke-width="2" fill="none" opacity=".55"/>
      <path d="M124 82 C142 56 170 60 166 74 C163 87 140 86 124 82Z" fill="url(#gbGold)"/>
      <path d="M124 82 C142 64 158 67 156 75" stroke="#A9741E" stroke-width="2" fill="none" opacity=".55"/>
      <!-- 가운데 매듭 -->
      <ellipse cx="123" cy="82" rx="9" ry="7" fill="url(#gbGold)"/>
      <ellipse cx="120.5" cy="79.5" rx="3.4" ry="2.2" fill="#FFF6D8" opacity=".8"/>
    </g></g>
  </g>
</svg>`;

  const PIECES = ['❄', '✦', '★', '❅'];
  const COLORS = ['#FFE7A6', '#8FC3FF', '#FFFFFF', '#F2C35B', '#FF9FB4', '#C3A6FF'];

  function mount(host) {
    if (!host) return null;
    host.classList.add('is-svg');
    host.innerHTML = SVG + '<span class="gb-burst"></span>';

    const svg   = host.querySelector('.gb-svg');
    const body  = host.querySelector('.gb-body');
    const lid   = host.querySelector('.gb-lid');
    const bow   = host.querySelector('.gb-bow');
    const glow  = host.querySelector('.gb-glow');
    const rays  = host.querySelector('.gb-rays');
    const spin  = host.querySelector('.gb-rays-spin');
    const shadow = host.querySelector('.gb-shadow');
    const burst = host.querySelector('.gb-burst');
    const trigger = host.closest('button') || host;

    /* SVG 안 요소는 자기 상자 기준으로 돌고 커지게 합니다. */
    [body, lid, bow, glow, shadow].forEach(el => {
      el.style.transformBox = 'fill-box';
    });
    body.style.transformOrigin = '50% 100%';
    lid.style.transformOrigin = '50% 100%';
    bow.style.transformOrigin = '50% 90%';
    glow.style.transformOrigin = '50% 50%';
    shadow.style.transformOrigin = '50% 50%';
    spin.style.transformBox = 'view-box';
    spin.style.transformOrigin = '120px 112px';

    let isOpen = false;
    let busy = false;
    let idle = null;
    let raysSpin = null;

    const anim = (el, frames, opt) => el.animate(frames, Object.assign({ fill: 'forwards' }, opt));
    const done = a => a.finished.catch(() => {});

    /* ---------- 가만히 있을 때 ---------- */
    function startIdle() {
      if (reduce || idle) return;
      /* 들썩임 + 가끔 꿈틀(안에 뭔가 있는 것처럼) */
      idle = svg.animate([
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: 'translateY(-5px) rotate(0deg)', offset: .3 },
        { transform: 'translateY(0) rotate(0deg)', offset: .55 },
        { transform: 'translateY(0) rotate(-3deg)', offset: .62 },
        { transform: 'translateY(-3px) rotate(3deg)', offset: .68 },
        { transform: 'translateY(0) rotate(-2deg)', offset: .74 },
        { transform: 'translateY(0) rotate(0deg)', offset: .8 },
        { transform: 'translateY(0) rotate(0deg)' }
      ], { duration: 3400, iterations: Infinity, easing: 'ease-in-out' });
    }
    function stopIdle() { if (idle) { idle.cancel(); idle = null; } }

    /* ---------- 마우스를 올리면 ---------- */
    trigger.addEventListener('pointerenter', () => {
      if (reduce || busy) return;
      anim(bow, [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(1.12) rotate(-6deg)', offset: .35 },
        { transform: 'scale(1.06) rotate(5deg)', offset: .7 },
        { transform: 'scale(1) rotate(0deg)' }
      ], { duration: 620, easing: EASE_OUT, fill: 'none' });
      if (!isOpen) {
        anim(lid, [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-7px)', offset: .4 },
          { transform: 'translateY(0)' }
        ], { duration: 520, easing: EASE_OUT, fill: 'none' });
      }
    });

    /* ---------- 터지는 조각 ---------- */
    function popParticles() {
      if (reduce) return;
      const n = 30;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        const conf = i % 3 === 0;                    /* 1/3 은 종이 조각 */
        s.className = conf ? 'gb-p gb-conf' : 'gb-p';
        if (!conf) s.textContent = PIECES[i % PIECES.length];
        s.style.color = COLORS[i % COLORS.length];
        if (conf) s.style.background = COLORS[(i + 2) % COLORS.length];
        const size = conf ? 0 : 12 + Math.random() * 12;
        if (size) s.style.fontSize = size + 'px';
        burst.appendChild(s);

        const ang = (-90 + (Math.random() * 150 - 75)) * Math.PI / 180;
        const dist = 90 + Math.random() * 120;
        const dx = Math.cos(ang) * dist;
        const dy = Math.sin(ang) * dist;
        const fall = 70 + Math.random() * 90;        /* 정점 뒤 떨어지는 거리 */
        const rot = (Math.random() * 2 - 1) * 540;
        const dur = 1100 + Math.random() * 700;

        s.animate([
          { transform: 'translate(-50%,-50%) translate(0,0) rotate(0deg) scale(.4)', opacity: 0 },
          { transform: `translate(-50%,-50%) translate(${dx * .6}px,${dy * .6}px) rotate(${rot * .4}deg) scale(1.1)`, opacity: 1, offset: .2 },
          { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${rot * .7}deg) scale(1)`, opacity: 1, offset: .5 },
          { transform: `translate(-50%,-50%) translate(${dx * 1.15}px,${dy + fall}px) rotate(${rot}deg) scale(.8)`, opacity: 0 }
        ], { duration: dur, easing: 'cubic-bezier(.2,.7,.4,1)', delay: Math.random() * 90 })
          .finished.then(() => s.remove(), () => s.remove());
      }
    }

    /* ---------- 열기 ---------- */
    async function openAnim(onPop) {
      [body, glow, rays, shadow].forEach(e => e.getAnimations().forEach(a => a.cancel()));
      if (reduce) {
        if (onPop) onPop();
        lid.style.transform = 'translate(-6px,-46px) rotate(-10deg)';
        glow.style.opacity = '1';
        rays.style.opacity = '.75';
        return;
      }
      /* 1) 웅크리기 */
      const squash = [
        { transform: 'scale(1,1)' },
        { transform: 'scale(1.06,.9)', offset: .6 },
        { transform: 'scale(1.06,.9)' }
      ];
      anim(body, squash, { duration: 200, easing: 'ease-in' });
      await done(anim(lid, [
        { transform: 'translateY(0) scale(1,1)' },
        { transform: 'translateY(12px) scale(1.05,.92)', offset: .6 },
        { transform: 'translateY(12px) scale(1.05,.92)' }
      ], { duration: 200, easing: 'ease-in' }));
      if (onPop) onPop();

      /* 2) 튀어 오르기 — 몸통은 늘었다 돌아오고, 뚜껑은 위로 날아 비스듬히 뜹니다. */
      anim(body, [
        { transform: 'scale(1.06,.9)' },
        { transform: 'scale(.96,1.06)', offset: .35 },
        { transform: 'scale(1,1)' }
      ], { duration: 520, easing: SPRING });
      anim(shadow, [
        { transform: 'scale(1)', opacity: .55 },
        { transform: 'scale(1.12)', opacity: .7 }
      ], { duration: 400, easing: EASE_OUT });

      const fly = anim(lid, [
        { transform: 'translate(0,12px) rotate(0deg) scale(1.05,.92)' },
        { transform: 'translate(-10px,-92px) rotate(-18deg) scale(1,1)', offset: .45 },
        { transform: 'translate(-6px,-50px) rotate(-10deg) scale(1,1)' }
      ], { duration: 820, easing: SPRING });

      anim(glow, [
        { opacity: 0, transform: 'scale(.4,.4)' },
        { opacity: 1, transform: 'scale(1.25,1.4)', offset: .35 },
        { opacity: 1, transform: 'scale(1,1)' }
      ], { duration: 700, easing: EASE_OUT });

      anim(rays, [{ opacity: 0 }, { opacity: .85 }], { duration: 500, easing: EASE_OUT });
      if (raysSpin) raysSpin.cancel();
      raysSpin = spin.animate(
        [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }],
        { duration: 2600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }
      );

      popParticles();
      await done(fly);

      /* 3) 열린 채로 둥실 */
      lid.animate([
        { transform: 'translate(-6px,-50px) rotate(-10deg)' },
        { transform: 'translate(-6px,-58px) rotate(-12deg)' }
      ], { duration: 1600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', composite: 'replace' });
    }

    /* ---------- 닫기 (다시 열기 전에) ---------- */
    async function closeAnim() {
      lid.getAnimations().forEach(a => a.cancel());
      if (raysSpin) { raysSpin.cancel(); raysSpin = null; }
      if (reduce) {
        lid.style.transform = '';
        glow.style.opacity = '0';
        rays.style.opacity = '0';
        return;
      }
      anim(rays, [{ opacity: .85 }, { opacity: 0 }], { duration: 220 });
      anim(glow, [{ opacity: 1 }, { opacity: 0 }], { duration: 260 });
      await done(anim(lid, [
        { transform: 'translate(-6px,-50px) rotate(-10deg)' },
        { transform: 'translate(0,0) rotate(0deg)' }
      ], { duration: 300, easing: 'cubic-bezier(.55,0,.85,.4)' }));
      /* 쿵 — 몸통이 눌렸다 펴집니다. */
      await done(anim(body, [
        { transform: 'scale(1.05,.94)' },
        { transform: 'scale(1,1)' }
      ], { duration: 220, easing: SPRING }));
    }

    /* onPop 은 뚜껑이 튀어 오르는 순간 불립니다 — 결과 문구를 그때 보여 줍니다. */
    async function open(onPop) {
      if (busy) return false;
      busy = true;
      stopIdle();
      try {
        if (isOpen) await closeAnim();
        await openAnim(onPop);
        isOpen = true;
      } finally {
        busy = false;
      }
      return true;
    }

    startIdle();
    return { open, busy: () => busy };
  }

  window.GiftBox = { mount, reduce };
})();
