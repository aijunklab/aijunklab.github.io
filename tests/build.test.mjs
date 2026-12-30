import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { build } from '../lib/build.mjs'

const SHELL = `<!DOCTYPE html><html><head><link id="serif-font" rel="stylesheet" href=""></head><body>
<h1>체육교사의 연구 노트</h1>
<div class="grid">
<!-- works:start -->
<!-- works:end -->
</div></body></html>`

function site(shell = SHELL) {
  const root = mkdtempSync(join(tmpdir(), 'junklab-'))
  writeFileSync(join(root, 'index.html'), shell)
  writeFileSync(join(root, '404.html'), '<html><head><link id="serif-font" rel="stylesheet" href=""></head><body>찾는 페이지가 없어요</body></html>')
  copyFileSync(new URL('../works.json', import.meta.url), join(root, 'works.json'))
  return root
}

test('카드 영역을 채우고 상세 페이지를 쓴다', () => {
  const root = site()
  const r = build(root)
  assert.equal(r.cards, 10)
  assert.ok(existsSync(join(root, 'works/seat-draft/index.html')))
  assert.equal(readFileSync(join(root, 'index.html'), 'utf8').match(/<article class="tag" /g).length, 10) // 연구 중 카드(tag next)는 따로 센다
})
test('두 번 돌려도 같은 결과', () => {
  const root = site()
  build(root)
  const first = readFileSync(join(root, 'index.html'), 'utf8')
  build(root)
  assert.equal(readFileSync(join(root, 'index.html'), 'utf8'), first)
})
test('표식이 없으면 멈춘다', () => {
  assert.throws(() => build(site('<html><body>no markers</body></html>')), /works:start/)
})
test('목록에서 빠진 작품 폴더는 지운다', () => {
  const root = site()
  mkdirSync(join(root, 'works/old-thing'), { recursive: true })
  writeFileSync(join(root, 'works/old-thing/index.html'), 'x')
  build(root)
  assert.equal(existsSync(join(root, 'works/old-thing')), false)
})
test('검증 실패면 아무 파일도 바꾸지 않는다', () => {
  const root = site()
  writeFileSync(join(root, 'works.json'), JSON.stringify([{ slug: 'x' }]))
  assert.throws(() => build(root))
  assert.equal(readFileSync(join(root, 'index.html'), 'utf8'), SHELL)
  assert.equal(existsSync(join(root, 'works')), false)
})
test('명조 글꼴 주소에 제목과 작품 이름 글자가 들어간다', () => {
  const root = site()
  build(root)
  const href = readFileSync(join(root, 'index.html'), 'utf8').match(/id="serif-font" rel="stylesheet" href="([^"]*)"/)[1]
  const text = new URL(href.replace(/&amp;/g, '&')).searchParams.get('text')
  for (const ch of '체육교사옾드래프트없') assert.ok(text.includes(ch), ch)
  assert.match(readFileSync(join(root, 'works/pizza-catch/index.html'), 'utf8'), /id="serif-font" rel="stylesheet" href="https:/)
})

const NOTE = (extra = '') => `---\ntitle: 자리 바꾸는 날\ndate: 2026-12-14\nwork: seat-draft\nsummary: 왜 쇼로 만들었나\n${extra}---\n본문 문단\n`
const NOTES_SHELL = SHELL.replace('</div></body>', '</div>\n<!-- notes:start -->\n<!-- notes:end -->\n</body>')

test('노트: 페이지·홈 목록·설명창 링크를 만든다', () => {
  const root = site(NOTES_SHELL)
  mkdirSync(join(root, 'notes'))
  writeFileSync(join(root, 'notes', 'why-seat.md'), NOTE())
  const r = build(root)
  assert.equal(r.notes, 1)
  const page = readFileSync(join(root, 'notes/why-seat/index.html'), 'utf8')
  assert.match(page, /<h1>자리 바꾸는 날<\/h1>/)
  assert.match(page, /<p>본문 문단<\/p>/)
  assert.match(page, /href="\/#seat-draft"/)
  const index = readFileSync(join(root, 'index.html'), 'utf8')
  assert.match(index, /<!-- notes:start -->[\s\S]*href="\/notes\/why-seat\/"[\s\S]*<!-- notes:end -->/)
  assert.match(index, /만든 이야기 읽기/)
})

test('노트: 초안은 drafts 옵션 없이는 빠지고 예전 페이지도 지운다', () => {
  const root = site(NOTES_SHELL)
  mkdirSync(join(root, 'notes'))
  writeFileSync(join(root, 'notes', 'why-seat.md'), NOTE())
  build(root)
  writeFileSync(join(root, 'notes', 'why-seat.md'), NOTE('draft: true\n'))
  assert.equal(build(root).notes, 0)
  assert.ok(!existsSync(join(root, 'notes/why-seat/index.html')))
  assert.doesNotMatch(readFileSync(join(root, 'index.html'), 'utf8'), /why-seat/)
  assert.equal(build(root, { drafts: true }).notes, 1)
})

