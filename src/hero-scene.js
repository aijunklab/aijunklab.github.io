// 첫 화면 3D 장면의 모양만 만든다(렌더러·DOM 없음 → node 테스트 가능).
// 인형은 체력단련 앱 ExerciseFigure의 둥근 2.5등신을 바탕으로, 관절 이음매 없이 관(tube)으로 팔다리를 이었다.
import * as THREE from 'three'

export const C = { body: '#f0782a', zip: '#1b1f24', skin: '#f2cfb0', cheek: '#f29a8f', eye: '#1b1f24', hair: '#2e231d', pants: '#1f2226', shoe: '#1f2226', laptop: '#c9cdd3', keys: '#2a2f36', pad: '#bcc1c8', keyLine: '#3a414a', shot: '#e3ece1' }
export const BASE_H = 0.14 // 거대한 노트북 본체 두께 = 인형이 앉는 높이
export const LAPTOP_SCALE = 0.8

const mat = (c) => new THREE.MeshLambertMaterial({ color: c })
const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat(c))
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t

/** 관 + 시작점 둥근 공(어깨·엉덩이) + 끝 공(손). 그룹 하나로 돌려준다 */
function limb(pts, r, c, end) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, r, 14, false), mat(c)))
  const cap = ball(r, c); cap.position.copy(pts[0]); g.add(cap)
  if (end) { end.position.copy(pts[pts.length - 1]); g.add(end) }
  return g
}

// 내린 쉐도우펌: 앞머리를 눈썹까지 덮어 내림 (머리 시안 3번)
export const HAIR_DOWN = { front: (a) => 0.13 + 0.035 * Math.abs(Math.sin(a * 6.5)), sweep: 0.3, n: 24, groove: 0.004, wave: 0.005, vol: 0.03, part: 0.7 }

/** 머리 껍데기 한 장을 조각한다. front(a) = 앞머리 끝선 높이(단위 구 기준 y), a = 정면 0 기준 각도.
 *  머리카락이 없는 곳의 정점은 머리 속(.235)으로 밀어 넣어 보이지 않게 한다 */
export function buildHairShell(o, seg = [96, 72]) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]), p = g.attributes.position, d = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i)
    const a = Math.atan2(d.x, d.z), y = d.y, aa = Math.abs(a)
    const line = mix(mix(o.front(a), -0.12, sstep(0.95, 1.6, aa)), -0.5, sstep(2.0, 2.6, aa))
    const cover = sstep(line - 0.035, line + 0.012, y)
    // 결: 정수리에서 아래로 흐르다 앞에서는 옆으로 쓸리는 줄무늬 + 큰 웨이브
    const u = a + o.sweep * (1 - y) * sstep(1.4, 0.3, aa)
    let R = 0.282 + o.vol * Math.max(0, y) ** 2
    R += o.groove * Math.sin(u * o.n) * sstep(-0.6, 0.1, y)
    R += o.wave * Math.sin(y * 8 + u * 2.2)
    R -= 0.016 * Math.exp(-(((a - o.part) / 0.07) ** 2)) * sstep(0.25, 0.75, y)
    R -= 0.02 * (1 - sstep(line, line + 0.12, y)) * (1 - sstep(0.9, 1.4, aa)) // 앞머리 끝은 살짝 안으로 말림
    const r = mix(0.235, R, cover)
    p.setXYZ(i, d.x * r, d.y * r, d.z * r)
  }
  g.computeVertexNormals()
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: C.hair, roughness: 0.62, metalness: 0 }))
}

