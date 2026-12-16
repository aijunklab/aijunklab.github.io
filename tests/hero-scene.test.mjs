import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { buildHairShell, HAIR_DOWN, buildScene, BASE_H } from '../src/hero-scene.js'

/** 방향 dir에 가장 가까운 머리 껍데기 정점의 반지름 */
function radiusToward(mesh, dir) {
  const p = mesh.geometry.attributes.position, v = new THREE.Vector3(), d = dir.clone().normalize()
  let best = -2, r = 0
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const dot = v.clone().normalize().dot(d)
    if (dot > best) { best = dot; r = v.length() }
  }
  return r
}

test('앞머리가 눈을 가리지 않는다', () => {
  const hair = buildHairShell(HAIR_DOWN)
  for (const s of [1, -1]) assert.ok(radiusToward(hair, new THREE.Vector3(s * 0.09, -0.02, 0.245)) < 0.26)
})
test('머리카락이 정수리를 덮는다', () => {
  assert.ok(radiusToward(buildHairShell(HAIR_DOWN), new THREE.Vector3(0, 1, 0)) >= 0.28)
})

const box = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o) }

test('인형이 노트북 윗면 아래로 파고들지 않는다', () => {
  const s = buildScene()
  const top = box(s.laptopBase).max.y
  assert.ok(Math.abs(top - BASE_H * s.laptopScale) < 1e-6)
  assert.ok(box(s.seat).min.y >= top - 0.01, `seat ${box(s.seat).min.y} < ${top}`)
})
test('신발이 바닥(y=0) 아래로 내려가지 않는다', () => {
  const s = buildScene()
  for (const shoe of s.shoes) assert.ok(box(shoe).min.y >= 0, `shoe ${box(shoe).min.y}`)
})
test('손 흔드는 팔은 노트북 바깥쪽(+x 방향)에 있다', () => {
  const s = buildScene()
  const wave = box(s.waveArm).getCenter(new THREE.Vector3()).x
  const rest = box(s.restArm).getCenter(new THREE.Vector3()).x
  assert.ok(wave > rest)
})
test('장면 루트에 노트북과 인형이 함께 들어 있다', () => {
  const s = buildScene()
  let hasBase = false, hasSeat = false
  s.root.traverse((o) => { if (o === s.laptopBase) hasBase = true; if (o === s.seat) hasSeat = true })
  assert.ok(hasBase && hasSeat)
})
test('노트북 화면 면을 내보낸다 (눌러서 작품 열기)', () => {
  const s = buildScene()
  assert.equal(s.screen.geometry.type, 'PlaneGeometry')
})

test('공 세 개: 바닥이나 노트북 윗면에 얹혀 있고 노트북 몸체를 파고들지 않는다', () => {
  const s = buildScene()
  assert.deepEqual(s.balls.map((b) => b.kind).sort(), ['basket', 'soccer', 'volley'])
  const top = box(s.laptopBase).max.y, laptop = box(s.laptopBase)
  for (const b of s.balls) {
    b.mesh.updateWorldMatrix(true, false); const bb = new THREE.Box3().setFromObject(b.mesh, true), bottom = bb.min.y // 돌린 공은 정점 기준(precise)으로 잰다
    assert.ok(Math.abs(bottom) < 1e-3 || Math.abs(bottom - top) < 1e-3, `${b.kind} 바닥 ${bottom}`)
    if (Math.abs(bottom) < 1e-3) assert.ok(!bb.intersectsBox(laptop), `${b.kind}가 노트북을 파고든다`)
    let inRoot = false; s.root.traverse((o) => { if (o === b.mesh) inRoot = true }); assert.ok(inRoot)
  }
})

test('책상 위 체육 도구: 초시계는 노트북 위에, 접시콘은 바닥에 얹힌다', () => {
  const s = buildScene()
  const top = box(s.laptopBase).max.y
  assert.ok(Math.abs(box(s.props.stopwatch).min.y - top) < 2e-3, `초시계 ${box(s.props.stopwatch).min.y}`)
  assert.ok(Math.abs(box(s.props.cones).min.y) < 2e-3, `콘 ${box(s.props.cones).min.y}`)
  for (const b of s.balls) {
    b.mesh.updateWorldMatrix(true, false)
    const bb = new THREE.Box3().setFromObject(b.mesh, true)
    for (const p of Object.values(s.props)) assert.ok(!bb.intersectsBox(box(p)), `${b.kind}와 소품이 겹친다`)
  }
})

test('GLB 인형: 뼈 이름으로 부품을 찾고, 팔·몸통은 뼈 위에 끼운 손잡이로 움직인다', () => {
  const g = new THREE.Group()
  const part = (name, parent, x = 0) => { const o = new THREE.Bone(); o.name = name; o.position.set(x, 0.25, 0); parent.add(o); return o }
  const hips = part('hips', g), spine = part('spine', hips); part('SitLegs', g); part('SitShoe0', g); part('SitShoe1', g)
  const head = part('head', spine), wave = part('upper_armL', spine, 0.155); part('upper_armR', spine, -0.155)
  wave.quaternion.set(-0.21, -0.5, -0.5, 0.68).normalize() // 기울어진 쉬는 자세
  const rest = wave.quaternion.clone()
  const s = buildScene({ figure: g })
  assert.equal(s.figure, g); assert.equal(s.head, head)
  assert.equal(s.waveArm.children[0], wave); assert.equal(s.torso.children[0], spine)
  assert.ok(s.waveArm.parent.position.x > 0.1 && wave.position.length() === 0) // 손잡이가 어깨 자리로
  s.torso.position.y = 0.004 // hero.js가 절댓값으로 덮어써도
  spine.updateWorldMatrix(true, false); assert.ok(spine.getWorldPosition(new THREE.Vector3()).y > 0.2) // 몸통이 엉덩이 속으로 내려앉지 않는다
  s.waveArm.rotation.z = 0.3
  assert.ok(wave.quaternion.equals(rest)) // 손잡이를 돌려도 뼈의 쉬는 자세는 그대로
  assert.ok(s.shoes.every(Boolean) && s.restArm && s.seat)
})
