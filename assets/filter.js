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

// 문의 보내기: 접근 키가 있으면 Web3Forms로 바로 보내고, 없거나 실패하면 내용을 채운 메일 앱을 연다
const ask = document.querySelector('.c-form')
ask?.addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const data = new FormData(ask)
  if (data.get('botcheck')) return
  const status = ask.querySelector('.c-status'), send = ask.querySelector('.c-send')
  const subject = `[ai.junklab 문의] ${data.get('work')} · ${data.get('kind')}`
  const body = `${data.get('message')}\n\n답장 받을 메일: ${data.get('email') || '(없음)'}`
  const mailApp = () => { location.href = `mailto:${ask.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` }
  if (!ask.dataset.key) { mailApp(); status.textContent = '메일 앱이 열렸어요. 보내기를 누르면 전달돼요'; return }
  send.disabled = true; status.textContent = '보내는 중이에요'
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ access_key: ask.dataset.key, subject, from_name: 'ai.junklab 사이트', message: body, replyto: data.get('email') || undefined }),
    })
    if (!res.ok) throw new Error(String(res.status))
    ask.reset(); status.textContent = '보냈어요. 고마워요'; count('contact-sent')
  } catch {
    status.textContent = '보내지 못했어요. 아래 메일 주소로 보내 주세요'
  } finally { send.disabled = false }
})
