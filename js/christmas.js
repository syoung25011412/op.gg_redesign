/* ============================================================
   WINTER BLUE — 포로의 선물 상자
   공통 동작(눈·스크롤 등장·내비게이션)은 js/event.js 에 있습니다.
   ============================================================ */
(() => {
  'use strict';
  const { $, drawer } = window.EventPage;

  /* ----- 내용 교체 지점 : 선물 상자에서 나올 문구 ----- */
  const GIFTS = [
    { kind: '오늘의 챔피언', title: '애니비아',
      body: '얼음 벽으로 길을 끊는 챔피언이에요.\n벽 하나로 싸움의 모양이 바뀌는 재미를 느껴 보세요.' },
    { kind: '오늘의 챔피언', title: '누누와 윌럼프',
      body: '눈덩이를 굴려 상대에게 덮치는 챔피언이에요.\n오래 굴릴수록 더 세게 부딪힙니다.' },
    { kind: '오늘의 챔피언', title: '세주아니',
      body: '얼음 멧돼지를 타고 먼저 들어가는 챔피언이에요.\n팀이 따라 들어올 길을 열어 줍니다.' },
    { kind: '전적 읽는 법', title: '승률만 보지 마세요',
      body: '20게임 60%와 200게임 60%는 의미가 달라요.\n게임 수를 함께 보면 그 숫자가 얼마나 단단한지 알 수 있어요.' },
    { kind: '전적 읽는 법', title: 'KDA는 비율이에요',
      body: '(킬 + 어시스트) ÷ 데스로 계산해요.\n죽지 않는 것만으로도 숫자가 올라간다는 뜻이에요.' },
    { kind: '첫 판 팁', title: '한 챔피언만 해보세요',
      body: '여러 챔피언을 번갈아 하기보다\n하나를 열 판 해보는 쪽이 훨씬 빨리 익숙해져요.' },
    { kind: '첫 판 팁', title: '죽는 이유를 한 가지만 찾기',
      body: '게임이 끝나면 "왜 죽었지?"를 한 번만 떠올려 보세요.\n그것만으로도 다음 판이 달라집니다.' },
    { kind: '겨울 인사', title: '포로가 인사를 건넸어요',
      body: '눈 내리는 칼바람 나락에서 포로가 손을 흔들어요.\n천천히 둘러보다 가도 괜찮아요.' }
  ];
  /* ----- 교체 지점 끝 ----- */

  const gift = $('[data-gift]');
  const openBtn = $('[data-draw-open]');
  if (!gift) return;

  const pick = drawer(GIFTS, () => {
    gift.classList.add('is-open');
    $('.draw-label', gift).textContent = '다시 누르면 새로 열려요';
    if (openBtn) openBtn.textContent = '다시 열기';
  });

  [gift, openBtn].forEach(el => el && el.addEventListener('click', pick));
})();


/* ============================================================
   WINTER BLUE — 내 챔피언 찾기 (네 문항 유형 검사)

   문항 하나가 축 하나를 정합니다. 네 글자가 모이면 유형 코드가 됩니다.
     Q1 A 앞장서기  / G 뒤받치기
     Q2 B 한 방에   / D 꾸준히
     Q3 S 혼자      / T 함께
     Q4 P 계획      / I 즉흥
   예) A+D+T+P = ADTP = 세주아니

   ───────────── 내용 바꾸는 법 ─────────────
   TYPES 의 키가 유형 코드입니다. name(유형 이름), ko(챔피언 한글),
   key(Data Dragon 영문 키), desc(두 줄 설명) 만 고치면 됩니다.
   그림은 Riot 공개 데이터에서 가져오고, 실패하면 눈 결정으로 대체됩니다.
   ============================================================ */
