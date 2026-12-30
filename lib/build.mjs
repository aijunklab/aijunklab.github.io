import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { validateWorks } from './works.mjs'
import { renderCard, renderNextCard, renderDetail, renderNoteList, renderNotePage, renderTopBar, renderFooter, renderContact, serifFontHref, escapeHtml } from './render.mjs'
import { parseNote, validateNotes, markdownToHtml } from './notes.mjs'

const START = '<!-- works:start -->', END = '<!-- works:end -->'
const NOTES_START = '<!-- notes:start -->', NOTES_END = '<!-- notes:end -->'
// 머리글·바닥글은 render.mjs가 원본이다. index.html과 404.html에 손으로 붙여 넣지 않고 빌드가 맞춘다
const chrome = (html) => html
  .replace(/<header class="top">[\s\S]*?<\/header>/, () => renderTopBar())
  .replace(/<footer class="foot">[\s\S]*?<\/footer>/, () => renderFooter())
/** 표식 사이를 갈아 끼운다. 표식이 없으면 그대로 */
const between = (html, start, end, inner) => {
  const a = html.indexOf(start), b = html.indexOf(end)
  return a >= 0 && b > a ? html.slice(0, a + start.length) + '\n' + inner + '\n' + html.slice(b) : html
}
// 명조로 쓰는 고정 문구. 새 명조 제목을 추가하면 여기에도 넣어야 글꼴에 글자가 담긴다
const SERIF_FIXED = '체육교사의 연구 노트 필요해서 만들고 심심해서 만든 것들 만든 것 찾는 페이지가 없어요 설치 안내 문의하기 게임 방법 쓰는 방법 404'
// 문의 보내기 서비스(Web3Forms) 접근 키. 공개돼도 되는 값이다. 비어 있으면 문의 창이 메일 앱을 연다
const CONTACT_KEY = ''
const SERIF_LINK = /(<link id="serif-font" rel="stylesheet" href=")[^"]*(")/

/** notes/*.md 읽기. 초안(draft: true)은 drafts일 때만(미리보기용) */
function readNotes(root, works, drafts) {
  const dir = join(root, 'notes')
  if (!existsSync(dir)) return []
  const all = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => parseNote(readFileSync(join(dir, f), 'utf8'), f))
  // 같은 날 쓴 노트는 작품 순서(최신 작품 먼저)대로
  const order = (n) => { const i = works.findIndex((w) => w.slug === n.work); return i < 0 ? works.length : i }
  all.sort((a, b) => order(a) - order(b))
  return validateNotes(all.filter((n) => drafts || !n.draft), works.map((w) => w.slug))
}

/** works.json·notes/ → index.html 카드·노트 영역, works/<slug>/·notes/<slug>/ 쪽, 명조 글꼴 링크. 검증·표식 확인을 다 통과한 뒤에만 파일을 쓴다 */
export function build(root, { drafts = false } = {}) {
  const works = validateWorks(JSON.parse(readFileSync(join(root, 'works.json'), 'utf8')))
  const notes = readNotes(root, works, drafts)
  const indexPath = join(root, 'index.html')
  const index = readFileSync(indexPath, 'utf8')
  const a = index.indexOf(START), b = index.indexOf(END)
  if (a < 0 || b < a) throw new Error(`index.html에 ${START} … ${END} 표식이 없어요`)

  const serifHref = serifFontHref(SERIF_FIXED + works.map((w) => w.name).join('') + notes.map((n) => n.title + (n.body.match(/^#{2,3} .*$/gm) ?? []).join('')).join(''))
  // site.css 주소에 내용 해시를 붙인다: Pages가 CSS를 10분 캐시해서 새 HTML에 옛 CSS가 씌워지는 일을 막는다
  const cssPath = join(root, 'assets/site.css')
  const cssV = existsSync(cssPath) ? createHash('md5').update(readFileSync(cssPath)).digest('hex').slice(0, 8) : ''
  const stamp = (html) => (cssV ? html.replace(/href="\/assets\/site\.css(\?v=[0-9a-f]*)?"/g, `href="/assets/site.css?v=${cssV}"`) : html)
  const withFont = (html) => stamp(html.replace(SERIF_LINK, `$1${escapeHtml(serifHref)}$2`))
  const noteOf = (w) => notes.find((n) => n.work === w.slug) ?? null
  // works는 최신순이라 맨 뒤(가장 오래된 작품)가 EXP-001
  const cards = [...works.map((w, i) => renderCard({ ...w, no: works.length - i }, noteOf(w))), renderNextCard(works.length + 1)].join('\n')

  let next = index.slice(0, a + START.length) + '\n' + cards + '\n' + index.slice(b)
  next = between(next, NOTES_START, NOTES_END, renderNoteList(notes))
  next = between(next, '<!-- contact:start -->', '<!-- contact:end -->', renderContact(works, { key: CONTACT_KEY }))
  writeFileSync(indexPath, withFont(chrome(next)))
  const notFound = join(root, '404.html')
  if (existsSync(notFound)) writeFileSync(notFound, withFont(chrome(readFileSync(notFound, 'utf8'))))

  const dir = join(root, 'works')
  mkdirSync(dir, { recursive: true })
  const keep = new Set(works.map((w) => w.slug))
  for (const name of readdirSync(dir)) if (!keep.has(name)) rmSync(join(dir, name), { recursive: true, force: true })
  const pages = works.map((w) => {
    mkdirSync(join(dir, w.slug), { recursive: true })
    const p = join(dir, w.slug, 'index.html')
    writeFileSync(p, stamp(renderDetail(w, { serifHref })))
    return p
  })
  // notes/ 안의 하위 폴더는 빌드 결과물이다. 원고(.md)는 건드리지 않는다
  const notesDir = join(root, 'notes')
  if (existsSync(notesDir)) {
    const keepNotes = new Set(notes.map((n) => n.slug))
    for (const d of readdirSync(notesDir, { withFileTypes: true })) if (d.isDirectory() && !keepNotes.has(d.name)) rmSync(join(notesDir, d.name), { recursive: true, force: true })
    for (const n of notes) {
      mkdirSync(join(notesDir, n.slug), { recursive: true })
      writeFileSync(join(notesDir, n.slug, 'index.html'), stamp(renderNotePage(n, markdownToHtml(n.body), works.find((w) => w.slug === n.work), { serifHref })))
    }
  }
  return { cards: works.length, pages, notes: notes.length }
}
