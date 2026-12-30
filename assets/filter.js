// 분류 거르기: 전체 / 교사 도구 / 딴짓
const buttons = document.querySelectorAll('.filters button')
for (const b of buttons) b.addEventListener('click', () => {
  for (const x of buttons) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)) }
  for (const t of document.querySelectorAll('article.tag:not(.next)')) t.hidden = b.dataset.f !== 'all' && t.dataset.k !== b.dataset.f
})


// 작품 설명창은 주소 #<slug> 와 맞물린다: 링크로 공유하면 바로 열리고 폰의 뒤로 가기로 닫힌다
const sheets = document.querySelectorAll('dialog.sheet')
// 방문 통계(GoatCounter, 쿠키 없음): 설명창 열기와 실행·내려받기 누름을 작품별로 센다. 통계 스크립트가 없으면 아무 일도 안 한다
const count = (path) => window.goatcounter?.count?.({ path, event: true })
for (const a of document.querySelectorAll('[data-count]')) a.addEventListener('click', () => count(a.dataset.count))
// 카드의 누른 횟수: 통계에서 읽어 버튼 아래에 띄운다. 10 미만이거나 못 읽으면 숨긴 채로 둔다
const hits = async (path) => {
  const res = await fetch(`https://aijunklab.goatcounter.com/counter/${encodeURIComponent(path)}.json`)
  if (res.status === 404) return 0 // 아직 한 번도 안 눌린 버튼
  if (!res.ok) throw new Error(String(res.status))
  return Number((await res.json()).count.replace(/\D/g, '')) // 천 단위 구분 기호를 뗀다
}
for (const p of document.querySelectorAll('.hits')) {
  const paths = [...p.closest('article').querySelectorAll('.acts [data-count]')].map((a) => a.dataset.count)
  Promise.all(paths.map(hits)).then((ns) => {
    const n = ns.reduce((a, b) => a + b, 0)
    if (n < 10) return
    p.textContent = n.toLocaleString('ko-KR') + p.dataset.say
    p.hidden = false
  }).catch(() => {})
}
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
// 설치형은 내려받기를 누른 순간 설치 안내를 펼쳐 보여 준다. 막히는 때가 바로 그다음이라서
for (const a of document.querySelectorAll('.act.dl')) a.addEventListener('click', () => {
  const d = a.closest('dialog') ?? a.closest('article').nextElementSibling
  if (!d.open) { d.showModal(); pushed = true; location.hash = d.id.slice(2) } // 먼저 열어 두면 syncSheet가 설명창 열기로 세지 않는다
  d.querySelector('.install').scrollIntoView()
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

// 메뉴(만든 것·노트)로 칸에 도착하면 제목 밑줄을 다시 긋는다. 스크롤이 끝나 제목이 화면에 다 들어온 순간에 시작한다
let arriving = null
const draw = (sec) => { sec.classList.remove('arrive'); void sec.offsetWidth; sec.classList.add('arrive') }
const seen = new IntersectionObserver((entries) => {
  for (const en of entries) if (en.isIntersecting && en.target.parentElement === arriving) { draw(arriving); arriving = null }
}, { threshold: 1 })
for (const head of document.querySelectorAll('section.works > .works-head')) seen.observe(head)
for (const a of document.querySelectorAll('.nav a[href^="/#"]')) a.addEventListener('click', () => {
  const sec = document.getElementById(a.getAttribute('href').slice(2))
  if (!sec?.matches('section.works')) return
  const r = sec.querySelector('.works-head').getBoundingClientRect()
  // 이미 화면에 보이면 스크롤이 거의 없으니 바로 긋는다
  if (r.top >= 0 && r.bottom <= innerHeight && Math.abs(r.top - 12) < 4) draw(sec); else arriving = sec
})
