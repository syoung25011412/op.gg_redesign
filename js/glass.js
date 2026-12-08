/* ============================================================
   HALL OF FAME — 유리 배경 (Three.js)

   화면 맨 뒤에 유리 조각들이 천천히 떠다닙니다.
   그 위에 얹히는 패널·글자는 그대로 HTML 이라
   글자 선택·키보드 이동·스크린리더가 전부 살아 있습니다.

   ■ 왜 패널까지 WebGL 로 그리지 않았나
     Three.js 의 유리(transmission)는 WebGL 장면 안의 물체만 굴절시킵니다.
     그 위에 얹힌 HTML 글자는 굴절시키지 못합니다. 패널을 WebGL 로 그리면
     유리 느낌은 조금 더 살지만 글자를 고를 수도, 검색에 잡히지도 않습니다.

   ■ 밝기를 낮게 잡은 이유
     유리가 '유리로' 보이려면 뒤에 비칠 것이 있어야 합니다. 그래서 뒤판에
     어두운 보라 바탕과 빛 얼룩 몇 개를 그려 두고, 그것을 굴절시킵니다.
     환경광(흰 방)을 그대로 쓰면 조각이 흰 플라스틱처럼 보이고, 그 위에
     얹히는 글자가 묻힙니다. 그래서 노출과 환경광 세기를 많이 낮췄습니다.

   ■ 꺼지는 조건 (모두 '그냥 어두운 바탕만 남는다'로 끝납니다)
     · 모션 축소 설정
     · 가로 900px 미만 또는 터치 기기 — transmission 은 모바일에서 많이 무겁습니다
     · WebGL2 를 못 쓰는 브라우저
     · 화면 밖으로 나가거나 탭이 가려지면 렌더를 멈춥니다
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const canvas = document.querySelector('[data-glass]');
if (canvas) init();

function init() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide  = matchMedia('(min-width: 900px)').matches;
  const fine  = matchMedia('(pointer: fine)').matches;
  if (still || !wide || !fine) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (_) { return; }
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.74;          /* 낮게. 글자가 먼저 읽혀야 합니다 */

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  /* 환경 — 유리 모서리에 걸리는 빛. 세기는 재질 쪽에서 많이 낮춥니다. */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  /* 뒤판 — 유리가 굴절시킬 대상입니다. 이게 없으면 유리 속이 밋밋해집니다. */
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 34),
    new THREE.MeshBasicMaterial({ map: backdropTexture(), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })
  );
  back.position.z = -11;
  scene.add(back);

  /* 빛 두 점 — 보라와 금빛. 테마 색과 같습니다. 약하게 둡니다. */
  const p1 = new THREE.PointLight(0x9B7BFF, 16, 44); p1.position.set(-7,  5, 7); scene.add(p1);
  const p2 = new THREE.PointLight(0xFFD166, 11, 44); p2.position.set( 8, -4, 6); scene.add(p2);

  /* 유리 조각 — 개수를 늘리면 바로 무거워집니다(투과는 장면을 한 번 더 그립니다). */
  const shapes = [
    new THREE.IcosahedronGeometry(1.00, 0),
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.IcosahedronGeometry(0.85, 1),
    new THREE.TorusGeometry(0.85, 0.30, 16, 48),
    new THREE.SphereGeometry(0.92, 44, 30),
    new THREE.CapsuleGeometry(0.40, 0.95, 8, 22),
    new THREE.IcosahedronGeometry(1.20, 0),
    new THREE.TorusGeometry(1.00, 0.22, 14, 42),
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.SphereGeometry(0.70, 40, 26)
  ];
  const tints = [0xC9A6FF, 0xE6DAFF, 0xB79BFF, 0xFFE2A8, 0xCFC0FF,
                 0xDCCBFF, 0xC2A8FF, 0xFFD9A0, 0xD6C6FF, 0xB9A4FF];

  const group = new THREE.Group();
  scene.add(group);

  const bits = shapes.map((geo, i) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: tints[i],
      metalness: 0,
      roughness: 0.05 + (i % 3) * 0.04,
      transmission: 1,
      thickness: 1.2 + (i % 4) * 0.4,
      ior: 1.48,
      iridescence: 0.85,
      iridescenceIOR: 1.26,
      iridescenceThicknessRange: [140, 520],
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.55,                     /* 흰 방이 조각을 하얗게 덮지 않도록 */
      attenuationColor: new THREE.Color(0x6D5CF5),
      attenuationDistance: 2.6
    });
    const mesh = new THREE.Mesh(geo, mat);
    /* 가운데(제목과 패널이 놓이는 자리)를 비우고 가장자리로 밀어 둡니다. */
    const a = (i / shapes.length) * Math.PI * 2 + 0.55;
    const r = 8.3 + (i % 3) * 1.6;
    mesh.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.60, -4.5 - (i % 4) * 1.5);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    mesh.scale.setScalar(0.46 + (i % 4) * 0.13);
    group.add(mesh);
    return {
      mesh,
      spin: [(Math.random() - .5) * 0.10, (Math.random() - .5) * 0.13, (Math.random() - .5) * 0.07],
      bob: 0.20 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      baseY: mesh.position.y
    };
  });

  /* ---- 입력: 마우스와 스크롤 ---- */
  const aim = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  addEventListener('pointermove', ev => {
    aim.x = (ev.clientX / innerWidth  - 0.5) * 2;
    aim.y = (ev.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  let scrolled = 0;
  addEventListener('scroll', () => {
    scrolled = scrollY / Math.max(1, document.body.scrollHeight - innerHeight);
  }, { passive: true });

  /* ---- 크기 ---- */
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  /* ---- 보일 때만 그립니다 ---- */
  let live = true;
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    if (!live) return;
    const t = clock.getElapsedTime();

    now.x += (aim.x - now.x) * 0.045;
    now.y += (aim.y - now.y) * 0.045;
    camera.position.x = now.x * 1.1;
    camera.position.y = -now.y * 0.8;
    camera.lookAt(0, 0, -3);

    bits.forEach(b => {
      b.mesh.rotation.x += b.spin[0] * 0.016;
      b.mesh.rotation.y += b.spin[1] * 0.016;
      b.mesh.rotation.z += b.spin[2] * 0.016;
      b.mesh.position.y = b.baseY + Math.sin(t * 0.52 + b.phase) * b.bob;
    });

    group.position.y = scrolled * 7;
    group.rotation.z = scrolled * 0.2;

    renderer.render(scene, camera);
  }
  frame();

  document.addEventListener('visibilitychange', () => { live = !document.hidden; });
  new IntersectionObserver(es => { live = es[0].isIntersecting && !document.hidden; },
    { rootMargin: '120px' }).observe(canvas);

  canvas.classList.add('is-on');

  /* 뒤판 그림을 코드로 그립니다. 이미지 파일을 더 받지 않기 위해서입니다.
     어두운 보라 바탕 + 빛 얼룩 몇 개. 얼룩이 있어야 유리가 굴절하는 게 보입니다. */
  function backdropTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');

    const base = x.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0.00, '#0B0520');
    base.addColorStop(0.45, '#180E3E');
    base.addColorStop(0.78, '#241458');
    base.addColorStop(1.00, '#0C0622');
    x.fillStyle = base;
    x.fillRect(0, 0, 512, 512);

    const blobs = [
      [120,  90, 150, 'rgba(109,92,245,.52)'],
      [400, 180, 180, 'rgba(169,120,255,.40)'],
      [250, 380, 170, 'rgba(255,209,102,.16)'],
      [ 70, 320, 130, 'rgba(138,123,255,.34)'],
      [440, 430, 150, 'rgba(109,92,245,.28)']
    ];
    blobs.forEach(([bx, by, r, col]) => {
      const g = x.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(bx - r, by - r, r * 2, r * 2);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
