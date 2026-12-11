/* ============================================================
   Party Night — 유리 패널 갤러리 (명예의전당)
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
     champion:'MissFortune',      // Data Dragon 영문 키. 패널 일러스트가 됩니다
     champKo: '미스 포츈',
     champNote:'우승을 확정한 5경기',   // 그 챔피언을 왜 골랐는지 한 마디
     picks:   '1경기 바루스 · 2경기 시비르 · …',  // 경기별 픽을 순서대로
     skinNum: 0,
     items:   [3031, 6676],      // Data Dragon 아이템 번호
     video:   'dQw4w9WgXcQ',      // ★ 유튜브 영상 ID
     start:   0,                  // 영상에서 시작할 초 (짧은 하이라이트 지점)
     thumb:   '',                 // 직접 캡처한 이미지 경로. 비우면 유튜브 썸네일 사용
     size:    '',                 // 'wide' | 'tall' | 비움(보통)
     status:  'verified',         // 경기 결과 자체: 'verified' | 'checking'
                                  //   checking 일 때만 패널에 노란 '확인 중' 표가 붙습니다.
     details: 'pending',          // 챔피언·픽·아이템 등 세부: 'ok' | 'pending'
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

   ■ repr: true 인 항목(MSI 결승 열 개)은 경기별 픽을 확인하지 못해,
     그 대회 MVP 를 떠올리게 하는 챔피언 일러스트를 '대표 이미지'로 씁니다.
     패널과 상세창에 '실제 결승 픽이 아니에요' 라고 함께 적습니다.
     출처로 확인한 연결: 페이커-르블랑(위키백과 Faker), 쵸비-카시오페아(위키백과 Chovy, 데뷔 초).
     나머지는 널리 알려진 연결로 고른 것이라, 픽 기록을 확인하면 champion 을 실제 픽으로 바꾸세요.
   ■ 패널에 띄울 챔피언은 이 규칙으로 하나만 골랐습니다.
     ① 그 시리즈에서 가장 많이 잡은 챔피언
     ② 횟수가 같으면 더 많이 이긴 챔피언
     ③ 그래도 같으면 시리즈를 끝낸 경기의 챔피언
     한 명만 보여 주면 나머지 판이 가려지므로, 경기별 픽은 picks 에 전부 적어
     상세창에 그대로 띄웁니다. champNote 는 ①~③ 중 어느 쪽인지 적는 자리입니다.
     아이템은 그 챔피언으로 이긴 마지막 경기의 최종 아이템이고,
     지금 Data Dragon 에 없는 옛 아이템이 섞인 경기는 비워 두었습니다.
   ============================================================ */
