import { KIND_LABEL } from './works.mjs'

export const SITE = 'https://aijunklab.github.io'
export const LINKS = {
  instagram: 'https://www.instagram.com/ai.junklab/',
  threads: 'https://www.threads.net/@ai.junklab',
  mail: 'ai.junklab@gmail.com',
}
const PRETENDARD = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css'

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c])

export const formatMonth = (ym) => { const [y, m] = ym.split('-'); return `${y}년 ${Number(m)}월` }

/** 제목 글꼴(Black Han Sans, 로고처럼 뭉툭한 굵은 글씨)은 실제로 쓰이는 글자만 받아 용량을 줄인다 */
export function serifFontHref(text) {
  const chars = [...new Set([...text])].join('')
  return `https://fonts.googleapis.com/css2?family=Black+Han+Sans&display=swap&text=${encodeURIComponent(chars)}`
}

export function renderMeta({ title, description, url, image }) {
  const e = escapeHtml
  return [
    `<title>${e(title)}</title>`,
    `<meta name="description" content="${e(description)}">`,
    `<link rel="canonical" href="${e(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="ai.junklab">`,
    `<meta property="og:title" content="${e(title)}">`,
    `<meta property="og:description" content="${e(description)}">`,
    `<meta property="og:url" content="${e(url)}">`,
    `<meta property="og:image" content="${e(image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join('\n')
}

export function headLinks(serifHref = '') {
  return [
    `<link rel="icon" href="/assets/brand/favicon.svg">`,
    // 글꼴을 받는 세 곳에 미리 연결해 첫 화면 글자가 빨리 뜨게
    `<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>`,
    `<link rel="preconnect" href="https://fonts.googleapis.com">`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link rel="stylesheet" href="${PRETENDARD}">`,
    `<link id="serif-font" rel="stylesheet" href="${escapeHtml(serifHref)}">`,
    `<link rel="stylesheet" href="/assets/site.css">`,
  ].join('\n')
}

export const renderTopBar = () =>
  `<header class="top"><a class="logo" href="/"><img src="/assets/brand/logo.png" alt="ai.junklab" width="80" height="64"></a><nav class="nav" aria-label="주요 메뉴"><a href="/#works">만든 것</a><a href="/#notes">노트</a><a href="/#contact">문의</a></nav></header>`

export const renderFooter = () => `<footer class="foot"><div class="foot-in">
  <div class="foot-brand"><img src="/assets/brand/logo.png" alt="ai.junklab" width="76" height="61" loading="lazy"><p>충남의 체육교사가 AI와 바이브코딩으로 이것저것 만들어 봅니다<br>모두 무료이고 학생 정보는 컴퓨터 밖으로 나가지 않아요.</p></div>
  <div class="contact"><p>쓰다가 막히거나 고장 난 곳이 있으면 알려주세요.</p>
    <a href="/#contact">문의하기</a>
    <a href="${LINKS.instagram}" target="_blank" rel="noopener">인스타그램 @ai.junklab</a>
    <a href="${LINKS.threads}" target="_blank" rel="noopener">스레드 @ai.junklab</a>
  </div>
</div></footer>`

const isDownload = (w) => w.run.type === 'download' && !w.wip

function mainAction(w, cls = 'act') {
  const e = escapeHtml
  // 아직 만드는 중인 작품(works.json의 wip: true)은 주소를 걸지 않고 눌리지 않는 칸만 둔다
  if (w.wip) return `<span class="${cls} wip" aria-disabled="true">실험 중</span>`
  if (w.run.type === 'demo') return `<a class="${cls}" href="${e(w.run.url)}" target="_blank" rel="noopener" data-count="demo-${w.slug}">둘러보기</a>`
  if (w.run.type === 'pdf') return [['문제편', w.run.url, 'questions'], ['해설편', w.run.guide, 'guide']]
    .map(([t, url, id]) => `<a class="${cls}" href="${e(url)}" download="${e(w.name)} ${t}.pdf" data-count="download-${w.slug}-${id}">${t} 받기</a>`).join('')
  return w.run.type === 'web'
    ? `<a class="${cls}" href="${e(w.run.url)}" target="_blank" rel="noopener" data-count="run-${w.slug}">바로 실행</a>`
    : `<a class="${cls} dl" href="${e(w.run.url)}" data-count="download-${w.slug}">내려받기</a>`
}

// 누른 횟수 줄의 말끝. PDF는 한 사람이 두 편을 다 받을 수 있어 "번"으로 센다
const HITS = { web: '명이 실행했어요', demo: '명이 둘러봤어요', download: '명이 내려받았어요', pdf: '번 받았어요' }

// 연구실 기록 느낌: 실험 번호(오래된 작품이 001, 빌드가 w.no를 매긴다)
export const expNo = (w) => (w.no ? `EXP-${String(w.no).padStart(3, '0')}` : '')

