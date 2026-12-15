// 공 무늬(렌더러 없이 계산 → node 테스트 가능). paint[kind](d) = 구 표면 방향 d의 { c:[r,g,b], h:0..1 }
// h는 높이(0 = 파인 이음선, 1 = 볼록한 판)라 bumpMap으로 쓰인다. 상표는 그리지 않고 공 모양새만 닮게 한다
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l) }
const mixc = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t))
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
// 표면의 잔 오돌토돌함(가죽 돌기·딤플)용 값 잡음
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
const grain = (d, f) => hash(Math.floor(d[0] * f), Math.floor(d[1] * f), Math.floor(d[2] * f))

// 클래식 축구공 = 깎은 정이십면체: 정이십면체 꼭짓점 12개가 검은 오각형, 면 중심 20개가 흰 육각형
const P = (1 + Math.sqrt(5)) / 2
export const PENTA = []
for (const a of [-1, 1]) for (const b of [-P, P]) PENTA.push(norm([0, a, b]), norm([a, b, 0]), norm([b, 0, a]))
export const HEXA = []
{
  const near = Math.max(...PENTA.slice(1).map((v) => dot(v, PENTA[0]))) - 1e-6
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++)
    if (dot(PENTA[i], PENTA[j]) >= near && dot(PENTA[j], PENTA[k]) >= near && dot(PENTA[i], PENTA[k]) >= near)
      HEXA.push(norm([0, 1, 2].map((n) => PENTA[i][n] + PENTA[j][n] + PENTA[k][n])))
}
// 면 평면까지 거리 비(오각형/육각형, 모서리 1 기준 2.32744 / 2.26728). 방향 d는 dot(d,n)/거리가 가장 큰 면 위에 있다
const FACES = [...PENTA.map((n) => ({ n, k: 1 / 1.02654, black: true })), ...HEXA.map((n) => ({ n, k: 1, black: false }))]

const C = {
  orange: hex('#cf5d1e'), cream: hex('#ead8b0'), seamB: hex('#1c1612'),
  yellow: hex('#f5c400'), blue: hex('#1f4ea6'), seamV: hex('#2b3550'),
  black: hex('#17171a'), white: hex('#f6f6f2'), seamS: hex('#8c8c88'),
}

export const paint = {
  // 몰텐 느낌: 이음선 셋(적도·자오선·고리 둘)으로 나뉜 12조각. 가운데 띠는 주황, 양쪽 고리 안은 주황·크림이 엇갈린다
  basket(d) {
    const [x, y, z] = d, w = 0.022
    // 양끝 고리 이음선은 평평한 원이 아니라 테니스공처럼 휘어진 곡선(자오선 쪽으로 불룩)
    const q = (x * x - y * y) / (x * x + y * y + 1e-6), ring = 0.6 + 0.2 * q
    const gap = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(z) - ring) * 0.9)
    const cap = Math.abs(z) > ring, base = cap && x * y > 0 ? C.cream : C.orange
    const pebble = grain(d, 260)
    const seam = 1 - sstep(w * 0.6, w, gap)
    const c = mixc(mixc(base, [0, 0, 0], 0.1 * pebble + 0.12 * (1 - sstep(w, w * 3, gap))), C.seamB, seam)
    return { c, h: sstep(w * 0.5, w * 2.2, gap) * (0.85 + 0.15 * pebble) }
  },
  // 미카사 느낌: 노랑·파랑 판이 극을 감아 도는 소용돌이로 번갈아 8조각
  volley(d) {
    const [x, y, z] = d
    const u = Math.atan2(z, x) + 0.9 * y + 0.25 * Math.sin(y * 4.2), sec = (u / (Math.PI / 4)) % 2, s = ((sec % 2) + 2) % 2
    const edge = Math.min(s % 1, 1 - (s % 1)) * (Math.PI / 4) * Math.sqrt(1 - y * y + 1e-6)
    const base = s < 1 ? C.yellow : C.blue
    const seam = 1 - sstep(0.008, 0.016, edge)
    const dimple = grain(d, 220)
    return { c: mixc(mixc(base, [0, 0, 0], 0.05 * dimple), C.seamV, seam * 0.85), h: sstep(0.006, 0.04, edge) * (0.93 + 0.07 * dimple) }
  },
  // 클래식: 검은 오각형 12 + 흰 육각형 20, 판 사이는 오목한 바느질 선
  soccer(d) {
    let a = -9, b = -9, top = null
    for (const f of FACES) { const s = dot(d, f.n) * f.k; if (s > a) { b = a; a = s; top = f } else if (s > b) b = s }
    const gap = a - b
    const seam = 1 - sstep(0.004, 0.011, gap)
    const base = top.black ? C.black : C.white
    const c = mixc(mixc(base, [60, 60, 60], top.black ? 0 : 0.12 * (1 - sstep(0.011, 0.05, gap))), C.seamS, seam)
    return { c, h: sstep(0.003, 0.05, gap) }
  },
}
