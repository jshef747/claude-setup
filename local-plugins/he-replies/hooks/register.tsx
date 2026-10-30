import type { Register } from 'claude-code'

// The reply half of text-format-he-en: a Hebrew block of a reply (or a slash command's output)
// gets a right-to-left mark at its start, so the app draws it right-aligned, bullets and the
// table's first column on the right. Prompts are left to hebrew-rtl. The terminal is left alone.

const RLM = '\u200F' // right-to-left mark: a strong RTL character that draws nothing
const HAIR = '\u200A' // whitespace to markdown, so **bold** right after the mark still opens
const MARK = RLM + HAIR
const RTL_LETTER = /[\u0590-\u05FF\uFB1D-\uFB4F\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]/
const hasRtl = (s: string): boolean => RTL_LETTER.test(s)

// Hebrew when at least 30% of the words are: a Hebrew sentence full of English terms is,
// an English one with a single Hebrew word is not. Code spans and URLs do not count.
const isHebrew = (s: string): boolean => {
  if (!hasRtl(s)) return false
  const words = s
    .replace(/`[^`]*`/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/https?:\/\/\S+/g, ' ')
    .split(/\s+/)
  const rtl = words.filter(hasRtl).length
  const latin = words.filter(w => !hasRtl(w) && /[A-Za-z]/.test(w)).length
  return rtl > 0 && rtl / (rtl + latin) >= 0.3
}

const BLANK = /^[ \t]*$/
const FENCE = /^ {0,3}(?:(`{3,})[^`]*$|(~{3,}))/ // a backtick fence's info has no backtick
const THEMATIC = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const SETEXT = /^ {0,3}(?:=+|-+)[ \t]*$/
const ATX = /^ {0,3}#{1,6}(?:[ \t]+|$)/
const QUOTE = /^ {0,3}>/
const ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)/
const FOOTNOTE = /^ {0,3}\[\^[^\]\s]+\]:[ \t]*/
const REFDEF = /^ {0,3}\[[^\]]+\]:/
const MATH_FLOW = /^ {0,3}\$\$[^$]*$/
const HTML_END: [RegExp, RegExp | null][] = [
  [/^ {0,3}<(?:script|pre|style|textarea)(?:[\s>]|$)/i, /<\/(?:script|pre|style|textarea)>/i],
  [/^ {0,3}<!--/, /-->/],
  [/^ {0,3}<\?/, /\?>/],
  [/^ {0,3}<![A-Za-z]/, />/],
  [/^ {0,3}<!\[CDATA\[/, /\]\]>/],
  [/^ {0,3}<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:[\s>]|\/>|$)/i, null],
]
const HTML7 = /^ {0,3}(?:<[A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:[^\s"'=<>`]+|'[^']*'|"[^"]*"))?)*\s*\/?>|<\/[A-Za-z][A-Za-z0-9-]*\s*>)\s*$/

const col = (s: string): number => { let c = 0; for (const ch of s) c = ch === '\t' ? c + 4 - (c % 4) : c + 1; return c }
const indentOf = (l: string): number => col(/^[ \t]*/.exec(l)![0])
// a line with `n` columns of leading whitespace removed (tabs expanded as needed)
const dedent = (l: string, n: number): string => {
  let c = 0, k = 0
  while (k < l.length && c < n && (l[k] === ' ' || l[k] === '\t')) { c = l[k] === '\t' ? c + 4 - (c % 4) : c + 1; k++ }
  return ' '.repeat(Math.max(0, c - n)) + l.slice(k)
}
const cells = (l: string): number => {
  let s = l.trim(); if (s.startsWith('|')) s = s.slice(1); if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)
  return s.split(/(?<!\\)\|/).length
}
const isDelimiter = (l: string): boolean => /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/.test(l) && /[|]|^ {0,3}:?-+:?\s*$/.test(l)
const isTableAt = (ls: string[], i: number): boolean =>
  i + 1 < ls.length && ls[i].includes('|') && isDelimiter(ls[i + 1]) && (ls[i + 1].includes('|') || cells(ls[i]) === 1) && cells(ls[i]) === cells(ls[i + 1])

const htmlStart = (l: string, inParagraph: boolean): RegExp | null | undefined => {
  for (const [start, end] of HTML_END) if (start.test(l)) return end
  if (!inParagraph && HTML7.test(l)) return null
  return undefined
}
// can this line start a block that interrupts a paragraph?
const interrupts = (ls: string[], i: number): boolean => {
  const l = ls[i]
  if (BLANK.test(l) || FENCE.test(l) || ATX.test(l) || QUOTE.test(l) || THEMATIC.test(l) || MATH_FLOW.test(l)) return true
  if (htmlStart(l, true) !== undefined) return true
  const m = ITEM.exec(l)
  if (m && m[3] !== '' && !BLANK.test(l.slice(m[0].length)) && (!/\d/.test(m[2]) || /^1[.)]$/.test(m[2]))) return true
  return isTableAt(ls, i)
}

