// 첫 화면 3D: 렌더러·카메라·끌어서 돌리기·애니메이션. 모양은 hero-scene.js.
// 정지 그림(.hero-still)이 먼저 떠 있다가 첫 3D 장면이 그려지면 맞바꾼다. WebGL이 없거나 움직임 줄이기면 정지 그림 그대로.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { buildScene } from './hero-scene.js'
import { stepBall, resting } from './bounce.js'
import { paint } from './ball-skins.js'

const KIND = { tool: ['교사 도구', '#2f5d8a'], play: ['딴짓', '#c8622a'] }

function decalMesh(canvas, w, h) {
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })), tex }
}

/** 가슴에 붙인 ai.junklab 로고 스티커(흰 테두리째 그대로) */
function badge(_color, w) {
  const c = document.createElement('canvas'); c.width = 440; c.height = 352
  const { mesh, tex } = decalMesh(c, w, (w * 352) / 440)
  const img = new Image()
  img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, 440, 352); tex.needsUpdate = true }
  img.src = '/assets/brand/logo.png'
  return mesh
}

/** 초시계 앞판: 남색 테 + 위쪽 빨간 띠 + 연두빛 액정에 기록 세 줄. 회사 로고 글자는 넣지 않는다 */
function watchFace(w, h) {
  const W = 496, H = Math.round((W * h) / w), c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  const round = (x, y, rw, rh, r) => { g.beginPath(); g.roundRect(x, y, rw, rh, r); g.fill() }
  g.fillStyle = '#1f2c52'; round(0, 0, W, H, 40)
  g.fillStyle = '#c8322a'; round(28, 22, 150, 12, 6); round(W - 178, 22, 150, 12, 6)
  g.fillStyle = '#e9edf5'; g.font = '700 22px sans-serif'; g.textBaseline = 'middle'
  g.fillText('LAP', 36, 62); g.textAlign = 'right'; g.fillText('START', W - 36, 62); g.textAlign = 'left'
  g.fillStyle = '#5d6f9e'; round(26, 88, W - 52, H - 116, 18)
  g.fillStyle = '#b3bda5'; round(36, 98, W - 72, H - 136, 12)
  // 액정 숫자: 굵은 고정폭에 테두리를 한 번 더 그어 멀리서도 획이 보이게. 작은 숫자(1/10000초)를 오른쪽 끝에 두고 큰 숫자를 그 왼쪽에
  g.fillStyle = g.strokeStyle = '#1f281a'; g.textAlign = 'right'; g.lineJoin = 'round'
  const rows = [["0:00'00", '0000', 46, 160], ["0:00'00", '0000', 46, 234], ["0:00'00", '0000', 66, 330]]
  for (const [main, small, size, y] of rows) {
    const sm = `700 ${Math.round(size * 0.72)}px Consolas, "Courier New", monospace`
    g.font = sm; g.lineWidth = size * 0.06; g.strokeText(small, W - 48, y); g.fillText(small, W - 48, y)
    const x = W - 48 - g.measureText(small).width - size * 0.18
    g.font = `700 ${size}px Consolas, "Courier New", monospace`; g.lineWidth = size * 0.07; g.strokeText(main, x, y); g.fillText(main, x, y)
  }
  g.fillStyle = 'rgba(38,48,31,.22)'; g.fillRect(52, 192, W - 104, 3); g.fillRect(52, 268, W - 104, 3)
  const { mesh } = decalMesh(c, w, h)
  return mesh
}

