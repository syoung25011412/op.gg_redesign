/* ============================================================
   HALL OF FAME — 유리 패널 갤러리
   공통 동작(컨페티·스크롤 등장)은 js/event.js 에 있습니다.

   ───────────── 내용 추가·수정하는 법 ─────────────
   아래 MOMENTS 배열에 항목을 하나 넣으면 유리 패널이 하나 늘어납니다.

   {
     id:      '고유값(영문·숫자)',
     year:    2025,
     event:   '2025 월즈 결승',
     title:   '패널과 상세에 보일 한 줄',
     score:   'T1 3 - 2 KT 롤스터',
     desc:    '두세 줄 설명',
     player:  '구마유시 (이민형) · T1',
     champion:'MissFortune',      // Data Dragon 영문 키
     champKo: '미스 포츈',
     skinNum: 0,
     skinKo:  '',
     items:   [3031, 6676],
     video:   'dQw4w9WgXcQ',      // ★ 유튜브 영상 ID
     start:   0,                  // 영상에서 시작할 초 (짧은 하이라이트 지점)
     thumb:   '',                 // 직접 캡처한 이미지 경로. 비우면 유튜브 썸네일 사용
     size:    '',                 // 'wide' | 'tall' | 비움(보통)
     status:  'verified',         // 경기 결과 자체: 'verified' | 'checking'
                                  //   checking 일 때만 패널에 노란 '확인 중' 표가 붙습니다.
     details: 'pending',          // 챔피언·스킨·아이템 등 세부: 'ok' | 'pending'
                                  //   pending 은 패널을 건드리지 않고 상세창에만 한 줄로 알립니다.
     sources: [{ label: '출처', url: 'https://...' }]
   }

   ■ 패널에 뜨는 캡처 장면은 이 순서로 정해집니다.
     1) thumb 를 적었으면 그 이미지
     2) video 를 적었으면 그 영상의 유튜브 썸네일 (자동)
     3) 둘 다 없으면 챔피언 일러스트 (Riot 공개 데이터)

   ■ 직접 캡처한 장면을 쓰려면 img/ 폴더에 넣고 thumb: './img/파일명.jpg' 로 적으세요.
   ■ 확실하지 않은 항목은 status 를 'checking' 으로 두면 '확인 중' 표가 붙습니다.
   ■ champion 을 비워 두면 일러스트를 띄우지 않고 빈 유리 패널로 둡니다.
     확인되지 않은 경기에 아무 챔피언 그림이나 넣으면 틀린 정보가 되기 때문입니다.
   ============================================================ */
