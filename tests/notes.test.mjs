import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseNote, markdownToHtml, validateNotes } from '../lib/notes.mjs'

const SRC = `---
title: 자리 바꾸는 날의 소란
date: 2026-12-14
work: seat-draft
summary: 왜 자리 뽑기를 쇼로 만들었나
---
## 무엇이 불편했나

첫 문단 **굵게** 와 [링크](https://x.test/a)

> AI에게 한 말

- 하나
- 둘

![화면](/assets/shots/seat-draft.jpg)
`

test('머리말과 본문을 나눈다', () => {
  const n = parseNote(SRC, 'why-seat.md')
  assert.equal(n.slug, 'why-seat')
  assert.equal(n.title, '자리 바꾸는 날의 소란')
  assert.equal(n.date, '2026-12-14')
  assert.equal(n.work, 'seat-draft')
  assert.equal(n.draft, false)
  assert.match(n.body, /^## 무엇이 불편했나/)
})

test('draft: true면 초안', () => assert.equal(parseNote(SRC.replace('summary', 'draft: true\nsummary'), 'a.md').draft, true))

test('쉬운 마크다운만 바꾼다', () => {
  const h = markdownToHtml(parseNote(SRC, 'a.md').body)
  assert.match(h, /<h2>무엇이 불편했나<\/h2>/)
  assert.match(h, /<p>첫 문단 <strong>굵게<\/strong> 와 <a href="https:\/\/x.test\/a">링크<\/a><\/p>/)
  assert.match(h, /<blockquote><p>AI에게 한 말<\/p><\/blockquote>/)
  assert.match(h, /<ul><li>하나<\/li><li>둘<\/li><\/ul>/)
  assert.match(h, /<img src="\/assets\/shots\/seat-draft.jpg" alt="화면" loading="lazy">/)
})

test('HTML과 위험한 링크는 글자로 남긴다', () => {
  const h = markdownToHtml('<script>x</script> [a](javascript:alert(1))')
  assert.doesNotMatch(h, /<script>|href="javascript/)
  assert.match(h, /&lt;script&gt;/)
})

test('검사: 날짜 형식과 있는 작품만', () => {
  const ok = parseNote(SRC, 'why-seat.md')
  assert.doesNotThrow(() => validateNotes([ok], ['seat-draft']))
  assert.throws(() => validateNotes([{ ...ok, date: '2026-12' }], ['seat-draft']), /date/)
  assert.throws(() => validateNotes([{ ...ok, work: 'nope' }], ['seat-draft']), /work/)
  assert.throws(() => validateNotes([{ ...ok, slug: 'Bad Name' }], ['seat-draft']), /파일 이름/)
})