/** note: 이 작품을 다룬 연구 노트({slug,title}) 하나. 있으면 설명창에 링크가 붙는다 */
export function renderCard(w, note = null) {
  const e = escapeHtml
  return `<article class="tag" data-k="${w.kind}">
  <div class="strip ${w.kind}"></div>
  <img class="shot" src="/${e(w.shot)}" alt="${e(w.name)} 화면" loading="lazy" width="1280" height="800" data-open="w-${w.slug}">
  <div class="in">
    <div class="meta"><span>${w.no ? `<span class="exp">${expNo(w)}</span>` : ''}${KIND_LABEL[w.kind]}</span><span>${formatMonth(w.date)}</span></div>
    <h3><button type="button" class="name" data-open="w-${w.slug}">${e(w.name)}</button></h3>
    <p>${e(w.line)}</p>
    <div class="acts">${mainAction(w)}</div>${w.wip ? '' : `
    <div class="under"><p class="hits" data-say="${HITS[w.run.type]}" hidden></p>${isDownload(w) ? `<button type="button" class="dl-help" data-open="w-${w.slug}">설치 안내</button>` : ''}</div>`}
  </div>
</article>
${renderSheet(w, note)}`
}

// 이름을 누르면 뜨는 설명창. 주소 /#<slug> 로도 열린다. /works/<slug>/ 쪽은 미리보기 이미지용이고 사람은 여기로 보낸다
function renderSheet(w, note) {
  const e = escapeHtml
  const need = w.wip
    ? '<span>아직 만드는 중이라 공개 전이에요</span>'
    : w.run.type === 'download'
    ? `<span>Windows 10 이상 PC</span><span>${e(w.run.size)}</span><span>무료</span>`
    : w.run.type === 'pdf'
    ? `<span>PDF ${e(w.run.size)}</span><span>무료</span>`
    : w.run.type === 'demo'
      ? '<span>가짜 데이터로 둘러보는 데모</span><span>배포 계획 없음</span>'
      : '<span>설치 없이 브라우저에서 바로</span><span>무료</span>'
  return `<dialog class="sheet" id="w-${w.slug}" aria-labelledby="w-${w.slug}-t">
    <div class="strip ${w.kind}"></div>
    <form method="dialog"><button class="x" aria-label="닫기">×</button></form>
    <div class="s-in">
      <p class="s-kind">${w.no ? `${expNo(w)} ` : ''}${KIND_LABEL[w.kind]}</p>
      <h2 id="w-${w.slug}-t">${e(w.name)}</h2>
      <p class="s-line">${e(w.line)}</p>
      <p class="s-ver">${w.version ? `<span>버전 ${e(w.version)}</span>` : ''}<span>${formatMonth(w.updated ?? w.date)} 업데이트</span></p>
      ${w.usage ? `<p class="s-use"><b>수업에서는</b>${e(w.usage)}</p>` : ''}
      <div class="s-acts">${mainAction(w)}<p class="need">${need}</p></div>
      ${isDownload(w) ? installGuide(w) : ''}
      <img class="s-shot" src="/${e(w.shot)}" alt="${e(w.name)} 화면" loading="lazy" width="1280" height="800">
      ${w.howto ? renderHowto(w.howto, w.kind) : ''}
      ${w.changes?.length ? renderChanges(w.changes) : ''}
      <dl class="qa"><dt>문제</dt><dd>${e(w.problem)}</dd><dt>시도</dt><dd>${e(w.attempt)}</dd><dt>결과</dt><dd>${e(w.result)}</dd></dl>
      ${note ? `<a class="s-note" href="/notes/${e(note.slug)}/">만든 이야기 읽기</a>` : ''}
    </div>
  </dialog>`
}

  const e = escapeHtml
function renderChanges(list) {
  const rows = [...list].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5)
    .map(([d, t]) => `<li><time datetime="${e(d)}">${e(d.replaceAll('-', '.'))}</time><span>${e(t)}</span></li>`).join('')
  return `<section class="log"><h3>업데이트 기록</h3><ul>${rows}</ul></section>`
}

function renderHowto(h, kind) {
  const e = escapeHtml
  return `<section class="how">
        <h3>${kind === 'play' ? '게임 방법' : '쓰는 방법'}</h3>
        <ol class="how-steps">
          ${h.steps.map((t) => `<li>${e(t)}</li>`).join('\n          ')}
        </ol>
        <table class="keys"><tbody>
          ${h.keys.map(([k, d]) => `<tr><th><kbd>${e(k)}</kbd></th><td>${e(d)}</td></tr>`).join('\n          ')}
        </tbody></table>
        <ul class="tips">${h.tips.map((t) => `<li>${e(t)}</li>`).join('')}</ul>
      </section>`
}

