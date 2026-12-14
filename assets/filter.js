// 분류 거르기: 전체 / 교사 도구 / 딴짓
const buttons = document.querySelectorAll('.filters button')
for (const b of buttons) b.addEventListener('click', () => {
  for (const x of buttons) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)) }
  for (const t of document.querySelectorAll('article.tag')) t.hidden = b.dataset.f !== 'all' && t.dataset.k !== b.dataset.f
})


// 작품 설명창은 주소 #<slug> 와 맞물린다: 링크로 공유하면 바로 열리고 폰의 뒤로 가기로 닫힌다
const sheets = document.querySelectorAll('dialog.sheet')
// 방문 통계(GoatCounter, 쿠키 없음): 설명창 열기와 실행·내려받기 누름을 작품별로 센다. 통계 스크립트가 없으면 아무 일도 안 한다
const count = (path) => window.goatcounter?.count?.({ path, event: true })
for (const a of document.querySelectorAll('[data-count]')) a.addEventListener('click', () => count(a.dataset.count))
let pushed = false // 이 페이지에서 눌러서 연 것인지(그럼 닫을 때 뒤로 가기로 주소를 되돌린다)
function syncSheet() {
  const want = document.getElementById('w-' + decodeURIComponent(location.hash.slice(1)))
  for (const d of sheets) if (d.open && d !== want) d.close()
  if (want?.matches('dialog.sheet') && !want.open) { want.showModal(); count('open-' + want.id.slice(2)) }
}
for (const o of document.querySelectorAll('[data-open]')) o.addEventListener('click', () => {
  pushed = true
  location.hash = o.dataset.open.slice(2)
})
for (const d of sheets) {
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close() })
  d.addEventListener('close', () => {
    if (location.hash !== '#' + d.id.slice(2)) return
    if (pushed) history.back()
    else history.replaceState(null, '', location.pathname + location.search)
    pushed = false
  })
}
addEventListener('hashchange', syncSheet)
syncSheet()
