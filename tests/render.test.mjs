import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, renderCard, renderDetail, renderMeta, formatMonth, serifFontHref, renderTopBar, renderContact, renderNextCard } from '../lib/render.mjs'

const web = {
  slug: 'seat-draft', name: '자리 드래프트', kind: 'tool', date: '2026-12',
  line: '자리 뽑기를 농구 드래프트 중계로', problem: '불만', attempt: '쇼', result: '환호',
  run: { type: 'web', url: 'https://aijunklab.github.io/seat-draft/' }, reel: null, shot: 'assets/shots/seat-draft.jpg',
}
const dl = { ...web, slug: 'pizza-catch', kind: 'play', run: { type: 'download', url: 'https://github.com/x/y.exe', size: '80.1MB' } }

test('escape', () => assert.equal(escapeHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;'))
test('카드: 웹은 바로 실행 설치형은 내려받기', () => {
  assert.match(renderCard(web), />바로 실행</)
  assert.match(renderCard(dl), />내려받기</)
  assert.doesNotMatch(renderCard(dl), /Windows용/)
})
test('카드: 분류 색 띠와 data-k', () => assert.match(renderCard(web), /data-k="tool"/))
test('카드: 이름의 특수문자는 글자로', () => assert.match(renderCard({ ...web, name: 'A<B & "C"' }), /A&lt;B &amp; &quot;C&quot;/))
test('카드: 만든 과정 링크 대신 이름을 누르면 설명창이 열린다', () => {
  const h = renderCard(web)
  assert.doesNotMatch(h, /만든 과정/)
  assert.match(h, /<button[^>]*data-open="w-seat-draft"[^>]*>자리 드래프트<\/button>/)
  assert.match(h, /<dialog[^>]*id="w-seat-draft"/)
})
test('설명창: 소개와 문제 시도 결과와 닫기 버튼', () => {
  const h = renderCard(web)
  for (const k of ['문제', '시도', '결과']) assert.match(h, new RegExp(`<dt>${k}</dt>`))
  assert.match(h, /aria-label="닫기"/)
  assert.match(h, /설치 없이/)
})
test('설명창: 설치형에만 설치 안내와 용량', () => {
  assert.match(renderCard(dl), /추가 정보/)
  assert.match(renderCard(dl), /80\.1MB/)
  assert.doesNotMatch(renderCard(web), /추가 정보/)
})
test('바닥글: 쉼표 없이 무료 안내는 줄을 바꾼다', async () => {
  const { renderFooter } = await import('../lib/render.mjs')
  const f = renderFooter()
  assert.doesNotMatch(f, /무료이고,/)
  assert.match(f, /<br>모두 무료이고/)
})
test('상세: 문제/시도/결과 세 줄', () => {
  const h = renderDetail(web)
  for (const k of ['문제', '시도', '결과']) assert.match(h, new RegExp(`<dt>${k}</dt>`))
})
test('설치 안내는 내려받기 버튼 바로 아래, 카드에도 한 줄', () => {
  const html = renderCard(dl)
  const [card, sheet] = html.split('<dialog')
  assert.match(card, /class="dl-help" data-open="w-[^>]*>설치 안내</)
  assert.match(sheet, /그래도 계속/)
  assert.ok(sheet.indexOf('s-acts') < sheet.indexOf('class="install"') && sheet.indexOf('class="install"') < sheet.indexOf('s-shot'))
  assert.equal(html.match(/class="install"/g).length, 1)
  assert.doesNotMatch(renderCard(web), /dl-help/)
})

test('누른 횟수 줄은 카드에만 숨긴 채로, 실험 중이면 없음', () => {
  assert.match(renderCard(web).split('<dialog')[0], /class="hits" data-say="명이 실행했어요" hidden/)
  assert.match(renderCard(dl), /data-say="명이 내려받았어요"/)
  assert.equal(renderCard(web).match(/class="hits"/g).length, 1)
  assert.doesNotMatch(renderCard({ ...web, wip: true }), /class="hits"/)
})

test('상세: 설치형에만 설치 안내', () => {
  assert.match(renderDetail(dl), /추가 정보/)
  assert.doesNotMatch(renderDetail(web), /추가 정보/)
})
test('상세: reel이 없으면 릴스 버튼 없음', () => assert.doesNotMatch(renderDetail(web), /인스타 릴스 보기/))
test('상세: reel이 있으면 릴스 버튼', () => assert.match(renderDetail({ ...web, reel: 'https://www.instagram.com/reel/x/' }), /인스타 릴스 보기/))
test('메타: og:image는 절대 주소', () => assert.match(renderDetail(web), /og:image" content="https:\/\/aijunklab\.github\.io\/assets\/og\/seat-draft\.png"/))
test('메타 속성 안의 따옴표 이스케이프', () => assert.match(renderMeta({ title: 'a"b', description: '', url: 'u', image: 'i' }), /a&quot;b/))
test('월 표기', () => assert.equal(formatMonth('2026-12'), '2026년 12월'))
test('명조 글꼴은 쓰는 글자만', () => {
  const u = serifFontHref('만든 것 만든')
  assert.match(u, /family=Black\+Han\+Sans/)
  assert.match(u, /text=/)
  assert.equal(new URL(u).searchParams.get('text'), '만든 것')
})
test('설명창은 카드 밖 형제로 둔다 (분류로 카드를 숨겨도 열리게)', () => {
  const h = renderCard(web)
  assert.ok(h.indexOf('</article>') < h.indexOf('<dialog'))
})
test('상세 쪽은 사람이 열면 홈의 설명창 주소로 보낸다 (미리보기 이미지는 그대로)', () => {
  const h = renderDetail(web)
  assert.match(h, /location\.replace\('\/#seat-draft'\)/)
  assert.match(h, /og:image/)
})
const game = { ...dl, howto: { hotkey: 'Ctrl + Shift + F', steps: ['창이 뜨지 않아요', '알림이 뜨면 준비 끝'], keys: [['Space', '깃발 들기']], tips: ['다른 창을 누르면 사라져요'] } }
test('게임 방법: 설명창에 시작 단계와 키 표와 팁', () => {
  const h = renderCard(game)
  assert.match(h, /게임 방법/)
  assert.match(h, /<ol class="how-steps">\s*<li>창이 뜨지 않아요<\/li>/)
  assert.match(h, /<kbd>Space<\/kbd>/)
  assert.match(h, /다른 창을 누르면 사라져요/)
})
test('게임 방법: 카드에는 단축키 안내를 따로 두지 않는다 (설명창에서 충분)', () => assert.doesNotMatch(renderCard(game), /class="hint"/))
test('게임 방법이 없으면 섹션도 없음', () => assert.doesNotMatch(renderCard(web), /게임 방법|class="hint"/))
test('설명창: 버전과 마지막 업데이트 (없으면 만든 달)', () => {
  assert.match(renderCard({ ...dl, version: '1.2.0', updated: '2027-01' }), /버전 1\.2\.0[\s\S]*2027년 1월 업데이트/)
  assert.match(renderCard(web), /2026년 12월 업데이트/)
  assert.doesNotMatch(renderCard(web), /버전/)
})
test('설명창: 업데이트 기록은 최신순으로 날짜와 함께', () => {
  const html = renderCard({ ...web, changes: [['2026-12-01', '첫 고침'], ['2026-12-14', '버그 수정']] })
  assert.match(html, /업데이트 기록[\s\S]*2026\.12\.14[\s\S]*버그 수정[\s\S]*2026\.12\.01/)
  assert.doesNotMatch(renderCard(web), /업데이트 기록/)
})
test('demo 작품: 둘러보기 버튼과 배포 계획 없음 안내', () => {
  const html = renderCard({ ...web, run: { type: 'demo', url: 'https://aijunklab.github.io/demo/fitness/' } })
  assert.match(html, />둘러보기</)
  assert.match(html, /가짜 데이터로 둘러보는 데모/)
  assert.match(html, /배포 계획 없음/)
  assert.doesNotMatch(html, /바로 실행|내려받기/)
})
test('설명창: 수업에서 쓰는 장면 한 줄 (카드에는 없음)', () => {
  const html = renderCard({ ...web, usage: '자리 바꾸는 날 10분' })
  const [card, sheet] = html.split('<dialog')
  assert.doesNotMatch(card, /자리 바꾸는 날/)
  assert.match(sheet, /class="s-use"[\s\S]*수업에서는[\s\S]*자리 바꾸는 날 10분/)
})
test('설명창: 노트가 있으면 만든 이야기 링크', () => {
  assert.match(renderCard(web, { slug: 'why-seat', title: '왜' }), /href="\/notes\/why-seat\/"[^>]*>만든 이야기 읽기/)
  assert.doesNotMatch(renderCard(web), /만든 이야기/)
})
test('머리글: 만든 것·노트·문의 (인스타그램 버튼 없음)', () => {
  const h = renderTopBar()
  assert.match(h, /href="\/#works"[^>]*>만든 것<[\s\S]*href="\/#notes"[^>]*>노트<[\s\S]*href="\/#contact"[^>]*>문의</)
  assert.doesNotMatch(h, /인스타그램/)
})
test('문의 창: 누르면 열리는 dialog, 작품 목록과 내용 종류', () => {
  const h = renderContact([web, dl])
  assert.match(h, /<dialog class="sheet ask" id="w-contact"/)
  assert.match(h, /<option>자리 드래프트<\/option>/)
  for (const k of ['고장 났어요', '쓰기 불편해요', '이런 게 있으면 좋겠어요', '연수·강의 문의']) assert.match(h, new RegExp(k))
  assert.match(h, /<textarea[^>]*name="message"[^>]*required/)
  assert.match(h, /name="email" type="email"/)
  assert.match(h, /한 줄만 적어도/)
  assert.match(h, /name="botcheck"[^>]*hidden|hidden[^>]*name="botcheck"/)
})
test('카드: 실험 번호 세 자리, 테이프와 도장은 없다', () => {
  const h = renderCard({ ...web, no: 4 })
  assert.match(h, /<span class="exp">EXP-004<\/span>/)
  assert.doesNotMatch(h, /class="tape"|class="stamp/)
})
test('연구 중 카드: 다음 번호 404 느낌 아이디어 보내기는 문의 창으로', () => {
  const h = renderNextCard(5)
  assert.match(h, /<article class="tag next"/)
  assert.match(h, /EXP-005/)
  assert.match(h, /404/)
  assert.match(h, /연구 중/)
  assert.match(h, /href="\/#contact"/)
  assert.doesNotMatch(h, /data-k=/) // 분류 거르기에 숨지 않는다
})
test('설명창에도 실험 번호', () => assert.match(renderCard({ ...web, no: 12 }), /class="s-kind">EXP-012/))
test('실험 중 작품: 실행 버튼 대신 눌리지 않는 실험 중 칸 (도장 없음)', () => {
  const h = renderCard({ ...web, wip: true })
  assert.match(h, /<span class="act wip" aria-disabled="true">실험 중<\/span>/)
  assert.doesNotMatch(h, />바로 실행</)
  assert.doesNotMatch(h, new RegExp(web.run.url.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')))
  assert.doesNotMatch(h, /class="wip"/)
  assert.doesNotMatch(renderCard(web), /실험 중/)
})

test('설치형은 앱 목록에서 제거하라고 안내한다', () => {
  const dl = (url) => renderCard({ ...web, run: { type: 'download', url, size: '1MB' } })
  assert.match(dl('https://x.kr/a-setup-1.0.0.exe'), /앱 목록에서 제거/)
  assert.match(dl('https://x.kr/a-portable.exe'), /파일을 지우면 끝/)
})

test('pdf 작품은 문제편과 해설편 버튼 두 개, 실행 파일 안내는 없음', () => {
  const h = renderCard({ ...web, run: { type: 'pdf', url: 'https://x/q.pdf', guide: 'https://x/g.pdf', size: '5MB' } })
  assert.match(h, /href="https:\/\/x\/q\.pdf" download="[^"]+ 문제편\.pdf"/)
  assert.match(h, /href="https:\/\/x\/g\.pdf" download="[^"]+ 해설편\.pdf"/)
  assert.doesNotMatch(h, /추가 정보|Windows/)
})