test('노트 표식이 없는 index.html도 그대로 빌드된다', () => {
  const root = site()
  mkdirSync(join(root, 'notes'))
  writeFileSync(join(root, 'notes', 'why-seat.md'), NOTE())
  assert.doesNotThrow(() => build(root))
})

test('머리글·바닥글·문의 창은 빌드가 index.html과 404.html에 맞춰 넣는다', () => {
  const shell = SHELL.replace('<body>', '<body><header class="top">옛 머리글</header>').replace('</body>', '<!-- contact:start -->\n<!-- contact:end -->\n<footer class="foot">옛 바닥글</footer></body>')
  const root = site(shell)
  writeFileSync(join(root, '404.html'), '<html><head><link id="serif-font" rel="stylesheet" href=""></head><body><header class="top">옛</header>찾는 페이지가 없어요<footer class="foot">옛</footer></body></html>')
  build(root)
  for (const f of ['index.html', '404.html']) {
    const h = readFileSync(join(root, f), 'utf8')
    assert.match(h, /<header class="top">[\s\S]*>문의<\/a><\/nav><\/header>/)
    assert.match(h, /<footer class="foot">[\s\S]*문의하기[\s\S]*<\/footer>/)
    assert.doesNotMatch(h, /옛/)
  }
  assert.match(readFileSync(join(root, 'index.html'), 'utf8'), /<!-- contact:start -->\s*<dialog class="sheet ask"/)
})

test('실험 번호는 가장 오래된 작품이 001', () => {
  const root = site()
  build(root)
  const h = readFileSync(join(root, 'index.html'), 'utf8')
  const nos = [...h.matchAll(/class="exp">EXP-(\d{3})</g)].map((m) => m[1])
  assert.deepEqual([...nos].sort(), Array.from({ length: nos.length }, (_, i) => String(i + 1).padStart(3, '0')))
  assert.equal(nos[nos.length - 2], '001') // 홈은 최신순이라 연구 중 카드 바로 앞이 가장 오래된 것
})

test('연구 중 카드는 작품 카드 맨 뒤에 항상 붙고 번호는 다음 번호', () => {
  const root = site()
  build(root)
  const h = readFileSync(join(root, 'index.html'), 'utf8')
  const n = [...h.matchAll(/class="exp">EXP-/g)].length
  assert.match(h, new RegExp(`<article class="tag next"[\\s\\S]*EXP-${String(n).padStart(3, '0')}[\\s\\S]*<!-- works:end -->`))
  assert.equal(h.lastIndexOf('<article class="tag"') < h.indexOf('<article class="tag next"'), true)
})
test('site.css 주소에 내용 해시를 붙여 CSS가 바뀌면 브라우저가 새로 받는다', () => {
  const root = site(SHELL.replace('</head>', '<link rel="stylesheet" href="/assets/site.css"></head>'))
  mkdirSync(join(root, 'assets'), { recursive: true })
  writeFileSync(join(root, 'assets/site.css'), 'a{color:red}')
  build(root)
  const v1 = readFileSync(join(root, 'index.html'), 'utf8').match(/site\.css\?v=([0-9a-f]{8})"/)?.[1]
  assert.ok(v1)
  assert.match(readFileSync(join(root, 'works/seat-draft/index.html'), 'utf8'), new RegExp(`site\\.css\\?v=${v1}"`))
  writeFileSync(join(root, 'assets/site.css'), 'a{color:blue}')
  build(root)
  const v2 = readFileSync(join(root, 'index.html'), 'utf8').match(/site\.css\?v=([0-9a-f]{8})"/)?.[1]
  assert.ok(v2 && v2 !== v1)
})

test('제목 글꼴: 실제 홈의 제목 글자가 빠짐없이 글꼴 주소에 들어 있다', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const font = new URL(html.match(/id="serif-font"[^>]*href="([^"]*)"/)[1].replaceAll('&amp;', '&')).searchParams.get('text')
  const titles = [...html.matchAll(/<(h1|h2)[^>]*>(.*?)<\/\1>|<section class="how">\s*<h3>(.*?)<\/h3>/gs)].map((m) => (m[2] ?? m[3]).replace(/<[^>]*>/g, '')).join('')
  assert.match(titles, /쓰는 방법/)
  assert.deepEqual([...new Set(titles.replace(/\s/g, ''))].filter((c) => !font.includes(c)), [])
})
