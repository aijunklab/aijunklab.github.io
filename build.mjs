import { build } from './lib/build.mjs'

try {
  const r = build(process.cwd())
  console.log(`카드 ${r.cards}개, 상세 ${r.pages.length}쪽`)
} catch (e) {
  console.error(`빌드 실패: ${e.message}`)
  process.exit(1)
}
