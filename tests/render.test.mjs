import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, renderCard, renderDetail, renderMeta, formatMonth, serifFontHref } from '../lib/render.mjs'

const web = {
  slug: 'seat-draft', name: '자리 드래프트', kind: 'tool', date: '2026-12',
  line: '자리 뽑기를 농구 드래프트 중계로', problem: '불만', attempt: '쇼', result: '환호',
  run: { type: 'web', url: 'https://aijunklab.github.io/seat-draft/' }, reel: null, shot: 'assets/shots/seat-draft.jpg',
}
const dl = { ...web, slug: 'pizza-catch', kind: 'play', run: { type: 'download', url: 'https://github.com/x/y.exe', size: '80.1MB' } }

test('escape', () => assert.equal(escapeHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;'))
test('카드: 웹은 바로 실행, 설치형은 Windows용 내려받기', () => {
  assert.match(renderCard(web), />바로 실행</)
  assert.match(renderCard(dl), />Windows용 내려받기</)
})
test('카드: 분류 색 띠와 data-k', () => assert.match(renderCard(web), /data-k="tool"/))
test('카드: 이름의 특수문자는 글자로', () => assert.match(renderCard({ ...web, name: 'A<B & "C"' }), /A&lt;B &amp; &quot;C&quot;/))
test('카드: 만든 과정은 상세 페이지로', () => assert.match(renderCard(web), /href="\/works\/seat-draft\/"/))
test('상세: 문제/시도/결과 세 줄', () => {
  const h = renderDetail(web)
  for (const k of ['문제', '시도', '결과']) assert.match(h, new RegExp(`<dt>${k}</dt>`))
})
test('상세: 설치형에만 설치 안내', () => {
  assert.match(renderDetail(dl), /추가 정보/)
  assert.doesNotMatch(renderDetail(web), /추가 정보/)
})
test('상세: reel이 없으면 릴스 버튼 없음', () => assert.doesNotMatch(renderDetail(web), /인스타 릴스 보기/))
test('상세: reel이 있으면 릴스 버튼', () => assert.match(renderDetail({ ...web, reel: 'https://www.instagram.com/reel/x/' }), /인스타 릴스 보기/))
test('메타: og:image는 절대 주소', () => assert.match(renderDetail(web), /og:image" content="https:\/\/aijunklab\.github\.io\/assets\/og\/seat-draft\.png"/))
test('메타 속성 안의 따옴표 이스케이프', () => assert.match(renderMeta({ title: 'a"b', description: '', url: 'u', image: 'i' }), /a&quot;b/))
test('월 표기', () => assert.equal(formatMonth('2026-12'), '2026년 12월'))
test('명조 글꼴은 쓰는 글자만', () => {
  const u = serifFontHref('만든 것 만든')
  assert.match(u, /text=/)
  assert.equal(new URL(u).searchParams.get('text'), '만든 것')
})
