// Display-only bidi rewrite: each line that holds Hebrew gets a direction of its own,
// chosen by which script most of its letters are in (quotes, code spans and links not counted).

export const RLM = '‏'
export const LRM = '‎'
export const RLE = '‫'
export const LRE = '‪'
export const PDF = '‬'

const HE = /(?=\p{L})\p{Script=Hebrew}/gu
const LA = /(?=\p{L})\p{Script=Latin}/gu
const count = (s: string, re: RegExp): number => s.match(re)?.length ?? 0
const hasHe = (s: string): boolean => count(s, HE) > 0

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

const wrapHe = (s: string): string => s.replace(HE_RUN, run => RLE + run + PDF)

// One line's content, after its markdown prefix.
export const content = (s: string): string => {
  if (!hasHe(s)) return s
  const parts = split(s)
  const plain = parts.filter(p => p.kind === 'text').map(p => p.text).join('')
  let he = count(plain, HE)
  let la = count(plain, LA)
  // nothing outside quotes and code: let everything vote
  if (he === 0 && la === 0) [he, la] = [count(s, HE), count(s, LA)]

  if (he >= la) {
    return RLM + RLE + parts.map(p => (p.kind === 'code' && !hasHe(p.text) ? LRE + p.text + PDF : p.text)).join('')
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
        if (count(inner, HE) > count(inner, LA)) return open + RLE + inner + PDF + close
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

export const GUIDANCE = [
  'RTL display mode is on: the person reads Hebrew right-to-left in this interface.',
  'When you answer in Hebrew: start every line with a Hebrew word (never with an English word, a command or a number); put a space on both sides of every English word; never join an English word to a Hebrew one with a hyphen (write "ה API" or "ממשק API", not "ה-API"); put every command, file path, and code identifier in backticks.',
  'When you answer in English: write as usual, and put any Hebrew word or phrase inside quotation marks.',
].join('\n')
