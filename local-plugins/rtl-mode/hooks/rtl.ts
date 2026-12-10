// Display-only bidi rewrite: each line that holds Hebrew gets a direction of its own,
// chosen by which script most of its letters are in (quotes, code spans and links not counted).

export const RLM = '‏'
export const LRM = '‎'
export const RLE = '‫'
export const LRE = '‪'
export const PDF = '‬'
export const LRI = '⁦'
export const RLI = '⁧'
export const PDI = '⁩'

const HE = /(?=\p{L})\p{Script=Hebrew}/gu
const LA = /(?=\p{L})\p{Script=Latin}/gu
const count = (s: string, re: RegExp): number => s.match(re)?.length ?? 0
export const hasHe = (s: string): boolean => count(s, HE) > 0

// Code span, markdown link or image, bare URL, quotation. A `"` next to a letter or digit is
// not a quote mark, so the gershayim in an abbreviation (צה"ל) stays text.
const TOKEN =
  /(?<code>(`+)[^`]*?\2)|(?<link>!?\[[^\]\n]*\]\([^)\s]*\))|(?<url>https?:\/\/[^\s)]+)|(?<quote>(?<![\p{L}\p{N}])"[^"\n]*"(?![\p{L}\p{N}])|“[^”\n]*”|«[^»\n]*»)/gu

// A Hebrew stretch: from a Hebrew letter to the last one before a Latin letter, plus the
// punctuation that ends it.
const HE_RUN = /\p{Script=Hebrew}(?:[^\p{Script=Latin}`\n]*\p{Script=Hebrew})?[.,:;!?]*/gu

type Part = { kind: 'text' | 'code' | 'link' | 'url' | 'quote'; text: string }

const split = (s: string): Part[] => {
  const parts: Part[] = []
  let at = 0
  for (const m of s.matchAll(TOKEN)) {
    if (m.index > at) parts.push({ kind: 'text', text: s.slice(at, m.index) })
    const g = m.groups!
    const kind = g.code ? 'code' : g.link ? 'link' : g.url ? 'url' : 'quote'
    parts.push({ kind, text: m[0] })
    at = m.index + m[0].length
  }
  if (at < s.length) parts.push({ kind: 'text', text: s.slice(at) })
  return parts
}

// An English stretch: from a Latin letter to the last Latin letter or digit, keeping the spaces
// and joiners inside it (Reduce Motion, iOS 18, trip-spend-tracker#45). A colon or comma ends it.
const LA_RUN = /\p{Script=Latin}(?:[\p{Script=Latin}\p{N}_\-./#@+&'’* ]*[\p{Script=Latin}\p{N}])?/gu

// Isolates, not embeddings: the text around an isolate sees it as one neutral mark, so a colon,
// period or bracket between two English stretches takes the line's direction instead of joining them.
const wrapHe = (s: string): string => s.replace(HE_RUN, run => RLI + run + PDI)

// A Hebrew line: each English stretch, code span and link is isolated left to right. Stretches with
// only spaces between them stay one phrase, so `npm test` or "merge commit" reads as written.
const rtlParts = (parts: Part[]): string => {
  const items: { ltr: boolean; s: string }[] = []
  for (const p of parts) {
    if (p.kind !== 'text' && p.kind !== 'quote') {
      items.push({ ltr: !hasHe(p.text), s: p.text })
      continue
    }
    let at = 0
    for (const m of p.text.matchAll(LA_RUN)) {
      if (m.index > at) items.push({ ltr: false, s: p.text.slice(at, m.index) })
      items.push({ ltr: true, s: m[0] })
      at = m.index + m[0].length
    }
    if (at < p.text.length) items.push({ ltr: false, s: p.text.slice(at) })
  }
  let out = ''
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!
    if (!it.ltr) {
      out += it.s
      continue
    }
    let s = it.s
    while (items[i + 2]?.ltr && /^[ \t]+$/.test(items[i + 1]!.s)) {
      s += items[i + 1]!.s + items[i + 2]!.s
      i += 2
    }
    out += LRI + s + PDI
  }
  return out
}

// One line's content, after its markdown prefix.
export const content = (s: string): string => {
  if (!hasHe(s)) return s
  const parts = split(s)
  const plain = parts.filter(p => p.kind === 'text').map(p => p.text).join('')
  let he = count(plain, HE)
  let la = count(plain, LA)
  // nothing outside quotes and code: let everything vote
  if (he === 0 && la === 0) [he, la] = [count(s, HE), count(s, LA)]

  // A line that opens with a Hebrew letter reads RTL even when English words outnumber it.
  const first = /\p{L}/u.exec(plain || s)?.[0] ?? ''
  if (he >= la || hasHe(first)) {
    return RLM + RLE + rtlParts(parts)
  }
  return (
    LRM +
    LRE +
    parts
      .map(p => {
        if (p.kind === 'text') return wrapHe(p.text)
        if (p.kind !== 'quote') return p.text
        const open = p.text.slice(0, 1)
        const inner = p.text.slice(1, -1)
        const close = p.text.slice(-1)
        if (count(inner, HE) > count(inner, LA)) return open + RLI + inner + PDI + close
        return open + wrapHe(inner) + close
      })
      .join('')
  )
}

// Blockquote marks, heading hashes, bullets, numbering, task boxes and indentation.
const PREFIX = /^(?:[ \t]*(?:>[ \t]?|#{1,6}(?=[ \t]|$)[ \t]*|[-*+][ \t]+|\d{1,9}[.)][ \t]+|\[[ xX]\][ \t]+))*[ \t]*/
const FENCE = /^ {0,3}(`{3,}|~{3,})/
const DELIM = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/

const line = (l: string): string => {
  const p = PREFIX.exec(l)![0]
  return p + content(l.slice(p.length))
}

const row = (l: string): string =>
  l
    .split(/(?<!\\)\|/)
    .map(cell => {
      const ws = /^\s*/.exec(cell)![0]
      return ws + content(cell.slice(ws.length))
    })
    .join('|')

export const rtl = (text: string): string => {
  if (!hasHe(text)) return text
  const ls = text.split('\n')
  let fence: string | null = null
  let inTable = false
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i]!
    const f = FENCE.exec(l)
    if (fence) {
      if (f && f[1]![0] === fence[0] && f[1]!.length >= fence.length && l.trim() === f[1]) fence = null
      continue
    }
    if (f) {
      fence = f[1]!
      inTable = false
      continue
    }
    const next = ls[i + 1]
    if (!inTable && l.includes('|') && next !== undefined && next.includes('|') && DELIM.test(next)) inTable = true
    else if (inTable && (!l.trim() || !l.includes('|'))) inTable = false
    ls[i] = inTable ? row(l) : line(l)
  }
  return ls.join('\n')
}
