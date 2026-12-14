import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { validateWorks } from './works.mjs'
import { renderCard, renderDetail, renderNoteList, renderNotePage, serifFontHref, escapeHtml } from './render.mjs'
import { parseNote, validateNotes, markdownToHtml } from './notes.mjs'

const START = '<!-- works:start -->', END = '<!-- works:end -->'
const NOTES_START = '<!-- notes:start -->', NOTES_END = '<!-- notes:end -->'
// 명조로 쓰는 고정 문구. 새 명조 제목을 추가하면 여기에도 넣어야 글꼴에 글자가 담긴다
const SERIF_FIXED = '체육교사의 연구 노트 필요해서 만들고 심심해서 만든 것들 만든 것 찾는 페이지가 없어요 설치 안내'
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
  const withFont = (html) => html.replace(SERIF_LINK, `$1${escapeHtml(serifHref)}$2`)
  const noteOf = (w) => notes.find((n) => n.work === w.slug) ?? null
  const cards = works.map((w) => renderCard(w, noteOf(w))).join('\n')

  let next = index.slice(0, a + START.length) + '\n' + cards + '\n' + index.slice(b)
  const na = next.indexOf(NOTES_START), nb = next.indexOf(NOTES_END)
  if (na >= 0 && nb > na) next = next.slice(0, na + NOTES_START.length) + '\n' + renderNoteList(notes) + '\n' + next.slice(nb)
  writeFileSync(indexPath, withFont(next))
  const notFound = join(root, '404.html')
  if (existsSync(notFound)) writeFileSync(notFound, withFont(readFileSync(notFound, 'utf8')))

  const dir = join(root, 'works')
  mkdirSync(dir, { recursive: true })
  const keep = new Set(works.map((w) => w.slug))
  for (const name of readdirSync(dir)) if (!keep.has(name)) rmSync(join(dir, name), { recursive: true, force: true })
  const pages = works.map((w) => {
    mkdirSync(join(dir, w.slug), { recursive: true })
    const p = join(dir, w.slug, 'index.html')
    writeFileSync(p, renderDetail(w, { serifHref }))
    return p
  })
  // notes/ 안의 하위 폴더는 빌드 결과물이다. 원고(.md)는 건드리지 않는다
  const notesDir = join(root, 'notes')
  if (existsSync(notesDir)) {
    const keepNotes = new Set(notes.map((n) => n.slug))
    for (const d of readdirSync(notesDir, { withFileTypes: true })) if (d.isDirectory() && !keepNotes.has(d.name)) rmSync(join(notesDir, d.name), { recursive: true, force: true })
    for (const n of notes) {
      mkdirSync(join(notesDir, n.slug), { recursive: true })
      writeFileSync(join(notesDir, n.slug, 'index.html'), renderNotePage(n, markdownToHtml(n.body), works.find((w) => w.slug === n.work), { serifHref }))
    }
  }
  return { cards: works.length, pages, notes: notes.length }
}