/** 공 무늬(src/ball-skins.js)를 색 텍스처와 높이(bump) 텍스처로 굽는다. 정거방형 = three.js SphereGeometry의 uv */
function ballSkin(kind) {
  const W = 512, H = 256
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); return [c, g, g.createImageData(W, H)] }
  const [cc, cg, ci] = make(), [hc, hg, hi] = make()
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lon = ((i + 0.5) / W) * 2 * Math.PI, lat = Math.PI * (0.5 - (j + 0.5) / H)
    const { c, h } = paint[kind]([-Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)])
    const o = (j * W + i) * 4, v = Math.round(h * 255)
    ci.data.set([c[0], c[1], c[2], 255], o); hi.data.set([v, v, v, 255], o)
  }
  cg.putImageData(ci, 0, 0); hg.putImageData(hi, 0, 0)
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map, bumpMap: new THREE.CanvasTexture(hc), bumpScale: kind === 'basket' ? 3 : 1.4, roughness: kind === 'basket' ? 0.78 : 0.42, metalness: 0 })
}

/** 홈페이지 전체를 덮는 투명 캔버스. 3D에서 꺼낸 공이 여기서 튀다가 멈추면 제자리로 돌아간다 */
function pageBalls(onHome) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '40' })
  let renderer = null, raf = 0, last = 0
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000)
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d8d4', 1.8))
  const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(300, 500, 600); scene.add(sun)
  const flying = []
  const size = () => {
    const w = innerWidth, h = innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false)
    cam.right = w; cam.bottom = -h; cam.updateProjectionMatrix()
    return { w, h }
  }
  const frame = (now) => {
    raf = 0
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now
    const box = size()
    for (const f of [...flying]) {
      f.age += dt
      if (f.leaving === null) {
        stepBall(f.b, dt, box)
        f.still = resting(f.b, box) ? f.still + dt : 0
        if (f.still > 1.2 || f.age > 14) f.leaving = 0
      } else f.leaving += dt
      const k = f.leaving === null ? 1 : Math.max(0, 1 - f.leaving / 0.3)
      f.mesh.position.set(f.b.x, -f.b.y, 0); f.mesh.scale.setScalar(f.b.r * k)
      f.mesh.rotation.set(f.tilt, f.age * 0.6, f.b.rot)
      if (k === 0) { scene.remove(f.mesh); flying.splice(flying.indexOf(f), 1); onHome(f.kind) }
    }
    renderer.render(scene, cam)
    if (flying.length) raf = requestAnimationFrame(frame)
    else canvas.remove()
  }
  // 날아다니는 공을 누르면 다시 차올린다(아래 페이지 클릭은 막지 않는다)
  addEventListener('pointerdown', (e) => {
    for (const f of flying) {
      if (f.leaving !== null || Math.hypot(e.clientX - f.b.x, e.clientY - f.b.y) > f.b.r * 1.3) continue
      f.b.vy = -1500 - Math.random() * 500; f.b.vx = (f.b.x - e.clientX) * 12 + (Math.random() - 0.5) * 900; f.still = 0; f.age = Math.min(f.age, 6)
    }
  })
  return {
    hit: (x, y) => flying.some((f) => Math.hypot(x - f.b.x, y - f.b.y) <= f.b.r * 1.3),
    launch(kind, material, x, y, r) {
      if (!renderer) { try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, canvas }) } catch { onHome(kind); return } }
      if (!canvas.isConnected) document.body.append(canvas)
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material); scene.add(mesh)
      const dir = x < innerWidth * 0.75 ? -1 : 1
      flying.push({ kind, mesh, tilt: 0.4, age: 0, still: 0, leaving: null, b: { x, y, r, rot: 0, vx: dir * (500 + Math.random() * 700) * (Math.random() < 0.3 ? -1 : 1), vy: -1400 - Math.random() * 500 } })
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
    },
  }
}

