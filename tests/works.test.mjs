import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateWorks, KIND_LABEL } from '../lib/works.mjs'

const base = {
  slug: 'seat-draft', name: '자리 드래프트', kind: 'tool', date: '2026-12',
  line: '자리 뽑기를 농구 드래프트 중계로', problem: 'p', attempt: 'a', result: 'r',
  run: { type: 'web', url: 'https://aijunklab.github.io/seat-draft/' },
  reel: null, shot: 'assets/shots/seat-draft.jpg',
}
const w = (over = {}) => ({ ...base, ...over })

test('정상 목록은 최신순으로 정렬된다', () => {
  const out = validateWorks([w({ slug: 'a', date: '2026-10' }), w({ slug: 'b', date: '2026-12' })])
  assert.deepEqual(out.map(x => x.slug), ['b', 'a'])
})
test('필수 항목이 빠지면 slug와 항목명을 말한다', () => {
  assert.throws(() => validateWorks([w({ line: '' })]), /seat-draft.*line/)
})
test('kind 오탈자', () => assert.throws(() => validateWorks([w({ kind: 'tools' })]), /kind/))
test('slug 중복', () => assert.throws(() => validateWorks([w(), w()]), /중복/))
test('slug는 영소문자·숫자·하이픈만', () => assert.throws(() => validateWorks([w({ slug: '자리 드래프트' })]), /slug/))
test('download는 size가 필요', () => assert.throws(() => validateWorks([w({ run: { type: 'download', url: 'https://x' } })]), /size/))
test('date 형식', () => assert.throws(() => validateWorks([w({ date: '2026.12' })]), /date/))
test('run.url은 https', () => assert.throws(() => validateWorks([w({ run: { type: 'web', url: 'javascript:alert(1)' } })]), /url/))
test('배열이 아니면 거부', () => assert.throws(() => validateWorks({}), /배열/))
test('분류 이름', () => assert.deepEqual(KIND_LABEL, { tool: '교사 도구', play: '딴짓' }))
test('실제 works.json이 통과한다', () => {
  const list = validateWorks(JSON.parse(readFileSync(new URL('../works.json', import.meta.url), 'utf8')))
  assert.deepEqual(list.map(x => x.slug), ['copier', 'interview-exam', 'pe-demo-exam', 'clayshot', 'gihannae', 'matchday', 'lunch-race', 'seat-draft', 'offside-flag', 'pizza-catch', 'pe-routine'])
})
test('문구에 쉼표가 있으면 거부 (AI 같은 말투 방지)', () => {
  for (const f of ['name', 'line', 'problem', 'attempt', 'result']) assert.throws(() => validateWorks([w({ [f]: '가나, 다라' })]), new RegExp(`${f}.*쉼표`))
})
const howto = { hotkey: 'Ctrl + Shift + F', steps: ['실행'], keys: [['Space', '깃발']], tips: ['팁'] }
test('howto는 선택이고 있으면 모양을 검사한다', () => {
  assert.doesNotThrow(() => validateWorks([w({ howto })]))
  assert.throws(() => validateWorks([w({ howto: { ...howto, hotkey: '' } })]), /howto/)
  assert.throws(() => validateWorks([w({ howto: { ...howto, keys: [['Space']] } })]), /howto/)
  assert.throws(() => validateWorks([w({ howto: { ...howto, steps: ['가, 나'] } })]), /쉼표/)
})
test('version과 updated는 선택이고 있으면 모양을 검사한다', () => {
  assert.doesNotThrow(() => validateWorks([w({ version: '1.2.0', updated: '2027-01' })]))
  assert.throws(() => validateWorks([w({ version: 'v1' })]), /version/)
  assert.throws(() => validateWorks([w({ updated: '2027-1' })]), /updated/)
})
test('changes는 [YYYY-MM-DD 문구] 목록이고 쉼표를 거부한다', () => {
  assert.doesNotThrow(() => validateWorks([w({ changes: [['2026-12-14', '버그 수정']] })]))
  assert.throws(() => validateWorks([w({ changes: [['2026-12', '버그 수정']] })]), /changes/)
  assert.throws(() => validateWorks([w({ changes: [['2026-12-14', '고침, 추가']] })]), /changes/)
})
test('demo는 배포하지 않는 작품의 둘러보기 주소', () => {
  assert.doesNotThrow(() => validateWorks([w({ run: { type: 'demo', url: 'https://aijunklab.github.io/demo/fitness/' } })]))
})
test('usage는 선택이고 쉼표 없는 한 줄', () => {
  assert.doesNotThrow(() => validateWorks([w({ usage: '자리 바꾸는 날 수업 시작 10분' })]))
  assert.throws(() => validateWorks([w({ usage: '첫 시간, 10분' })]), /usage/)
})
test('wip는 true/false만', () => {
  const base = JSON.parse(JSON.stringify(validateWorks(JSON.parse(readFileSync('works.json', 'utf8')))[0]))
  assert.throws(() => validateWorks([{ ...base, wip: 'yes' }]), /wip/)
  assert.doesNotThrow(() => validateWorks([{ ...base, wip: true }]))
})

test('pdf는 guide와 size가 필요', () => assert.throws(() => validateWorks([w({ run: { type: 'pdf', url: 'https://x/q.pdf', size: '1MB' } })]), /guide/))