/** 노트북 앞 모서리에 걸터앉은 인형. 원점 = 엉덩이 아래(노트북 윗면). logo(color, width)는 가슴 로고 스티커(없으면 생략) */
function buildFigure(logo) {
  const root = new THREE.Group()
  const seat = ball(0.19, C.pants); seat.scale.set(1.05, 0.55, 0.95); seat.position.y = 0.1; root.add(seat)
  // 허벅지는 앞으로, 정강이는 모서리 밖으로 내려 발목을 살짝 꼰다
  root.add(limb([V(0.09, 0.1, 0.02), V(0.11, 0.11, 0.2), V(0.1, 0.06, 0.33), V(0.03, -0.03, 0.42)], 0.088, C.pants))
  root.add(limb([V(-0.09, 0.1, 0.02), V(-0.11, 0.11, 0.2), V(-0.08, 0.04, 0.34), V(-0.01, -0.045, 0.4)], 0.088, C.pants))
  const shoes = [[0.02, -0.045, 0.47, -0.35], [-0.02, -0.055, 0.45, 0.35]].map(([x, y, z, ry]) => {
    const s = ball(0.085, C.shoe); s.scale.set(0.95, 0.62, 1.4); s.position.set(x, y, z); s.rotation.y = ry; root.add(s); return s
  })

  const torso = new THREE.Group(); root.add(torso)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.16, 8, 20), mat(C.body)); body.scale.set(1, 1, 0.86); body.position.y = 0.37; torso.add(body)
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.22, 0.008), mat(C.zip)); zip.position.set(0, 0.37, 0.151); torso.add(zip)
  const chest = logo?.(C.zip, 0.11)
  if (chest) { chest.position.set(0.074, 0.445, 0.139); chest.rotation.y = 0.45; torso.add(chest) }

  // 바깥쪽(+x, 인형의 왼팔)으로 손을 흔들어 노트북 화면을 가리지 않는다. 오른손은 무릎 위
  const waveArm = new THREE.Group(); waveArm.position.set(0.155, 0.5, 0); torso.add(waveArm)
  waveArm.add(limb([V(0, 0, 0), V(0.11, 0.03, 0.02), V(0.18, 0.14, 0.05), V(0.2, 0.27, 0.07)], 0.056, C.body, ball(0.062, C.skin)))
  const restArm = new THREE.Group(); restArm.position.set(-0.155, 0.5, 0); torso.add(restArm)
  restArm.add(limb([V(0, 0, 0), V(-0.07, -0.1, 0.04), V(-0.05, -0.22, 0.14), V(0.02, -0.3, 0.22)], 0.056, C.body, ball(0.062, C.skin)))

  const head = new THREE.Group(); head.position.y = 0.78; torso.add(head)
  head.add(ball(0.26, C.skin), buildHairShell(HAIR_DOWN))
  for (const s of [1, -1]) {
    const e = ball(0.032, C.eye); e.scale.set(1, 1.15, 0.6); e.position.set(s * 0.09, -0.02, 0.245)
    const k = ball(0.045, C.cheek); k.scale.set(1, 0.6, 0.3); k.position.set(s * 0.15, -0.085, 0.212)
    head.add(e, k)
  }
  return { root, torso, head, seat, shoes, waveArm, restArm }
}

/** 뼈 위에 빈 손잡이를 끼운다. 손잡이를 돌리면 부모(몸통) 축 기준으로 돈다(뼈 자체 회전은 기울어진 쉬는 자세라 덮어쓰면 안 된다).
 *  뼈 자리는 바깥 묶음이 갖고 손잡이 위치는 0: hero.js가 torso.position.y를 절댓값으로 덮어써도 몸통이 내려앉지 않게 */
function pivot(bone) {
  const at = new THREE.Group(); at.position.copy(bone.position); bone.parent.add(at)
  const p = new THREE.Group(); at.add(p); p.add(bone); bone.position.set(0, 0, 0)
  return p
}

/** Blender에서 뼈대를 넣어 만든 인형(assets/hero-figure.glb, 원본 1브랜딩/hero-rig-web.blend). 부품은 뼈 이름으로 찾는다.
 *  GLTFLoader가 이름에서 '.'을 지우므로 upper_arm.L → upper_armL. 앉은 다리(SitLegs)는 예전 도형 인형과 같은 치수 */
export function figureFromGlb(g) {
  const f = (n) => g.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n))
  return { root: g, torso: pivot(f('spine')), head: f('head'), seat: f('SitLegs'), shoes: [f('SitShoe0'), f('SitShoe1')], waveArm: pivot(f('upper_arm.L')), restArm: pivot(f('upper_arm.R')) }
}

/** 거대한 노트북. screen = 화면 재질(텍스처가 없으면 단색) */
function buildLaptop(screen) {
  const L = new THREE.Group(), W = 2.3, D = 1.45
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, BASE_H, D), mat(C.laptop)); base.position.y = BASE_H / 2; L.add(base)
  const keys = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.008, 0.62), mat(C.keys)); keys.position.set(0, BASE_H + 0.002, -0.28); L.add(keys)
  for (let r = 0; r < 5; r++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.004, 0.012), mat(C.keyLine)); ln.position.set(0, BASE_H + 0.008, -0.55 + r * 0.125); L.add(ln) }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.004, 0.4), mat(C.pad)); pad.position.set(0.35, BASE_H + 0.001, 0.37); L.add(pad)
  const hinge = new THREE.Group(); hinge.position.set(0, BASE_H, -D / 2); hinge.rotation.x = -0.24; L.add(hinge)
  hinge.add(new THREE.Mesh(new THREE.BoxGeometry(W, 1.45, 0.06).translate(0, 0.725, 0), mat(C.laptop)))
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.45), screen ?? new THREE.MeshBasicMaterial({ color: C.shot }))
  scr.position.set(0, 0.725, 0.031); hinge.add(scr)
  return { group: L, base, screen: scr }
}

// 키치한 소품: 인형 둘레의 농구공·배구공·축구공. 누르면 hero.js가 홈페이지 위로 꺼내 튕긴다
export const BALLS = [
  { kind: 'basket', r: 0.13, color: '#e8742c', at: [-1.12, 0, 0.5] },
  { kind: 'volley', r: 0.115, color: '#f4f1e6', at: [-0.6, 'deck', 0.3] },
  { kind: 'soccer', r: 0.12, color: '#ffffff', at: [1.13, 0, 0.62] },
]

