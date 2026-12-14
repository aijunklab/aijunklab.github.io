// 첫 화면 3D: 렌더러·카메라·끌어서 돌리기·애니메이션. 모양은 hero-scene.js.
// 정지 그림(.hero-still)이 먼저 떠 있다가 첫 3D 장면이 그려지면 맞바꾼다. WebGL이 없거나 움직임 줄이기면 정지 그림 그대로.
import * as THREE from 'three'
import { buildScene } from './hero-scene.js'

const KIND = { tool: ['교사 도구', '#2f5d8a'], play: ['딴짓', '#c8622a'] }

function decalMesh(canvas, w, h) {
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })), tex }
}

/** 미즈노 로고(검은 그림)를 원하는 색의 투명 스티커로 */
function mizuno(color, w) {
  const c = document.createElement('canvas'); c.width = 460; c.height = 275
  const { mesh, tex } = decalMesh(c, w, (w * 275) / 460)
  const img = new Image()
  img.onload = () => {
    const g = c.getContext('2d'); g.drawImage(img, 20, 100, 460, 275, 0, 0, 460, 275)
    const d = g.getImageData(0, 0, 460, 275), [r, gr, b] = new THREE.Color(color).toArray().map((v) => Math.round(v * 255))
    for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = (d.data[i + 3] * (255 - d.data[i])) / 255; d.data[i] = r; d.data[i + 1] = gr; d.data[i + 2] = b }
    g.putImageData(d, 0, 0); tex.needsUpdate = true
  }
  img.src = '/assets/brand/mizuno.gif'
  return mesh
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

  const works = await fetch('/works.json').then((r) => r.json()).then((l) => l.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)).catch(() => [])
  const labels = screenLabels(works)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#c6d8c3', 1.8))
  const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(2.5, 4, 3.5); scene.add(sun)
  const s = buildScene({ logo: mizuno, screen: labels.material })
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
    let o = ray.intersectObjects([s.screen, s.figure], true)[0]?.object
    if (o === s.screen) return 'screen'
    for (; o; o = o.parent) if (o === s.figure) return 'figure'
    return null
  }
  let dragX = null, downX = 0, downY = 0, yaw = REST, vel = 0
  host.addEventListener('pointerdown', (e) => { dragX = downX = e.clientX; downY = e.clientY; host.setPointerCapture(e.pointerId) })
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
  })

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
      s.waveArm.rotation.z = Math.sin(t * 16) * 0.35
    } else {
      s.figure.position.y = baseY
      s.waveArm.rotation.z = t % 6 < 2 ? Math.sin(t * 7) * 0.25 : 0 // 6초마다 2초 손 흔들기
    }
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