(() => {
  'use strict';
  const { $, $$, reduceMotion } = window.EventPage;

  const DDRAGON = 'https://ddragon.leagueoflegends.com';
  let ddVersion = '15.21.1';   /* 아이템 아이콘용 기본값. 실행 시 최신본으로 갱신합니다 */

  /* ============================================================
     ▼▼▼ 내용 교체 지점 ▼▼▼
     지금은 여러 매체가 같게 적는 내용만 넣어 두었습니다.
     video 와 thumb 는 아직 비어 있어 챔피언 일러스트가 대신 보입니다.
     ============================================================ */
  const MOMENTS = [
    {
      id: 'w2022-final', year: 2022, event: '2022 월즈 결승',
      title: '데프트의 마지막 춤',
      score: 'DRX 3 - 2 T1',
      desc: '플레이-인부터 올라온 팀이 결승에서 T1 을 잡았어요.\n데뷔 10년 차 데프트의 첫 우승이었습니다.',
      player: '킹겐 (황성훈) · DRX · 결승 MVP',
      champion: 'Aatrox', champKo: '아트록스', skinNum: 0,
      skinKo: 'DRX 아트록스 (월즈 우승 스킨)',
      items: [], video: '', start: 0, thumb: '', size: 'wide', status: 'verified',
      sources: [
        { label: '위키백과 · 2022 월즈 결승', url: 'https://en.wikipedia.org/wiki/2022_League_of_Legends_World_Championship_final' },
        { label: 'esports.gg', url: 'https://esports.gg/news/league-of-legends/drx-win-the-2022-league-of-legends-world-championship' }
      ]
    },
    {
      id: 'w2023-final', year: 2023, event: '2023 월즈 결승',
      title: '홈에서 든 소환사의 컵',
      score: 'T1 3 - 0 WBG',
      desc: '서울에서 열린 결승에서 T1 이 세 판을 내리 가져갔어요.\n제우스가 결승 MVP 를 받았습니다.',
      player: '제우스 (최우제) · T1 · 결승 MVP',
      champion: 'Jayce', champKo: '제이스', skinNum: 0,
      skinKo: 'T1 제이스 (월즈 우승 스킨)',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2023 월즈 결승', url: 'https://en.wikipedia.org/wiki/2023_League_of_Legends_World_Championship_final' },
        { label: 'esports.net · 월즈 스킨 정리', url: 'https://www.esports.net/wiki/guides/lol-worlds-skins' }
      ]
    },
    {
      id: 'w2024-final', year: 2024, event: '2024 월즈 결승',
      title: '다섯 번째 우승',
      score: 'T1 3 - 2 BLG',
      desc: '다섯 판까지 간 결승이었어요.\n페이커가 다섯 번째 우승을 들어 올렸습니다.',
      player: 'T1',
      champion: 'Sylas', champKo: '사일러스', skinNum: 0,
      skinKo: 'T1 사일러스 (월즈 우승 스킨 · 프레스티지)',
      items: [], video: '', start: 0, thumb: '', size: 'tall', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2024 월즈 결승', url: 'https://en.wikipedia.org/wiki/2024_League_of_Legends_World_Championship_final' },
        { label: 'esports.net · 월즈 스킨 정리', url: 'https://www.esports.net/wiki/guides/lol-worlds-skins' }
      ]
    },
    {
      id: 'w2025-final', year: 2025, event: '2025 월즈 결승',
      title: '사상 첫 3연패, 통신사 대전',
      score: 'T1 3 - 2 KT 롤스터',
      desc: '같은 리그의 두 팀이 결승에서 만났어요.\n다섯 번째 판에서 구마유시의 미스 포츈이 경기를 끝냈습니다.',
      player: '구마유시 (이민형) · T1 · 결승 MVP',
      champion: 'MissFortune', champKo: '미스 포츈', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: 'wide', status: 'verified',
      sources: [
        { label: 'Inven Global', url: 'https://www.invenglobal.com/articles/19880/t1-makes-esports-history-with-third-straight-lol-worlds-championship-win' },
        { label: 'sheepesports', url: 'https://www.sheepesports.com/articles/lol-worlds-2025-t1-claim-their-sixth-title-after-winning-the-greatest-telecom-war-in-history/en' }
      ]
    },
    {
      id: 'msi2026-final', year: 2026, event: '2026 MSI 결승',
      title: '한화생명의 첫 국제 우승',
      score: 'HLE 3 - 2 BLG',
      desc: '패자조까지 내려갔다가 다시 올라와 다섯 판 접전 끝에 우승했어요.\n한화생명의 첫 MSI 우승입니다. (2026년 7월 12일 · 대전)',
      player: '제우스 (최우제) · 한화생명 e스포츠 · 대회 MVP',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: 'Dot Esports', url: 'https://dotesports.com/league-of-legends/news/hanwha-life-esports-win-msi-2026' },
        { label: '코리아헤럴드', url: 'https://www.koreaherald.com/article/10806995' },
        { label: 'sheepesports', url: 'https://www.sheepesports.com/us/lol/articles/hanwha-life-esports-crowned-msi-2026-champion-after-3-2-against-bilibili-gaming/en' }
      ]
    },
    {
      id: 'w2026-semi', year: 2026, event: '2026 월즈 4강',
      title: '왕조의 문이 닫힌 날',
      score: 'BLG 3 - 1 T1',
      desc: '3연패를 이어 오던 팀이 4강에서 멈췄어요.\nBLG 는 이 승리로 결승에 올라갔습니다.',
      player: 'Bilibili Gaming',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: 'sheepesports', url: 'https://www.sheepesports.com/de/articles/bilibili-gaming-is-the-second-worlds-2026-finalist-after-defeating-t1-3-1/en' }]
    },
    {
      id: 'w2026-final', year: 2026, event: '2026 월즈 결승',
      title: '소환사의 컵, 처음으로 BLG 에게',
      score: 'BLG 3 - 1 Gen.G',
      desc: '젠지가 가져간 건 첫 판 하나였어요. BLG 가 이어서 세 판을 내리 가져왔습니다.\n'
          + '4경기 33분, 바론을 가로채 그대로 본진까지 밀고 끝냈어요.\n\n'
          + '나이트는 시리즈를 13킬 6데스 41어시스트로 마치고 결승 MVP 를 받았습니다.\n'
          + '중국 국적 미드로는 처음 월즈를 들었고, 월즈와 MSI 결승 MVP 를 모두 가진 선수는\n'
          + '페이커·제우스에 이어 세 번째입니다.\n\n'
          + 'BLG 의 첫 우승이자 LPL 로서는 2021년 EDG 이후 5년 만입니다.\n'
          + '같은 팀이 2024 월즈 결승과 2026 MSI 결승에서 2-1 로 앞서다 내준 적이 있어요.\n'
          + '(2026년 11월 14일 · 뉴욕 바클레이스 센터)',
      player: '나이트 (쭤딩) · BLG · 결승 MVP',
      /* 챔피언 그림은 비워 둡니다. 우승을 확정지은 4경기의 픽이 확인되지 않았습니다.
         확인된 것은 2경기 카시오페아, 3경기 빅토르입니다.
         우승 스킨은 아직 공개 전이라 skinKo 도 비웁니다. */
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'pending',
      sources: [
        { label: 'Inven Global', url: 'https://www.invenglobal.com/articles/28661/bilibili-gaming-win-worlds-2026-beating-geng-3-1-in-the-final' },
        { label: 'Insider Gaming · 결승 MVP', url: 'https://insider-gaming.com/knight-crowned-lol-worlds-2026-mvp-after-blg-victory/' },
        { label: 'MMOs.com · 기록', url: 'https://mmos.com/news/mmo-news/blg-win-lol-worlds-2026-knight-ends-13-year-korean-mid-laner-streak' },
        { label: 'KeenGamer · 경기 내용', url: 'https://www.keengamer.com/articles/features/reportages/bilibili-gaming-beat-gen-g-3-1-to-win-worlds-2026/' },
        { label: '위키백과 · 2026 월즈 결승', url: 'https://en.wikipedia.org/wiki/2026_League_of_Legends_World_Championship_final' }
      ]
    },
    {
      id: 'w2021-final', year: 2021, event: '2021 월즈 결승',
      title: '다섯 판 끝의 역전',
      score: 'EDG 3 - 2 담원 기아',
      desc: '아이슬란드에서 열린 결승이 다섯 판까지 갔어요.\nEDG 가 마지막 판을 가져가며 첫 우승을 했습니다.',
      player: 'EDward Gaming',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2021 월즈', url: 'https://en.wikipedia.org/wiki/2021_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2020-final', year: 2020, event: '2020 월즈 결승',
      title: '무관중 결승, 담원의 해',
      score: '담원 게이밍 3 - 1 쑤닝',
      desc: '상하이에서 열린 결승이었어요.\n한국 팀이 2017년 이후 3년 만에 컵을 가져왔습니다.',
      player: 'DAMWON Gaming',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2020 월즈', url: 'https://en.wikipedia.org/wiki/2020_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2019-final', year: 2019, event: '2019 월즈 결승',
      title: '유럽의 꿈이 멈춘 자리',
      score: 'FPX 3 - 0 G2',
      desc: '한 해 내내 강했던 G2 가 결승에서 세 판을 내리 내줬어요.\nFPX 의 첫 우승이자 LPL 의 두 번째 우승입니다.',
      player: 'FunPlus Phoenix',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2019 월즈', url: 'https://en.wikipedia.org/wiki/2019_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2018-final', year: 2018, event: '2018 월즈 결승',
      title: 'LPL 의 첫 컵',
      score: 'IG 3 - 0 프나틱',
      desc: '인천에서 열린 결승에서 IG 가 세 판을 내리 가져갔어요.\n중국 리그의 첫 월즈 우승입니다.',
      player: 'Invictus Gaming',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2018 월즈', url: 'https://en.wikipedia.org/wiki/2018_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2017-final', year: 2017, event: '2017 월즈 결승',
      title: '한 해 전의 결승을 되갚다',
      score: '삼성 갤럭시 3 - 0 SKT T1',
      desc: '2016년 결승에서 졌던 팀이 같은 상대를 다시 만나 세 판을 내리 가져갔어요.\n베이징 국가체육장에서 열린 결승이었습니다.',
      player: 'Samsung Galaxy',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2017 월즈', url: 'https://en.wikipedia.org/wiki/2017_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2016-final', year: 2016, event: '2016 월즈 결승',
      title: '다섯 판까지 간 삼연패 도전',
      score: 'SKT T1 3 - 2 삼성 갤럭시',
      desc: '로스앤젤레스에서 열린 결승이 다섯 판까지 갔어요.\nSKT 가 세 번째이자 2연패를 완성했습니다.',
      player: 'SK Telecom T1',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2016 월즈', url: 'https://en.wikipedia.org/wiki/2016_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2015-final', year: 2015, event: '2015 월즈 결승',
      title: '같은 리그 두 팀의 결승',
      score: 'SKT T1 3 - 1 KOO 타이거즈',
      desc: '베를린에서 한국 두 팀이 결승에서 만났어요.\nSKT 가 두 번째 우승을 했습니다.',
      player: 'SK Telecom T1',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2015 월즈', url: 'https://en.wikipedia.org/wiki/2015_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2014-final', year: 2014, event: '2014 월즈 결승',
      title: '서울 상암, 가장 강했던 팀',
      score: '삼성 화이트 3 - 1 스타혼 로얄 클럽',
      desc: '서울 상암 월드컵경기장에서 열린 결승이에요.\n그해 삼성 화이트는 역대 최강 팀으로 자주 꼽힙니다.',
      player: 'Samsung White',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2014 월즈', url: 'https://en.wikipedia.org/wiki/2014_League_of_Legends_World_Championship' }]
    },
    {
      id: 'w2013-final', year: 2013, event: '2013 월즈 결승',
      title: '열일곱 살의 첫 컵',
      score: 'SKT T1 3 - 0 로얄 클럽',
      desc: '로스앤젤레스 스테이플스 센터에서 열린 결승이에요.\n데뷔한 해에 월즈를 든 페이커의 첫 우승입니다.',
      player: 'SK Telecom T1',
      champion: '', champKo: '', skinNum: 0, skinKo: '',
      items: [], video: '', start: 0, thumb: '', size: 'tall', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · 2013 월즈', url: 'https://en.wikipedia.org/wiki/2013_League_of_Legends_World_Championship' }]
    },
  ];
  /* ▲▲▲ 내용 교체 지점 끝 ▲▲▲ */

  const grid = $('[data-panes]');
  const dlg = $('[data-moment]');
  if (!grid || !dlg) return;

  const splash = (c, n) => `${DDRAGON}/cdn/img/champion/splash/${c}_${n || 0}.jpg`;
  const ytThumb = id => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const itemIcon = id => `${DDRAGON}/cdn/${ddVersion}/img/item/${id}.png`;

  /* 패널에 띄울 캡처 장면: 직접 캡처 → 유튜브 썸네일 → 챔피언 일러스트.
     셋 다 없으면 빈 문자열을 돌려줍니다. 어떤 챔피언이었는지 확인되지 않은 경기에
     아무 일러스트나 끼워 넣으면 틀린 정보를 보여주는 것이 되기 때문입니다. */
  function shotOf(m) {
    if (m.thumb) return m.thumb;
    if (m.video) return ytThumb(m.video);
    if (m.champion) return splash(m.champion, m.skinNum);
    return '';
  }

  /* ---------- 패널 그리기 ---------- */
  function pane(m) {
    const li = document.createElement('li');
    li.className = 'pane-cell';
    if (m.size) li.dataset.size = m.size;

    const shot = shotOf(m);
    const unsure = m.status === 'checking';

    li.innerHTML = `
      <button type="button" class="pane${shot ? '' : ' is-blank'}" data-open="${m.id}">
        <span class="pane-shot">${shot ? `<img src="${shot}" alt="" loading="lazy" decoding="async">` : ''}</span>
        <span class="pane-rim" aria-hidden="true"></span>
        <span class="pane-glass" aria-hidden="true"></span>
        <span class="pane-year">${m.year}</span>
        ${unsure ? '<span class="pane-flag">확인 중</span>' : ''}
        <span class="pane-play" aria-hidden="true">▶</span>
        <span class="pane-info">
          <span class="pane-event">${m.event}</span>
          <span class="pane-name">${m.title}</span>
        </span>
        <span class="sr-only">${m.event} ${m.title}${unsure ? ' (확인 중)' : ''} — 눌러서 자세히 보기</span>
      </button>
    `;

    /* 유튜브 큰 썸네일이 없는 영상이면 작은 쪽으로, 그것도 없으면 조용히 숨깁니다 */
    const img = $('img', li);
    if (img) {
      let tried = 0;
      img.addEventListener('error', () => {
        tried += 1;
        if (tried === 1 && m.video && !m.thumb) img.src = `https://i.ytimg.com/vi/${m.video}/hqdefault.jpg`;
        else if (tried <= 2 && m.champion) img.src = splash(m.champion, m.skinNum);
        else { img.remove(); $('.pane', li).classList.add('is-blank'); }
      });
    }
    return li;
  }

  function render(year) {
    const list = year === 'all' ? MOMENTS : MOMENTS.filter(m => String(m.year) === String(year));
    grid.replaceChildren(...list.map(pane));
    const note = $('[data-pane-count]');
    if (note) {
      const checking = list.filter(m => m.status === 'checking').length;
      const pending = list.filter(m => m.details === 'pending').length;
      note.textContent = `${list.length}개의 장면`
        + (checking ? ` · 그중 ${checking}개는 경기 내용을 확인하는 중이에요.` : '')
        + (pending ? ` · ${pending}개는 경기 결과는 확인했고 챔피언·아이템을 채우는 중이에요.` : '');
    }
  }

  /* ---------- 연도 거르기 ---------- */
  const years = ['all', ...Array.from(new Set(MOMENTS.map(m => m.year))).sort()];
  const filters = $('[data-filters]');
  if (filters) {
    filters.replaceChildren(...years.map((y, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = y === 'all' ? '전체' : y + '년';
      b.setAttribute('aria-pressed', String(i === 0));
      b.addEventListener('click', () => {
        $$('button', filters).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        render(y);
      });
      return b;
    }));
  }

  /* ---------- 상세 ---------- */
  let lastFocus = null;
  let current = null;

  function playVideo() {
    if (!current || !current.video) return;
    const vid = $('[data-moment-video]');
    const t = current.start ? `?start=${current.start}&autoplay=1` : '?autoplay=1';
    vid.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${current.video}${t}"
      title="${current.title} 하이라이트" allow="autoplay; encrypted-media; fullscreen"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    vid.hidden = false;
    $('[data-moment-play]').hidden = true;
  }

  function open(id) {
    const m = MOMENTS.find(x => x.id === id);
    if (!m) return;
    current = m;
    lastFocus = document.activeElement;

    const media = $('.moment-media');
    const art = $('[data-moment-art]');
    media.classList.remove('is-empty');
    art.style.display = '';
    art.onerror = () => { art.style.display = 'none'; media.classList.add('is-empty'); };
    art.alt = m.video ? `${m.title} 하이라이트 장면` : `${m.champKo || m.champion} 일러스트`;
    art.src = shotOf(m);

    const vid = $('[data-moment-video]');
    vid.hidden = true;
    vid.replaceChildren();
    $('[data-moment-play]').hidden = !m.video;

    $('[data-moment-year]').textContent = m.year + '년';
    $('[data-moment-event]').textContent = m.event;
    $('[data-moment-title]').textContent = m.title;
    $('[data-moment-score]').textContent = m.score || '';
    $('[data-moment-desc]').textContent = m.desc || '';
    $('[data-moment-player]').textContent = m.player || '확인 중';
    $('[data-moment-champ]').textContent = m.champKo || m.champion || '확인 중';
    $('[data-moment-skin]').textContent = m.skinKo || '확인 중';

    /* 경기 결과는 출처로 확인했지만 세부 기록은 아직인 경우를 따로 알립니다 */
    const detailNote = $('[data-moment-detail-note]');
    if (detailNote) {
      const pending = m.details === 'pending';
      detailNote.hidden = !pending;
      detailNote.textContent = pending
        ? '경기 결과와 날짜는 아래 출처로 확인했어요. 챔피언·스킨·아이템은 매체마다 기록이 달라 대조하는 중입니다.'
        : '';
    }

    const items = $('[data-moment-items]');
    if (m.items && m.items.length) {
      items.className = 'moment-items';
      items.replaceChildren(...m.items.map(id2 => {
        const im = document.createElement('img');
        im.src = itemIcon(id2);
        im.alt = '';
        im.loading = 'lazy';
        im.addEventListener('error', () => im.remove(), { once: true });
        return im;
      }));
    } else {
      items.className = 'moment-pending';
      items.textContent = '확인 중이에요. 경기별 기록을 대조한 뒤 채웁니다.';
    }

    const src = $('[data-moment-sources]');
    src.innerHTML = (m.sources && m.sources.length)
      ? '출처 · ' + m.sources.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${s.label} ↗</a>`).join(' · ')
      : '출처를 확인하는 중이에요.';

    dlg.showModal();
  }

  function clearVideo() {
    const vid = $('[data-moment-video]');
    vid.replaceChildren();
    vid.hidden = true;
  }

  grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-open]');
    if (btn) open(btn.dataset.open);
  });
  $('[data-moment-play]').addEventListener('click', playVideo);
  $('[data-moment-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => {
    clearVideo();                                   /* 소리가 남지 않도록 */
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  });

  /* ---------- 커서를 따라 아주 살짝 기우는 유리 ---------- */
  if (!reduceMotion && matchMedia('(hover: hover)').matches) {
    grid.addEventListener('pointermove', e => {
      const p = e.target.closest('.pane');
      if (!p) return;
      const r = p.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      p.style.transform = `translateY(-8px) scale(1.015) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`;
      /* 유리 표면의 반사 한 점을 커서 쪽으로 옮깁니다(css/theme-party.css 의 .pane-glass). */
      p.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
      p.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
    });
    grid.addEventListener('pointerleave', () => {
      $$('.pane', grid).forEach(p => {
        p.style.transform = '';
        p.style.setProperty('--mx', '50%');
        p.style.setProperty('--my', '4%');
      });
    }, true);
    grid.addEventListener('pointerout', e => {
      const p = e.target.closest('.pane');
      if (p && !p.contains(e.relatedTarget)) {
        p.style.transform = '';
        p.style.setProperty('--mx', '50%');
        p.style.setProperty('--my', '4%');
      }
    });
  }

  /* ---------- 소환사의 컵 연표 ----------
     한 줄에 한 해. [연도, 우승팀, 결승 결과, 한 줄 메모] 입니다. ---------- */
  const ERAS = [
    [2011, 'Fnatic',            '2 - 1 aAa',              '첫 월즈. 스웨덴 드림핵에서 열렸어요.'],
    [2012, 'Taipei Assassins',  '3 - 1 아주부 프로스트',   '대만 팀의 유일한 우승입니다.'],
    [2013, 'SK텔레콤 T1',        '3 - 0 로얄 클럽',         '데뷔한 해의 페이커가 컵을 들었어요.'],
    [2014, '삼성 화이트',         '3 - 1 스타혼 로얄 클럽',  '서울 상암. 역대 최강으로 자주 꼽히는 팀.'],
    [2015, 'SK텔레콤 T1',        '3 - 1 KOO 타이거즈',      '한국 두 팀이 베를린에서 만났습니다.'],
    [2016, 'SK텔레콤 T1',        '3 - 2 삼성 갤럭시',       '다섯 판까지 간 2연패.'],
    [2017, '삼성 갤럭시',         '3 - 0 SKT T1',           '한 해 전 결승 상대를 그대로 되갚았어요.'],
    [2018, 'Invictus Gaming',   '3 - 0 프나틱',            '중국 리그의 첫 우승.'],
    [2019, 'FunPlus Phoenix',   '3 - 0 G2',               '가장 강했던 유럽 팀이 멈춘 자리.'],
    [2020, '담원 게이밍',         '3 - 1 쑤닝',             '3년 만에 돌아온 한국 우승.'],
    [2021, 'EDward Gaming',     '3 - 2 담원 기아',         '아이슬란드, 다섯 판 끝의 역전.'],
    [2022, 'DRX',               '3 - 2 T1',               '플레이-인부터 올라와 우승했어요.'],
    [2023, 'T1',                '3 - 0 WBG',              '서울에서 든 컵.'],
    [2024, 'T1',                '3 - 2 BLG',              '페이커의 다섯 번째 우승.'],
    [2025, 'T1',                '3 - 2 KT 롤스터',         '사상 첫 3연패. 통신사 대전.'],
    [2026, 'Bilibili Gaming',   '3 - 1 Gen.G',            'BLG 의 첫 우승. LPL 로는 5년 만.']
  ];

  const eraList = $('[data-era]');
  if (eraList) {
    eraList.innerHTML = ERAS.map(([y, team, score, memo]) =>
      '<li><b>' + y + '</b>' +
      '<div><strong>' + team + '</strong><span>' + score + '</span></div>' +
      '<p>' + memo + '</p></li>'
    ).join('');
  }

  /* ---------- 시작 ---------- */
  render('all');

  fetch(`${DDRAGON}/api/versions.json`)
    .then(r => r.ok ? r.json() : null)
    .then(v => { if (Array.isArray(v) && v[0]) ddVersion = v[0]; })
    .catch(() => {});
})();
