// 연구 노트: notes/<이름>.md 하나가 글 하나. 맨 위 --- 사이에 title·date·work·summary·draft를 적는다.
// 본문은 쉬운 마크다운만 읽는다(## ###, 문단, - 목록, > 인용, ![사진](주소), [링크](주소), **굵게**). HTML은 글자 그대로 보인다.
import { escapeHtml as e } from './render.mjs'

export function parseNote(text, file) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text)
  const meta = {}
  for (const line of (m?.[1] ?? '').split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return {
    slug: file.replace(/\.md$/, ''),
    title: meta.title ?? '',
    date: meta.date ?? '',
    work: meta.work || null,
    summary: meta.summary ?? '',
    draft: meta.draft === 'true',
    body: (m?.[2] ?? text).trim(),
  }
}

export function validateNotes(notes, workSlugs) {
  for (const n of notes) {
    const fail = (k, msg) => { throw new Error(`노트 ${n.slug}: ${k}${msg}`) }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.slug)) fail('파일 이름', '은 소문자·숫자·하이픈만 써요')
    if (!n.title) fail('title', '이 필요해요')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date)) fail('date', '는 YYYY-MM-DD 형식이어야 해요')
    if (n.work && !workSlugs.includes(n.work)) fail('work', '는 works.json에 있는 작품이어야 해요')
  }
  return [...notes].sort((a, b) => b.date.localeCompare(a.date))
}

const safeUrl = (u) => (/^(https:\/\/|\/)/.test(u) ? u : null)

function inline(s) {
  return e(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, text, url) => {
      const ok = safeUrl(url.replaceAll('&amp;', '&'))
      return ok ? `<a href="${e(ok)}">${text}</a>` : all
    })
}

export function markdownToHtml(md) {
  const out = []
  // 빈 줄로 나눈 덩어리 하나 = 제목·문단·목록·인용·사진 하나
  for (const block of md.split(/\r?\n\s*\r?\n/).map((b) => b.trim()).filter(Boolean)) {
    const lines = block.split(/\r?\n/)
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block)
    if (img && safeUrl(img[2])) out.push(`<img src="${e(img[2])}" alt="${e(img[1])}" loading="lazy">`)
    else if (block.startsWith('### ')) out.push(`<h3>${inline(block.slice(4))}</h3>`)
    else if (block.startsWith('## ')) out.push(`<h2>${inline(block.slice(3))}</h2>`)
    else if (lines.every((l) => l.startsWith('- '))) out.push(`<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`)
    else if (lines.every((l) => l.startsWith('>'))) out.push(`<blockquote><p>${lines.map((l) => inline(l.replace(/^>\s?/, ''))).join('<br>')}</p></blockquote>`)
    else out.push(`<p>${lines.map(inline).join('<br>')}</p>`)
  }
  return out.join('\n')
}
