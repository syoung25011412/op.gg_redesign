/* ============================================================
   배경 영상 (index.html)

   영상은 장식입니다. 못 불러오거나 켜지지 않으면 poster 그림이 그대로
   남아야 하고, 글이나 버튼은 하나도 가려지면 안 됩니다.

   규칙
     - 화면에 들어왔을 때만 받고 재생합니다. preload="none" 이라
       play() 를 부르는 순간부터 내려받습니다.
     - 화면에서 나가면 멈춥니다. 다른 탭으로 가도 멈춥니다.
     - 동작 줄이기면 아예 켜지 않습니다. poster 로 남습니다.
     - 못 불러오면 .is-on 을 떼고 끝냅니다. 다시 시도하지 않습니다.
     - hidden 인 영상은 건드리지 않습니다(04 챔피언은 취향을 고른 뒤에만 씁니다).

   .is-on 이 붙어야 CSS 가 영상을 보이게 합니다. 그래서 '받는 중'에
   빈 검은 칸이 보이는 일이 없습니다 — poster 가 먼저 자리를 잡습니다.
   ============================================================ */
(() => {
  'use strict';

  const list = [...document.querySelectorAll('[data-bgvideo]')];
  if (!list.length) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches || !('IntersectionObserver' in window)) return;

  const start = el => {
    if (el.hidden || el.dataset.dead) return;
    const go = el.play();
    if (go && go.catch) go.catch(() => { /* 자동 재생을 막는 브라우저 — poster 로 둡니다 */ });
  };

  list.forEach(el => {
    /* 인트로 영상은 preload="auto" 라, 이 스크립트(defer)가 돌기 전에 이미
       loadeddata 가 지나가 있을 수 있습니다. 그러면 once 리스너는 영영
       불리지 않고 .is-on 이 안 붙어, 다 받아 둔 영상이 poster 뒤에 숨습니다.
       그래서 지금 상태를 먼저 확인합니다(HAVE_CURRENT_DATA = 2). */
    if (el.readyState >= 2) el.classList.add('is-on');
    /* once 를 쓰지 않습니다. 04 챔피언 영상은 고른 챔피언에 따라 src 가 갈리는데,
       once 면 첫 영상에서만 불리고 두 번째 챔피언은 영영 poster 뒤에 숨습니다. */
    el.addEventListener('loadeddata', () => el.classList.add('is-on'));
    /* 한 번 실패하면 그 파일은 더 조르지 않습니다. 느린 회선에서 같은 파일을
       반복해 받게 됩니다. 다른 파일로 갈아 끼울 때는 main.js 가 dead 를 지웁니다. */
    el.addEventListener('error', () => {
      el.dataset.dead = '1';
      el.classList.remove('is-on');
      el.pause();
    });
  });

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const el = e.target;
      if (e.isIntersecting) start(el);
      else if (!el.paused) el.pause();
    });
  }, { rootMargin: '220px 0px', threshold: 0 });
  list.forEach(el => io.observe(el));

  /* 다른 탭으로 넘어가면 멈춥니다. 보이지도 않는 영상이 배터리를 쓰지 않도록. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) list.forEach(el => el.pause());
    else list.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) start(el);
    });
  });

  /* 도중에 '동작 줄이기'를 켜면 바로 멈추고 poster 로 돌아갑니다. */
  still.addEventListener('change', mq => {
    if (!mq.matches) return;
    io.disconnect();
    list.forEach(el => { el.pause(); el.classList.remove('is-on'); });
  });

  /* 04 챔피언은 고른 취향에 따라 영상을 켰다 껐다 합니다. main.js 가 부릅니다. */
  window.__bgvideo = { start };
})();
