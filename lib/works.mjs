export const KIND_LABEL = { tool: '교사 도구', play: '딴짓' }

const TEXT_FIELDS = ['slug', 'name', 'line', 'problem', 'attempt', 'result', 'shot']

/** works.json을 검사하고 최신순으로 정렬한 새 배열을 돌려준다. 틀리면 어느 작품의 어느 항목인지 말하며 멈춘다 */
export function validateWorks(list) {
  if (!Array.isArray(list)) throw new Error('works.json은 배열이어야 해요')
  const seen = new Set()
  const out = list.map((w, i) => {
    const who = (w && typeof w.slug === 'string' && w.slug) || `${i + 1}번째 작품`
    const fail = (field, why) => { throw new Error(`${who}: ${field} ${why}`) }
    for (const f of TEXT_FIELDS) if (typeof w[f] !== 'string' || !w[f].trim()) fail(f, '항목이 비어 있어요')
    // 쉼표 많은 문장은 AI가 쓴 티가 나서 문구에는 쓰지 않는다
    for (const f of ['name', 'line', 'problem', 'attempt', 'result']) if (w[f].includes(',')) fail(f, '쉼표 없이 써 주세요')
    if (w.usage !== undefined && !(typeof w.usage === 'string' && w.usage.trim() && !w.usage.includes(','))) fail('usage', '는 쉼표 없는 한 줄이어야 해요')
    if (w.wip !== undefined && typeof w.wip !== 'boolean') fail('wip', '는 true 또는 false여야 해요')
    if (w.howto !== undefined) checkHowto(w.howto, fail)
    if (w.changes !== undefined && !(Array.isArray(w.changes) && w.changes.every((c) => Array.isArray(c) && c.length === 2 && /^\d{4}-\d{2}-\d{2}$/.test(c[0]) && typeof c[1] === 'string' && c[1].trim() && !c[1].includes(',')))) fail('changes', '는 [YYYY-MM-DD, 쉼표 없는 문구] 목록이어야 해요')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug)) fail('slug', '는 영어 소문자·숫자·하이픈만 써요')
    if (seen.has(w.slug)) fail('slug', '가 중복이에요')
    seen.add(w.slug)
    if (!(w.kind in KIND_LABEL)) fail('kind', `는 ${Object.keys(KIND_LABEL).join(' 또는 ')}여야 해요`)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(w.date ?? '')) fail('date', '는 YYYY-MM 형식이어야 해요')
    if (w.updated !== undefined && !/^\d{4}-(0[1-9]|1[0-2])$/.test(w.updated)) fail('updated', '는 YYYY-MM 형식이어야 해요')
    if (w.version !== undefined && !/^\d+\.\d+\.\d+$/.test(w.version)) fail('version', '은 1.0.0 형식이어야 해요')
    const run = w.run ?? {}
    if (!['web', 'download', 'demo', 'pdf'].includes(run.type)) fail('run.type', '은 web·download·demo·pdf 중 하나여야 해요')
    if (typeof run.url !== 'string' || !run.url.startsWith('https://')) fail('run.url', '은 https://로 시작해야 해요')
    if (run.type === 'download' && !(typeof run.size === 'string' && run.size.trim())) fail('run.size', '가 필요해요')
    if (run.type === 'pdf' && !(typeof run.guide === 'string' && run.guide.startsWith('https://') && typeof run.size === 'string' && run.size.trim())) fail('run', '의 pdf는 guide(https:// 해설편 주소)와 size가 필요해요')
    if (w.reel != null && !(typeof w.reel === 'string' && w.reel.startsWith('https://'))) fail('reel', '은 https:// 주소나 null이어야 해요')
    return { ...w, run: { ...run } }
  })
  return out.sort((a, b) => b.date.localeCompare(a.date))
}

const isText = (s) => typeof s === 'string' && s.trim() !== ''
// 게임 방법(선택): hotkey 시작 단축키, steps 시작 순서, keys [키, 동작] 표, tips 알아 둘 점
function checkHowto(h, fail) {
  const texts = [h?.hotkey, ...(Array.isArray(h?.steps) ? h.steps : [null]), ...(Array.isArray(h?.tips) ? h.tips : [null]),
    ...(Array.isArray(h?.keys) ? h.keys.flatMap((k) => (Array.isArray(k) && k.length === 2 ? k : [null])) : [null])]
  if (!texts.every(isText)) fail('howto', '모양이 맞지 않아요 (hotkey 글자, steps·tips 글자 배열, keys [키, 동작] 배열)')
  if (texts.some((t) => t.includes(','))) fail('howto', '쉼표 없이 써 주세요')
}