// 설치형(-setup- 파일)은 받은 파일을 지워도 프로그램이 남는다
const installGuide = (w) => `<section class="install">
  <h2>설치 안내</h2>
  <h3>엣지에서 내려받기가 막히면</h3>
  <p>엣지는 처음 보는 파일을 한 번 막아요. 오른쪽 위에 뜨는 다운로드 창에서 풀 수 있어요.</p>
  <ol class="steps">
    <li><div class="edge"><b>다운로드</b><span class="ed-row"><span>받은 파일은 일반적으로 다운로드되지 않습니다.</span><span class="hl">⋯</span></span><span class="ed-menu"><span class="hl">유지</span></span></div><p>1. 파일에 마우스를 올려 <b>⋯</b>를 누르고 <b>유지</b>를 누르세요</p></li>
    <li><div class="edge"><b>열기 전에 신뢰할 수 있는지 확인합니다</b><span>이 파일이 안전한지 확인할 수 없습니다.</span><span class="ed-link hl">자세히 표시</span><span class="ed-link hl">그래도 계속</span></div><p>2. <b>자세히 표시</b>를 누르고 <b>그래도 계속</b>을 누르면 받아져요</p></li>
  </ol>
  <h3>실행할 때 파란 창이 뜨면</h3>
  <p>받은 파일을 더블클릭하면 ${w.run.url.includes('-setup-') ? '설치되고 바로 켜져요' : '바로 실행돼요'}. 처음 한 번은 Windows가 아래처럼 파란 경고창을 띄울 수 있어요.</p>
  <ol class="steps">
    <li><div class="smartscreen"><b>Windows의 PC 보호</b><span class="ss-body">Microsoft Defender SmartScreen에서 인식할 수 없는 앱의 시작을 차단했습니다.</span><span class="ss-link hl">추가 정보</span><span class="ss-btns"><span>실행 안 함</span></span></div><p>1. 글 아래의 <b>추가 정보</b>를 누르세요</p></li>
    <li><div class="smartscreen"><b>Windows의 PC 보호</b><span class="ss-body">앱: 받은 파일 이름<br>게시자: 알 수 없는 게시자</span><span class="ss-btns"><span class="hl">실행</span><span>실행 안 함</span></span></div><p>2. 새로 생긴 <b>실행</b>을 누르면 끝이에요</p></li>
  </ol>
  <p class="note"><b>관리자가 차단</b>이나 <b>스마트 앱 컨트롤</b>이라고 나오면 컴퓨터 보안 설정이 막은 거예요. 보안 설정은 끄지 말고 학교 정보 담당 선생님께 물어보거나 <a href="/#contact">문의하기</a>로 알려 주세요.</p>
  <p class="note">${w.run.url.includes('-setup-') ? '지우고 싶으면 Windows 설정의 앱 목록에서 제거하세요.' : '지우고 싶으면 받은 .exe 파일을 지우면 끝이에요.'}</p>
</section>`

export function renderDetail(w, { serifHref = '' } = {}) {
  const e = escapeHtml
  const url = `${SITE}/works/${w.slug}/`
  const reel = w.reel ? `<a class="act ghost" href="${e(w.reel)}" target="_blank" rel="noopener">인스타 릴스 보기</a>` : ''
  const size = w.run.size ? `<span class="size">${e(w.run.size)}</span>` : ''
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${renderMeta({ title: `${w.name} | ai.junklab`, description: w.line, url, image: `${SITE}/assets/og/${w.slug}.png` })}
<script>location.replace('/#${w.slug}')</script>
${headLinks(serifHref)}
</head><body>
<div class="wrap">${renderTopBar()}</div>
<main class="detail wrap">
  <div class="d-head"><i class="strip-mark ${w.kind}"></i><span>${KIND_LABEL[w.kind]}</span><span>${formatMonth(w.date)}</span></div>
  <h1>${e(w.name)}</h1>
  <p class="d-line">${e(w.line)}</p>
  <img class="d-shot" src="/${e(w.shot)}" alt="${e(w.name)} 화면" width="1280" height="800">
  <dl class="qa"><dt>문제</dt><dd>${e(w.problem)}</dd><dt>시도</dt><dd>${e(w.attempt)}</dd><dt>결과</dt><dd>${e(w.result)}</dd></dl>
  <div class="d-acts">${mainAction(w)}${size}${reel}</div>
  ${isDownload(w) ? installGuide(w) : ''}
  <a class="back" href="/">다른 작품 보기</a>
</main>
${renderFooter()}
</body></html>
`
}

/** 홈 "노트" 칸 전체. 공개된 노트가 없으면 칸째로 숨긴다. 최신 글이 위 */
export function renderNoteList(notes) {
  const e = escapeHtml
  if (!notes.length) return ''
  return `<section class="works notes" id="notes"><div class="works-head"><h2>노트</h2></div><ul class="note-list">${notes.map((n) => `<li><a href="/notes/${e(n.slug)}/"><time datetime="${e(n.date)}">${e(n.date.replaceAll('-', '.'))}</time><strong>${e(n.title)}</strong>${n.summary ? `<span>${e(n.summary)}</span>` : ''}</a></li>`).join('')}</ul></section>`
}

/** 노트 한 편의 페이지. bodyHtml은 markdownToHtml이 이미 이스케이프한 결과 */
export function renderNotePage(n, bodyHtml, work, { serifHref = '' } = {}) {
  const e = escapeHtml
  const url = `${SITE}/notes/${n.slug}/`
  const image = `${SITE}/assets/og/${work ? work.slug : 'home'}.png`
  const about = work ? `<a href="/#${e(work.slug)}"><span>작품</span><b>${e(work.name)} 보러 가기</b></a>` : ''
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${renderMeta({ title: `${n.title} | ai.junklab`, description: n.summary || n.title, url, image })}
${headLinks(serifHref)}
</head><body>
<div class="wrap">${renderTopBar()}</div>
<main class="note wrap">
  <p class="note-date"><time datetime="${e(n.date)}">${e(n.date.replaceAll('-', '.'))}</time> 연구 노트</p>
  <h1>${e(n.title)}</h1>
  <article class="note-body">${bodyHtml}</article>
  <nav class="note-end" aria-label="이어서 보기">${about}<a href="/#notes"><span>노트</span><b>다른 노트 보기</b></a></nav>
</main>
${renderFooter()}
</body></html>
`
}

