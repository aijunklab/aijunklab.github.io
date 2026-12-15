// 3D 장면에서 꺼낸 공을 홈페이지 위(화면 고정 투명 캔버스)에서 튕긴다. 단위는 화면 픽셀
const G = 2600, BOUNCE = 0.72, WALL = 0.8, ROLL = 0.985

/** 공 하나를 dt초 움직인다. b = {x,y,vx,vy,r,rot}, 바닥 = 화면 아래, 벽 = 화면 양옆(천장은 없음) */
export function stepBall(b, dt, { w, h }) {
  b.vy += G * dt
  b.x += b.vx * dt; b.y += b.vy * dt
  if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * WALL }
  if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * WALL }
  if (b.y > h - b.r) {
    b.y = h - b.r
    b.vy = Math.abs(b.vy) < 120 ? 0 : -Math.abs(b.vy) * BOUNCE // 너무 작은 튀김은 그냥 멈춘다(끝없이 떨지 않게)
    b.vx *= ROLL
    if (Math.abs(b.vx) < 4) b.vx = 0
  }
  b.rot -= (b.vx * dt) / b.r
  return b
}

export const resting = (b, { h }) => b.vy === 0 && b.vx === 0 && b.y >= h - b.r - 0.5
