import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stepBall } from '../src/bounce.js'

const box = { w: 1000, h: 800 }
const run = (b, sec) => { for (let i = 0; i < sec * 60; i++) stepBall(b, 1 / 60, box) ; return b }

test('공은 화면 바닥과 양옆 벽 안에 머문다', () => {
  const b = { x: 500, y: 100, vx: 1400, vy: -900, r: 40, rot: 0 }
  for (let i = 0; i < 600; i++) {
    stepBall(b, 1 / 60, box)
    assert.ok(b.x >= b.r - 1e-6 && b.x <= box.w - b.r + 1e-6, `x ${b.x}`)
    assert.ok(b.y <= box.h - b.r + 1e-6, `y ${b.y}`)
  }
})
test('튀길수록 낮아지다 바닥에 멈춘다', () => {
  const b = run({ x: 500, y: 100, vx: 300, vy: 0, r: 40, rot: 0 }, 8)
  assert.ok(Math.abs(b.y - (box.h - b.r)) < 0.5 && Math.abs(b.vy) < 1 && Math.abs(b.vx) < 5, JSON.stringify(b))
})
test('굴러가는 방향으로 돈다', () => {
  const b = run({ x: 200, y: 760, vx: 300, vy: 0, r: 40, rot: 0 }, 0.2)
  assert.ok(b.rot < 0)
})
