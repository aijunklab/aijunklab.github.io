// 분류 거르기: 전체 / 교사 도구 / 딴짓
const buttons = document.querySelectorAll('.filters button')
for (const b of buttons) b.addEventListener('click', () => {
  for (const x of buttons) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)) }
  for (const t of document.querySelectorAll('article.tag')) t.hidden = b.dataset.f !== 'all' && t.dataset.k !== b.dataset.f
})

// 작품 이름이나 화면을 누르면 설명창. Esc와 닫기 버튼은 dialog가 처리하고 바깥(배경)을 눌러도 닫는다
for (const o of document.querySelectorAll('[data-open]')) o.addEventListener('click', () => document.getElementById(o.dataset.open).showModal())
for (const d of document.querySelectorAll('dialog.sheet')) d.addEventListener('click', (ev) => { if (ev.target === d) d.close() })
