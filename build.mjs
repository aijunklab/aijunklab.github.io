import { build } from './lib/build.mjs'

try {
  // --drafts: 초안 노트까지 만들어 미리 본다. 이 상태로 커밋하지 말고 올리기 전엔 그냥 npm run build를 다시 돌린다
  const r = build(process.cwd(), { drafts: process.argv.includes('--drafts') })
  console.log(`카드 ${r.cards}개, 상세 ${r.pages.length}쪽, 노트 ${r.notes}편`)
} catch (e) {
  console.error(`빌드 실패: ${e.message}`)
  process.exit(1)
}