(() => {
  'use strict';
  const { $, $$, reduceMotion } = window.EventPage;

  const quiz = $('[data-quiz]');
  if (!quiz) return;

  /* ----- 축 설명 (결과 아래 막대) ----- */
  const AXES = [
    { a:'A', b:'G', la:'앞장서기', lb:'뒤받치기' },
    { a:'B', b:'D', la:'한 방에',  lb:'꾸준히'  },
    { a:'S', b:'T', la:'혼자',     lb:'함께'    },
    { a:'P', b:'I', la:'계획',     lb:'즉흥'    }
  ];

  /* ----- 내용 교체 지점 : 16 유형 ----- */
  const TYPES = {
    ABSP: { name:'그림자 설계자',       ko:'제드',          key:'Zed',
            desc:'들어갈 각을 미리 재 두었다가 한 번에 들어가요.\n혼자 상대를 끊어 내는 재미가 큰 챔피언입니다.' },
    ABSI: { name:'틈을 노리는 사냥꾼',  ko:'카직스',        key:'Khazix',
            desc:'혼자 떨어진 상대가 보이면 바로 뛰어들어요.\n기다리기보다 틈이 보일 때 움직이는 쪽입니다.' },
    ABTP: { name:'한 번에 뒤집는 바위', ko:'말파이트',      key:'Malphite',
            desc:'궁극기 각이 나올 때까지 기다렸다가 팀과 함께 들어가요.\n한 번의 진입으로 한타가 끝나기도 합니다.' },
    ABTI: { name:'일단 들이받는 주먹',  ko:'바이',          key:'Vi',
            desc:'보이면 바로 달려들어 상대를 끌고 들어와요.\n팀이 따라붙기 좋은 시작을 만들어 줍니다.' },
    ADSP: { name:'약점을 재는 검',      ko:'피오라',        key:'Fiora',
            desc:'상대의 약점을 하나씩 찔러 가며 조금씩 이겨요.\n혼자 라인을 밀어 두는 걸 좋아하는 쪽입니다.' },
    ADSI: { name:'멈추지 않는 도끼',    ko:'올라프',        key:'Olaf',
            desc:'한번 붙으면 끝까지 쫓아가 때립니다.\n복잡하게 생각하기보다 밀어붙이는 쪽이에요.' },
    ADTP: { name:'길을 여는 겨울 기병', ko:'세주아니',      key:'Sejuani',
            desc:'얼음 멧돼지를 타고 팀보다 먼저 들어가요.\n언제 들어갈지 정해 두고 길을 열어 줍니다.' },
    ADTI: { name:'싸움터를 바꾸는 트롤',ko:'트런들',        key:'Trundle',
            desc:'얼음 기둥을 세워 싸움터의 모양을 바꿔요.\n상황을 보고 즉석에서 판을 흔드는 쪽입니다.' },
    GBSP: { name:'계산된 한 방',        ko:'신드라',        key:'Syndra',
            desc:'구슬을 모아 두었다가 한 번에 쏟아부어요.\n콤보 순서를 미리 정해 두는 쪽입니다.' },
    GBSI: { name:'사라졌다 나타나는 속임수', ko:'르블랑',   key:'Leblanc',
            desc:'들어갔다 바로 빠지며 혼자 상대를 끊어 내요.\n순간순간 판단으로 움직이는 쪽입니다.' },
    GBTP: { name:'순간을 얼리는 마녀',  ko:'리산드라',      key:'Lissandra',
            desc:'얼음으로 상대를 묶어 팀이 들어올 틈을 만들어요.\n언제 묶을지 미리 생각해 두는 쪽입니다.' },
    GBTI: { name:'길을 끊는 얼음새',    ko:'애니비아',      key:'Anivia',
            desc:'얼음 벽을 세워 상대가 지나갈 길을 끊어요.\n벽 하나로 싸움의 모양이 그 자리에서 바뀝니다.' },
    GDSP: { name:'스스로 커지는 사냥꾼',ko:'카이사',        key:'Kaisa',
            desc:'아이템을 모아 가며 스스로 강해져요.\n무엇을 먼저 살지 정해 두고 크는 쪽입니다.' },
    GDSI: { name:'신나면 커지는 말썽쟁이', ko:'징크스',     key:'Jinx',
            desc:'한 번 잡기 시작하면 점점 빨라지고 세집니다.\n흐름을 타면 혼자 판을 끌고 가요.' },
    GDTP: { name:'먼 곳을 겨누는 궁수', ko:'애쉬',          key:'Ashe',
            desc:'안전한 거리에서 꾸준히 화살을 넣어요.\n먼 곳까지 날아가는 궁극기로 시작을 열어 줍니다.' },
    GDTI: { name:'굴릴수록 커지는 눈덩이', ko:'누누와 윌럼프', key:'Nunu',
            desc:'눈덩이를 굴려 상대에게 덮쳐요.\n오래 굴릴수록 더 세게 부딪힙니다.' }
  };
  /* ----- 교체 지점 끝 ----- */

  const DD   = 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/';
  const form = $('[data-quiz-form]', quiz);
  const qs   = $$('[data-quiz-q]', quiz);
  const dots = $$('li', $('[data-quiz-dots]', quiz));
  const hint = $('[data-quiz-hint]', quiz);
  const res  = $('[data-quiz-result]', quiz);
  const img  = $('[data-qr-img]', res);
  const pick = [];

  /* 한 문항씩 보여 줍니다. JS 가 없으면 이 함수가 돌지 않아 네 문항이 모두 보입니다. */
  function show(i) {
    qs.forEach((q, n) => q.classList.toggle('is-on', n === i));
    dots.forEach((d, n) => {
      d.classList.toggle('is-on',   n === i);
      d.classList.toggle('is-done', n <  i);
    });
  }

  function axisRow(ax, chosen) {
    const left = chosen === ax.a;
    return '<li>' +
      '<span class="' + (left ? 'on' : '') + '">' + ax.la + '</span>' +
      '<i aria-hidden="true"><b style="' + (left ? 'left:0' : 'left:50%') + '"></b></i>' +
      '<span class="' + (left ? '' : 'on') + '">' + ax.lb + '</span>' +
    '</li>';
  }

  function finish() {
    const code = pick.join('');
    const t = TYPES[code];
    if (!t) return;

    $('[data-qr-code]',  res).textContent = code;
    $('[data-qr-type]',  res).textContent = t.name;
    $('[data-qr-champ]', res).textContent = t.ko;
    $('[data-qr-desc]',  res).textContent = t.desc;
    $('[data-qr-axes]',  res).innerHTML   = AXES.map((ax, i) => axisRow(ax, pick[i])).join('');

    /* 그림을 못 가져오면 눈 결정만 남습니다. 한 번 실패하면 다시 시도하지 않습니다. */
    res.classList.remove('has-art');
    img.alt = '';
    img.onload  = () => { img.alt = t.ko + ' 일러스트'; res.classList.add('has-art'); };
    img.onerror = () => { res.classList.remove('has-art'); };
    img.src = DD + t.key + '_0.jpg';

    form.hidden = true;
    if (hint) hint.hidden = true;
    res.hidden = false;
    dots.forEach(d => { d.classList.remove('is-on'); d.classList.add('is-done'); });

    if (!reduceMotion) res.scrollIntoView({ behavior:'smooth', block:'center' });
  }

  function reset() {
    pick.length = 0;
    form.reset();
    form.hidden = false;
    if (hint) hint.hidden = false;
    res.hidden = true;
    $$('.quiz-opt.is-picked', form).forEach(o => o.classList.remove('is-picked'));
    show(0);
    const first = $('input', qs[0]);
    if (first) first.focus();
  }

  form.addEventListener('change', ev => {
    const input = ev.target;
    if (!input || input.type !== 'radio') return;
    const i = qs.findIndex(q => q.contains(input));
    if (i < 0) return;

    pick[i] = input.value;
    $$('.quiz-opt', qs[i]).forEach(o => o.classList.remove('is-picked'));
    input.closest('.quiz-opt').classList.add('is-picked');

    /* 고른 게 눈에 들어올 틈을 줍니다. 모션 축소면 바로 넘깁니다. */
    const next = () => {
      if (i + 1 < qs.length) {
        show(i + 1);
        const r = $('input', qs[i + 1]);
        if (r) r.focus();
      } else if (pick.filter(Boolean).length === qs.length) {
        finish();
      }
    };
    reduceMotion ? next() : setTimeout(next, 260);
  });

  $('[data-qr-again]', res).addEventListener('click', reset);

  /* 'JS 켜짐' 상태에서만 한 문항씩 보이게 바꿉니다. */
  quiz.classList.add('is-stepped');
  show(0);

  /* 접힌 목록 — 열여섯 유형 전부. JS 가 없으면 비어 있지만 목록 자체가 장식이라 괜찮습니다. */
  const all = $('[data-quiz-all]');
  if (all) {
    all.innerHTML = Object.keys(TYPES).map(code => {
      const t = TYPES[code];
      return '<li><b>' + code + '</b><span>' + t.name + '</span><em>' + t.ko + '</em></li>';
    }).join('');
  }
})();
