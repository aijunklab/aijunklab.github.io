// 분류 거르기: 전체 / 교사 도구 / 딴짓
const buttons = document.querySelectorAll('.filters button')
for (const b of buttons) b.addEventListener('click', () => {
  for (const x of buttons) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)) }
  for (const t of document.querySelectorAll('article.tag')) t.hidden = b.dataset.f !== 'all' && t.dataset.k !== b.dataset.f
})