/** 노트북 화면: 작품 라벨 한 장이 화면 전체. 몇 초마다 다음 작품으로 */
function screenLabels(works) {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 800
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const shots = works.map((w) => { const im = new Image(); im.onload = () => draw(); im.src = '/' + w.shot; return im })
  let i = 0
  function draw() {
    if (!works.length) return
    const w = works[i % works.length], shot = shots[i % works.length], [kind, strip] = KIND[w.kind]
    g.fillStyle = '#fffefa'; g.fillRect(0, 0, 1280, 800)
    g.fillStyle = strip; g.fillRect(0, 0, 1280, 22)
    g.fillStyle = '#e3ece1'; g.fillRect(64, 70, 1152, 460)
    if (shot.complete && shot.naturalWidth) {
      const s = Math.max(1152 / shot.naturalWidth, 460 / shot.naturalHeight), sw = 1152 / s, sh = 460 / s
      g.drawImage(shot, (shot.naturalWidth - sw) / 2, (shot.naturalHeight - sh) / 2, sw, sh, 64, 70, 1152, 460)
    }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'
    g.fillStyle = '#56657a'; g.font = '500 30px Pretendard, sans-serif'; g.fillText(kind, 68, 598)
    g.fillStyle = '#1c2f4a'; g.font = '700 72px Pretendard, sans-serif'; g.fillText(w.name, 64, 680)
    g.fillStyle = '#56657a'; g.font = '400 34px Pretendard, sans-serif'; g.fillText(w.line, 66, 738)
    g.fillStyle = '#1c2f4a'; g.font = '700 30px Pretendard, sans-serif'; g.textAlign = 'right'; g.fillText('ai.junklab', 1216, 738)
    tex.needsUpdate = true
  }
  draw(); document.fonts?.ready.then(draw)
  return { material: new THREE.MeshBasicMaterial({ map: tex }), next() { i++; draw() }, current: () => works[i % works.length]?.slug }
}

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

