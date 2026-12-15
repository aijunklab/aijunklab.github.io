import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paint, PENTA, HEXA } from '../src/ball-skins.js'

const dark = ([r, g, b]) => r + g + b < 200
const light = ([r, g, b]) => r + g + b > 600

test('축구공: 오각형 12개는 검정 육각형 20개는 흰색 (클래식 깎은 정이십면체)', () => {
  assert.equal(PENTA.length, 12); assert.equal(HEXA.length, 20)
  for (const c of PENTA) assert.ok(dark(paint.soccer(c).c))
  for (const c of HEXA) assert.ok(light(paint.soccer(c).c))
})
test('축구공: 오각형과 육각형 사이에 이음선이 있다 (높이가 파인다)', () => {
  const [p] = PENTA, h = HEXA.reduce((a, c) => (c[0] * p[0] + c[1] * p[1] + c[2] * p[2] > a[0] * p[0] + a[1] * p[1] + a[2] * p[2] ? c : a))
  let lowest = 1
  for (let t = 0; t <= 1; t += 0.01) {
    const d = p.map((x, i) => x * (1 - t) + h[i] * t), l = Math.hypot(...d)
    lowest = Math.min(lowest, paint.soccer(d.map((x) => x / l)).h)
  }
  assert.ok(lowest < 0.3)
})
test('농구공: 주황 판과 크림 판이 섞인 12조각, 이음선은 검정', () => {
  const cols = new Set()
  for (let i = 0; i < 400; i++) {
    const a = Math.random() * 6.283, z = Math.random() * 2 - 1, s = Math.sqrt(1 - z * z)
    const { c } = paint.basket([s * Math.cos(a), s * Math.sin(a), z]); cols.add(c.join())
  }
  assert.ok([...cols].some((k) => { const [r, g, b] = k.split(',').map(Number); return r > 180 && g < 120 && b < 80 }), '주황')
  assert.ok([...cols].some((k) => { const [r, g, b] = k.split(',').map(Number); return r > 200 && g > 180 && b > 140 }), '크림')
  assert.ok(dark(paint.basket([0, 0, 1]).c) || dark(paint.basket([1, 0, 0]).c)) // 적도·자오선 위는 이음선
})
test('배구공: 노랑과 파랑 두 색이 소용돌이로 번갈아 나온다', () => {
  const ring = Array.from({ length: 16 }, (_, i) => paint.volley([Math.cos(i * 0.3927 + 0.2), 0.05, Math.sin(i * 0.3927 + 0.2)]).c)
  const yellow = ring.filter(([r, g, b]) => r > 200 && g > 160 && b < 90).length, blue = ring.filter(([r, g, b]) => b > 120 && r < 90).length
  assert.ok(yellow >= 4 && blue >= 4, `노랑 ${yellow} 파랑 ${blue}`)
})
