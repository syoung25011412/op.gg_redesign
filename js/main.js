/* ============================================================
   OP.GG FIRST PLAY — 인터랙션
   원칙(05_Design_System / 04 MOTION)
   - 클릭·탭 170ms, 펼침 230ms. 짧고 가볍게.
   - 스크롤 등장은 '선택 항목'만. 핵심 정보는 항상 보이게.
   - prefers-reduced-motion 이 켜져 있으면 모든 연출을 끈다.
   ============================================================ */
(() => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 한글 받침에 맞춰 조사를 고릅니다. 예) 아리는 / 가렌은 */
  function josa(word, withFinal, withoutFinal) {
    const last = word.charCodeAt(word.length - 1);
    const isHangul = last >= 0xAC00 && last <= 0xD7A3;
    const hasFinal = isHangul && (last - 0xAC00) % 28 !== 0;
    return word + (hasFinal ? withFinal : withoutFinal);
  }

  /* ---------- 데이터 : 챔피언 ---------- */
  /* ---------- 데이터 : 챔피언 ----------
     취향 네 가지에 챔피언을 둘씩 붙였습니다.

     role 과 level 을 새로 넣은 이유 — 초심자가 챔피언을 보고 가장 먼저 알고 싶은 것은
     「어느 자리에서 뛰는지 · 뭘 하는 애인지 · 어려운지」 셋입니다. 예전에는 분위기 문장만
     있어서 그 셋이 다 없었습니다.

     자리 이름은 패치와 메타에 따라 달라집니다. 여기 적은 것은 보통 서는 자리이고,
     「정답」이 아닙니다. 그래서 문구에도 「주로」를 넣었습니다.
     전문용어를 그냥 쓰지 않고 쉬운 말 뒤에 괄호로 붙였습니다 — 윗길(탑) 처럼. */
  const CHAMPIONS = {
    ekko: {
      name: '에코', key: 'Ekko', label: 'EKKO / 에코', initial: 'E', tone: 'agility',
      role: '가운데(미드) · 정글', level: '어려움',
      one: '시간을 되감아 위험에서 빠져나와요',
      summary: '빠르게 치고 빠지며 기회를 만드는',
      title: '시간을 되감아<br>다시 덤비는 에코.',
      lead: '잘못 들어가도 되돌릴 수 있는 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['위험해지면 조금 전으로 돌아가요.', '궁극기를 쓰면 몇 초 전 자리로 돌아가며 체력도 함께 돌아옵니다.'],
        skill: ['치고 들어갔다가 되감아 나와요.', '먼저 붙어서 때리고, 위험해지는 순간 궁극기로 빠져나오는 순서예요.'],
        use:   ['먼저 들어가도 괜찮은 챔피언이에요.', '되돌릴 수단이 있어서, 실수해도 만회할 여지가 있는 편이에요.']
      }
    },
    tristana: {
      name: '트리스타나', key: 'Tristana', label: 'TRISTANA / 트리스타나', initial: 'T', tone: 'agility',
      role: '아랫길 원거리 딜러(바텀)', level: '보통',
      one: '대포로 뛰어들고 뛰어나와요',
      summary: '거리를 좁혔다 벌렸다 하며 싸우는',
      title: '뛰어들고 빠지며<br>거리를 다루는 트리스타나.',
      lead: '먼 거리에서 공격하는 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['레벨이 오를수록 공격 거리가 길어져요.', '시간이 지날수록 더 먼 곳에서 안전하게 때릴 수 있게 됩니다.'],
        skill: ['점프로 들어가고, 밀쳐서 나와요.', '대포로 뛰어들어 공격하고, 상대를 밀어내며 거리를 다시 벌리는 순서예요.'],
        use:   ['한 명을 집중해서 노려요.', '팀이 붙잡아 준 상대에게 들어가 빠르게 정리하는 역할이 잘 맞아요.']
      }
    },
    sett: {
      name: '세트', key: 'Sett', label: 'SETT / 세트', initial: 'S', tone: 'easy',
      role: '윗길(탑)', level: '쉬움',
      one: '맨주먹으로 정면에서 버텨요',
      summary: '앞에서 버티며 주먹으로 밀어붙이는',
      title: '정면에서 버티며<br>밀어붙이는 세트.',
      lead: '조작이 간단한 챔피언으로<br>게임의 기본기를 먼저 익혀보세요.',
      panels: {
        trait: ['맞을수록 더 세게 돌려줘요.', '받은 피해를 모았다가 한 번에 돌려주는 방식이라, 버티는 것 자체가 공격이 돼요.'],
        skill: ['왼손 오른손, 번갈아 치면 돼요.', '평타를 번갈아 내는 것이 기본이고, 복잡한 조준이 필요 없어요.'],
        use:   ['앞에 서서 길을 열어요.', '팀보다 조금 앞에 서서 상대의 시선을 끌어주는 역할이 잘 맞아요.']
      }
    },
    volibear: {
      name: '볼리베어', key: 'Volibear', label: 'VOLIBEAR / 볼리베어', initial: 'V', tone: 'easy',
      role: '윗길(탑) · 정글', level: '쉬움',
      one: '그냥 달려들어 두들겨요',
      summary: '달려들어 단단하게 밀어붙이는',
      title: '달려들어<br>그대로 밀어붙이는 볼리베어.',
      lead: '생각할 것이 적은 챔피언으로<br>싸우는 감각을 먼저 익혀보세요.',
      panels: {
        trait: ['튼튼해서 쉽게 죽지 않아요.', '체력이 많아 실수를 해도 바로 무너지지 않는 편이에요.'],
        skill: ['달려가서 때리는 것이 전부예요.', '복잡한 조준이 없어서, 누르는 순서만 익히면 바로 쓸 수 있어요.'],
        use:   ['싸움이 났을 때 뛰어들어요.', '팀이 싸우기 시작하면 그 한가운데로 들어가는 역할이 잘 맞아요.']
      }
    },
    leona: {
      name: '레오나', key: 'Leona', label: 'LEONA / 레오나', initial: 'L', tone: 'support',
      role: '아랫길 보조(서포터)', level: '쉬움',
      one: '먼저 들어가 상대를 묶어 둬요',
      summary: '팀이 먼저 싸움을 열 수 있게 돕는',
      title: '팀과 함께<br>싸움을 여는 레오나.',
      lead: '혼자보다 함께일 때 강한 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['팀이 싸울 수 있게 길을 만들어요.', '상대를 붙잡아 두면 팀원이 안전하게 공격할 시간이 생겨요.'],
        skill: ['붙잡는 스킬을 이어서 써요.', '다가가서 묶고, 주변을 함께 멈추는 순서로 쓰면 효과가 가장 커요.'],
        use:   ['시작 신호를 팀에게 알려요.', '내가 먼저 들어가는 순간이 팀 전체의 공격 신호가 돼요.']
      }
    },
    ashe: {
      name: '애쉬', key: 'Ashe', label: 'ASHE / 애쉬', initial: 'A', tone: 'support',
      role: '아랫길 원거리 딜러(바텀)', level: '쉬움',
      one: '화살로 상대를 묶고 시야를 밝혀요',
      summary: '상대를 느리게 만들고 팀을 돕는',
      title: '화살 한 발로<br>싸움을 여는 애쉬.',
      lead: '멀리서 팀을 돕는 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['때리기만 해도 상대가 느려져요.', '특별한 조작 없이 평타만 넣어도 상대가 도망가기 어려워집니다.'],
        skill: ['화살을 맞히면 싸움이 시작돼요.', '먼 거리에서 궁극기를 맞히면 상대가 멈추고, 그때 팀이 들어갑니다.'],
        use:   ['안전한 거리에서 팀을 도와요.', '앞에 나서지 않아도 팀 싸움을 열 수 있어, 처음 배우기 좋은 편이에요.']
      }
    },
    lux: {
      name: '럭스', key: 'Lux', label: 'LUX / 럭스', initial: 'L', tone: 'ranged',
      role: '가운데(미드) · 아랫길 보조(서포터)', level: '보통',
      one: '빛줄기를 멀리서 쏘아 맞혀요',
      summary: '먼 거리에서 마법을 맞혀 싸우는',
      title: '멀리서 빛을 쏘아<br>싸움을 정리하는 럭스.',
      lead: '안전한 거리에서 싸우는 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['멀리서 쏘기 때문에 안전해요.', '상대에게 다가가지 않아도 되니, 위험한 상황이 적은 편이에요.'],
        skill: ['묶어 두고, 그다음 쏴요.', '먼저 상대를 묶는 스킬을 맞히고 나머지를 이어 넣으면 거의 다 맞습니다.'],
        use:   ['조준을 연습하면 금방 늘어요.', '스킬이 직선이라, 맞히는 감만 익히면 실력이 눈에 띄게 올라와요.']
      }
    },
    jhin: {
      name: '진', key: 'Jhin', label: 'JHIN / 진', initial: 'J', tone: 'ranged',
      role: '아랫길 원거리 딜러(바텀)', level: '보통',
      one: '네 발만 쏘고 다시 장전해요',
      summary: '한 발 한 발을 크게 넣는',
      title: '네 발에<br>모든 것을 거는 진.',
      lead: '한 번에 크게 넣는 챔피언을<br>쉬운 설명부터 만나보세요.',
      panels: {
        trait: ['총알이 네 발뿐이에요.', '네 발을 쏘면 다시 장전해야 해서, 쏘는 순간을 고르는 것이 중요해요.'],
        skill: ['네 번째 발이 가장 세요.', '앞의 세 발로 준비하고 네 번째를 결정타로 넣는 리듬이에요.'],
        use:   ['멀리서 마무리를 담당해요.', '팀이 열어 준 싸움을 먼 거리에서 끝내는 역할이 잘 맞아요.']
      }
    }
  };

  /* 취향 네 가지 ↔ 챔피언 둘씩.
     챔피언은 8명인데 취향이 3개였습니다. 3으로는 8이 고르게 나뉘지 않아 4개로 늘렸습니다. */
  const PREFS = {
    agility: { name: '기동성',     champs: ['ekko', 'tristana'] },
    easy:    { name: '쉬운 조작',   champs: ['sett', 'volibear'] },
    support: { name: '팀 지원',     champs: ['leona', 'ashe'] },
    ranged:  { name: '멀리서 공격', champs: ['lux', 'jhin'] }
  };

  /* 영상 파일 이름은 챔피언 id 와 같습니다 (video/champ/ekko.mp4 …).
     하나하나 적지 않고 여기서 한 번에 붙입니다. 파일을 더 넣을 때 빠뜨릴 일이 없습니다. */
  Object.keys(CHAMPIONS).forEach(id => { CHAMPIONS[id].id = id; CHAMPIONS[id].clip = id; });

  /* ---------- 데이터 : 전적 지표 ---------- */
  const METRICS = {
    winrate: {
      value: '60%', countTo: 60, suffix: '%', sub: '12승 8패',
      title: '20번 중 12번 이긴 기록이에요.',
      body: '기간과 게임 수를 함께 보며 이해해 주세요.',
      recap: '승률',
      viz: () => blocks(20, 12, 'on')
    },
    kda: {
      value: '4.0', countTo: 4, suffix: '', decimals: 1, sub: '8킬 · 4데스 · 8어시스트',
      title: '(킬 + 어시스트) ÷ 데스 = 4.0이에요.',
      body: '최근 1경기 기준이에요. 평균은 게임 수가 쌓여야 의미가 생겨요.',
      recap: 'KDA',
      viz: () => rows([['킬', 8, 8], ['데스', 4, 8], ['어시스트', 8, 8]])
    },
    games: {
      value: '20게임', countTo: 20, suffix: '게임', sub: '혼자나 둘이 하는 순위 경기 · 최근 20경기',
      title: '20경기를 기준으로 계산한 기록이에요.',
      body: '게임 수가 적으면 승률이 크게 흔들려요. 기준을 함께 보는 습관이 중요해요.',
      recap: '게임 수',
      viz: () => blocks(20, 20, 'alt')
    }
  };

  function blocks(total, on, cls) {
    const wrap = document.createElement('div');
    wrap.className = 'viz-blocks';
    wrap.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) {
      const i2 = document.createElement('i');
      if (i < on) i2.className = cls;
      wrap.appendChild(i2);
    }
    return wrap;
  }

  function rows(list) {
    const wrap = document.createElement('div');
    wrap.className = 'viz-rows';
    wrap.setAttribute('aria-hidden', 'true');
    list.forEach(([label, v, max]) => {
      const row = document.createElement('div');
      row.className = 'viz-row';
      row.innerHTML = `<span>${label}</span><div class="viz-track"><i></i></div><b>${v}</b>`;
      wrap.appendChild(row);
      requestAnimationFrame(() => { $('i', $('.viz-track', row)).style.width = (v / max * 100) + '%'; });
    });
    return wrap;
  }

  /* ---------- 데이터 : 가이드 질문 ---------- */
  const QUESTIONS = {
    champ: {
      ask: c => `${josa(c.name, '은', '는')} 어떤 챔피언인가요?`,
      answer: c => `${josa(c.name, '은', '는')} ${c.summary} 챔피언이에요.\n${c.panels.trait[1]}\n특징부터 살펴보고 스킬을 확인해 보세요.`,
      link: '챔피언 소개 다시 보기 →', href: '#champion', recap: '챔피언 특징'
    },
    record: {
      ask: () => '전적은 어떻게 읽나요?',
      answer: () => '승률은 이긴 비율이고, KDA는 (킬 + 어시스트) ÷ 데스예요.\n숫자 하나만 보지 말고 기간과 게임 수를 함께 보면\n그 기록이 어떤 상황에서 나온 건지 알 수 있어요.',
      link: '전적 해석 다시 보기 →', href: '#records', recap: '전적 읽는 법'
    },
    start: {
      ask: () => '무엇부터 보면 좋을까요?',
      answer: () => '먼저 마음에 드는 플레이 방식을 하나 고르고,\n그 챔피언의 기록을 읽어 보세요.\n모르는 용어가 나오면 다시 질문하면 돼요.',
      link: '취향 선택으로 가기 →', href: '#preference', recap: '시작하는 순서'
    }
  };

  /* ---------- 데이터 : 시즌 테마 ---------- */
  const THEMES = {
    winter: {
      name: 'Winter Blue', desc: '차분한 겨울 분위기의 캠페인 예시', image: true,
      cta: { href: './christmas.html', label: 'Winter Blue 캠페인 열어보기 ↗' }
    },
    party:  {
      name: 'Party Night', desc: '유리 구슬 속 명장면을 모은 명예의전당', image: false,
      cta: { href: './party.html', label: 'Party Night 열어보기 ↗' }
    }
  };

  /* ---------- 상태 ---------- */
  const state = {
    preference: null,     // 선택 전에는 null → 04 섹션은 기본 예시(에코)로 보여줌
    champIndex: 0,        // 고른 취향에 챔피언이 둘 있습니다. 그중 몇 번째를 보고 있는지
    metric: 'winrate',
    metricsSeen: new Set(),
    question: null,
    theme: 'winter'
  };
  /* 같은 탭에서 캠페인을 둘러보고 돌아와도 체험을 이어갑니다.
     저장이 차단되거나 예전/손상된 값이 있으면 기본 상태로 시작합니다. */
  const STATE_KEY = 'opgg:experience:v1';
  const hasKey = (map, key) => typeof key === 'string' && Object.hasOwn(map, key);
  try {
    const saved = JSON.parse(sessionStorage.getItem(STATE_KEY));
    if (saved && typeof saved === 'object') {
      if (hasKey(PREFS, saved.preference)) state.preference = saved.preference;
      const champs = PREFS[state.preference || 'agility'].champs;
      if (Number.isInteger(saved.champIndex) && saved.champIndex >= 0 && saved.champIndex < champs.length) {
        state.champIndex = saved.champIndex;
      }
      if (hasKey(METRICS, saved.metric)) state.metric = saved.metric;
      if (Array.isArray(saved.metricsSeen)) {
        state.metricsSeen = new Set(saved.metricsSeen.filter(key => hasKey(METRICS, key)));
      }
      if (hasKey(QUESTIONS, saved.question)) state.question = saved.question;
      if (hasKey(THEMES, saved.theme)) state.theme = saved.theme;
    }
  } catch (_) {}

  function saveState() {
    try {
      sessionStorage.setItem(STATE_KEY, JSON.stringify({ ...state, metricsSeen: [...state.metricsSeen] }));
    } catch (_) {}
  }
  /* 고르기 전에는 기동성의 첫 챔피언을 예시로 보여 줍니다. */
  const currentPref = () => PREFS[state.preference || 'agility'];
  const currentChampion = () => {
    const list = currentPref().champs;
    return CHAMPIONS[list[state.champIndex] || list[0]];
  };

  /* 내용 교체 시 아주 짧은 페이드 */
  function swap(el, apply) {
    if (!el) return;
    if (reduceMotion) { apply(); return; }
    el.classList.add('is-swapping');
    setTimeout(() => { apply(); el.classList.remove('is-swapping'); }, 120);
  }

  /* ============================================================
     02 취향 선택
     ============================================================ */
  const choiceBtns = $$('[data-choice]');
  const choiceFeedback = $('[data-choice-feedback]');
  const choiceNext = $('[data-choice-next]');

  function renderPreference() {
    choiceBtns.forEach(b => b.setAttribute('aria-checked', String(b.dataset.choice === state.preference)));
    if (!state.preference) return;
    const names = currentPref().champs.map(k => CHAMPIONS[k].name).join(' · ');
    choiceFeedback.textContent = `선택: ${currentPref().name} · ${names} 두 챔피언을 볼 수 있어요.`;
    choiceFeedback.classList.add('is-on');
    choiceNext.classList.remove('is-disabled');
    choiceNext.removeAttribute('aria-disabled');
  }

  choiceBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.preference = btn.dataset.choice;
      /* 취향을 바꾸면 챔피언 목록도 바뀝니다. 번호를 그대로 두면
         두 번째 챔피언이 선택된 채로 넘어가 어색합니다. */
      state.champIndex = 0;
      renderPreference();
      renderChampion();
      renderQuestionLabels();
      if (state.question) renderAnswer(state.question);
      renderRecap();
    });
  });

  /* 키보드: 라디오 그룹은 좌우 방향키로 이동 */
  $$('[role="radiogroup"]').forEach(group => {
    const items = $$('[role="radio"]', group);
    group.addEventListener('keydown', e => {
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = items[(i + 1) % items.length];
      if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   next = items[(i - 1 + items.length) % items.length];
      if (!next) return;
      e.preventDefault();
      next.focus();
      next.click();
    });
  });

  /* ============================================================
     03 챔피언
     ============================================================ */
  /* 챔피언 원화 — Riot Games 가 공개한 Data Dragon 이미지입니다.
     불러오지 못하면 그림을 숨기고 아래 글자 판이 그대로 보입니다.
     (명예의전당 party.js 가 쓰는 것과 같은 출처입니다.) */
  const DDRAGON_ART = 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/';

  function setChampArt(c) {
    const art = $('[data-champ-art]');
    const credit = $('[data-champ-credit]');

    /* 이제 챔피언마다 제 영상이 있습니다 (video/champ/<id>.mp4).
       챔피언이 바뀌면 src 를 갈아 끼웁니다. 동작 줄이기면 아예 쓰지 않고
       정지 원화로 갑니다. 영상을 못 받으면 onerror 가 dead 를 달아 두고,
       그다음부터는 시도하지 않습니다 — 없는 파일을 매번 다시 받지 않도록. */
    const clip = $('[data-champ-video]');
    if (clip) {
      const src = c.clip ? './video/champ/' + c.clip + '.mp4' : '';
      /* dead 는 '지금 걸린 그 파일'이 안 왔다는 표시입니다. 다른 챔피언으로
         갈아 끼울 때는 새 파일이니 지웁니다 — 하나가 없다고 나머지 일곱까지
         포기할 이유가 없습니다. */
      if (src && clip.dataset.src !== src) delete clip.dataset.dead;
      const want = !!src && !reduceMotion && !clip.dataset.dead;
      clip.hidden = !want;
      if (want) {
        if (clip.dataset.src !== src) {
          clip.dataset.src = src;
          clip.poster = './video/champ/' + c.clip + '.jpg';
          clip.classList.remove('is-on');
          clip.innerHTML = '';
          const srcEl = document.createElement('source');
          srcEl.src = src;
          srcEl.type = 'video/mp4';
          clip.appendChild(srcEl);
          clip.load();
        }
        if (window.__bgvideo) window.__bgvideo.start(clip);
        /* 이미 받아 둔 영상을 숨겼다 다시 켤 때는 loadeddata 가 다시 울리지
           않습니다. 그 경우만 여기서 직접 되돌려 줍니다. */
        if (clip.readyState >= 2) clip.classList.add('is-on');
      } else {
        clip.pause();
        clip.classList.remove('is-on');
      }
    }

    if (!art) return;
    if (!c.key) { art.hidden = true; if (credit) credit.hidden = true; return; }
    art.hidden = false;
    if (credit) credit.hidden = false;
    art.alt = `${c.name} 원화`;
    art.onerror = () => {
      art.hidden = true;
      if (credit) credit.hidden = true;
    };
    art.src = `${DDRAGON_ART}${c.key}_0.jpg`;
  }

  const champTabs = $$('[data-tab]');
  let champTab = 'trait';

  function renderChampion() {
    const c = currentChampion();
    const portrait = $('[data-champ-portrait]');

    swap($('[data-champ-title]'), () => {
      portrait.dataset.tone = c.tone;
      $('[data-champ-initial]').textContent = c.initial;
      setChampArt(c);
      $('[data-champ-label]').textContent = c.label;
      $('[data-champ-pref]').textContent = currentPref().name;
      /* 초심자가 가장 먼저 알고 싶어 하는 세 가지를 제목 바로 위에 둡니다. */
      const roleEl = $('[data-champ-role]');
      const lvEl = $('[data-champ-level]');
      const oneEl = $('[data-champ-one]');
      if (roleEl) roleEl.textContent = c.role;
      if (lvEl) { lvEl.textContent = c.level; lvEl.dataset.level = c.level; }
      if (oneEl) oneEl.textContent = c.one;
      /* 02 에서 아직 고르지 않았으면 이 칩은 '추천 예시'입니다.
         고르지도 않은 것을 '선택한 취향'이라고 쓰면 02 의 안내문과 어긋납니다. */
      const prefLabel = $('[data-champ-pref-label]');
      if (prefLabel) prefLabel.textContent = state.preference ? '선택한 취향' : '추천 예시';
      $('[data-champ-title]').innerHTML = c.title;
      $('[data-champ-lead]').innerHTML = c.lead;
    });
    renderChampPanel();
    renderChampSwitch();
  }

  /* 한 취향에 챔피언이 둘입니다. 둘 사이를 오가는 단추를 그립니다. */
  function renderChampSwitch() {
    const box = $('[data-champ-switch]');
    if (!box) return;
    const list = currentPref().champs;
    const buttons = $$('[data-champ-pick]', box);
    /* 같은 두 챔피언 사이에서는 버튼을 유지해 키보드 포커스를 보존합니다. */
    if (buttons.length === list.length && buttons.every((b, i) => b.dataset.champId === list[i])) {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.champIndex)));
      return;
    }
    box.innerHTML = list.map((k, i) => {
      const on = i === (state.champIndex || 0);
      return '<button type="button" class="champ-swap" data-champ-pick="' + i + '"' +
             ' data-champ-id="' + k + '" aria-pressed="' + on + '">' + CHAMPIONS[k].name + '</button>';
    }).join('');
    $$('[data-champ-pick]', box).forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.champPick);
        if (i === state.champIndex) return;
        state.champIndex = i;
        renderChampion();
        renderQuestionLabels();
        if (state.question) renderAnswer(state.question);
        renderRecap();
      });
    });
  }

  function renderChampPanel() {
    const [h, p] = currentChampion().panels[champTab];
    const title = $('[data-champ-panel-title]');
    const body = $('[data-champ-panel-body]');
    swap(title, () => { title.textContent = h; body.textContent = p; });
  }

  champTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      champTab = btn.dataset.tab;
      champTabs.forEach(b => {
        const on = b === btn;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      $('#panel-champ').setAttribute('aria-labelledby', btn.id);
      renderChampPanel();
    });
  });

  /* ============================================================
     04 전적 지표
     ============================================================ */
  const metricTabs = $$('[data-metric]');
  let recordInView = false;

  function renderMetric(animateNumber, markSeen = true) {
    const m = METRICS[state.metric];
    const valueEl = $('[data-metric-value]');
    const vizEl = $('[data-metric-viz]');

    swap(valueEl, () => {
      $('[data-metric-sub]').textContent = m.sub;
      $('[data-metric-title]').textContent = m.title;
      $('[data-metric-body]').textContent = m.body;
      vizEl.replaceChildren(m.viz());

      if (animateNumber && !reduceMotion) countUp(valueEl, m);
      else valueEl.textContent = m.value;
    });

    if (markSeen) state.metricsSeen.add(state.metric);
    renderRecap();
  }

  /* 토스식 숫자 카운트업: 섹션에 처음 들어왔을 때와 탭 전환 때만 */
  function countUp(el, m) {
    const dur = 620, t0 = performance.now(), dec = m.decimals || 0;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (m.countTo * eased).toFixed(dec) + m.suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = m.value;
    };
    requestAnimationFrame(tick);
  }

  metricTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      state.metric = btn.dataset.metric;
      metricTabs.forEach(b => {
        const on = b === btn;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      $('#panel-record').setAttribute('aria-labelledby', btn.id);
      renderMetric(true);
    });
  });

  /* 탭 공통 키보드 조작 */
  $$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    list.addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft')  next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End')  next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      next.focus();
      next.click();
    });
  });

  /* ============================================================
     05 AI 가이드
     ============================================================ */
  const qBtns = $$('[data-question]');

  function renderQuestionLabels() {
    const label = $('[data-question-label]');
    if (label) label.textContent = QUESTIONS.champ.ask(currentChampion());
  }

  /* 대화처럼 세 박자로 내보냅니다.
       ① 내 말풍선 → ② 점 세 개(생각 중) → ③ 답 말풍선, 줄이 하나씩.
     실제로 AI 에 묻지 않으므로 이 쉬는 시간은 연출입니다. 그래서 길게 끌지 않고,
     답이 늦게 온다는 오해가 생기지 않도록 전부 1 초 안에 끝냅니다.
     동작 줄이기를 켠 분에게는 기다림 없이 한 번에 보여 줍니다. */
  const chatTimers = [];
  const clearChat = () => { while (chatTimers.length) clearTimeout(chatTimers.pop()); };
  const later = (ms, fn) => chatTimers.push(setTimeout(fn, ms));

  function renderAnswer(key) {
    const q = QUESTIONS[key];
    const c = currentChampion();
    const body = $('[data-chat-body]');
    const ask = $('[data-chat-ask]');
    const typing = $('[data-chat-typing]');
    const answer = $('[data-chat-answer]');
    const text = $('[data-chat-text]');
    const link = $('[data-chat-link]');

    /* 답을 보는 도중에 다른 질문을 누르면, 앞 차례는 여기서 끊깁니다. */
    clearChat();
    $('[data-chat-empty]').hidden = true;

    /* 답은 줄 단위로 나눠 둡니다. 줄마다 --i 가 붙어 차례로 올라옵니다. */
    text.textContent = '';
    q.answer(c).split('\n').forEach((line, i) => {
      const span = document.createElement('span');
      span.className = 'ln';
      span.style.setProperty('--i', i);
      span.textContent = line;
      text.appendChild(span);
    });
    link.textContent = q.link;
    link.setAttribute('href', q.href);
    link.style.setProperty('--i', q.answer(c).split('\n').length);
    ask.textContent = q.ask(c);

    if (reduceMotion) {
      body.classList.remove('chat-is-live');
      typing.hidden = true;
      ask.hidden = answer.hidden = false;
      return;
    }

    /* ① 내 말풍선부터. 애니메이션을 한 번 끊어 다시 눌러도 모션이 보이게 합니다. */
    body.classList.add('chat-is-live');
    typing.hidden = answer.hidden = true;
    ask.hidden = false;
    ask.style.animation = 'none'; void ask.offsetWidth; ask.style.animation = '';

    /* ② 한 박자 쉬고 점 세 개 */
    later(260, () => {
      typing.hidden = false;
      typing.style.animation = 'none'; void typing.offsetWidth; typing.style.animation = '';
    });

    /* ③ 점을 치우고 답 말풍선 */
    later(980, () => {
      typing.hidden = true;
      answer.hidden = false;
      answer.style.animation = 'none'; void answer.offsetWidth; answer.style.animation = '';
    });
  }

  /* 06 은 질문을 누르기 전까지 오른쪽이 비어 있습니다. 그 빈칸이 설계된 자리라는 걸
     보여주려고, 섹션에 처음 들어왔을 때만 질문 버튼에 짧은 신호를 줍니다.
     답을 미리 열어두지 않는 이유는 08 요약이 '실제로 누른 것'만 세기 때문입니다 —
     열어두면 아무것도 안 한 사람에게도 완료 표시가 켜집니다. */
  const qList = $('.q-list');
  if (qList && !reduceMotion && 'IntersectionObserver' in window) {
    const io3 = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        qList.classList.add('is-hint');
        obs.disconnect();
      });
    }, { threshold: 0.6 });
    io3.observe(qList);
  }

  qBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (qList) qList.classList.remove('is-hint');
      state.question = btn.dataset.question;
      qBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderAnswer(state.question);
      renderRecap();
    });
  });

  /* ============================================================
     06 시즌 테마
     ============================================================ */
  const themeBtns = $$('[data-theme]');

  function renderTheme() {
    themeBtns.forEach(b => b.setAttribute('aria-checked', String(b.dataset.theme === state.theme)));

    const t = THEMES[state.theme];
    $('[data-theme-img]').hidden = !t.image;
    $('[data-theme-alt]').hidden = t.image;
    $('[data-theme-alt] span').textContent = t.name;
    $('[data-theme-caption]').textContent = `선택한 시즌 테마 비주얼 · ${t.name}`;

    const fb = $('[data-theme-feedback]');
    fb.textContent = `선택한 테마: ${t.name} · ${t.desc}`;
    fb.classList.add('is-on');

    /* 두 테마 모두 해당 캠페인 페이지로 연결합니다. */
    const cta = $('[data-theme-cta]');
    if (cta) {
      cta.setAttribute('href', t.cta.href);
      cta.textContent = t.cta.label;
    }
  }

  themeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.theme;
      renderTheme();
      saveState();
    });
  });

  /* ============================================================
     07 체험 요약
     ============================================================ */
  function renderRecap() {
    saveState();
    const map = {
      pref: state.preference
        ? `${PREFS[state.preference].name} → ${currentChampion().name}`
        : null,
      metric: state.metricsSeen.size
        ? Array.from(state.metricsSeen).map(k => METRICS[k].recap).join(' · ')
        : null,
      question: state.question ? QUESTIONS[state.question].recap : null
    };

    $$('[data-recap]').forEach(card => {
      const v = map[card.dataset.recap];
      const el = $('[data-recap-value]', card);
      el.textContent = v || '아직 둘러보지 않았어요';
      card.classList.toggle('is-done', Boolean(v));

      /* 아직 안 본 칸은 '가 보라'고, 이미 본 칸은 '다시 보라'고 말합니다. */
      const go = $('[data-recap-go]', card);
      if (go) {
        const label = go.dataset.goLabel || (go.dataset.goLabel = go.firstChild.textContent.trim());
        go.firstChild.textContent = (v ? '다시 보기' : label) + ' ';
      }
    });
  }

  /* ============================================================
     08 전적 검색 → 실제 OP.GG로 이동
     ============================================================ */
  const form = $('[data-search]');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const raw = $('#summoner', form).value.trim();
      const note = $('[data-search-note]', form);

      if (!raw) {
        note.textContent = '소환사명을 입력해 주세요. 예: PLAY#KR1';
        $('#summoner', form).focus();
        return;
      }
      /* 태그가 없으면 OP.GG 가 찾지 못하는 경우가 많습니다.
         그렇다고 #KR1 을 몰래 붙여 바로 열면, 태그가 다른 계정은 없는 사람이 됩니다.
         (라이엇 태그는 계정마다 다르고 KR1 이 기본값이 아닙니다.)
         그래서 열지는 않고 칸에 #KR1 을 채운 뒤 태그만 골라 둡니다 — 맞으면 한 번 더 누르면 되고,
         다르면 바로 덮어쓸 수 있습니다. */
      if (!raw.includes('#')) {
        const input = $('#summoner', form);
        input.value = raw + '#KR1';
        note.textContent = '태그를 #KR1 로 채워 뒀어요. 태그가 다르면 고친 뒤 다시 눌러 주세요.';
        input.focus();
        try { input.setSelectionRange(raw.length + 1, input.value.length); } catch (_) {}
        return;
      }
      const query = raw.replace('#', '-');
      note.textContent = '실제 OP.GG 전적 페이지를 새 탭에서 엽니다.';
      window.open(`https://www.op.gg/summoners/kr/${encodeURIComponent(query)}`, '_blank', 'noopener');
    });
  }

  /* ============================================================
     등장 위계 — 라벨 · 제목 줄 · 카드
     피드백 「내용 구조화 / 위계 설정」에 대한 조치입니다.
     한 덩어리로 같이 떠오르면 무엇부터 읽을지 눈이 고르지 못합니다.
     읽어야 할 순서대로 시간차를 둡니다.
     ============================================================ */

  /* 세 칸 카드에 순번을 매겨 둡니다. CSS 가 --n 만큼 늦게 띄웁니다. */
  $$('.route-cards[data-reveal], .recap-grid[data-reveal], .choice-grid[data-reveal]')
    .forEach(box => Array.from(box.children).forEach((kid, n) => kid.style.setProperty('--n', n)));

  /* 제목을 <br> 기준으로 줄마다 감쌉니다.
     챔피언 제목과 인트로 제목은 다른 코드가 innerHTML 을 통째로 바꾸므로 건드리지 않습니다.
     여기서 쪼개 두면 그쪽에서 덮어쓸 때 구조가 사라져 아무 효과도 남지 않습니다. */
  const splitTargets = $$('h2:not([data-champ-title])').filter(h => h.id !== 'intro-title');
  splitTargets.forEach(h => {
    const lines = h.innerHTML.split(/<br\s*\/?>/i);
    if (lines.length < 2) return;
    h.innerHTML = lines
      .map((ln, i) => '<span class="hl" style="--i:' + i + '"><span>' + ln + '</span></span>')
      .join('');
    h.style.setProperty('--lines', lines.length);
    h.classList.add('is-split');
  });

  /* 제목이 화면에 들어오면 줄을 올리고, 같은 섹션 머리의 라벨에 빛을 한 번 지나가게 합니다.
     한 번 보여 준 뒤에는 관찰을 끊어, 오르내릴 때마다 다시 튀지 않게 합니다. */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const headIO = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        /* 라벨은 제목과 따로 봅니다. 히어로의 라벨처럼 쪼갠 제목이 곁에 없는 것도 있어서,
           제목에 딸려 보내면 그 하나만 빛이 지나가지 않습니다. */
        e.target.classList.add(e.target.classList.contains('badge') ? 'is-sheen' : 'lines-in');
        obs.unobserve(e.target);
      });
    }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
    $$('h2.is-split, .badge').forEach(el => headIO.observe(el));
  } else {
    $$('h2.is-split').forEach(h => h.classList.add('lines-in'));
  }

  /* ============================================================
     스크롤 등장 (선택 항목만)
     ============================================================ */
  let revealPending = $$('[data-reveal]');

  function revealAll() {
    revealPending.forEach(el => el.classList.add('is-in'));
    revealPending = [];
  }

  /* 뷰포트 안이거나 이미 지나간 요소는 무조건 보이게 합니다.
     IntersectionObserver 는 빠른 점프 스크롤에서 중간 위치를 건너뛸 수 있는데,
     그 경우에도 본문이 숨겨진 채 남지 않도록 하는 안전장치입니다. */
  function revealCheck() {
    if (!revealPending.length) return;
    const limit = window.innerHeight * 0.92;
    revealPending = revealPending.filter(el => {
      if (el.getBoundingClientRect().top > limit) return true;
      el.classList.add('is-in');
      return false;
    });
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealPending = revealPending.filter(el => el !== entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    revealPending.forEach(el => io.observe(el));
    revealCheck();
  }

  /* ============================================================
     스크롤 스크럽 — 01 도입 / 04 숫자·막대 / 06 비주얼
     레퍼런스(토스 brand-story)에서 가져온 것은 움직임 문법뿐입니다.
     색·톤은 05_Design_System 을 그대로 씁니다.

     fail open 원칙: --p 의 CSS 기본값은 1(완성 상태)입니다.
     여기서 값을 못 주면 전부 보이는 쪽으로 무너집니다. 숨은 채 남지 않습니다.
     ============================================================ */
  const scrubStage = $('[data-scrub-stage]');
  const scrubParts = $$('[data-scrub-in],[data-scrub-out]');
  const metricViz  = $('[data-metric-viz]');
  const heroCount  = $('[data-hero-count]');
  const heroBars   = $('[data-hero-bars]');
  const metricValue = $('[data-metric-value]');
  const themeImg   = $('[data-theme-img]');
  const seasonSec  = $('#season');
  const scrubMQ    = window.matchMedia('(min-width: 900px)');
  const root       = document.documentElement;

  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  /* a~b 구간을 0~1 로 폅니다. */
  const sub = (t, a, b) => clamp01((t - a) / (b - a));

  /* 동작 줄이기이거나 900px 미만이면 스크럽을 아예 켜지 않습니다.
     좁은 화면에서 화면을 고정하면 조작을 방해하고, 모바일 주소창 높이 변화와도 부딪힙니다. */
  const scrubIsOn = () => !reduceMotion && scrubMQ.matches && !!scrubStage;

  /* settle 은 '숫자를 최종값으로 되돌려라'는 뜻입니다.
     처음 켤 때는 아래쪽 초기화(renderMetric)가 어차피 값을 넣으므로 부르지 않습니다.
     여기서 미리 부르면 아직 준비되지 않은 상태를 건드리게 됩니다. */
  function setScrub(on, settle) {
    if (on) { root.setAttribute('data-scrub', 'on'); return; }
    root.removeAttribute('data-scrub');
    scrubParts.forEach(el => el.style.removeProperty('--p'));
    if (metricViz)  metricViz.style.removeProperty('--p');
    /* 히어로 숫자와 막대는 CSS 기본값이 '다 찬 상태'입니다. 값을 거둬 가면 알아서 완성됩니다. */
    if (heroBars)   heroBars.style.removeProperty('--lit');
    if (heroCount)  heroCount.firstChild.nodeValue = '60';
    if (themeImg)   themeImg.style.removeProperty('--par');
    if (settle && metricValue) metricValue.textContent = METRICS[state.metric].value;
  }
  setScrub(scrubIsOn(), false);
  scrubMQ.addEventListener('change', () => { setScrub(scrubIsOn(), true); onScroll(); });

  function paintScrub() {
    if (!root.hasAttribute('data-scrub')) return;
    const vh = window.innerHeight;

    /* 01 — 화면을 고정한 채 내용이 스크롤한 만큼 들어옵니다.
       t 는 이 섹션을 지나간 정도(0~1)입니다. */
    if (scrubStage) {
      const span = scrubStage.offsetHeight - vh;
      const t = span > 0 ? clamp01(-scrubStage.getBoundingClientRect().top / span) : 1;
      scrubParts.forEach(el => {
        const out = el.getAttribute('data-scrub-out');
        const win = (out || el.getAttribute('data-scrub-in') || '0,1').split(',');
        const p = easeOut(sub(t, parseFloat(win[0]), parseFloat(win[1])));
        el.style.setProperty('--p', (out ? 1 - p : p).toFixed(3));
      });

      /* 카드가 정면으로 펴지는 동안 승률이 0 에서 60 까지 차오르고,
         20 칸 중 이긴 12 칸이 한 칸씩 켜집니다. 카드가 다 펴지기 조금 전에 끝나야
         '다 펴진 카드'가 결과를 들고 있는 것처럼 보입니다. */
      const hp = easeOut(sub(t, 0.32, 0.66));
      if (heroCount) heroCount.firstChild.nodeValue = String(Math.round(60 * hp));
      if (heroBars)  heroBars.style.setProperty('--lit', (hp * 12).toFixed(2));
    }

    /* 04 — 막대가 왼쪽에서 자라고 숫자가 같은 속도로 차오릅니다.
       다 차오르면 recordInView 를 세워 두고 더는 손대지 않습니다(탭 전환 쪽에 넘김). */
    if (metricViz) {
      const p = easeOut(clamp01((vh * .9 - metricViz.getBoundingClientRect().top) / (vh * .35)));
      metricViz.style.setProperty('--p', p.toFixed(3));
      if (metricValue && !recordInView) {
        const m = METRICS[state.metric];
        if (p >= 1) { recordInView = true; metricValue.textContent = m.value; }
        else metricValue.textContent = (m.countTo * p).toFixed(m.decimals || 0) + m.suffix;
      }
    }

    /* 06 — 비주얼이 스크롤보다 느리게 움직여 깊이를 만듭니다. (-18px ~ 18px) */
    if (themeImg && seasonSec) {
      const r = seasonSec.getBoundingClientRect();
      const mid = (r.top + r.height / 2 - vh / 2) / vh;
      themeImg.style.setProperty('--par', (clamp01((mid + 1) / 2) * 36 - 18).toFixed(2));
    }
  }

  /* 04 섹션에 처음 들어왔을 때 숫자 카운트업 한 번 */
  const recordCard = $('.record-card');
  /* 스크럽이 켜져 있으면 숫자는 스크롤이 몰고 갑니다. 여기서 또 올리면 서로 덮어씁니다. */
  if (recordCard && 'IntersectionObserver' in window && !scrubIsOn()) {
    const io2 = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || recordInView) return;
        recordInView = true;
        renderMetric(true, false);   /* 지나가며 본 것은 '체험함'으로 세지 않습니다 */
        obs.disconnect();
      });
    }, { threshold: 0.35 });
    io2.observe(recordCard);
  }

  /* ============================================================
     스크롤 진행률 · 현재 섹션 표시
     ============================================================ */
  const sections = $$('main > section[id]');
  const progress = $('[data-progress]');
  const navLinks = $$('.gnb a');
  const jumps = $$('[data-jump]');
  const dots = $$('[data-dot]');
  const dotNav  = $('.dot-nav');
  const dotFill = $('[data-dot-fill]');
  const dotGlow = $('[data-dot-glow]');
  let ticking = false;

  /* 레일 채움과 빛번짐을 현재 점 위치에 맞춥니다.
     .dot-nav 가 position:fixed 라 자식의 offsetTop 은 .dot-nav 기준입니다.
     레일은 위아래 14px 을 비워 두므로(padding) 그만큼 빼고 계산합니다. */
  function paintDots(act) {
    if (!dotNav || !act) return;
    let before = true;
    dots.forEach(d => {
      if (d === act) { before = false; d.removeAttribute('data-passed'); return; }
      if (before) d.setAttribute('data-passed', '');
      else d.removeAttribute('data-passed');
    });
    const mid = act.offsetTop + act.offsetHeight / 2;
    if (dotFill) dotFill.style.height = Math.max(0, mid - 14) + 'px';
    if (dotGlow) dotGlow.style.setProperty('--dot-y', (mid - 14) + 'px');
    dotNav.classList.add('is-ready');
  }

  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const prog = max > 0 ? doc.scrollTop / max : 0;
    if (progress) progress.style.width = (prog * 100) + '%';

    /* 아래로 갈수록 바탕이 기준색(--blue)으로 밝아집니다.
       처음 구간을 조금 더 오래 어둡게 두려고 1.25 제곱을 씁니다.
       색이 바뀔 뿐 움직임이 아니라서 동작 줄이기에서도 그대로 둡니다. */
    doc.style.setProperty('--bg-lift', Math.pow(prog, 1.25).toFixed(4));

    const line = doc.clientHeight * 0.35;
    let active = sections[0];
    sections.forEach(s => { if (s.getBoundingClientRect().top <= line) active = s; });

    navLinks.forEach(a => {
      const on = a.getAttribute('href') === '#' + active.id;
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    let actDot = null;
    dots.forEach(d => {
      const on = d.getAttribute('href') === '#' + active.id;
      d.setAttribute('aria-current', on ? 'true' : 'false');
      if (on) actDot = d;
    });
    paintDots(actDot);
    /* 모바일 섹션 이동 — 현재 칸을 표시하고, 가로 막대만 그 칸이 보이도록 밀어 줍니다.
       scrollIntoView 를 쓰면 문서 스크롤까지 함께 움직여서
       진행 중이던 앵커 이동이 중간에 멈춰 버리므로 쓰지 않습니다. */
    jumps.forEach(a => {
      const on = a.getAttribute('href') === '#' + active.id;
      if (!on) { a.removeAttribute('aria-current'); return; }
      if (a.getAttribute('aria-current') === 'true') return;
      a.setAttribute('aria-current', 'true');
      const bar = a.parentElement;
      if (!a.offsetParent || !bar || bar.scrollWidth <= bar.clientWidth) return;
      const target = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
      bar.scrollTo({ left: Math.max(0, target), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    paintScrub();
    paintKnowledge();
    revealCheck();
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScroll);
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* 앵커 이동 후 해당 섹션으로 포커스를 넘겨 키보드 사용자도 따라가게 */
  $$('[data-nav]').forEach(a => {
    a.addEventListener('click', () => {
      const id = a.getAttribute('href');
      if (!id || !id.startsWith('#')) return;
      const target = $(id);
      if (!target) return;
      setTimeout(() => {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 460);
    });
  });

  /* ============================================================
     인트로 — OP.GG 로고 + 문구 띠
     표시 여부는 <head> 의 인라인 스크립트가 미리 정합니다.
     (탭당 1회 / 해시로 바로 들어온 경우 제외 / 동작 줄이기면 제외)
     ============================================================ */
  (function intro() {
    const cfg = window.__intro;
    const box = $('#intro-overlay');
    if (!box || !cfg || !cfg.show) return;

    /* 배경 영상은 11초짜리입니다. 예전 2.9초는 preload="none" 으로 받기 시작한
       영상이 겨우 첫 장면을 띄울 무렵 닫히는 길이였습니다. 5.6초로 늘려
       띠가 한 바퀴 돌고 영상도 흐르는 것이 보이게 합니다.
       대신 건너뛰기 버튼에 남은 시간을 띠로 그려, 기다림이 끝이 보이게 합니다. */
    const AUTO_MS = 5600;          /* 자동으로 사라지기까지 */
    const OUT_MS = 520;            /* 퇴장 연출 길이 (CSS introOut 과 맞춤) */
    const root = document.documentElement;
    const skip = $('[data-intro-skip]');
    let done = false;
    let autoTimer = null;

    /* 인트로가 떠 있는 동안 뒤쪽 내용은 키보드·보조기기에서 건너뜁니다. */
    const behind = ['.site-header', '.dot-nav', 'main', '.site-footer']
      .map(sel => $(sel)).filter(Boolean);
    behind.forEach(el => {
      try { el.inert = true; el.setAttribute('data-intro-inert', ''); } catch (_) {}
    });

    function release() {
      behind.forEach(el => {
        el.inert = false;
        el.removeAttribute('data-intro-inert');
      });
    }

    function close() {
      if (done) return;
      done = true;
      clearTimeout(autoTimer);
      clearTimeout(cfg.watchdog);
      try { sessionStorage.setItem(cfg.key, '1'); } catch (_) {}

      box.classList.add('is-out');
      document.removeEventListener('keydown', onKey);

      setTimeout(() => {
        delete root.dataset.intro;
        release();
        /* 본문 첫 제목으로 포커스를 넘겨 키보드 사용자가 이어서 읽게 합니다. */
        const title = $('#intro-title');
        if (title) {
          title.setAttribute('tabindex', '-1');
          title.focus({ preventScroll: true });
        }
      }, OUT_MS);
    }

    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close();
    }

    box.addEventListener('click', close);
    if (skip) skip.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    autoTimer = setTimeout(close, AUTO_MS);
    /* 남은 시간을 버튼 테두리에 띠로 그립니다. CSS 가 --introDur 만큼 돌립니다. */
    if (skip) skip.style.setProperty('--dur', AUTO_MS + 'ms');

    /* 건너뛰기 버튼에 포커스를 두어, 탭 이동이 인트로 안에서 시작되게 합니다. */
    if (skip) skip.focus({ preventScroll: true });
  })();

  /* ---------- 03 롤 기초 — 스크롤 초점 목록 ----------
     화면 한가운데에 가까운 줄일수록 진해집니다.
     --f(진하기)와 --s(크기)만 바꿉니다. 굵기를 바꾸면 글자 폭이 달라져 줄이 흔들립니다.
     CSS 기본값이 --f:1 이라, 이 코드가 돌지 않으면 여덟 줄이 모두 또렷하게 남습니다. */
  const knLines = $$('[data-kn]');

  function paintKnowledge() {
    if (!knLines.length || reduceMotion) return;
    const vh = window.innerHeight;
    const mid = vh / 2;
    const reach = vh * 0.34;

    /* 거리에만 비례시키면 줄과 줄 사이에서 멈췄을 때 두 줄이 어중간하게 같이 흐려집니다.
       그래서 '가장 가까운 한 줄'을 먼저 고르고, 그 줄만 또렷하게 둡니다.
       바뀌는 순간은 CSS transition 이 부드럽게 이어 줍니다. */
    let best = -1, bestD = Infinity;
    const dist = knLines.map((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
      return d;
    });

    /* 목록이 아직 화면 가운데에 닿지 않았으면 아무도 주인공이 아닙니다. */
    const hasFocus = bestD < vh * 0.42;

    knLines.forEach((el, i) => {
      let f, sc;
      if (hasFocus && i === best) {
        f = 1; sc = 1;
      } else {
        const t = clamp01(1 - dist[i] / reach);
        f = 0.12 + 0.16 * t * t;      /* 주변 줄은 많아야 0.28 */
        sc = 0.95 + 0.03 * t;
      }
      el.style.setProperty('--f', f.toFixed(3));
      el.style.setProperty('--s', sc.toFixed(3));
      /* 초점이 온 줄에만 표시를 답니다. 그 줄의 아이콘만 움직입니다. */
      if (hasFocus && i === best) el.setAttribute('data-on', '');
      else el.removeAttribute('data-on');
    });
  }

  /* ---------- 마우스 포인터 ----------
     js/cursor.js 로 옮겼습니다. 이벤트 페이지(christmas·party)도 같은 파일을 씁니다.
     어떤 그림을 쓸지는 css/style.css 24번 절이 정합니다. */

  /* ---------- 초기 렌더 ---------- */
  renderPreference();
  renderChampion();
  renderQuestionLabels();
  metricTabs.forEach(btn => {
    const on = btn.dataset.metric === state.metric;
    btn.setAttribute('aria-selected', String(on));
    btn.tabIndex = on ? 0 : -1;
    if (on) $('#panel-record').setAttribute('aria-labelledby', btn.id);
  });
  renderMetric(false, false);
  qBtns.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.question === state.question)));
  if (state.question) renderAnswer(state.question);
  renderTheme();
  renderRecap();
  paintKnowledge();
  onScroll();
})();