export async function startHero(host) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !webglOk()) return // 정지 그림이 처음부터 떠 있으니 그대로 둔다

  const [works, figure] = await Promise.all([
    fetch('/works.json').then((r) => r.json()).then((l) => l.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)).catch(() => []),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/hero-figure.glb').then((g) => g.scene).catch(() => null), // 못 받으면 도형 인형
  ])
  const labels = screenLabels(works)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d8d4', 1.8))
  const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(2.5, 4, 3.5); scene.add(sun)
  const s = buildScene({ logo: badge, screen: labels.material, ballSkin, watchFace, figure })
  const pivot = new THREE.Group(); pivot.add(s.root); scene.add(pivot)

  let renderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { return }
  host.prepend(renderer.domElement)
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50)
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight, asp = w / h
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h); cam.aspect = asp
    // 세로로 긴 휴대폰에서도 노트북 양끝이 잘리지 않게 시야를 넓힌다
    cam.fov = asp < 1.3 ? (24 * 1.3) / Math.max(0.55, asp) : 24
    cam.position.set(0, 1.45, 5.4); cam.lookAt(0, 0.55, 0); cam.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(host); resize()

  const REST = -0.28
  // 누른 곳: 노트북 화면이면 지금 떠 있는 작품의 설명창, 캐릭터면 깡충 뛰며 인사
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const pick = (e) => {
    const r = renderer.domElement.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, cam)
    let o = ray.intersectObjects([s.screen, s.figure, ...s.balls.filter((b) => b.mesh.visible).map((b) => b.mesh)], true)[0]?.object
    if (o === s.screen) return 'screen'
    const ball = s.balls.find((b) => b.mesh === o)
    if (ball) return ball
    for (; o; o = o.parent) if (o === s.figure) return 'figure'
    return null
  }
  let dragX = null, downX = 0, downY = 0, yaw = REST, vel = 0
  host.addEventListener('pointerdown', (e) => { dragX = downX = e.clientX; downY = e.clientY; host.setPointerCapture(e.pointerId) })
  host.addEventListener('pointercancel', () => { dragX = null }) // 세로로 끌어 스크롤이 되면 브라우저가 끊는다. 끌기 상태가 남지 않게
  let hover = null // 마우스가 올라간 곳은 그리는 김에 한 번만 따진다(움직일 때마다 3D 판정을 하면 버벅인다)
  host.addEventListener('pointermove', (e) => {
    if (dragX === null) { if (e.pointerType === 'mouse') hover = e; return }
    vel = (e.clientX - dragX) * 0.01; yaw += vel; dragX = e.clientX
  })
  const HOP_SEC = 0.7, baseY = s.figure.position.y
  let t = 0, hopAt = -9
  host.addEventListener('pointerup', (e) => {
    dragX = null
    if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) return
    const hit = pick(e)
    if (hit === 'screen') document.querySelector(`[data-open="w-${labels.current()}"]`)?.click()
    else if (hit === 'figure' && t - hopAt > HOP_SEC) hopAt = t
    else if (hit?.mesh) throwBall(hit)
  })

  // 공을 누르면 3D에서 사라지고 같은 자리·같은 크기로 홈페이지 위에 나타나 튄다
  const page = pageBalls((kind) => { const b = s.balls.find((x) => x.kind === kind); b.mesh.visible = true; b.popAt = t; wake() })
  const v = new THREE.Vector3(), side = new THREE.Vector3()
  function throwBall(b) {
    const r = renderer.domElement.getBoundingClientRect()
    b.mesh.getWorldPosition(v); side.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(b.r).add(v)
    const px = (p) => { p.project(cam); return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height] }
    const [x, y] = px(v.clone()), [sx] = px(side)
    b.mesh.visible = false
    page.launch(b.kind, b.mesh.material, x, y, Math.max(8, Math.abs(sx - x)))
  }

  // 고개가 마우스를 따라 돌아본다. 마우스가 창 밖으로 나가면 정면으로
  let lookX = 0, lookY = 0
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const r = host.getBoundingClientRect()
    lookX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.7)) / (r.width * 0.6)))
    lookY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.45)) / (r.height * 0.6)))
  })
  document.addEventListener('pointerleave', () => { lookX = lookY = 0 })

  // 화면 밖이거나 탭이 숨겨지면 그리지 않는다(휴대폰 배터리)
  let visible = true, raf = 0, shown = false
  const t0 = performance.now()
  const frame = (now) => {
    raf = 0
    t = (now - t0) / 1000
    if (dragX === null) { vel *= 0.92; yaw += vel; yaw += (REST - yaw) * 0.02 }
    pivot.rotation.y = yaw
    if (hover) { host.style.cursor = pick(hover) ? 'pointer' : ''; hover = null }
    s.torso.position.y = Math.sin(t * 1.8) * 0.004
    s.head.rotation.y += (lookX * 0.5 - s.head.rotation.y) * 0.08
    s.head.rotation.x += (lookY * 0.22 - s.head.rotation.x) * 0.08
    s.head.rotation.z = Math.sin(t * 1.1) * 0.06
    const hop = (t - hopAt) / HOP_SEC
    if (hop < 1) {
      s.figure.position.y = baseY + Math.sin(Math.PI * hop) * 0.14
      s.waveArm.rotation.z = (Math.sin(t * 8) - 1) * 0.14 // 바깥쪽으로만: + 방향은 손이 머리 쪽으로 간다
    } else {
      s.figure.position.y = baseY
      s.waveArm.rotation.z = t % 6 < 2.8 ? (Math.cos((t % 6) * 4.5) - 1) * 0.12 : 0 // 6초마다 2.8초 천천히 손 흔들기(0에서 시작해 바깥으로)
    }
    for (const b of s.balls) { const p = b.popAt === undefined ? 1 : Math.min(1, (t - b.popAt) / 0.35); b.mesh.scale.setScalar(p < 1 ? Math.sin(p * Math.PI * 0.5) * (1 + 0.25 * Math.sin(p * Math.PI)) : 1) }
    renderer.render(scene, cam)
    // 첫 장면이 그려진 뒤에 정지 그림과 맞바꾼다(그 전까지는 정지 그림이 자리를 지킨다)
    if (!shown) { shown = true; host.classList.add('live') }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame) }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() }).observe(host)
  document.addEventListener('visibilitychange', wake)
  setInterval(() => { if (visible && !document.hidden) labels.next() }, 3500)
  wake()
}

const host = document.getElementById('stage')
if (host) startHero(host)