// the mark at the start of a block's text (after a heading's hashes and indentation)
const markLine = (l: string): string => {
  const m = /^ {0,3}(?:#{1,6}[ \t]+|\[[ xX]\][ \t]+)?/.exec(l)! // a task's box stays first
  const rest = l.slice(m[0].length)
  if (rest === '' || rest.startsWith(RLM)) return l
  // GFM reads www. as a link only after ASCII whitespace (micromark)
  return m[0] + (/^www\./i.test(rest) ? RLM + ' ' : MARK) + rest
}
const markHeader = (l: string): string => {
  const m = /^([ \t]*\|?[ \t]*)(.*)$/.exec(l)!
  return m[2].startsWith(RLM) ? l : m[1] + (/^www\./i.test(m[2]) ? RLM + ' ' : MARK) + m[2]
}

// carries a mark inserted into a container's inner line back into the original line
const remap = (orig: string, inner: string, out: string): string => {
  if (out === inner) return orig
  let j = 0; while (j < inner.length && inner[j] === out[j]) j++
  const ins = out.slice(j, j + out.length - inner.length)
  const k = Math.max(orig.length - (inner.length - j), 0)
  return orig.slice(0, k) + ins + orig.slice(k)
}
const nest = (orig: string[], inner: string[], heb: boolean): string[] => {
  const out = fixBlocks(inner, heb)
  return orig.map((o, k) => remap(o, inner[k], out[k]))
}

const fixBlocks = (ls: string[], force?: boolean): string[] => {
  const out: string[] = []
  const decide = (s: string) => force ?? isHebrew(s)
  let i = 0
  while (i < ls.length) {
    const l = ls[i]
    if (BLANK.test(l)) { out.push(l); i++; continue }
    // indented code (never interrupts a paragraph; the paragraph loop below eats those lines)
    if (indentOf(l) >= 4) {
      let e = i + 1
      while (e < ls.length && (BLANK.test(ls[e]) || indentOf(ls[e]) >= 4)) e++
      out.push(...ls.slice(i, e)); i = e; continue
    }
    const f = FENCE.exec(l)
    if (f) {
      const fence = f[1] || f[2]
      const closer = new RegExp('^ {0,3}' + (fence[0] === '`' ? '`' : '~') + '{' + fence.length + ',}[ \\t]*$')
      let e = i + 1
      while (e < ls.length && !closer.test(ls[e])) e++
      out.push(...ls.slice(i, e + 1)); i = e + 1; continue
    }
    if (MATH_FLOW.test(l)) {
      let e = i + 1
      while (e < ls.length && !/^ {0,3}\$\$[ \t]*$/.test(ls[e])) e++
      out.push(...ls.slice(i, e + 1)); i = e + 1; continue
    }
    const html = htmlStart(l, false)
    if (html !== undefined) {
      let e = i
      if (html) { while (e < ls.length && !html.test(ls[e])) e++; e++ } else { while (e < ls.length && !BLANK.test(ls[e])) e++ }
      out.push(...ls.slice(i, Math.min(e, ls.length))); i = e; continue
    }
    if (THEMATIC.test(l)) { out.push(l); i++; continue }
    if (ATX.test(l)) { out.push(decide(l) ? markLine(l) : l); i++; continue }
    if (isTableAt(ls, i)) {
      let e = i + 2
      while (e < ls.length && !BLANK.test(ls[e]) && !(interrupts(ls, e) && !ls[e].includes('|'))) e++
      const rows = ls.slice(i, e)
      out.push(decide(rows.filter((_, k) => k !== 1).join(' ')) ? markHeader(rows[0]) : rows[0], ...rows.slice(1))
      i = e; continue
    }
    if (QUOTE.test(l)) {
      // quote lines, and lazy lines that continue a paragraph inside it
      let e = i + 1
      while (e < ls.length && (QUOTE.test(ls[e]) || (!BLANK.test(ls[e]) && !BLANK.test(ls[e - 1].replace(/^ {0,3}>[ \t]?/, '')) && !interrupts(ls, e)))) e++
      const orig = ls.slice(i, e)
      const inner = orig.map(o => (QUOTE.test(o) ? o.replace(/^ {0,3}> ?/, '') : o))
      out.push(...nest(orig, inner, force ?? isHebrew(inner.join(' '))))
      i = e; continue
    }
    const fn = FOOTNOTE.exec(l)
    if (fn) {
      let e = i + 1
      while (e < ls.length && (BLANK.test(ls[e]) ? e + 1 < ls.length && indentOf(ls[e + 1]) >= 4 : indentOf(ls[e]) >= 4 || !interrupts(ls, e))) e++
      const orig = ls.slice(i, e)
      const inner = [l.slice(fn[0].length), ...orig.slice(1).map(o => dedent(o, 4))]
      const marked = nest(orig.slice(1), inner.slice(1), force ?? isHebrew(inner.join(' ')))
      const first = fixBlocks([inner[0]], force ?? isHebrew(inner.join(' ')))[0]
      out.push(fn[0] + first, ...marked)
      i = e; continue
    }
    const it = ITEM.exec(l)
    if (it) {
      // the whole list: items of the same kind, each item's content processed as its own document
      const kind = (m: RegExpExecArray) => (/\d/.test(m[2]) ? 'o' + m[2].slice(-1) : m[2])
      const k0 = kind(it)
      const items: { orig: string[]; inner: string[] }[] = []
      let e = i
      while (e < ls.length) {
        const m = ITEM.exec(ls[e])
        if (!m || kind(m) !== k0 || THEMATIC.test(ls[e])) break
        const rest = ls[e].slice(m[0].length)
        const pad = col(m[1] + m[2] + m[3]) - col(m[1] + m[2])
        const width = BLANK.test(rest) || pad > 4 ? col(m[1] + m[2]) + 1 : col(m[1] + m[2] + m[3])
        const orig = [ls[e]]
        const inner = [pad > 4 && !BLANK.test(rest) ? dedent(ls[e].slice((m[1] + m[2]).length), 1) : rest]
        e++
        while (e < ls.length) {
          const x = ls[e]
          if (BLANK.test(x)) {
            let n = e; while (n < ls.length && BLANK.test(ls[n])) n++
            if (n < ls.length && indentOf(ls[n]) >= width) { for (; e < n; e++) { orig.push(ls[e]); inner.push('') } continue }
            break
          }
          if (indentOf(x) >= width) { orig.push(x); inner.push(dedent(x, width)); e++; continue }
          // a lazy line continues the item's paragraph
          const prev = inner[inner.length - 1]
          if (!BLANK.test(prev) && !interrupts(ls, e) && !ITEM.test(x) && indentOf(prev) < 4 && !FENCE.test(prev)) { orig.push(x); inner.push(x); e++; continue }
          break
        }
        items.push({ orig, inner })
        // blank lines between items
        let n = e; while (n < ls.length && BLANK.test(ls[n])) n++
        const nm = n < ls.length ? ITEM.exec(ls[n]) : null
        if (n > e && nm && kind(nm) === k0 && !THEMATIC.test(ls[n])) { items[items.length - 1].orig.push(...ls.slice(e, n)); items[items.length - 1].inner.push(...ls.slice(e, n).map(() => '')); e = n }
      }
      const heb = force ?? isHebrew(items.flatMap(x => x.inner).join(' '))
      for (const x of items) out.push(...nest(x.orig, x.inner, heb))
      i = e; continue
    }
    // a paragraph (reference definitions first, then its text), with a setext underline
    let e = i + 1
    while (e < ls.length && !interrupts(ls, e)) e++
    if (e < ls.length && SETEXT.test(ls[e]) && !(ls[e].trim()[0] === '-' && false)) e++
    const para = ls.slice(i, e)
    let s = 0
    while (s < para.length && REFDEF.test(para[s])) s++ // approximate: a definition's title lines are not followed
    const text = para.slice(s)
    out.push(...para.slice(0, s))
    if (text.length) out.push(decide(text.join(' ')) ? markLine(text[0]) : text[0], ...text.slice(1))
    i = e
  }
  return out
}

const fixMarkdown = (input: string): string => fixBlocks(input.replace(/\r\n?/g, '\n').split('\n')).join('\n')

export const register: Register = on => {
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.surface === 'terminal' || !hasRtl(e.props.text)) return next(e)
    return next({ ...e, props: { ...e.props, text: fixMarkdown(e.props.text) } })
  })

  on('ui.render', { component: 'CommandOutput' }, ($, e, next) => {
    if (e.surface === 'terminal' || e.props.isErrored || !hasRtl(e.props.text)) return next(e)
    return next({ ...e, props: { ...e.props, text: fixMarkdown(e.props.text) } })
  })
}
