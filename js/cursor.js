/* ============================================================
   마우스 포인터 (공통)
   index.html · christmas.html · party.html 이 함께 씁니다.

   커서는 두 겹입니다.
     1) 네이티브 — CSS 의 cursor:url(). 이 파일이 없어도, JS 가 꺼져 있어도 작동합니다.
     2) 오버레이 — 아래 코드가 켜는 48px 레이어. 또렷하고, 누를 때 반응합니다.

   이 파일이 하는 일은 위치를 옮기고 상태 표시를 다는 것뿐입니다.
   어떤 그림을 쓸지는 CSS 가 정합니다 (페이지마다 다릅니다).
     · index.html      → css/style.css
     · 이벤트 두 페이지 → css/event.css + 테마 파일의 --cur-* 값

   - 마우스가 있는 기기에서만 켭니다. 손가락·펜에는 켜지 않습니다.
   - 글자를 고르는 칸 위에서는 원래 커서에 자리를 내줍니다.
   - 창 밖으로 나가면 숨깁니다.
   ============================================================ */
(() => {
  'use strict';

  const root = document.documentElement;
  const cursorEl = document.querySelector('[data-cursor-el]');
  const finePointer = window.matchMedia('(pointer: fine)');
  if (!cursorEl) return;

  if (finePointer.matches) root.setAttribute('data-cursor', 'on');

  let px = -120, py = -120, pending = false;

  const drawCursor = () => {
    pending = false;
    cursorEl.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
  };
  const queueCursor = () => {
    if (!pending) { pending = true; requestAnimationFrame(drawCursor); }
  };

  const HOT = 'a,button,[role="button"],summary,label,select,input[type="radio"],input[type="checkbox"]';
  const TEXT = 'input:not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable="true"]';
  const HELP = 'abbr[title],[data-help]';
  const OFF = '[disabled],[aria-disabled="true"]';

  const flag = (name, on) => {
    if (on) cursorEl.setAttribute(name, '');
    else cursorEl.removeAttribute(name);
  };

  /* 어떤 그림을 쓸지 고릅니다. 못 누르는 것이 가장 앞섭니다 —
     눌릴 것처럼 보이는 편이 더 나쁜 오해이기 때문입니다. */
  const pick = el => {
    if (!el || !el.closest) return '';
    if (el.closest(OFF)) return 'off';
    if (el.closest(HELP)) return 'help';
    if (el.closest(HOT)) return 'link';
    return '';
  };

  document.addEventListener('pointermove', ev => {
    if (ev.pointerType && ev.pointerType !== 'mouse') return;
    px = ev.clientX; py = ev.clientY;
    flag('data-out', false);
    flag('data-text', !!(ev.target && ev.target.closest && ev.target.closest(TEXT)));
    const ic = pick(ev.target);
    if (ic) cursorEl.setAttribute('data-ic', ic);
    else cursorEl.removeAttribute('data-ic');
    queueCursor();
  }, { passive: true });

  document.addEventListener('pointerdown', () => flag('data-down', true), { passive: true });
  document.addEventListener('pointerup', () => flag('data-down', false), { passive: true });

  /* 창 밖으로 나가거나 다른 창으로 넘어가면 커서가 그 자리에 얼어붙지 않도록 숨깁니다. */
  document.addEventListener('mouseleave', () => flag('data-out', true));
  window.addEventListener('blur', () => flag('data-out', true));

  /* 마우스를 빼고 터치로 넘어가면 커서를 끕니다. */
  finePointer.addEventListener('change', mq => {
    if (mq.matches) root.setAttribute('data-cursor', 'on');
    else root.removeAttribute('data-cursor');
  });
})();
