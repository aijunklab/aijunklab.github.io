import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { validateWorks } from './works.mjs'
import { renderCard, renderDetail, serifFontHref, escapeHtml } from './render.mjs'

const START = '<!-- works:start -->', END = '<!-- works:end -->'
// 명조로 쓰는 고정 문구. 새 명조 제목을 추가하면 여기에도 넣어야 글꼴에 글자가 담긴다
const SERIF_FIXED = '체육교사의 연구 노트 필요해서 만들고 심심해서 만든 것들 만든 것 찾는 페이지가 없어요 설치 안내'
const SERIF_LINK = /(<link id="serif-font" rel="stylesheet" href=")[^"]*(")/

/** works.json → index.html 카드 영역, works/<slug>/index.html, 명조 글꼴 링크. 검증·표식 확인을 다 통과한 뒤에만 파일을 쓴다 */
export function build(root) {
  const works = validateWorks(JSON.parse(readFileSync(join(root, 'works.json'), 'utf8')))
  const indexPath = join(root, 'index.html')
  const index = readFileSync(indexPath, 'utf8')
  const a = index.indexOf(START), b = index.indexOf(END)
  if (a < 0 || b < a) throw new Error(`index.html에 ${START} … ${END} 표식이 없어요`)

  const serifHref = serifFontHref(SERIF_FIXED + works.map((w) => w.name).join(''))
  const withFont = (html) => html.replace(SERIF_LINK, `$1${escapeHtml(serifHref)}$2`)
  const cards = works.map(renderCard).join('\n')

  writeFileSync(indexPath, withFont(index.slice(0, a + START.length) + '\n' + cards + '\n' + index.slice(b)))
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
  return { cards: works.length, pages }
}