/** 체육 도구 소품: 노트북 위 초시계, 바닥에 쌓인 접시콘 세 장. 어수선하지 않게 딱 둘만.
 * 초시계는 수업에서 실제로 쓰는 검은 디지털 스톱워치(액정 세 줄, 아래 은색 버튼 둘). watchFace(w, h)는 액정 판 그림(없으면 단색) */
function buildProps(watchFace) {
  const deck = BASE_H * LAPTOP_SCALE
  const stopwatch = new THREE.Group()
  const W = 0.15, D = 0.17, T = 0.022, R = 0.034
  const outline = new THREE.Shape()
  const w = W / 2, d = D / 2 // 둥근 모서리 직사각형
  outline.moveTo(-w + R, -d); outline.lineTo(w - R, -d); outline.quadraticCurveTo(w, -d, w, -d + R)
  outline.lineTo(w, d - R); outline.quadraticCurveTo(w, d, w - R, d); outline.lineTo(-w + R, d)
  outline.quadraticCurveTo(-w, d, -w, d - R); outline.lineTo(-w, -d + R); outline.quadraticCurveTo(-w, -d, -w + R, -d)
  const bodyGeo = new THREE.ExtrudeGeometry(outline, { depth: T, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 3, curveSegments: 10 })
  bodyGeo.rotateX(-Math.PI / 2).translate(0, 0.004, 0)
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: '#1c1d21', roughness: 0.55 })); stopwatch.add(body)
  const top = T + 0.0085
  const face = watchFace?.(0.124, 0.12) ?? new THREE.Mesh(new THREE.PlaneGeometry(0.124, 0.12), mat('#a9b39c'))
  face.rotation.x = -Math.PI / 2; face.position.set(0, top, -0.014); stopwatch.add(face)
  const silver = new THREE.MeshStandardMaterial({ color: '#d4d7dc', metalness: 0.7, roughness: 0.3 })
  for (const x of [-0.034, 0.034]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.008, 24), silver); btn.position.set(x, top + 0.003, 0.062); stopwatch.add(btn)
  }
  for (const x of [-0.042, 0.042]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.012), mat('#2c2d33')); side.position.set(x, 0.016, -D / 2 - 0.004); stopwatch.add(side)
  }
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0045, 8, 20).rotateX(Math.PI / 2), mat('#2c2d33')); loop.position.set(0, 0.016, -D / 2 - 0.013); stopwatch.add(loop)
  stopwatch.position.set(-0.2, deck, 0.3); stopwatch.rotation.y = 0.45; stopwatch.scale.setScalar(1.45) // 책상에 눕혀 둔다(버튼 쪽이 앞)

  const cones = new THREE.Group()
  ;['#f07a2a', '#f2c230', '#f07a2a'].forEach((c, i) => {
    const m = new THREE.MeshLambertMaterial({ color: c })
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.05, 40, 1, true), m); cone.material.side = THREE.DoubleSide
    cone.position.y = 0.025 + i * 0.018; cone.rotation.z = i ? (i - 1.5) * 0.06 : 0; cones.add(cone) // 맨 아래 콘은 바닥에 평평하게, 위 두 장만 살짝 삐뚤게
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 32).rotateX(Math.PI / 2), m); lip.position.y = 0.05 + i * 0.018; cones.add(lip)
  })
  cones.position.set(-1.12, 0, -0.22)
  return { stopwatch, cones }
}

/** skin(kind)은 공 재질(텍스처). 없으면 단색 */
function buildBalls(skin) {
  return BALLS.map(({ kind, r, color, at: [x, y, z] }) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), skin?.(kind) ?? mat(color))
    mesh.position.set(x, (y === 'deck' ? BASE_H * LAPTOP_SCALE : y) + r, z)
    mesh.rotation.set(0.4, x, 0.2) // 무늬가 정면으로만 보이지 않게
    return { kind, r, mesh }
  })
}

/** 노트북 + 인형 배치(확정 시안 v12와 같은 자리). figure = GLB 장면(없거나 못 받으면 도형 인형) */
export function buildScene({ logo, screen, ballSkin, watchFace, figure } = {}) {
  const root = new THREE.Group()
  const laptop = buildLaptop(screen); laptop.group.scale.setScalar(LAPTOP_SCALE); root.add(laptop.group)
  const fig = figure ? figureFromGlb(figure) : buildFigure(logo)
  fig.root.position.set(0.62, BASE_H * LAPTOP_SCALE, 0.42); fig.root.rotation.y = -0.25; root.add(fig.root)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.55).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a1a1e', transparent: true, opacity: 0.07, depthWrite: false }))
  shadow.position.set(0, 0.002, 0.02); root.add(shadow)
  const balls = buildBalls(ballSkin); for (const b of balls) root.add(b.mesh)
  const props = buildProps(watchFace); for (const p of Object.values(props)) root.add(p)
  return { ...fig, balls, props, figure: fig.root, root, screen: laptop.screen, laptopBase: laptop.base, laptopScale: LAPTOP_SCALE }
}