(() => {
  'use strict';
  const { $, $$, reduceMotion } = window.EventPage;

  const DDRAGON = 'https://ddragon.leagueoflegends.com';
  let ddVersion = '16.24.1';   /* 아이템 아이콘용 기본값. 실행 시 최신본으로 갱신합니다 */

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
      champNote: '결승 5경기 중 3경기',
      picks: '1경기 아트록스 · 2경기 카밀 · 3경기 오른 · 4경기 아트록스 · 5경기 아트록스',
      items: [3156, 6692, 3047, 6333, 1057],
      video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2022 월즈 결승', url: 'https://en.wikipedia.org/wiki/2022_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2022_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2023-final', year: 2023, event: '2023 월즈 결승',
      title: '홈에서 든 소환사의 컵',
      score: 'T1 3 - 0 WBG',
      desc: '서울 고척 스카이돔에서 열린 결승에서 T1 이 세 판을 내리 가져갔어요.\n제우스가 결승 MVP 를 받았습니다. 세 판 모두 다른 챔피언을 잡았어요.',
      player: '제우스 (최우제) · T1 · 결승 MVP',
      champion: 'Aatrox', champKo: '아트록스', skinNum: 0,
      champNote: '우승을 확정한 3경기',
      picks: '1경기 요네 · 2경기 그웬 · 3경기 아트록스',
      items: [6691, 3814, 3156, 3035, 3111],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2023 월즈 결승', url: 'https://en.wikipedia.org/wiki/2023_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2023_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2024-final', year: 2024, event: '2024 월즈 결승',
      title: '다섯 번째 우승',
      score: 'T1 3 - 2 BLG',
      desc: '런던 O2 아레나에서 다섯 판까지 갔어요.\n페이커는 결승 MVP 를 두 번 받은 첫 선수가 되었습니다.',
      player: '페이커 (이상혁) · T1 · 결승 MVP',
      champion: 'Sylas', champKo: '사일러스', skinNum: 0,
      champNote: '결승 5경기 중 3경기',
      picks: '1경기 요네 · 2경기 사일러스 · 3경기 사일러스 · 4경기 사일러스 · 5경기 갈리오',
      items: [3152, 1082, 3157, 3100, 1058, 3020],
      video: '', start: 0, thumb: '', size: 'tall', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2024 월즈 결승', url: 'https://en.wikipedia.org/wiki/2024_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2024_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2025-final', year: 2025, event: '2025 월즈 결승',
      title: '사상 첫 3연패, 통신사 대전',
      score: 'T1 3 - 2 KT 롤스터',
      desc: '청두에서 열린 결승이에요. T1 이 세 해 연속 우승했습니다.\nKT 롤스터와의 통신사 대전이었어요. 구마유시는 다섯 판에서 다섯 챔피언을 잡았습니다.',
      player: '구마유시 (이민형) · T1 · 결승 MVP',
      champion: 'MissFortune', champKo: '미스 포츈', skinNum: 0,
      champNote: '우승을 확정한 5경기',
      picks: '1경기 바루스 · 2경기 시비르 · 3경기 유나라 · 4경기 칼리스타 · 5경기 미스 포츈',
      items: [3031, 6676, 1038, 3072, 3170, 3036],
      video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 월즈 역대 결과', url: 'https://en.wikipedia.org/wiki/League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2025_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'msi2026-final', year: 2026, event: '2026 MSI 결승',
      title: '한화생명의 첫 국제 우승',
      score: 'HLE 3 - 2 BLG',
      desc: '대전에서 열린 MSI 에서 한화생명이 첫 국제 대회 우승을 했어요.\n탑 라이너 제우스가 결승 MVP 를 받았고, 다섯 판에서 다섯 챔피언을 잡았습니다.',
      player: '제우스 (최우제) · 한화생명 · 결승 MVP',
      champion: 'DrMundo', champKo: '문도 박사', skinNum: 0,
      champNote: '우승을 확정한 5경기',
      picks: '1경기 암베사 · 2경기 요릭 · 3경기 올라프 · 4경기 스웨인 · 5경기 문도 박사',
      items: [3084, 3083, 3143, 3076, 3065, 3009],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2026 MSI', url: 'https://en.wikipedia.org/wiki/2026_Mid-Season_Invitational' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2026_Mid-Season_Invitational' }
      ]
    },
    {
      id: 'w2026-semi', year: 2026, event: '2026 월즈 4강',
      title: '왕조의 문이 닫힌 날',
      score: 'BLG 3 - 1 T1',
      desc: '3 연패 중이던 T1 이 4강에서 멈췄어요.\nLPL 팀을 상대로 이어 오던 13 연승이 끝났고, 2021 년 이후 처음으로 결승에 가지 못했습니다.',
      player: '빈 (천쩌빈) · BLG 탑 · 4강 (11월 8일 · 댈러스)',
      champion: 'Renekton', champKo: '레넥톤', skinNum: 0,
      champNote: '시리즈를 끝낸 4경기',
      picks: '1경기 크산테 · 2경기 카밀 · 3경기 나르 · 4경기 레넥톤',
      items: [3053, 6631, 2019, 6333, 3047, 1033],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2026 월즈', url: 'https://en.wikipedia.org/wiki/2026_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2026_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2026-final', year: 2026, event: '2026 월즈 결승',
      title: '소환사의 컵, 처음으로 BLG 에게',
      score: 'BLG 3 - 1 Gen.G',
      desc: 'BLG 가 첫 소환사의 컵을 들었어요. 2021 년 EDG 이후 LPL 의 첫 우승입니다.\n스위스 스테이지부터 결승까지 LCK 네 팀을 모두 꺾고 올라왔어요.\n\n'
          + '1경기를 Gen.G 에게 내준 뒤 세 판을 내리 가져왔습니다.\n2경기는 53분 16초까지 갔어요.\n\n'
          + '나이트는 결승 네 경기를 13킬 6데스 41어시스트로 마치고 결승 MVP 를 받았습니다.\n'
          + '중국 국적 미드 라이너로는 처음 월즈를 들었어요.\n\n'
          + '(2026년 11월 14일 · 뉴욕 바클레이스 센터)',
      player: '나이트 (줘딩) · BLG · 결승 MVP',
      /* 우승 스킨은 아직 공개 전이라 기본 일러스트(skinNum 0)를 씁니다. */
      champion: 'TwistedFate', champKo: '트위스티드 페이트', skinNum: 0,
      champNote: '우승을 확정한 4경기',
      picks: '1경기 로크 · 2경기 카시오페아 · 3경기 빅토르 · 4경기 트위스티드 페이트',
      items: [3089, 3100, 3157, 3094, 6657, 3173],
      video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2026 월즈 결승', url: 'https://en.wikipedia.org/wiki/2026_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2026_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2021-final', year: 2021, event: '2021 월즈 결승',
      title: '다섯 판 끝의 역전',
      score: 'EDG 3 - 2 담원 기아',
      desc: '아이슬란드에서 열린 결승이에요. 1 대 2 로 밀리다 두 판을 내리 가져왔습니다.\nEDG 의 첫 월즈 우승이에요. 스카웃은 마지막 두 판을 조이로 잡았습니다.',
      player: '스카웃 (이예찬) · EDG · 결승 MVP',
      champion: 'Zoe', champKo: '조이', skinNum: 0,
      champNote: '결승 5경기 중 2경기',
      picks: '1경기 라이즈 · 2경기 르블랑 · 3경기 트위스티드 페이트 · 4경기 조이 · 5경기 조이',
      items: [3157, 4629, 3135, 3041, 3111],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2021 월즈 결승', url: 'https://en.wikipedia.org/wiki/2021_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2021_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2020-final', year: 2020, event: '2020 월즈 결승',
      title: '무관중 결승, 담원의 해',
      score: '담원 게이밍 3 - 1 쑤닝',
      desc: '코로나로 관중 없이 치른 상하이 결승이에요.\n담원이 한국에 컵을 다시 가져왔습니다.',
      player: '캐니언 (김건부) · 담원 게이밍 · 결승 MVP',
      champion: 'Graves', champKo: '그레이브즈', skinNum: 0,
      champNote: '결승 4경기 중 2경기',
      picks: '1경기 그레이브즈 · 2경기 이블린 · 3경기 그레이브즈 · 4경기 킨드레드',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 월즈 역대 결과', url: 'https://en.wikipedia.org/wiki/League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2020_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2019-final', year: 2019, event: '2019 월즈 결승',
      title: '유럽의 꿈이 멈춘 자리',
      score: 'FPX 3 - 0 G2',
      desc: '파리에서 유럽 팀 G2 가 결승에 올랐지만 세 판을 내리 내줬어요.\nFPX 의 정글러 티안이 세 판 모두 리 신을 잡고 결승 MVP 를 받았습니다.',
      player: '티안 (가오톈량) · FPX · 결승 MVP',
      champion: 'LeeSin', champKo: '리 신', skinNum: 0,
      champNote: '결승 3경기 전부',
      picks: '1경기 리 신 · 2경기 리 신 · 3경기 리 신',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2019 월즈 결승', url: 'https://en.wikipedia.org/wiki/2019_League_of_Legends_World_Championship_final' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2019_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2018-final', year: 2018, event: '2018 월즈 결승',
      title: 'LPL 의 첫 컵',
      score: 'IG 3 - 0 프나틱',
      desc: '인천 문학경기장에서 열린 결승이에요. LPL 의 첫 우승입니다.\n정글러가 결승 MVP 를 받은 첫 사례였어요.',
      player: '닝 (가오전닝) · IG · 결승 MVP',
      champion: 'Camille', champKo: '카밀', skinNum: 0,
      champNote: '결승 3경기 중 2경기',
      picks: '1경기 카밀 · 2경기 그라가스 · 3경기 카밀',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2018 월즈', url: 'https://en.wikipedia.org/wiki/2018_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2018_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2017-final', year: 2017, event: '2017 월즈 결승',
      title: '한 해 전의 결승을 되갚다',
      score: '삼성 갤럭시 3 - 0 SKT T1',
      desc: '베이징 국가체육장에서 한 해 전 결승 상대를 그대로 되갚았어요.\n삼성의 원거리 딜러 룰러가 결승 MVP 를 받았습니다.',
      player: '룰러 (박재혁) · 삼성 갤럭시 · 결승 MVP',
      champion: 'Xayah', champKo: '자야', skinNum: 0,
      champNote: '결승 3경기 중 2경기',
      picks: '1경기 자야 · 2경기 자야 · 3경기 바루스',
      items: [3140, 3031, 3508, 3094],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2017 월즈', url: 'https://en.wikipedia.org/wiki/2017_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2017_Season_World_Championship/Main_Event' }
      ]
    },
    {
      id: 'w2016-final', year: 2016, event: '2016 월즈 결승',
      title: '다섯 판까지 간 삼연패 도전',
      score: 'SKT T1 3 - 2 삼성 갤럭시',
      desc: '로스앤젤레스 스테이플스 센터에서 다섯 판까지 갔어요.\nSKT 의 2 연패이자 통산 세 번째 우승입니다.',
      player: '페이커 (이상혁) · SKT T1 · 결승 MVP',
      champion: 'Orianna', champKo: '오리아나', skinNum: 0,
      champNote: '결승 5경기 중 3경기',
      picks: '1경기 오리아나 · 2경기 라이즈 · 3경기 오리아나 · 4경기 오리아나 · 5경기 빅토르',
      items: [3157, 3165, 3020, 3089, 3135],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2016 월즈', url: 'https://en.wikipedia.org/wiki/2016_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2016_Season_World_Championship' }
      ]
    },
    {
      id: 'w2015-final', year: 2015, event: '2015 월즈 결승',
      title: '같은 리그 두 팀의 결승',
      score: 'SKT T1 3 - 1 KOO 타이거즈',
      desc: '베를린에서 열린 결승이에요. 한국 두 팀이 결승에서 만났습니다.\nSKT 의 탑 라이너 마린이 결승 MVP 를 받았어요. 앞의 세 판을 럼블로 잡았습니다.',
      player: '마린 (장경환) · SKT T1 · 결승 MVP',
      champion: 'Rumble', champKo: '럼블', skinNum: 0,
      champNote: '결승 4경기 중 3경기',
      picks: '1경기 럼블 · 2경기 럼블 · 3경기 럼블 · 4경기 나르',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2015 월즈', url: 'https://en.wikipedia.org/wiki/2015_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2015_Season_World_Championship' }
      ]
    },
    {
      id: 'w2014-final', year: 2014, event: '2014 월즈 결승',
      title: '서울 상암, 가장 강했던 팀',
      score: '삼성 화이트 3 - 1 스타혼 로얄 클럽',
      desc: '서울월드컵경기장에 4 만 5 천 석이 찼어요.\n서포터가 결승 MVP 를 받은 해입니다. 쓰레쉬와 잔나를 번갈아 잡았어요.',
      player: '마타 (조세형) · 삼성 화이트 · 결승 MVP',
      champion: 'Janna', champKo: '잔나', skinNum: 0,
      champNote: '우승을 확정한 4경기',
      picks: '1경기 쓰레쉬 · 2경기 잔나 · 3경기 쓰레쉬 · 4경기 잔나',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 2014 월즈', url: 'https://en.wikipedia.org/wiki/2014_League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/2014_Season_World_Championship' }
      ]
    },
    {
      id: 'w2013-final', year: 2013, event: '2013 월즈 결승',
      title: '열일곱 살의 첫 컵',
      score: 'SKT T1 3 - 0 로얄 클럽',
      desc: '로스앤젤레스 스테이플스 센터에서 열린 결승이에요.\n데뷔한 해에 월즈를 든 페이커의 첫 우승입니다. 이 해까지는 결승 MVP 를 뽑지 않았어요.',
      player: '페이커 (이상혁) · SK텔레콤 T1 미드 (이 해는 결승 MVP 없음)',
      champion: 'Gragas', champKo: '그라가스', skinNum: 0,
      champNote: '결승 3경기 중 2경기',
      picks: '1경기 그라가스 · 2경기 제드 · 3경기 그라가스',
      items: [],
      video: '', start: 0, thumb: '', size: 'tall', status: 'verified', details: 'ok',
      sources: [
        { label: '위키백과 · 월즈 역대 결과', url: 'https://en.wikipedia.org/wiki/League_of_Legends_World_Championship' },
        { label: '리그피디아 · 경기별 기록', url: 'https://lol.fandom.com/wiki/Season_3_World_Championship' }
      ]
    },
    /* ---- 2026-12-11 추가 : 초창기 월즈 두 해 ----
       챔피언·픽은 아직 대조하지 않아 일러스트 대신 점수판 패널로 보입니다. */
    {
      id: 'w2011-final', year: 2011, event: '2011 월즈 결승', kind: 'worlds',
      title: '모든 것의 시작, 드림핵',
      score: 'Fnatic 2 - 1 aAa',
      venue: '스웨덴 옌셰핑 · 드림핵 서머 2011',
      desc: '첫 번째 월즈는 스웨덴의 게임 축제 드림핵 안에서 열렸어요.\n프랑스 팀 aAa 에 1경기를 내준 뒤 프나틱이 뒤집었습니다.\n\n프나틱 · xPeke(탑) · Cyanide(정글) · Shushei(미드) · LaMiaZit(원딜) · Mellisan(서포터)\n대회 MVP 슈세이는 이 상을 받은 첫 선수예요.',
      player: '슈세이 · Fnatic · 대회 MVP',
      mvp: '슈세이',
      champion: 'Karthus', champKo: '카서스', skinNum: 0, champNote: '프나틱이 이긴 2경기 조합 중 하나', picks: '1경기 aAa 승 · 2경기 프나틱 승 — 카서스 · 워윅 · 브랜드 · 애쉬 · 소나 · 3경기 기록은 확인 중',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 시즌 1 월즈 결승', url: 'https://en.wikipedia.org/wiki/League_of_Legends:_Season_1_World_Championship_final' },
        { label: '위키백과 · 월즈 역대 결과', url: 'https://en.wikipedia.org/wiki/League_of_Legends_World_Championship' }
      ]
    },
    {
      id: 'w2012-final', year: 2012, event: '2012 월즈 결승', kind: 'worlds',
      title: '대만에서 온 반전',
      score: 'Taipei Assassins 3 - 1 아주부 프로스트',
      venue: '미국 로스앤젤레스 · 갤런 센터',
      desc: '우승 후보로 꼽히던 한국의 아주부 프로스트를 대만 팀이 꺾었어요.\n타이베이 어새신즈의 우승은 대만 리그의 처음이자 마지막 월즈 우승으로 남아 있습니다.',
      player: '우승 · Taipei Assassins',
      champion: '', champKo: '', skinNum: 0, champNote: '', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 시즌 2 월즈', url: 'https://en.wikipedia.org/wiki/League_of_Legends:_Season_2_World_Championship' },
        { label: '위키백과 · 월즈 역대 결과', url: 'https://en.wikipedia.org/wiki/League_of_Legends_World_Championship' }
      ]
    },

    /* ---- 2026-12-11 추가 : MSI 결승 열 해 (2020 년은 코로나로 열리지 않았습니다) ----
       결과·장소는 위키백과 MSI 문서로 확인했습니다. 챔피언·픽은 아직 비워 둡니다. */
    {
      id: 'msi2015-final', year: 2015, event: '2015 MSI 결승', kind: 'msi',
      title: '첫 MSI, 미국 탤러해시',
      score: 'EDward Gaming 3 - 2 SK텔레콤 T1',
      venue: '미국 탤러해시 · 도널드 L. 터커 시빅 센터',
      desc: '처음 열린 MSI 결승이 다섯 판까지 갔어요.\n중국의 EDG 가 SKT 를 꺾고 첫 MSI 우승 팀이 되었습니다.',
      player: '클리어러브 (밍카이) · EDG 정글 · 대회 MVP',
      mvp: '클리어러브',
      repr: true, champion: 'LeeSin', champKo: '리 신', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2015 MSI', url: 'https://en.wikipedia.org/wiki/2015_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2016-final', year: 2016, event: '2016 MSI 결승', kind: 'msi',
      title: 'SKT 의 첫 MSI',
      score: 'SK텔레콤 T1 3 - 0 Counter Logic Gaming',
      venue: '중국 상하이 · 상하이 동방체육센터',
      desc: '북미의 CLG 를 세 판 만에 꺾었어요.\nSKT 가 처음으로 MSI 컵을 들었습니다.',
      player: '페이커 (이상혁) · SKT 미드 · 대회 MVP',
      mvp: '페이커',
      repr: true, champion: 'Leblanc', champKo: '르블랑', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '경기 흐름 · 1·2·3경기 모두 SKT 승 (챔피언 기록은 확인 중)',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2016 MSI', url: 'https://en.wikipedia.org/wiki/2016_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2017-final', year: 2017, event: '2017 MSI 결승', kind: 'msi',
      title: '리우에서 지킨 2연패',
      score: 'SK텔레콤 T1 3 - 1 G2 Esports',
      venue: '브라질 리우데자네이루 · 제우네스 아레나',
      desc: '본선은 상파울루와 리우데자네이루 두 도시에서 나눠 열렸어요.\nSKT 가 유럽의 G2 를 꺾고 MSI 를 두 해 연속 가져갔습니다.',
      player: '울프 (이재완) · SKT 서포터 · 대회 MVP',
      mvp: '울프',
      repr: true, champion: 'Bard', champKo: '바드', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2017 MSI', url: 'https://en.wikipedia.org/wiki/2017_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2018-final', year: 2018, event: '2018 MSI 결승', kind: 'msi',
      title: '파리의 RNG',
      score: 'Royal Never Give Up 3 - 1 킹존 드래곤X',
      venue: '프랑스 파리 · 제니트 파리',
      desc: '조별 경기는 베를린, 결승은 파리에서 열렸어요.\n한국 대표 킹존을 꺾은 RNG 의 첫 MSI 우승입니다.',
      player: '우지 (젠쯔하오) · RNG 원거리 딜러 · 대회 MVP',
      mvp: '우지',
      repr: true, champion: 'Vayne', champKo: '베인', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2018 MSI', url: 'https://en.wikipedia.org/wiki/2018_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2019-final', year: 2019, event: '2019 MSI 결승', kind: 'msi',
      title: 'G2, 유럽의 첫 MSI',
      score: 'G2 Esports 3 - 0 Team Liquid',
      venue: '대만 타이베이 · 허핑 농구체육관',
      desc: '유럽의 G2 가 북미의 팀 리퀴드를 세 판 만에 꺾었어요.\n유럽 팀이 MSI 컵을 든 건 이때가 처음입니다.',
      player: '캡스 · G2 미드 · 대회 MVP',
      mvp: '캡스',
      repr: true, champion: 'Sylas', champKo: '사일러스', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '경기 흐름 · 1·2·3경기 모두 G2 승 (챔피언 기록은 확인 중)',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2019 MSI', url: 'https://en.wikipedia.org/wiki/2019_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2021-final', year: 2021, event: '2021 MSI 결승', kind: 'msi',
      title: '아이슬란드의 다섯 판',
      score: 'Royal Never Give Up 3 - 2 담원 기아',
      venue: '아이슬란드 레이캬비크 · 라우가르달스횔',
      desc: '월즈 우승 팀 담원 기아와 다섯 판까지 갔어요.\nRNG 의 두 번째 MSI 우승입니다.',
      player: '갈라 (천웨이) · RNG 원거리 딜러 · 대회 MVP',
      mvp: '갈라',
      repr: true, champion: 'Aphelios', champKo: '아펠리오스', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2021 MSI', url: 'https://en.wikipedia.org/wiki/2021_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2022-final', year: 2022, event: '2022 MSI 결승', kind: 'msi',
      title: '부산에서 세 번째 컵',
      score: 'Royal Never Give Up 3 - 2 T1',
      venue: '한국 부산 · 벡스코',
      desc: '또 한 번 다섯 판 승부였어요.\nRNG 는 MSI 를 세 번 든 첫 팀이 되었습니다.',
      player: '웨이 (옌양웨이) · RNG 정글 · 대회 MVP',
      mvp: '웨이',
      repr: true, champion: 'Viego', champKo: '비에고', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: 'tall', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2022 MSI', url: 'https://en.wikipedia.org/wiki/2022_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2023-final', year: 2023, event: '2023 MSI 결승', kind: 'msi',
      title: '런던의 JDG',
      score: 'JD Gaming 3 - 1 Bilibili Gaming',
      venue: '영국 런던 · 코퍼 박스 아레나',
      desc: '결승이 중국 팀끼리의 대결로 열렸어요.\nJDG 가 BLG 를 꺾고 첫 MSI 우승을 했습니다.',
      player: '나이트 (줘딩) · JDG 미드 · 대회 MVP',
      mvp: '나이트',
      repr: true, champion: 'Ahri', champKo: '아리', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2023 MSI', url: 'https://en.wikipedia.org/wiki/2023_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2024-final', year: 2024, event: '2024 MSI 결승', kind: 'msi',
      title: '젠지의 첫 MSI',
      score: 'Gen.G 3 - 1 Bilibili Gaming',
      venue: '중국 청두 · 청두 금융성 공연예술센터',
      desc: '중국 청두에서 젠지가 BLG 를 꺾었어요.\n젠지라는 이름으로 든 첫 국제 대회 컵입니다.',
      player: '리헨즈 (손시우) · 젠지 서포터 · 대회 MVP',
      mvp: '리헨즈',
      repr: true, champion: 'Rakan', champKo: '라칸', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '',
      items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2024 MSI', url: 'https://en.wikipedia.org/wiki/2024_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
    {
      id: 'msi2025-final', year: 2025, event: '2025 MSI 결승', kind: 'msi',
      title: '젠지의 2연패, 다시 만난 T1',
      score: 'Gen.G 3 - 2 T1',
      venue: '캐나다 밴쿠버 · 퍼시픽 콜리세움',
      desc: '한국 두 팀이 다섯 판까지 갔어요. T1 이 2 대 1 로 앞서다\n젠지가 마지막 두 판을 가져와 MSI 를 두 해 연속 들었습니다.\n결승 MVP 는 미드 라이너 쵸비였어요.',
      player: '쵸비 (정지훈) · 젠지 미드 · 결승 MVP',
      mvp: '쵸비',
      repr: true, champion: 'Cassiopeia', champKo: '카시오페아', skinNum: 0, champNote: 'MVP 대표 이미지 · 실제 결승 픽이 아니에요', picks: '경기 흐름 · 1경기 T1 · 2경기 젠지 · 3경기 T1 · 4경기 젠지 · 5경기 젠지 (챔피언 기록은 확인 중)',
      items: [],
      video: '', start: 0, thumb: '', size: 'wide', status: 'verified', details: 'pending',
      sources: [
        { label: '위키백과 · 2025 MSI', url: 'https://en.wikipedia.org/wiki/2025_Mid-Season_Invitational' },
        { label: '위키백과 · MSI 역대 결과', url: 'https://en.wikipedia.org/wiki/Mid-Season_Invitational' }
      ]
    },
  ];
  /* ▲▲▲ 내용 교체 지점 끝 ▲▲▲ */

  /* 대회 종류. 적어 두지 않은 기존 항목은 event 이름으로 정합니다. */
  MOMENTS.forEach(m => { if (!m.kind) m.kind = /MSI/.test(m.event) ? 'msi' : 'worlds'; });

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

  /* 그림이 없는 패널 — 빈 유리 대신 점수판을 띄웁니다.
     'A팀 3 - 1 B팀' 을 나눠 두 팀 이름과 점수를 크게 보여 줍니다. */
  function scoreBoard(m) {
    const r = /^(.*?)\s+(\d)\s*-\s*(\d)\s+(.*)$/.exec(m.score || '');
    if (!r) return '';
    const kind = m.kind === 'msi' ? 'MSI' : 'WORLDS';
    return `<span class="pane-board" aria-hidden="true">
      <span class="pb-kind">${kind} FINAL</span>
      <span class="pb-row"><span class="pb-team is-win">${r[1]}</span><span class="pb-num is-win">${r[2]}</span></span>
      <span class="pb-row"><span class="pb-team">${r[4]}</span><span class="pb-num">${r[3]}</span></span>
      ${m.mvp ? `<span class="pb-mvp"><i>MVP</i>${m.mvp}</span>` : ''}
      <span class="pb-cup">🏆</span>
      <span class="pb-lights"></span>
    </span>`;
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
        <span class="pane-shot">${shot ? `<img src="${shot}" alt="" loading="lazy" decoding="async">` : scoreBoard(m)}</span>
        <span class="pane-rim" aria-hidden="true"></span>
        <span class="pane-glass" aria-hidden="true"></span>
        <span class="pane-year">${m.year}<i>${m.kind === 'msi' ? 'MSI' : 'WORLDS'}</i></span>
        ${unsure ? '<span class="pane-flag">확인 중</span>' : ''}
        ${m.repr ? `<span class="pane-flag pane-repr">MVP ${m.mvp} · 대표 이미지</span>` : ''}
        ${m.video ? '<span class="pane-play" aria-hidden="true">▶</span>' : ''}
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

  /* 연도와 대회 종류(전체·월즈·MSI)를 함께 거릅니다. 오래된 해가 아래로 가도록 최신순으로 늘어놓습니다. */
  let curYear = 'all', curKind = 'all';
  function render(year) {
    if (year !== undefined) curYear = year;
    const list = MOMENTS
      .filter(m => curYear === 'all' || String(m.year) === String(curYear))
      .filter(m => curKind === 'all' || m.kind === curKind);
    grid.replaceChildren(...list.map(pane));
    const note = $('[data-pane-count]');
    if (note) {
      const checking = list.filter(m => m.status === 'checking').length;
      const pending = list.filter(m => m.details === 'pending').length;
      note.textContent = (list.length ? `${list.length}개의 장면` : '이 조건에 맞는 장면이 없어요. 다른 연도나 대회를 골라 보세요.')
        + (checking ? ` · 그중 ${checking}개는 경기 내용을 확인하는 중이에요.` : '')
        + (pending ? ` · ${pending}개는 경기 결과는 확인했고 챔피언·픽을 채우는 중이에요.` : '');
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

  const kinds = $('[data-kinds]');
  if (kinds) {
    kinds.addEventListener('click', e => {
      const b = e.target.closest('button[data-kind]');
      if (!b) return;
      curKind = b.dataset.kind;
      $$('button', kinds).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      render();
    });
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
    art.alt = m.video ? `${m.title} 하이라이트 장면`
      : `${m.champKo || m.champion} 일러스트` + (m.repr ? ' (MVP 대표 이미지, 실제 결승 픽 아님)' : '');
    art.src = shotOf(m);
    if (!art.getAttribute('src')) { art.style.display = 'none'; media.classList.add('is-empty'); }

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
    const champName = m.champKo || m.champion;
    $('[data-moment-champ]').textContent = champName
      ? champName + (m.champNote ? ' · ' + m.champNote : '')
      : '확인 중';
    $('[data-moment-picks]').textContent = m.picks || '확인 중';
    const venueEl = $('[data-moment-venue]');
    if (venueEl) venueEl.textContent = m.venue || venueOf(m.year, m.kind) || '확인 중';

    /* 경기 결과는 출처로 확인했지만 세부 기록은 아직인 경우를 따로 알립니다 */
    const detailNote = $('[data-moment-detail-note]');
    if (detailNote) {
      const pending = m.details === 'pending';
      detailNote.hidden = !pending;
      detailNote.textContent = pending
        ? '경기 결과와 장소는 아래 출처로 확인했어요. 챔피언·픽·아이템은 아직 대조하는 중입니다.'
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
      /* 2020년 이전 경기는 최종 아이템이 지금 Data Dragon 에 없는 옛 아이템이라
         아이콘을 띄울 수 없습니다. 틀린 아이콘을 대신 넣지 않고 사정을 적습니다. */
      items.textContent = m.details === 'pending'
        ? '아이템 기록은 아직 정리하는 중이에요.'
        : '그 시절 아이템이 지금은 게임에서 빠져 아이콘을 띄울 수 없어요.';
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

  /* ---------- 자유롭게 떠다니며 도는 유리 ----------
     패널마다 위상이 다른 느린 흔들림으로 각자 떠다니고,
     커서를 올리면 그쪽으로 크게 기울며, 끌면 손을 따라 돌다가 놓으면 튕기듯 제자리로 돌아옵니다.
     모든 움직임은 스프링 하나로 섞어서 어느 쪽으로 넘어가도 끊기지 않습니다.
     '동작 줄이기'를 켠 기기에서는 css 의 :hover 만 남깁니다. */
  if (!reduceMotion) {
    const canHover = matchMedia('(hover: hover)').matches;
    const MAX = 38;                       /* 끌어서 돌릴 수 있는 최대 각도 — 더 돌리면 뒷면이 비쳐 보입니다 */
    const state = new WeakMap();
    const seen = new Set();               /* 화면 안에 있는 패널만 움직입니다 */
    let hoverPane = null, px = 0, py = 0, drag = null, swallowClick = false;

    const io = new IntersectionObserver(entries => {
      entries.forEach(en => en.isIntersecting ? seen.add(en.target) : seen.delete(en.target));
    }, { rootMargin: '80px' });
    const track = () => $$('.pane', grid).forEach(p => {
      if (state.has(p)) return;
      state.set(p, {
        a: Math.random() * 6.28, b: Math.random() * 6.28, c: Math.random() * 6.28,
        sp: .8 + Math.random() * .45,     /* 패널마다 조금씩 다른 속도 */
        rx: 0, ry: 0, rz: 0, ty: 0, s: 1, vx: 0, vy: 0, vz: 0, vt: 0, vs: 0,
      });
      io.observe(p);
    });
    track();
    /* 연도·대회를 바꾸면 render() 가 패널을 새로 만듭니다. */
    new MutationObserver(() => {
      seen.forEach(p => { if (!p.isConnected) seen.delete(p); });
      track();
    }).observe(grid, { childList: true });
    grid.classList.add('is-free');

    if (canHover) {
      grid.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        hoverPane = e.target.closest('.pane');
        if (!hoverPane) return;
        const r = hoverPane.getBoundingClientRect();
        px = (e.clientX - r.left) / r.width - .5;
        py = (e.clientY - r.top) / r.height - .5;
      });
      grid.addEventListener('pointerleave', () => { hoverPane = null; });
    }

    grid.addEventListener('pointerdown', e => {
      const p = e.target.closest('.pane');
      if (!p || e.button !== 0) return;
      const st = state.get(p);
      if (!st) return;
      drag = { p, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY,
               t: performance.now(), rx: st.rx, ry: st.ry, moved: false, wx: 0, wy: 0 };
    });
    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        try { drag.p.setPointerCapture(e.pointerId); } catch (_) {}
        drag.p.classList.add('is-grabbed');
      }
      if (!drag.moved) return;
      const now = performance.now(), dt = Math.max(8, now - drag.t);
      /* 손 빠르기(px/ms)를 기억해 두었다가 놓는 순간 그만큼 더 돌게 합니다. */
      drag.wy = drag.wy * .6 + ((e.clientX - drag.lx) / dt) * .4;
      drag.wx = drag.wx * .6 + (-(e.clientY - drag.ly) / dt) * .4;
      drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
    });
    const endDrag = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const st = state.get(drag.p);
      if (drag.moved && st) {
        st.vy += drag.wy * 320;           /* 도/초 */
        st.vx += drag.wx * 260;
        swallowClick = true;              /* 끌어서 돌린 건 '열기' 클릭이 아닙니다 */
        setTimeout(() => { swallowClick = false; }, 0);
      }
      drag.p.classList.remove('is-grabbed');
      drag = null;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    grid.addEventListener('click', e => {
      if (swallowClick) { e.stopImmediatePropagation(); e.preventDefault(); swallowClick = false; }
    }, true);

    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
      const t = now / 1000;
      seen.forEach(p => {
        const st = state.get(p); if (!st) return;
        const T = t * st.sp;
        /* 1) 혼자 떠다니는 흔들림 */
        let gx = Math.sin(T * .52 + st.a) * 5 + Math.sin(T * .23 + st.c) * 2.5;
        let gy = Math.sin(T * .41 + st.b) * 7.5 + Math.sin(T * .17 + st.a) * 3;
        let gz = Math.sin(T * .29 + st.c) * 1.4;
        let gt = Math.sin(T * .63 + st.b) * 5;
        let gs = 1;
        /* 2) 커서 쪽으로 크게 기울기 */
        if (p === hoverPane) {
          gx = -py * 22; gy = px * 28; gz = px * 2; gt = -10; gs = 1.025;
        } else if (p === document.activeElement && p.matches(':focus-visible')) {
          gx *= .4; gy *= .4; gt = -10; gs = 1.025;
        }
        if (drag && drag.moved && drag.p === p) {
          /* 3) 손으로 잡고 돌리기 — 끄는 거리만큼 바로 따라옵니다 */
          st.ry = clamp(drag.ry + (drag.lx - drag.x) * .32, MAX);
          st.rx = clamp(drag.rx - (drag.ly - drag.y) * .26, MAX * .8);
          st.vx = st.vy = 0;
          gt = -14; gs = 1.04;
        } else {
          /* 스프링: 목표 각도로 당기되 살짝 넘쳤다 돌아옵니다. */
          const k = 70, d = 9;
          st.vx += ((gx - st.rx) * k - st.vx * d) * dt;
          st.vy += ((gy - st.ry) * k - st.vy * d) * dt;
          st.rx = clamp(st.rx + st.vx * dt, MAX);
          st.ry = clamp(st.ry + st.vy * dt, MAX);
        }
        st.vz += ((gz - st.rz) * 40 - st.vz * 8) * dt;  st.rz += st.vz * dt;
        st.vt += ((gt - st.ty) * 90 - st.vt * 14) * dt; st.ty += st.vt * dt;
        st.vs += ((gs - st.s) * 120 - st.vs * 16) * dt; st.s += st.vs * dt;
        p.style.transform =
          `translateY(${st.ty.toFixed(2)}px) scale(${st.s.toFixed(4)}) ` +
          `rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) rotateZ(${st.rz.toFixed(2)}deg)`;
        /* 유리의 반사 한 점이 기운 쪽을 따라 미끄러집니다(css/theme-party.css 의 .pane-glass). */
        p.style.setProperty('--mx', (50 + st.ry * 2.2).toFixed(1) + '%');
        p.style.setProperty('--my', (6 - st.rx * 2.4).toFixed(1) + '%');
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 소환사의 컵 연표 ----------
     한 줄에 한 해. [연도, 우승팀, 결승 결과, 한 줄 메모] 입니다. ---------- */
  /* [연도, 우승팀, 결승 결과, 한 줄 메모, 결승 장소, 결승 MVP, 우승 지역]
     장소·MVP 는 위키백과 월즈 문서로 확인했습니다. 2012·2013 년에는 결승 MVP 를 뽑지 않았어요. */
  const ERAS = [
    [2011, 'Fnatic',            '2 - 1 aAa',              '첫 월즈. 스웨덴 드림핵에서 열렸어요.',        '스웨덴 옌셰핑 · 드림핵',          '슈세이 (대회 MVP)', 'EU'],
    [2012, 'Taipei Assassins',  '3 - 1 아주부 프로스트',   '대만 팀의 유일한 우승입니다.',               '미국 로스앤젤레스 · 갤런 센터',    '',                'LMS'],
    [2013, 'SK텔레콤 T1',        '3 - 0 로얄 클럽',         '데뷔한 해의 페이커가 컵을 들었어요.',         '미국 로스앤젤레스 · 스테이플스 센터', '',              'LCK'],
    [2014, '삼성 화이트',         '3 - 1 스타혼 로얄 클럽',  '서울 상암. 역대 최강으로 자주 꼽히는 팀.',     '서울 · 서울월드컵경기장',          '마타',            'LCK'],
    [2015, 'SK텔레콤 T1',        '3 - 1 KOO 타이거즈',      '한국 두 팀이 베를린에서 만났습니다.',         '독일 베를린 · 메르세데스 벤츠 아레나', '마린',          'LCK'],
    [2016, 'SK텔레콤 T1',        '3 - 2 삼성 갤럭시',       '다섯 판까지 간 2연패.',                     '미국 로스앤젤레스 · 스테이플스 센터', '페이커',         'LCK'],
    [2017, '삼성 갤럭시',         '3 - 0 SKT T1',           '한 해 전 결승 상대를 그대로 되갚았어요.',     '중국 베이징 · 국가체육장',          '룰러',            'LCK'],
    [2018, 'Invictus Gaming',   '3 - 0 프나틱',            '중국 리그의 첫 우승.',                       '인천 · 문학경기장',                '닝',              'LPL'],
    [2019, 'FunPlus Phoenix',   '3 - 0 G2',               '가장 강했던 유럽 팀이 멈춘 자리.',            '프랑스 파리 · 아코르호텔 아레나',   '티안',            'LPL'],
    [2020, '담원 게이밍',         '3 - 1 쑤닝',             '3년 만에 돌아온 한국 우승.',                 '중국 상하이 · 푸둥 축구장',         '캐니언',          'LCK'],
    [2021, 'EDward Gaming',     '3 - 2 담원 기아',         '아이슬란드, 다섯 판 끝의 역전.',              '아이슬란드 레이캬비크 · 라우가르달스횔', '스카웃',      'LPL'],
    [2022, 'DRX',               '3 - 2 T1',               '플레이-인부터 올라와 우승했어요.',            '미국 샌프란시스코 · 체이스 센터',   '킹겐',            'LCK'],
    [2023, 'T1',                '3 - 0 WBG',              '서울에서 든 컵.',                           '서울 · 고척 스카이돔',              '제우스',          'LCK'],
    [2024, 'T1',                '3 - 2 BLG',              '페이커의 다섯 번째 우승.',                   '영국 런던 · O2 아레나',             '페이커',          'LCK'],
    [2025, 'T1',                '3 - 2 KT 롤스터',         '사상 첫 3연패. 통신사 대전.',                '중국 청두 · 둥안호 체육공원',        '구마유시',        'LCK'],
    [2026, 'Bilibili Gaming',   '3 - 1 Gen.G',            'BLG 의 첫 우승. LPL 로는 5년 만.',           '미국 뉴욕 · 바클레이스 센터',       '나이트',          'LPL']
  ];

  /* MSI — [연도, 우승팀, 결승 결과, 결승 도시]. 2020 년은 코로나로 열리지 않았습니다. */
  const MSI_ERAS = [
    [2015, 'EDward Gaming',       '3 - 2 SK텔레콤 T1',       '미국 탤러해시'],
    [2016, 'SK텔레콤 T1',          '3 - 0 CLG',              '중국 상하이'],
    [2017, 'SK텔레콤 T1',          '3 - 1 G2',               '브라질 리우데자네이루'],
    [2018, 'Royal Never Give Up', '3 - 1 킹존 드래곤X',       '프랑스 파리'],
    [2019, 'G2 Esports',          '3 - 0 Team Liquid',      '대만 타이베이'],
    [2020, '— 열리지 않음',         '코로나19로 취소',          ''],
    [2021, 'Royal Never Give Up', '3 - 2 담원 기아',          '아이슬란드 레이캬비크'],
    [2022, 'Royal Never Give Up', '3 - 2 T1',               '한국 부산'],
    [2023, 'JD Gaming',           '3 - 1 BLG',              '영국 런던'],
    [2024, 'Gen.G',               '3 - 1 BLG',              '중국 청두'],
    [2025, 'Gen.G',               '3 - 2 T1',               '캐나다 밴쿠버'],
    [2026, '한화생명e스포츠',        '3 - 2 BLG',              '한국 대전']
  ];

  function venueOf(year, kind) {
    if (kind === 'msi') { const r = MSI_ERAS.find(e => e[0] === year); return r && r[3]; }
    const r = ERAS.find(e => e[0] === year); return r && r[4];
  }

  const eraList = $('[data-era]');
  if (eraList) {
    eraList.innerHTML = ERAS.map(([y, team, score, memo, venue, mvp, region]) =>
      '<li><b>' + y + '</b>' +
      '<div><strong>' + team + '</strong><span>' + score + '</span><em class="era-region">' + region + '</em></div>' +
      '<p>' + memo + '</p>' +
      '<p class="era-meta"><i>장소</i>' + venue + (mvp ? '<i>결승 MVP</i>' + mvp : '<i>결승 MVP</i>없음') + '</p></li>'
    ).join('');
  }

  const msiList = $('[data-msi]');
  if (msiList) {
    msiList.innerHTML = MSI_ERAS.map(([y, team, score, city]) =>
      '<li' + (city ? '' : ' class="is-off"') + '><b>' + y + '</b>' +
      '<div><strong>' + team + '</strong><span>' + score + '</span></div>' +
      (city ? '<p class="era-meta"><i>결승</i>' + city + '</p>' : '<p class="era-meta">대신 지역별 온라인 대회가 열렸어요.</p>') +
      '</li>'
    ).join('');
  }

  /* ---------- 숫자로 보는 명예의전당 ----------
     연표 데이터에서 바로 셉니다. 연표를 고치면 숫자도 따라 바뀝니다. */
  const statBox = $('[data-stats]');
  if (statBox) {
    const count = (arr, f) => arr.reduce((m, r) => { const k = f(r); m[k] = (m[k] || 0) + 1; return m; }, {});
    const regions = count(ERAS, r => r[6]);
    const org = r => /T1/.test(r[1]) ? 'T1' : r[1];
    const teams = count(ERAS, org);
    const topTeam = Object.entries(teams).sort((a, b) => b[1] - a[1])[0];
    const fullFive = ERAS.filter(r => /^3 - 2/.test(r[2])).length;
    const sweeps = ERAS.filter(r => /^3 - 0/.test(r[2])).length;
    const mvps = count(ERAS.filter(r => r[5] && !/대회/.test(r[5])), r => r[5]);
    const msiHeld = MSI_ERAS.filter(r => r[3]);
    const msiTeams = count(msiHeld, r => r[1]);
    const msiTop = Object.entries(msiTeams).sort((a, b) => b[1] - a[1])[0];
    const STATS = [
      [ERAS.length + '번', '월즈 결승', `${ERAS[0][0]}년부터 ${ERAS[ERAS.length - 1][0]}년까지 해마다 한 번씩 열렸어요.`],
      [(regions.LCK || 0) + '번', '한국(LCK) 팀 우승', `중국(LPL) ${regions.LPL || 0}번 · 유럽 ${regions.EU || 0}번 · 대만 ${regions.LMS || 0}번`],
      [topTeam[1] + '번', `${topTeam[0]} 최다 우승`, 'SK텔레콤 T1 시절을 포함한 같은 팀의 기록이에요.'],
      ['6번', '페이커 월즈 우승', '2013 · 2015 · 2016 · 2023 · 2024 · 2025. 선수 중 가장 많아요.'],
      [(mvps['페이커'] || 0) + '번', '페이커 결승 MVP', '결승 MVP 를 두 번 받은 선수는 페이커뿐이에요.'],
      [fullFive + '번', '다섯 판까지 간 결승', `반대로 세 판 만에 끝난 결승은 ${sweeps}번이에요.`],
      [msiHeld.length + '번', 'MSI 결승', '봄 시즌이 끝나고 각 리그 우승 팀이 모이는 대회예요.'],
      [msiTop[1] + '번', `${msiTop[0]} MSI 최다 우승`, '2018 · 2021 · 2022 에 우승했어요.']
    ];
    statBox.innerHTML = STATS.map(([num, label, note]) =>
      '<li><b>' + num + '</b><strong>' + label + '</strong><p>' + note + '</p></li>').join('');
  }

  /* ---------- 시작 ---------- */
  render('all');

  fetch(`${DDRAGON}/api/versions.json`)
    .then(r => r.ok ? r.json() : null)
    .then(v => { if (Array.isArray(v) && v[0]) ddVersion = v[0]; })
    .catch(() => {});
})();