const ASK_KINDS = ['고장 났어요', '쓰기 불편해요', '이런 게 있으면 좋겠어요', '연수·강의 문의', '그 밖']

/**
 * 문의 창. 머리글 "문의"(#contact)를 눌러야 열린다. 보내기는 assets/filter.js가 맡는다:
 * data-key(Web3Forms 접근 키)가 있으면 그 서비스로 바로 보내고, 비어 있으면 메일 앱을 내용이 채워진 채로 연다
 */
export function renderContact(works, { key = '' } = {}) {
  const e = escapeHtml
  const options = ['사이트 전체', ...works.map((w) => w.name), '그 밖'].map((n) => `<option>${e(n)}</option>`).join('')
  const kinds = ASK_KINDS.map((k, i) => `<label><input type="radio" name="kind" value="${e(k)}"${i ? '' : ' checked'}><span>${e(k)}</span></label>`).join('')
  return `<dialog class="sheet ask" id="w-contact" aria-labelledby="w-contact-t">
    <div class="strip tool"></div>
    <form method="dialog"><button class="x" aria-label="닫기">×</button></form>
    <div class="s-in">
      <h2 id="w-contact-t">문의하기</h2>
      <p class="c-note">한 줄만 적어도 다 읽어요. 고장 제보부터 수업 아이디어까지 편하게 보내 주세요.</p>
      <form class="c-form" data-key="${e(key)}" data-to="${e(LINKS.mail)}">
        <label class="c-field"><span>어떤 작품인가요</span><select name="work">${options}</select></label>
        <fieldset class="c-kinds"><legend>어떤 내용인가요</legend>${kinds}</fieldset>
        <label class="c-field"><span>내용</span><textarea name="message" rows="6" required placeholder="예) 자리 드래프트를 인쇄하면 긴 이름이 잘려요"></textarea></label>
        <label class="c-field"><span>답장 받을 메일 <small>적지 않아도 돼요</small></span><input name="email" type="email" autocomplete="email"></label>
        <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" hidden>
        <button class="act c-send" type="submit">보내기</button>
        <p class="c-status" role="status"></p>
      </form>
      <p class="c-alt">양식이 안 되면 <a href="mailto:${e(LINKS.mail)}">${e(LINKS.mail)}</a> 로 보내 주세요.</p>
    </div>
  </dialog>`
}

/** 만든 것 맨 뒤에 늘 붙는 "연구 중" 카드: 다음 실험 번호와 404 느낌 빈 화면. 분류 거르기와 상관없이 항상 보인다 */
export function renderNextCard(no) {
  const exp = expNo({ no })
  return `<article class="tag next">
  <div class="strip"></div>
  <div class="shot lost" aria-hidden="true"><b>404</b><span>실험 결과를 아직 찾을 수 없어요</span></div>
  <div class="in">
    <div class="meta"><span><span class="exp">${exp}</span>연구 중</span><span class="live-dot">진행 중</span></div>
    <h3>다음 실험</h3>
    <p>실험실에서 아직 만드는 중이에요</p>
    <div class="acts"><a class="act ghost" href="/#contact">아이디어 보내기</a></div>
  </div>
</article>`
}
