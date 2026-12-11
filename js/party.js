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
      title: '한화생명의 첫 MSI',
      score: 'HLE 3 - 2 BLG',
      desc: '대전에서 열린 MSI 에서 한화생명이 처음 MSI 우승을 했어요. 2025 퍼스트 스탠드에 이은 두 번째 국제 대회 우승이에요.\n탑 라이너 제우스가 결승 MVP 를 받았고, 다섯 판에서 다섯 챔피언을 잡았습니다.',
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

  /* [id, 연도, 팀, 선수, 챔피언 키, 스킨 번호, 스킨 이름, 게임 속 공식 설명]
     Riot 게임 데이터(CommunityDragon skins.json, ko_kr) 의 설명문에서 연도·선수를 그대로 가져왔습니다.
     그림은 Data Dragon 일러스트(챔피언 키 + 스킨 번호). */
  const SKINS = [
    [59006, 2011, "Fnatic", "Cyanide", "JarvanIV", 6, "Fnatic 자르반 4세", "2011 월드 챔피언십에서 자르반 4세를 플레이한 Cyanide의 우승 기념 스킨"],
    [42007, 2011, "Fnatic", "LaMiaZeaLoT", "Corki", 7, "Fnatic 코르키", "2011 월드 챔피언십에서 코르키를 플레이한 LaMiaZeaLoT의 우승 기념 스킨"],
    [40006, 2011, "Fnatic", "Mellisan", "Janna", 6, "Fnatic 잔나", "2011 월드 챔피언십에서 잔나를 플레이한 Mellisan의 우승 기념 스킨"],
    [79008, 2011, "Fnatic", "Shushei", "Gragas", 8, "Fnatic 그라가스", "2011 월드 챔피언십에서 그라가스를 플레이한 Shushei의 우승 기념 스킨"],
    [30005, 2011, "Fnatic", "xPeke", "Karthus", 5, "Fnatic 카서스", "2011 월드 챔피언십에서 카서스를 플레이한 xPeke의 우승 기념 스킨"],
    [81006, 2012, "Taipei Assassins", "BeBe", "Ezreal", 6, "TPA 이즈리얼", "2012 월드 챔피언십에서 이즈리얼을 플레이한 BeBe의 우승 기념 스킨"],
    [36007, 2012, "Taipei Assassins", "Lilballz", "DrMundo", 7, "TPA 문도", "2012 월드 챔피언십에서 문도를 플레이한 Lilballz의 우승 기념 스킨"],
    [20006, 2012, "Taipei Assassins", "MiSTakE", "Nunu", 6, "TPA 누누와 윌럼프", "2012 월드 챔피언십에서 누누를 플레이한 MiSTakE의 우승 기념 스킨"],
    [98006, 2012, "Taipei Assassins", "Stanley", "Shen", 6, "TPA 쉔", "2012 월드 챔피언십에서 쉔을 플레이한 Stanley의 우승 기념 스킨"],
    [61004, 2012, "Taipei Assassins", "Toyz", "Orianna", 4, "TPA 오리아나", "2012 월드 챔피언십에서 오리아나를 플레이한 Toyz의 우승 기념 스킨"],
    [64006, 2013, "SK텔레콤 T1", "Bengi", "LeeSin", 6, "SKT T1 리 신", "2013 월드 챔피언십에서 리신을 플레이한 Bengi의 우승 기념 스킨"],
    [238002, 2013, "SK텔레콤 T1", "Faker", "Zed", 2, "SKT T1 제드", "2013 월드 챔피언십에서 제드를 플레이한 Faker의 우승 기념 스킨"],
    [24008, 2013, "SK텔레콤 T1", "Impact", "Jax", 8, "SKT T1 잭스", "2013 월드 챔피언십에서 잭스를 플레이한 Impact의 우승 기념 스킨"],
    [67005, 2013, "SK텔레콤 T1", "Piglet", "Vayne", 5, "SKT T1 베인", "2013 월드 챔피언십에서 베인을 플레이한 Piglet의 우승 기념 스킨"],
    [143003, 2013, "SK텔레콤 T1", "PoohManDu", "Zyra", 3, "SKT T1 자이라", "2013 월드 챔피언십에서 자이라를 플레이한 PoohManDu의 우승 기념 스킨"],
    [107003, 2014, "삼성 화이트", "DanDy", "Rengar", 3, "삼성 화이트 렝가", "2014 월드 챔피언십에서 렝가를 플레이한 DanDy의 우승 기념 스킨"],
    [27007, 2014, "삼성 화이트", "Looper", "Singed", 7, "삼성 화이트 신지드", "2014 월드 챔피언십에서 신지드를 플레이한 Looper의 우승 기념 스킨"],
    [412004, 2014, "삼성 화이트", "Mata", "Thresh", 4, "삼성 화이트 쓰레쉬", "2014 월드 챔피언십에서 쓰레쉬를 플레이한 Mata의 우승 기념 스킨"],
    [91004, 2014, "삼성 화이트", "PawN", "Talon", 4, "삼성 화이트 탈론", "2014 월드 챔피언십에서 탈론을 플레이한 PawN의 우승 기념 스킨"],
    [29007, 2014, "삼성 화이트", "imp", "Twitch", 7, "삼성 화이트 트위치", "2014 월드 챔피언십에서 트위치를 플레이한 imp의 우승 기념 스킨"],
    [429003, 2015, "SK텔레콤 T1", "Bang", "Kalista", 3, "SKT T1 칼리스타", "2015 월드 챔피언십에서 칼리스타를 플레이한 Bang의 우승 기념 스킨"],
    [60004, 2015, "SK텔레콤 T1", "Bengi", "Elise", 4, "SKT T1 엘리스", "2015 월드 챔피언십에서 엘리스를 플레이한 Bengi의 우승 기념 스킨. SKT 소속으로 2013 월드 챔피언십에서 우승한 데 이어 두 번째로 제작된 Bengi의  월드 챔피언십 우승 기념 스킨입니다."],
    [268003, 2015, "SK텔레콤 T1", "Easyhoon", "Azir", 3, "SKT T1 아지르", "2015 월드 챔피언십에서 아지르를 플레이한 Easyhoon의 우승 기념 스킨"],
    [13010, 2015, "SK텔레콤 T1", "Faker", "Ryze", 10, "SKT T1 라이즈", "2015 월드 챔피언십에서 라이즈를 플레이한 Faker의 우승 기념 스킨. SKT 소속으로 2013 월드 챔피언십에서 우승한 데 이어 두 번째로 제작된 Faker의 월드 챔피언십 우승 기념 스킨입니다."],
    [58008, 2015, "SK텔레콤 T1", "MaRin", "Renekton", 8, "SKT T1 레넥톤", "2015 월드 챔피언십에서 레넥톤을 플레이한 MaRin의 우승 기념 스킨"],
    [12009, 2015, "SK텔레콤 T1", "Wolf", "Alistar", 9, "SKT T1 알리스타", "2015 월드 챔피언십에서 알리스타를 플레이한 Wolf의 우승 기념 스킨"],
    [202003, 2016, "SK텔레콤 T1", "Bang", "Jhin", 3, "SKT T1 진", "2016 월드 챔피언십에서 진을 플레이한 Bang의 우승 기념 스킨. SKT 소속으로 2015 월드 챔피언십에서 우승한 데 이어 두 번째로 제작된 Bang의 월드 챔피언십 우승 기념 스킨입니다."],
    [2015, 2016, "SK텔레콤 T1", "Bengi", "Olaf", 15, "SKT T1 올라프", "2016 월드 챔피언십에서 올라프를 플레이한 Bengi의 우승 기념 스킨. SKT 소속으로 2013, 2015 월드 챔피언십에서 우승한 데 이어 세 번째로 제작된 Bengi의 월드 챔피언십 우승 기념 스킨입니다."],
    [154006, 2016, "SK텔레콤 T1", "Blank", "Zac", 6, "SKT T1 자크", "2016 월드 챔피언십에서 자크를 플레이한 Blank의 우승 기념 스킨"],
    [245011, 2016, "SK텔레콤 T1", "Duke", "Ekko", 11, "SKT T1 에코", "2016 월드 챔피언십에서 에코를 플레이한 Duke의 우승 기념 스킨"],
    [134005, 2016, "SK텔레콤 T1", "Faker", "Syndra", 5, "SKT T1 신드라", "2016 월드 챔피언십에서 신드라를 플레이한 Faker의 우승 기념 스킨. SKT 소속으로 2013, 2015 월드 챔피언십에서 우승한 데 이어 세 번째로 제작된 Faker의 월드 챔피언십 우승 기념 스킨입니다."],
    [267008, 2016, "SK텔레콤 T1", "Wolf", "Nami", 8, "SKT T1 나미", "2016 월드 챔피언십에서 나미를 플레이한 Wolf의 우승 기념 스킨. SKT 소속으로 2015 월드 챔피언십에서 우승한 데 이어 두 번째로 제작된 Wolf의 월드 챔피언십 우승 기념 스킨입니다."],
    [59008, 2017, "삼성 갤럭시", "Ambition", "JarvanIV", 8, "삼성 갤럭시 자르반 4세", "2017 월드 챔피언십에서 자르반 4세를 플레이한 Ambition의 우승 기념 스킨"],
    [497003, 2017, "삼성 갤럭시", "CoreJJ", "Rakan", 3, "삼성 갤럭시 라칸", "2017 월드 챔피언십에서 라칸을 플레이한 CoreJJ의 우승 기념 스킨"],
    [163002, 2017, "삼성 갤럭시", "Crown", "Taliyah", 2, "삼성 갤럭시 탈리야", "2017 월드 챔피언십에서 탈리야를 플레이한 Crown의 우승 기념 스킨"],
    [150014, 2017, "삼성 갤럭시", "CuVee", "Gnar", 14, "삼성 갤럭시 나르", "2017 월드 챔피언십에서 나르를 플레이한 CuVee의 우승 기념 스킨"],
    [81019, 2017, "삼성 갤럭시", "Haru", "Ezreal", 19, "삼성 갤럭시 이즈리얼", "2017 월드 챔피언십에서 이즈리얼을 플레이한 Haru의 우승 기념 스킨"],
    [498003, 2017, "삼성 갤럭시", "Ruler", "Xayah", 3, "삼성 갤럭시 자야", "2017 월드 챔피언십에서 자야를 플레이한 Ruler의 우승 기념 스킨"],
    [497004, 2018, "Invictus Gaming", "Baolan", "Rakan", 4, "iG 라칸", "2018 월드 챔피언십에서 라칸을 플레이한 Baolan의 우승 기념 스킨"],
    [39015, 2018, "Invictus Gaming", "Duke", "Irelia", 15, "iG 이렐리아", "2018 월드 챔피언십에서 이렐리아를 플레이한 Duke의 우승 기념 스킨. SKT 소속으로 2016 월드 챔피언십에서 우승한 데 이어 두 번째로 제작된 Duke의 월드 챔피언십 우승 기념 스킨입니다."],
    [145016, 2018, "Invictus Gaming", "JackeyLove", "Kaisa", 16, "iG 카이사", "2018 월드 챔피언십에서 카이사를 플레이한 JackeyLove의 우승 기념 스킨"],
    [164010, 2018, "Invictus Gaming", "Ning", "Camille", 10, "iG 카밀", "2018 월드 챔피언십에서 카밀을 플레이한 Ning의 우승 기념 스킨"],
    [7019, 2018, "Invictus Gaming", "Rookie", "Leblanc", 19, "iG 르블랑", "2018 월드 챔피언십에서 르블랑을 플레이한 Rookie의 우승 기념 스킨"],
    [114031, 2018, "Invictus Gaming", "TheShy", "Fiora", 31, "iG 피오라", "2018 월드 챔피언십에서 피오라를 플레이한 TheShy의 우승 기념 스킨"],
    [412015, 2019, "FunPlus Phoenix", "Crisp", "Thresh", 15, "FPX 쓰레쉬", "2019 월드 챔피언십에서 쓰레쉬를 플레이한 Crisp의 우승 기념 스킨"],
    [54025, 2019, "FunPlus Phoenix", "Doinb", "Malphite", 25, "FPX 말파이트", "2019 월드 챔피언십에서 말파이트를 플레이한 Doinb의 우승 기념 스킨"],
    [41021, 2019, "FunPlus Phoenix", "GimGoon", "Gangplank", 21, "FPX 갱플랭크", "2019 월드 챔피언십에서 갱플랭크를 플레이한 GimGoon의 우승 기념 스킨"],
    [67015, 2019, "FunPlus Phoenix", "LWX", "Vayne", 15, "FPX 베인", "2019 월드 챔피언십에서 Lil'Black, Lil'Orange, Firmiana, Lil'White의 도움으로 베인을 플레이한 LWX의 우승 기념 스킨"],
    [64029, 2019, "FunPlus Phoenix", "Tian", "LeeSin", 29, "FPX 리 신", "2019 월드 챔피언십에서 리 신을 플레이한 Tian의 우승 기념 스킨"],
    [89022, 2020, "담원 게이밍", "BeryL", "Leona", 22, "DWG 레오나", "2020 월드 챔피언십에서 레오나를 플레이한 BeryL의 우승 기념 스킨"],
    [76027, 2020, "담원 게이밍", "Canyon", "Nidalee", 27, "DWG 니달리", "2020 월드 챔피언십에서 니달리를 플레이한 Canyon의 우승 기념 스킨"],
    [202023, 2020, "담원 게이밍", "Ghost", "Jhin", 23, "DWG 진", "2020 월드 챔피언십에서 진을 플레이한 Ghost의 우승 기념 스킨"],
    [85023, 2020, "담원 게이밍", "Nuguri", "Kennen", 23, "DWG 케넨", "2020 월드 챔피언십에서 케넨을 플레이한 Nuguri의 우승 기념 스킨"],
    [4023, 2020, "담원 게이밍", "ShowMaker", "TwistedFate", 23, "DWG 트위스티드 페이트", "2020 월드 챔피언십에서 트위스티드 페이트를 플레이한 ShowMaker의 우승 기념 스킨"],
    [104042, 2021, "EDward Gaming", "Flandre", "Graves", 42, "EDG 그레이브즈", "2021 월드 챔피언십에서 그레이브즈를 플레이한 Flandre의 우승 기념 스킨"],
    [234019, 2021, "EDward Gaming", "Jiejie", "Viego", 19, "EDG 비에고", "2021 월드 챔피언십에서 비에고를 플레이한 Jiejie의 우승 기념 스킨"],
    [350037, 2021, "EDward Gaming", "Meiko", "Yuumi", 37, "EDG 유미", "2021 월드 챔피언십에서 유미를 플레이한 Meiko의 우승 기념 스킨"],
    [142020, 2021, "EDward Gaming", "Scout", "Zoe", 20, "EDG 조이", "2021 월드 챔피언십에서 조이를 플레이한 Scout의 우승 기념 스킨"],
    [523018, 2021, "EDward Gaming", "Viper", "Aphelios", 18, "EDG 아펠리오스", "2021 월드 챔피언십에서 아펠리오스를 플레이한 Viper의 우승 기념 스킨"],
    [22063, 2022, "DRX", "BeryL", "Ashe", 63, "DRX 애쉬", "2022 월드 챔피언십에서 애쉬를 플레이한 BeryL의 우승 기념 스킨"],
    [51048, 2022, "DRX", "Deft", "Caitlyn", 48, "DRX 케이틀린", "2022 월드 챔피언십에서 케이틀린을 플레이한 Deft의 우승 기념 스킨"],
    [57033, 2022, "DRX", "Juhan", "Maokai", 33, "DRX 마오카이", "2022 월드 챔피언십에서 마오카이를 플레이한 Juhan의 우승 기념 스킨"],
    [266030, 2022, "DRX", "Kingen", "Aatrox", 30, "DRX 아트록스", "2022 월드 챔피언십에서 아트록스를 플레이한 Kingen의 우승 기념 스킨"],
    [203023, 2022, "DRX", "Pyosik", "Kindred", 23, "DRX 킨드레드", "2022 월드 챔피언십에서 킨드레드를 플레이한 Pyosik의 우승 기념 스킨"],
    [84068, 2022, "DRX", "Zeka", "Akali", 68, "DRX 아칼리", "2022 월드 챔피언십에서 아칼리를 플레이한 Zeka의 우승 기념 스킨"],
    [61038, 2023, "T1", "Faker", "Orianna", 38, "T1 오리아나", "2023 월드 챔피언십에서 오리아나를 플레이한 Faker의 우승 기념 스킨"],
    [222062, 2023, "T1", "Gumayusi", "Jinx", 62, "T1 징크스", "2023 월드 챔피언십에서 징크스를 플레이한 Gumayusi의 우승 기념 스킨"],
    [432035, 2023, "T1", "Keria", "Bard", 35, "T1 바드", "2023 월드 챔피언십에서 바드를 플레이한 Keria의 우승 기념 스킨"],
    [64068, 2023, "T1", "Oner", "LeeSin", 68, "T1 리 신", "2023 월드 챔피언십에서 리 신을 플레이한 Oner의 우승 기념 스킨"],
    [126034, 2023, "T1", "Zeus", "Jayce", 34, "T1 제이스", "2023 월드 챔피언십에서 제이스를 플레이한 Zeus의 우승 기념 스킨"],
    [777074, 2024, "T1", "Faker", "Yone", 74, "T1 요네", "2024 월드 챔피언십에서 요네를 플레이한 Faker 선수의 우승 기념 스킨"],
    [110069, 2024, "T1", "Gumayusi", "Varus", 69, "T1 바루스", "2024 월드 챔피언십에서 바루스를 플레이한 Gumayusi 선수의 우승 기념 스킨"],
    [555075, 2024, "T1", "Keria", "Pyke", 75, "T1 파이크", "2024 월드 챔피언십에서 파이크를 플레이한 Keria 선수의 우승 기념 스킨"],
    [254049, 2024, "T1", "Oner", "Vi", 49, "T1 바이", "2024 월드 챔피언십에서 바이를 플레이한 Oner 선수의 우승 기념 스킨"],
    [150041, 2024, "T1", "Zeus", "Gnar", 41, "T1 나르", "2024 월드 챔피언십에서 나르를 플레이한 Zeus 선수의 우승 기념 스킨"],
    [799008, 2025, "T1", "Doran", "Ambessa", 8, "T1 암베사", "2025 월드 챔피언십에서 암베사를 플레이한 Doran 선수의 우승 기념 스킨"],
    [3047, 2025, "T1", "Faker", "Galio", 47, "T1 갈리오", "2025 월드 챔피언십에서 갈리오를 플레이한 Faker 선수의 우승 기념 스킨"],
    [804010, 2025, "T1", "Gumayusi", "Yunara", 10, "T1 유나라", "2025 월드 챔피언십에서 유나라를 플레이한 Gumayusi 선수의 우승 기념 스킨"],
    [147068, 2025, "T1", "Keria", "Seraphine", 68, "T1 세라핀", "2025 월드 챔피언십에서 세라핀을 플레이한 Keria의 우승 기념 스킨"],
    [5053, 2025, "T1", "Oner", "XinZhao", 53, "T1 신 짜오", "2025 월드 챔피언십에서 신 짜오를 플레이한 Oner 선수의 우승 기념 스킨"]
  ];
  /* 해마다 나오는 "월드 챔피언십 기념" 스킨 — 우승팀과 상관없이 그해 대회를 기념합니다. [id, 연도, 키, 번호, 이름, 설명] */
  const EVENT_SKINS = [
    [92004, 2012, "Riven", 4, "2012 월드 챔피언십 리븐", "북미에서 열린 2012 월드 챔피언십을 기념하는 스킨"],
    [412002, 2013, "Thresh", 2, "2013 월드 챔피언십 쓰레쉬", "북미에서 열린 2013 월드 챔피언십을 기념하는 스킨"],
    [102005, 2014, "Shyvana", 5, "2014 월드 챔피언십 쉬바나", "한국에서 열린 2014 월드 챔피언십을 기념하는 스킨"],
    [429002, 2015, "Kalista", 2, "2015 월드 챔피언십 칼리스타", "유럽에서 열린 2015 월드 챔피언십을 기념하는 스킨"],
    [238010, 2016, "Zed", 10, "2016 월드 챔피언십 제드", "북미에서 열린 2016 월드 챔피언십을 기념하는 스킨"],
    [22009, 2017, "Ashe", 9, "2017 월드 챔피언십 애쉬", "중국에서 열린 2017 월드 챔피언십을 기념하는 스킨"],
    [121011, 2018, "Khazix", 11, "2018 월드 챔피언십 카직스", "한국에서 열린 2018 월드 챔피언십을 기념하는 스킨"],
    [13011, 2019, "Ryze", 11, "2019 월드 챔피언십 라이즈", "유럽에서 열린 2019 월드 챔피언십을 기념하는 스킨"],
    [7029, 2020, "Leblanc", 29, "2020 월드 챔피언십 르블랑", "상하이에서 열리는 2020 월드 챔피언십을 기념하는 스킨"],
    [59030, 2021, "JarvanIV", 30, "2021 월드 챔피언십 자르반 4세", "레이캬비크에서 열린 2021 월드 챔피언십을 기념하는 스킨"],
    [268014, 2022, "Azir", 14, "2022 월드 챔피언십 아지르", "북미에서 열리는 2022 월드 챔피언십을 기념하는 스킨"],
    [58042, 2023, "Renekton", 42, "2023 월드 챔피언십 레넥톤", "한국에서 열린 2023 월드 챔피언십을 기념하는 스킨"],
    [234037, 2024, "Viego", 37, "2024 월드 챔피언십 비에고", "런던에서 열린 2024 월드 챔피언십을 기념하는 스킨"]
  ];

  /* 우승 스킨 일러스트를 카드 그림으로 씁니다. 결승 픽이 아니므로 배지와 상세창에 그 사실을 적습니다. */
  function skinById(id) {
    const s = SKINS.find(r => r[0] === id);
    if (s) return { year: s[1], team: s[2], player: s[3], key: s[4], num: s[5], name: s[6], desc: s[7] };
    const e = EVENT_SKINS.find(r => r[0] === id);
    return e ? { year: e[1], key: e[2], num: e[3], name: e[4], desc: e[5], event: true } : null;
  }
  function withSkin(m, id, why, note) {
    const s = m && skinById(id);
    if (!s) return m;
    return Object.assign(m, {
      repr: true, champion: s.key, skinNum: s.num, champKo: s.name,
      /* 2023 년부터 T1 우승 스킨은 다섯 명이 한 장에 담긴 단체 일러스트라 카드마다 같은 그림이 됩니다.
         세로 카드에는 챔피언 한 명만 그린 로딩 화면 일러스트를 씁니다. 넓은 상세창은 원래 일러스트 그대로. */
      cardArt: `${DDRAGON}/cdn/img/champion/loading/${s.key}_${s.num}.jpg`,
      champNote: why + ' · ' + (note || '이 결승 픽이 아니에요'),
      reprLabel: s.event ? `${s.year} 월즈 기념 스킨` : `우승 스킨 · ${s.player}`
    });
  }

  /* ---------- 우리나라 리그, LCK 결승 ----------
     [id 꼬리, 연도, 대회 이름, 우승, 점수, 준우승, 파이널 MVP(짧게), MVP 설명, 제목, 설명, 장소]
     우승·준우승·점수: 위키백과 LCK 문서(한국어판 역대 결과 표, 영어판 By season 표)를 맞대어 확인했습니다.
     파이널 MVP: 한국어 위키백과 '파이널 MVP' 표. 2019 서머까지는 포스트시즌 MVP 로 시상했고, 2012~2014 년은 기록이 없습니다.
     2025·2026: 영어 위키백과 2025·2026 LCK 시즌 문서(결승 점수·MVP·장소).
     2014 년까지는 OGN '챔피언스' 라는 이름이었고, 2015 년부터 LCK 입니다. */
  const LCK = [
    ['2012s', 2012, '2012 챔피언스 스프링 결승', 'MiG 블레이즈', '3 - 0', 'MiG 프로스트', '', '',
      '한국 첫 롤 리그의 첫 챔피언', 'OnGameNet 이 처음 연 한국 롤 리그 "더 챔피언스" 의 결승이에요.\n같은 MiG 형제 팀끼리 맞붙어 블레이즈가 이겼어요.', ''],
    ['2012su', 2012, '2012 챔피언스 서머 결승', '아주부 프로스트', '3 - 2', 'CLG.EU', '', '',
      '유럽 팀과 다섯 판 승부', '유럽 팀 CLG.EU 가 결승까지 올라왔어요.\n다섯 판 끝에 아주부 프로스트가 이겼습니다.', ''],
    ['2013w', 2013, '2012–13 챔피언스 윈터 결승', '나진 소드', '3 - 0', '아주부 프로스트', '', '',
      '나진 소드, 프로스트를 세 판에', '2012–13 겨울 시즌 결승이에요.\n지난 월즈에 함께 나갔던 두 한국 팀이 다시 만났어요.', ''],
    ['2013s', 2013, '2013 챔피언스 스프링 결승', 'MVP 오존', '3 - 0', 'CJ 엔투스 블레이즈', '', '',
      'MVP 오존의 첫 우승', 'MVP 오존이 CJ 엔투스 블레이즈를 세 판 만에 꺾었어요.\n이 팀은 뒤에 삼성 갤럭시를 거쳐 지금의 Gen.G 가 됩니다.', ''],
    ['2013su', 2013, '2013 챔피언스 서머 결승', 'SK텔레콤 T1', '3 - 2', 'KT 롤스터 불리츠', '', '',
      'SKT 의 첫 우승', 'KT 불리츠와 다섯 판까지 간 끝에 SKT 가 처음 정상에 올랐어요.\n그해 가을 월즈까지 우승했습니다.', ''],
    ['2014w', 2014, '2013–14 챔피언스 윈터 결승', 'SK텔레콤 T1 K', '3 - 0', '삼성 갤럭시 오존', '', '',
      '한 번도 지지 않은 우승', '대회 내내 한 번도 지지 않고 우승했어요.\n처음으로 리그를 두 번 연속 우승한 팀이 됐습니다.', ''],
    ['2014s', 2014, '2014 챔피언스 스프링 결승', '삼성 갤럭시 블루', '3 - 1', '나진 화이트 실드', '', '',
      '삼성 블루의 우승', '삼성 갤럭시 블루가 나진 화이트 실드를 꺾었어요.\n오존과 블루, 삼성의 두 팀이 번갈아 결승에 올랐던 해예요.', ''],
    ['2014su', 2014, '2014 챔피언스 서머 결승', 'KT 롤스터 애로우즈', '3 - 2', '삼성 갤럭시 블루', '', '',
      '챔피언스의 마지막 결승', 'OGN 챔피언스라는 이름으로 열린 마지막 결승이에요.\n다음 해부터 리그 이름이 LCK 로 바뀌었어요.', ''],
    ['2015s', 2015, '2015 LCK 스프링 결승', 'SK텔레콤 T1', '3 - 0', 'GE 타이거즈', '이지훈', '이지훈 · SKT 미드 · 포스트시즌 MVP',
      'LCK 라는 이름의 첫 결승', '두 팀으로 나뉘어 있던 SKT 가 하나로 합쳐 맞은 첫 시즌이에요.\n결승에서는 이지훈이 미드로 나섰어요.', ''],
    ['2015su', 2015, '2015 LCK 서머 결승', 'SK텔레콤 T1', '3 - 0', 'KT 롤스터', '페이커', '페이커 (이상혁) · SKT 미드 · 포스트시즌 MVP',
      '한 해 두 번 우승', 'SKT 가 스프링에 이어 서머까지 가져갔어요.\n그해 가을 월즈도 우승했습니다.', ''],
    ['2016s', 2016, '2016 LCK 스프링 결승', 'SK텔레콤 T1', '3 - 1', '락스 타이거즈', '듀크', '듀크 (이호성) · SKT 탑 · 포스트시즌 MVP',
      'SKT 리그 세 번 연속', '2015 스프링부터 세 시즌 연속 우승이에요.\n결승 상대는 락스 타이거즈였어요.', ''],
    ['2016su', 2016, '2016 LCK 서머 결승', '락스 타이거즈', '3 - 2', 'KT 롤스터', '쿠로', '쿠로 (이서행) · 락스 미드 · 포스트시즌 MVP',
      '락스 타이거즈의 첫 우승', '다섯 판 끝에 락스 타이거즈가 처음 우승했어요.\n이 팀은 뒤에 한화생명e스포츠로 이어집니다.', ''],
    ['2017s', 2017, '2017 LCK 스프링 결승', 'SK텔레콤 T1', '3 - 0', 'KT 롤스터', '피넛', '피넛 (한왕호) · SKT 정글 · 포스트시즌 MVP',
      'SKT 의 여섯 번째 우승', 'SKT 가 KT 를 세 판 만에 꺾고 여섯 번째 리그 우승을 했어요.', ''],
    ['2017su', 2017, '2017 LCK 서머 결승', '롱주 게이밍', '3 - 1', 'SK텔레콤 T1', '칸', '칸 (김동하) · 롱주 탑 · 포스트시즌 MVP',
      '롱주의 첫 우승', '스프링 우승팀 SKT 를 꺾고 롱주 게이밍이 처음 우승했어요.', ''],
    ['2018s', 2018, '2018 LCK 스프링 결승', '킹존 드래곤X', '3 - 1', '아프리카 프릭스', '프레이', '프레이 (김종인) · 킹존 바텀 · 포스트시즌 MVP',
      '이름을 바꾸고 2연속', '롱주 게이밍이 킹존 드래곤X 로 이름을 바꾼 뒤 다시 우승했어요.', ''],
    ['2018su', 2018, '2018 LCK 서머 결승', 'KT 롤스터', '3 - 2', '그리핀', '스코어', '스코어 (고동빈) · KT 정글 · 포스트시즌 MVP',
      'KT, 다섯 판 끝의 우승', 'KT 가 그리핀을 다섯 판 끝에 꺾었어요.', ''],
    ['2019s', 2019, '2019 LCK 스프링 결승', 'SK텔레콤 T1', '3 - 0', '그리핀', '테디', '테디 (박진성) · SKT 바텀 · 포스트시즌 MVP',
      'SKT 의 일곱 번째 우승', 'SKT 가 그리핀을 세 판 만에 꺾었어요.', ''],
    ['2019su', 2019, '2019 LCK 서머 결승', 'SK텔레콤 T1', '3 - 1', '그리핀', '클리드', '클리드 (김태민) · SKT 정글 · 포스트시즌 MVP',
      '여덟 번째, 한 해 두 번', '스프링에 이어 다시 그리핀을 꺾었어요.\nSKT 의 여덟 번째 리그 우승입니다.', ''],
    ['2020s', 2020, '2020 LCK 스프링 결승', 'T1', '3 - 0', 'Gen.G', '커즈', '커즈 (문우찬) · T1 정글 · 파이널 MVP',
      'T1 이라는 이름으로 첫 우승', 'SK텔레콤 T1 에서 T1 으로 이름을 바꾸고 처음 든 컵이에요.\n세 시즌 연속, 아홉 번째 우승입니다.', ''],
    ['2020su', 2020, '2020 LCK 서머 결승', '담원 게이밍', '3 - 0', 'DRX', '너구리', '너구리 (장하권) · 담원 탑 · 파이널 MVP',
      '담원의 첫 우승', '담원 게이밍이 DRX 를 세 판 만에 꺾고 처음 우승했어요.\n그해 가을 월즈까지 우승했습니다.', ''],
    ['2021s', 2021, '2021 LCK 스프링 결승', 'DWG KIA', '3 - 0', 'Gen.G', '칸', '칸 (김동하) · DWG KIA 탑 · 파이널 MVP',
      '담원 기아, 2연속', '칸은 2017 서머에 이어 두 번째로 결승 MVP 를 받았어요.', ''],
    ['2021su', 2021, '2021 LCK 서머 결승', 'DWG KIA', '3 - 1', 'T1', '쇼메이커', '쇼메이커 (허수) · DWG KIA 미드 · 파이널 MVP',
      '세 시즌 연속 우승', '2020 서머부터 세 시즌을 내리 우승했어요.', ''],
    ['2022s', 2022, '2022 LCK 스프링 결승', 'T1', '3 - 1', 'Gen.G', '오너', '오너 (문현준) · T1 정글 · 파이널 MVP',
      'T1 의 열 번째 우승', 'T1 이 Gen.G 를 꺾고 열 번째 리그 우승을 했어요.', ''],
    ['2022su', 2022, '2022 LCK 서머 결승', 'Gen.G', '3 - 0', 'T1', '피넛', '피넛 (한왕호) · Gen.G 정글 · 파이널 MVP',
      'Gen.G 연속 우승의 시작', '여기서부터 Gen.G 가 네 시즌을 내리 우승해요.\n피넛은 2017 스프링에 이어 두 번째 결승 MVP 예요.', ''],
    ['2023s', 2023, '2023 LCK 스프링 결승', 'Gen.G', '3 - 1', 'T1', '페이즈', '페이즈 (김수환) · Gen.G 원거리 딜러 · 파이널 MVP',
      'Gen.G 2연속', 'Gen.G 와 T1 이 다시 결승에서 만났어요.', ''],
    ['2023su', 2023, '2023 LCK 서머 결승', 'Gen.G', '3 - 0', 'T1', '쵸비', '쵸비 (정지훈) · Gen.G 미드 · 파이널 MVP',
      'Gen.G 3연속', '세 번 연속 같은 두 팀의 결승이었어요.', ''],
    ['2024s', 2024, '2024 LCK 스프링 결승', 'Gen.G', '3 - 2', 'T1', '기인', '기인 (김기인) · Gen.G 탑 · 파이널 MVP',
      'Gen.G 4연속, 다섯 판 끝에', '네 번 연속 Gen.G 와 T1 의 결승이에요.\n다섯 판까지 가서 Gen.G 가 네 시즌 연속 우승했어요.', ''],
    ['2024su', 2024, '2024 LCK 서머 결승', '한화생명e스포츠', '3 - 2', 'Gen.G', '제카', '제카 (김건우) · 한화생명 미드 · 파이널 MVP',
      '연속 우승을 끊은 한화생명', '한화생명이 Gen.G 의 네 시즌 연속 우승을 끊었어요.\n지금 이름으로는 첫 우승, 락스 타이거즈 시절까지 치면 두 번째예요.', ''],
    ['2025cup', 2025, '2025 LCK컵 결승', '한화생명e스포츠', '3 - 2', 'Gen.G', '제우스', '제우스 (최우제) · 한화생명 탑 · LCK컵 MVP',
      '첫 LCK컵', '2025 년부터 스프링·서머가 한 시즌으로 합쳐지고, 시즌 앞에 LCK컵이 새로 생겼어요.\n한 번 쓴 챔피언을 같은 시리즈에서 다시 못 쓰는 "피어리스 드래프트" 가 처음 쓰였어요.', ''],
    ['2025', 2025, '2025 LCK 결승', 'Gen.G', '3 - 1', '한화생명e스포츠', '룰러', '룰러 (박재혁) · Gen.G 원거리 딜러 · 파이널 MVP',
      '첫 단일 시즌 챔피언', '한 시즌으로 합쳐진 뒤 처음 열린 LCK 결승이에요.\nLCK컵 결승에서 진 Gen.G 가 한화생명에 되갚았어요.', '한국 인천 · 인스파이어 아레나'],
    ['2026cup', 2026, '2026 LCK컵 결승', 'Gen.G', '3 - 0', 'BNK 피어엑스', '캐니언', '캐니언 (김건부) · Gen.G 정글 · LCK컵 MVP',
      '처음 해외에서 열린 LCK 결승', 'LCK 경기가 한국 밖에서 열린 건 이번이 처음이에요.\nBNK 피어엑스는 이 결승으로 처음 국제 대회에 나가게 됐어요.', '홍콩 · 카이탁 아레나'],
    ['2026', 2026, '2026 LCK 결승', 'Gen.G', '3 - 1', '한화생명e스포츠', '쵸비', '쵸비 (정지훈) · Gen.G 미드 · 파이널 MVP',
      'Gen.G, 컵과 시즌 모두', 'Gen.G 가 LCK컵에 이어 시즌 결승까지 우승했어요.\n2년 연속 같은 두 팀의 결승이었어요.', '한국 서울 · KSPO 돔']
  ];

  /* LCK 카드 그림. 고르는 순서: ① 그 결승 MVP 본인의 월즈 우승 스킨 ② 같은 뿌리 팀의 우승 스킨
     (MVP 오존·삼성 → 지금의 Gen.G, 롱주·킹존 → 지금의 DRX, 담원 → 지금의 DK. 한국어 위키백과 LCK 표의 팀 링크로 확인)
     ③ 둘 다 없으면 그해 '월드 챔피언십 기념' 스킨. */
  const LCK_SKIN = {
    '2012s':   [92004,  '2012 월드 챔피언십 기념 스킨'],
    '2012su':  [81006,  '그해 월즈 결승에서 아주부 프로스트를 꺾은 TPA 의 우승 스킨'],
    '2013w':   [412002, '2013 월드 챔피언십 기념 스킨'],
    '2013s':   [497003, '같은 뿌리 팀(뒤의 삼성 갤럭시, 지금의 Gen.G)의 2017 월즈 우승 스킨'],
    '2013su':  [238002, '그해 가을 SKT 가 든 월즈 우승 스킨 · 페이커'],
    '2014w':   [64006,  '이 팀이 2013 월즈에서 든 우승 스킨 · 벵기'],
    '2014s':   [107003, '같은 삼성 형제 팀 화이트의 2014 월즈 우승 스킨'],
    '2014su':  [102005, '2014 월드 챔피언십 기념 스킨'],
    '2015s':   [268003, 'MVP 이지훈의 2015 월즈 우승 스킨'],
    '2015su':  [13010,  'MVP 페이커의 2015 월즈 우승 스킨'],
    '2016s':   [245011, 'MVP 듀크의 2016 월즈 우승 스킨'],
    '2016su':  [238010, '2016 월드 챔피언십 기념 스킨'],
    '2017s':   [154006, 'SKT 의 2016 월즈 우승 스킨 · 블랭크'],
    '2017su':  [266030, '같은 뿌리 팀(지금의 DRX)의 2022 월즈 우승 스킨 · 탑 킹겐'],
    '2018s':   [51048,  '같은 뿌리 팀(지금의 DRX)의 2022 월즈 우승 스킨 · 데프트'],
    '2018su':  [121011, '2018 월드 챔피언십 기념 스킨'],
    '2019s':   [202003, 'SKT 의 2016 월즈 우승 스킨 · 원거리 딜러 뱅'],
    '2019su':  [2015,   'SKT 의 2016 월즈 우승 스킨 · 정글 벵기'],
    '2020s':   [60004,  'SKT 의 2015 월즈 우승 스킨 · 정글 벵기'],
    '2020su':  [85023,  'MVP 너구리의 그해 월즈 우승 스킨'],
    '2021s':   [89022,  '담원의 2020 월즈 우승 스킨 · 서포터 베릴'],
    '2021su':  [4023,   'MVP 쇼메이커의 2020 월즈 우승 스킨'],
    '2022s':   [64068,  'MVP 오너의 2023 월즈 우승 스킨'],
    '2022su':  [59008,  '같은 뿌리 팀(삼성 갤럭시)의 2017 월즈 우승 스킨 · 정글 앰비션'],
    '2023s':   [81019,  '같은 뿌리 팀(삼성 갤럭시)의 2017 월즈 우승 스킨'],
    '2023su':  [163002, '같은 뿌리 팀(삼성 갤럭시)의 2017 월즈 우승 스킨 · 미드 크라운'],
    '2024s':   [150014, '같은 뿌리 팀(삼성 갤럭시)의 2017 월즈 우승 스킨 · 탑 큐베'],
    '2024su':  [234037, '2024 월드 챔피언십 기념 스킨'],
    '2025cup': [150041, 'MVP 제우스의 2024 월즈 우승 스킨(T1 시절)'],
    '2025':    [498003, 'MVP 룰러의 2017 월즈 우승 스킨(삼성 갤럭시 시절)'],
    '2026cup': [76027,  'MVP 캐니언의 2020 월즈 우승 스킨(담원 시절)'],
    '2026':    [91004,  '같은 뿌리 팀(삼성 화이트)의 2014 월즈 우승 스킨 · 미드 폰']
  };
  /* 점수판 빛 색 — 우승팀을 떠올리게 하는 색 한 가지씩. 로고나 공식 색표를 쓰지는 않습니다. */
  const teamTint = name =>
    /T1|SK/.test(name) ? '#ff4d5e' : /Gen\.G/.test(name) ? '#d8b25a' : /한화/.test(name) ? '#ff8a3d'
    : /삼성/.test(name) ? '#5c86ff' : /KT/.test(name) ? '#ff6b57' : /담원|DWG/.test(name) ? '#3fd0c4'
    : /롱주|킹존/.test(name) ? '#4f8bff' : /락스/.test(name) ? '#ffa23d' : /나진/.test(name) ? '#b07bff'
    : /MiG|아주부|오존/.test(name) ? '#58b4ff' : '';
  const lckSrc = y => {
    const s = [
      { label: '위키백과 · LCK (한국어)', url: 'https://ko.wikipedia.org/wiki/%EB%A6%AC%EA%B7%B8_%EC%98%A4%EB%B8%8C_%EB%A0%88%EC%A0%84%EB%93%9C_%EC%B1%94%ED%94%BC%EC%96%B8%EC%8A%A4_%EC%BD%94%EB%A6%AC%EC%95%84' },
      { label: '위키백과 · LCK (영어)', url: 'https://en.wikipedia.org/wiki/League_of_Legends_Champions_Korea' }
    ];
    if (y >= 2025) s.push({ label: `위키백과 · ${y} LCK 시즌`, url: `https://en.wikipedia.org/wiki/${y}_LCK_season` });
    return s;
  };
  LCK.forEach(([key, year, event, win, score, lose, mvp, player, title, desc, venue]) => {
    MOMENTS.push({
      id: 'lck' + key, year, event, kind: 'lck', kindLabel: /LCK컵/.test(event) ? 'LCK CUP' : 'LCK',
      title, score: `${win} ${score} ${lose}`, venue, desc,
      player: player || '이 시절 결승 MVP 기록은 찾지 못했어요',
      mvp, tint: teamTint(win),
      champion: '', champKo: '', picks: '', items: [],
      video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: lckSrc(year)
    });
    const sk = LCK_SKIN[key];
    if (sk) withSkin(MOMENTS[MOMENTS.length - 1], sk[0], sk[1]);
  });

  /* 2012 월즈 결승 — 이긴 TPA 미드 Toyz 의 우승 스킨 */
  withSkin(MOMENTS.find(m => m.id === 'w2012-final'), 61004,
    '이 대회에서 우승한 TPA 의 스킨 · 미드 Toyz', '결승에서 쓴 챔피언인지는 확인 중이에요');

  /* ---------- 그 밖의 결승 — 퍼스트 스탠드 · EWC ----------
     퍼스트 스탠드: 2025 년에 새로 생긴, 한 해의 첫 국제 대회(3월).
     EWC(e스포츠 월드컵): 여러 게임이 함께 열리는 대회의 롤 종목. 라이엇이 주최하지는 않지만 공식 승인 대회.
     결과·장소·MVP 는 위키백과 각 대회 문서(인포박스·본문)로 확인했습니다. */
  const MORE = [
    ['fst2025', 2025, 'fst', '2025 퍼스트 스탠드 결승', '한화생명e스포츠', '3 - 1', 'Karmine Corp', '한국 서울 · LoL 파크',
      '제카', '제카 (김건우) · 한화생명 미드 · 대회 MVP', '처음 열린 퍼스트 스탠드',
      '2025 년에 새로 생긴 국제 대회의 첫 결승이에요.\n한화생명이 팀 역사에서 처음으로 국제 대회 우승을 했어요.',
      84068, 'MVP 제카의 2022 월즈 우승 스킨(DRX 시절)', 'https://en.wikipedia.org/wiki/2025_First_Stand_Tournament'],
    ['fst2026', 2026, 'fst', '2026 퍼스트 스탠드 결승', 'Bilibili Gaming', '3 - 1', 'G2 Esports', '브라질 상파울루',
      'Bin', 'Bin (Chen Zebin) · BLG 탑 · 대회 MVP', 'BLG 의 첫 국제 우승',
      'BLG 가 팀 역사에서 처음으로 국제 대회를 우승했어요.\n2023 월즈부터 이어진 LCK 의 국제 대회 6연속 우승도 여기서 멈췄어요.',
      58042, '2023 월드 챔피언십 기념 스킨', 'https://en.wikipedia.org/wiki/2026_First_Stand_Tournament'],
    ['ewc2024', 2024, 'ewc', 'EWC 2024 롤 결승', 'T1', '3 - 1', 'Top Esports', '사우디아라비아 리야드',
      '페이커', '페이커 (이상혁) · T1 미드 · 대회 MVP', '첫 EWC 롤 챔피언',
      'e스포츠 월드컵(EWC)에서 처음 열린 롤 종목이에요.\nT1 이 중국의 TES 를 꺾고 첫 우승팀이 됐어요.',
      61038, 'MVP 페이커의 2023 월즈 우승 스킨', 'https://en.wikipedia.org/wiki/2024_Esports_World_Cup_%E2%80%93_League_of_Legends'],
    ['ewc2025', 2025, 'ewc', 'EWC 2025 롤 결승', 'Gen.G', '3 - 2', 'AG.AL', '사우디아라비아 리야드',
      '기인', '기인 (김기인) · Gen.G 탑 · 대회 MVP', 'MSI 에 이어 EWC 까지',
      'Gen.G 가 그해 MSI 에 이어 EWC 도 우승했어요.\n결승 상대 AG.AL 은 중국 Anyone\'s Legend 가 이 대회에서 쓴 이름이에요.',
      27007, '같은 뿌리 팀(삼성 화이트)의 2014 월즈 우승 스킨 · 탑 루퍼', 'https://en.wikipedia.org/wiki/2025_Esports_World_Cup_%E2%80%93_League_of_Legends'],
    ['ewc2026', 2026, 'ewc', 'EWC 2026 롤 결승', 'Dplus KIA', '3 - 0', 'Karmine Corp', '프랑스 파리',
      'Smash', 'Smash (신금재) · DK 원거리 딜러 · 대회 MVP', 'DK, 파리에서 든 컵',
      '중동 정세로 사우디아라비아 대신 파리에서 열렸어요.\nDK 가 유럽의 Karmine Corp 를 세 판 만에 꺾었어요.',
      202023, '같은 뿌리 팀(담원)의 2020 월즈 우승 스킨 · 원거리 딜러 고스트', 'https://en.wikipedia.org/wiki/2026_Esports_World_Cup_%E2%80%93_League_of_Legends']
  ];
  MORE.forEach(([id, year, kind, event, win, score, lose, venue, mvp, player, title, desc, skin, why, url]) => {
    const m = {
      id, year, kind, event, kindLabel: kind === 'fst' ? 'FIRST STAND' : 'EWC',
      title, score: `${win} ${score} ${lose}`, venue, desc, player, mvp,
      picks: '', items: [], video: '', start: 0, thumb: '', size: '', status: 'verified', details: 'pending',
      sources: [{ label: '위키백과 · ' + event.replace(/ 결승$/, ''), url }]
    };
    MOMENTS.push(m);
    withSkin(m, skin, why);
  });

  /* 대회 종류. 적어 두지 않은 기존 항목은 event 이름으로 정합니다. */
  MOMENTS.forEach(m => { if (!m.kind) m.kind = /MSI/.test(m.event) ? 'msi' : 'worlds'; });
  const KIND = { worlds: 'WORLDS', msi: 'MSI', lck: 'LCK', fst: 'FIRST STAND', ewc: 'EWC' };
  const kindOf = m => m.kindLabel || KIND[m.kind] || '';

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
    const kind = kindOf(m);
    return `<span class="pane-board" aria-hidden="true"${m.tint ? ` style="--tint:${m.tint}"` : ''}>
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
        <span class="pane-shot${m.cardArt ? ' is-portrait' : ''}">${shot ? `<img src="${m.cardArt || shot}" alt="" loading="lazy" decoding="async">` : scoreBoard(m)}</span>
        <span class="pane-rim" aria-hidden="true"></span>
        <span class="pane-glass" aria-hidden="true"></span>
        <span class="pane-year">${m.year}<i>${kindOf(m)}</i></span>
        ${unsure ? '<span class="pane-flag">확인 중</span>' : ''}
        ${m.repr ? `<span class="pane-flag pane-repr">${m.reprLabel || `MVP ${m.mvp} · 대표 이미지`}</span>` : ''}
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
      : `${m.champKo || m.champion} 일러스트` + (m.repr ? ` (${m.champNote || 'MVP 대표 이미지 · 실제 결승 픽 아님'})` : '');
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
      const hasVenue = !!(m.venue || venueOf(m.year, m.kind));
      detailNote.textContent = !pending ? ''
        : hasVenue ? '경기 결과와 장소는 아래 출처로 확인했어요. 챔피언·픽·아이템은 아직 대조하는 중입니다.'
        : '경기 결과는 아래 출처로 확인했어요. 장소·챔피언·픽·아이템은 아직 대조하는 중입니다.';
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

  /* ---------- 둥글게 도는 유리 갤러리 ----------
     카드들이 커다란 원통 '안쪽'에 둘러 붙어 있고, 우리는 원통 가운데에서 바라봅니다.
     그래서 가운데 카드는 멀고 작게, 양옆 카드는 가깝고 크게 보이며 바깥 가장자리가 더 커집니다.
     - 가만히 두면 저절로 천천히 돕니다.
     - 카드에 마우스를 올리면 부드럽게 멈춥니다. 누르면 상세창이 열립니다(위 grid click).
     - 끌면 손을 따라 돌고, 놓으면 미끄러지듯 이어 돌다가 원래 속도로 돌아옵니다.
     - ‹ › 버튼·화살표 키·Tab 으로 한 장씩 옮길 수 있고, 포커스를 받은 카드는 가운데로 옵니다.
     - 연도 하나만 골라 카드가 적으면 돌지 않고 가운데에 모여 살짝만 흔들립니다.
     카드 하나하나에 perspective() 를 따로 넣어서 preserve-3d 없이도 원근이 맞습니다
     (preserve-3d 와 backdrop-filter 는 함께 쓰면 브라우저마다 깨집니다). */
  {
    const stage = grid;
    const ctrl = $('[data-ring-ctrl]');
    stage.classList.add('is-ring');
    if (ctrl) {
      ctrl.hidden = false;
      /* 마우스가 없는 기기에는 그에 맞는 안내를 보여 줍니다 */
      if (!matchMedia('(hover: hover)').matches) {
        $('p', ctrl).innerHTML = '저절로 돌아가요. 카드를 누르면 자세히 볼 수 있어요.<br>옆으로 밀어서 돌릴 수도 있어요.';
      }
      if (reduceMotion) $('p', ctrl).innerHTML = '양옆 버튼이나 옆으로 끌어서 돌려 보세요.<br>카드를 누르면 자세히 볼 수 있어요.';
    }

    const AUTO = reduceMotion ? 0 : 60;     /* 저절로 도는 속도 — 원통 둘레를 따라 초당 px */
    let cards = [], W = 0, cw = 0, ch = 0, step = 0, R = 0, P = 0, loop = true;
    let offset = 0, vel = AUTO, target = null;
    let hover = null, drag = null, swallowClick = false, focusIn = false, onScreen = true;
    const lift = new WeakMap();             /* 마우스를 올린 카드가 살짝 다가오는 정도 0~1 */

    function measure() {
      W = stage.clientWidth || innerWidth;
      const narrow = W < 700;
      cw = narrow ? Math.min(W * .56, 250) : Math.max(170, Math.min(W * .155, 270));
      ch = Math.round(cw * 1.32);
      step = cw + Math.max(14, cw * .08);
      /* 한 장이 원통에서 차지하는 각도. 좁은 화면은 덜 휘어야 옆 카드가 덜 잘립니다. */
      R = step / (narrow ? .36 : .46);
      P = R * 2.5;
      stage.style.setProperty('--cw', cw.toFixed(1) + 'px');
      stage.style.setProperty('--ch', ch + 'px');
      /* 양옆 카드는 다가오며 커지므로 그만큼 위아래 자리를 둡니다. 좁은 화면은 덜 휘어 덜 커집니다. */
      stage.style.setProperty('--ring-h', Math.round(ch * (narrow ? 1.2 : 1.6) + 40) + 'px');
    }
    function collect() {
      cards = $$('.pane-cell', stage);
      const wasLoop = loop;
      /* 카드가 원통 앞쪽 보이는 범위보다 넉넉히 많아야 한 바퀴 이어 돌 수 있습니다. */
      loop = cards.length * step / 2 > R * 1.5 + step;
      if (!loop || !wasLoop) offset = 0;
      target = null;
      cards.forEach(c => c.classList.remove('is-away'));
    }
    const span = () => cards.length * step;
    const wrap = s => { const L = span(); return ((s + L / 2) % L + L) % L - L / 2; };
    const limit = () => Math.max(0, (cards.length - 1) / 2 * step);
    const arcOf = (i, off) => loop ? wrap(i * step - off) : (i - (cards.length - 1) / 2) * step - off;

    /* i 번째 카드를 가운데로 데려오는 offset */
    function centerOn(i) {
      if (i < 0 || i >= cards.length) return;
      target = loop ? offset + arcOf(i, offset) : Math.max(-limit(), Math.min(limit(), (i - (cards.length - 1) / 2) * step));
      if (reduceMotion) { offset = target; target = null; }
    }
    function nearestIndex() {
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(arcOf(i, offset)); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function nudge(dir) {
      if (!cards.length) return;
      const i = nearestIndex();
      const n = loop ? (i + dir + cards.length) % cards.length : Math.max(0, Math.min(cards.length - 1, i + dir));
      centerOn(n);
    }

    measure(); collect();
    new MutationObserver(collect).observe(stage, { childList: true });
    let rT;
    addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { measure(); collect(); }, 120); });
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }).observe(stage);

    /* 마우스를 올리면 멈춤 */
    stage.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const c = e.target.closest('.pane-cell');
      if (c) hover = c;
    });
    stage.addEventListener('pointerout', e => {
      if (e.pointerType !== 'mouse') return;
      const c = e.target.closest('.pane-cell');
      if (c && !c.contains(e.relatedTarget)) hover = null;
    });

    /* 끌어서 돌리기 */
    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !cards.length) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(),
               start: offset, moved: false, v: 0 };
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }  /* 세로로 미는 건 스크롤 */
        drag.moved = true;
        target = null;
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        stage.classList.add('is-dragging');
      }
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = drag.v * .7 + ((e.clientX - drag.lx) / dt * 1000) * .3;   /* px/s */
      drag.lx = e.clientX; drag.t = now;
      offset = drag.start - dx * 1.05;
      if (!loop) offset = Math.max(-limit() - 60, Math.min(limit() + 60, offset));
    });
    const endDrag = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (drag.moved) {
        /* 손을 놓은 속도 그대로 이어 돌다가 천천히 원래 속도로 */
        vel = Math.max(-2600, Math.min(2600, -drag.v * 1.05));
        if (performance.now() - drag.t > 90) vel = 0;               /* 멈췄다 놓으면 그 자리에 */
        if (!loop) { centerOn(nearestIndex()); vel = 0; }
        swallowClick = true;
        setTimeout(() => { swallowClick = false; }, 0);
      }
      stage.classList.remove('is-dragging');
      drag = null;
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('click', e => {
      if (swallowClick) { e.stopImmediatePropagation(); e.preventDefault(); swallowClick = false; }
    }, true);
    stage.addEventListener('dragstart', e => e.preventDefault());

    /* 트랙패드로 옆으로 밀기 — 세로 휠은 그대로 페이지를 내립니다 */
    stage.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target = null; vel = 0;
      offset += e.deltaX;
      if (!loop) offset = Math.max(-limit(), Math.min(limit(), offset));
    }, { passive: false });

    /* 키보드 */
    stage.addEventListener('focusin', e => {
      focusIn = true;
      const c = e.target.closest('.pane-cell');
      if (c) centerOn(cards.indexOf(c));
    });
    stage.addEventListener('focusout', e => { if (!stage.contains(e.relatedTarget)) focusIn = false; });
    stage.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const c = e.target.closest('.pane-cell'); if (!c) return;
      e.preventDefault();
      const i = cards.indexOf(c), d = e.key === 'ArrowRight' ? 1 : -1;
      const n = loop ? (i + d + cards.length) % cards.length : Math.max(0, Math.min(cards.length - 1, i + d));
      $('.pane', cards[n]).focus({ preventScroll: true });
    });
    if (ctrl) {
      $('[data-ring-prev]', ctrl).addEventListener('click', () => nudge(-1));
      $('[data-ring-next]', ctrl).addEventListener('click', () => nudge(1));
    }

    let last = performance.now();
    const tick = now => {
      requestAnimationFrame(tick);
      const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
      if (!onScreen || !cards.length) return;
      const paused = !!hover || focusIn || dlg.open || !loop;

      if (drag && drag.moved) { /* 손이 offset 을 직접 움직입니다 */ }
      else if (target !== null) {
        offset += (target - offset) * (1 - Math.exp(-dt * 9));
        if (Math.abs(target - offset) < .4) { offset = target; target = null; }
        vel = 0;
      } else {
        const want = paused ? 0 : AUTO;
        /* 멈출 때는 빨리, 다시 출발할 때와 던진 뒤에는 천천히 */
        const rate = paused ? 7 : (Math.abs(vel) > AUTO * 1.5 ? 1.6 : 1.1);
        vel += (want - vel) * (1 - Math.exp(-dt * rate));
        offset += vel * dt;
        if (!loop) offset = Math.max(-limit(), Math.min(limit(), offset));
      }

      /* 카드가 적을 때는 돌지 않고 살짝 흔들리기만 */
      const sway = !loop && !reduceMotion && !hover && !drag ? Math.sin(now / 1000 * .7) * 14 : 0;
      const edge = 1.32 + cw / 2 / R;

      cards.forEach((c, i) => {
        const s = arcOf(i, offset + sway);
        const phi = s / R;
        if (Math.abs(phi) > edge) { c.classList.add('is-away'); return; }
        c.classList.remove('is-away');
        const h0 = lift.get(c) || 0;
        const h = h0 + ((c === hover ? 1 : 0) - h0) * (1 - Math.exp(-dt * 10));
        lift.set(c, h);
        const x = R * Math.sin(phi), z = R * (1 - Math.cos(phi));
        c.style.transform =
          `perspective(${P.toFixed(0)}px) translate3d(${x.toFixed(1)}px,${(-h * 10).toFixed(1)}px,${(z + h * 46).toFixed(1)}px) rotateY(${(-phi).toFixed(4)}rad)`;
        c.style.zIndex = String(Math.round(z) + (c === hover ? 2000 : 10));
        /* 유리 반사 한 점이 원통의 굽은 쪽을 따라 미끄러집니다(css/theme-party.css 의 .pane-glass) */
        const p = c.firstElementChild;
        if (p) p.style.setProperty('--mx', (50 - phi * 55).toFixed(1) + '%');
      });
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
    if (kind !== 'msi' && kind !== 'worlds') return '';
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

  const lckList = $('[data-lck]');
  if (lckList) {
    lckList.innerHTML = LCK.map(([, y, event, win, score, lose, mvp]) =>
      '<li><b>' + y + '</b>' +
      '<div><strong>' + win + '</strong><span>' + score + ' ' + lose + '</span></div>' +
      '<p class="era-meta"><i>대회</i>' + event.replace(/^\S+\s/, '').replace(/ 결승$/, '') +
      (mvp ? '<i>MVP</i>' + mvp : '') + '</p></li>'
    ).join('');
  }

  /* ---------- 한 해의 대회 달력 — 줄을 누르면 그 대회 결승만 둥근 갤러리에 모읍니다 ---------- */
  const cal = $('[data-cal]');
  if (cal) {
    cal.addEventListener('click', e => {
      const b = e.target.closest('[data-cal-kind]');
      if (!b) return;
      const k = $(`[data-kinds] button[data-kind="${b.dataset.calKind}"]`);
      if (k) k.click();
      const g = $('[data-kinds]');
      if (g) g.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ---------- 월즈 우승 스킨 ----------
     해마다 우승팀 선수 한 명 한 명이 월즈에서 플레이한 챔피언으로 스킨을 받습니다.
     설명은 게임 속 공식 문구 그대로, 'N번째' 는 같은 선수의 스킨을 연도순으로 셉니다. */
  const skinYears = $('[data-skin-years]');
  const skinGrid = $('[data-skin-grid]');
  const skinHead = $('[data-skin-head]');
  if (skinYears && skinGrid) {
    const nth = {};
    const order = new Map();
    SKINS.slice().sort((a, b) => a[1] - b[1]).forEach(r => { nth[r[3]] = (nth[r[3]] || 0) + 1; order.set(r[0], nth[r[3]]); });
    const total = nth;
    const years = Array.from(new Set(SKINS.map(r => r[1]))).sort((a, b) => b - a);
    const latestEra = ERAS[ERAS.length - 1];
    const showYear = y => {
      $$('button', skinYears).forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.y) === y)));
      const list = SKINS.filter(r => r[1] === y);
      const era = ERAS.find(e => e[0] === y);
      if (!list.length) {
        skinHead.innerHTML = `<strong>${y} · ${era ? era[1] : ''}</strong><span>이 해 우승팀 스킨은 아직 게임 데이터에 없어요. 우승 스킨은 대회가 끝나고 한참 뒤에 나와요.</span>`;
        skinGrid.replaceChildren();
        return;
      }
      skinHead.innerHTML = `<strong>${y} · ${list[0][2]}</strong>` +
        (era ? `<span>월즈 결승 ${era[2]} · ${era[4]}</span>` : '') +
        `<em>스킨 ${list.length}개</em>`;
      skinGrid.innerHTML = list.map(r => {
        const n = order.get(r[0]);
        return `<li class="skin-card">
          <span class="skin-art"><img src="${DDRAGON}/cdn/img/champion/loading/${r[4]}_${r[5]}.jpg" alt="${r[6]} 일러스트" loading="lazy" decoding="async"></span>
          <span class="skin-body">
            <strong>${r[6]}</strong>
            <span class="skin-player">${r[3]}${total[r[3]] > 1 ? `<i>${n}번째 우승 스킨</i>` : ''}</span>
            <q>${r[7]}</q>
          </span>
        </li>`;
      }).join('');
      $$('img', skinGrid).forEach(im => im.addEventListener('error', () => im.closest('.skin-art').classList.add('is-empty'), { once: true }));
    };
    skinYears.innerHTML = (latestEra && !years.includes(latestEra[0]) ? [latestEra[0]] : []).concat(years)
      .map(y => `<button type="button" data-y="${y}" aria-pressed="false">${y}</button>`).join('');
    skinYears.addEventListener('click', e => { const b = e.target.closest('button[data-y]'); if (b) showYear(Number(b.dataset.y)); });
    showYear(years[0]);

    const most = Object.entries(total).sort((a, b) => b[1] - a[1])[0];
    const mostEl = $('[data-skin-most]');
    if (mostEl && most) {
      const picks = SKINS.filter(r => r[3] === most[0]).sort((a, b) => a[1] - b[1]).map(r => `${r[1]} ${r[6].replace(/^\S+( T1)? /, '')}`);
      mostEl.textContent = `지금까지 우승 스킨은 모두 ${SKINS.length}개예요. 가장 많은 선수는 ${most[0]}${most[0] === 'Faker' ? '(페이커)' : ''} ${most[1]}개 — ${picks.join(' · ')}.`;
    }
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
    const lckT1 = LCK.filter(r => /T1|SK/.test(r[3])).length;
    const lckGen = LCK.filter(r => /Gen\.G/.test(r[3])).length;
    const lckFive = LCK.filter(r => r[4] === '3 - 2').length;
    const lckSweep = LCK.filter(r => r[4] === '3 - 0').length;
    const STATS = [
      [ERAS.length + '번', '월즈 결승', `${ERAS[0][0]}년부터 ${ERAS[ERAS.length - 1][0]}년까지 해마다 한 번씩 열렸어요.`],
      [(regions.LCK || 0) + '번', '한국(LCK) 팀 우승', `중국(LPL) ${regions.LPL || 0}번 · 유럽 ${regions.EU || 0}번 · 대만 ${regions.LMS || 0}번`],
      [topTeam[1] + '번', `${topTeam[0]} 최다 우승`, 'SK텔레콤 T1 시절을 포함한 같은 팀의 기록이에요.'],
      ['6번', '페이커 월즈 우승', '2013 · 2015 · 2016 · 2023 · 2024 · 2025. 선수 중 가장 많아요.'],
      [(mvps['페이커'] || 0) + '번', '페이커 결승 MVP', '결승 MVP 를 두 번 받은 선수는 페이커뿐이에요.'],
      [fullFive + '번', '다섯 판까지 간 결승', `반대로 세 판 만에 끝난 결승은 ${sweeps}번이에요.`],
      [msiHeld.length + '번', 'MSI 결승', '봄 시즌이 끝나고 각 리그 우승 팀이 모이는 대회예요.'],
      [msiTop[1] + '번', `${msiTop[0]} MSI 최다 우승`, '2018 · 2021 · 2022 에 우승했어요.'],
      [LCK.length + '번', 'LCK 결승', `${LCK[0][1]}년 첫 결승부터 LCK컵 결승까지 모두 셌어요.`],
      [lckT1 + '번', 'T1 LCK 최다 우승', 'SK텔레콤 T1 시절을 포함해요. 다음은 Gen.G ' + lckGen + '번이에요.'],
      ['4번', 'Gen.G 연속 우승', '2022 서머부터 2024 스프링까지 네 시즌을 내리 우승했어요.'],
      [lckFive + '번', '다섯 판까지 간 LCK 결승', `세 판 만에 끝난 결승은 ${lckSweep}번이에요.`]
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
