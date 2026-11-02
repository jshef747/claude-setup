import type { Register } from 'claude-code'

// Hebrew in the desktop app. A mod cannot set CSS, so this works with how the app draws:
//
// - A reply (and a slash command's output) is markdown the app draws itself, and each block
//   (paragraph, heading, list, quote, table) takes its direction from its first strong
//   character. A Hebrew block that opens with an English word is drawn left-to-right. So a
//   Hebrew block gets a right-to-left mark at its start, nothing else: the app then draws it
//   right-aligned, with bullets and the table's first column on the right, and lays out the
//   English words and punctuation inside it by itself.
// - The app's own prompt row is always left-to-right, and so is a Text a mod draws. So a
//   Hebrew prompt is drawn as rows of separate words that flow from the right and wrap by
//   themselves. A prompt with an attached image keeps the app's row: only that row shows
//   images, and a mod cannot draw them.
// - The terminal lays bidirectional text out itself: nothing is changed there.

const RLM = '\u200F' // right-to-left mark: a strong RTL character that draws nothing
const HAIR = '\u200A' // whitespace to markdown, so **bold** right after the mark still opens
const MARK = RLM + HAIR
const RLI = '\u2067' // right-to-left isolate ... PDI: RTL order inside a left-to-right line
const PDI = '\u2069'
const NBSP = '\u00A0'
const RTL_LETTER = /[\u0590-\u05FF\uFB1D-\uFB4F\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]/
// translucent Claude orange; the desktop does not map theme keys for backgrounds
const BUBBLE = 'rgba(215,119,87,0.18)'
// blocks the host adds to a prompt's text (the app's row hides them); a tag the person typed stays
const CONTEXT_BLOCK = /<(system-reminder|artifact-view-context|local-command-caveat|command-name|command-message|command-args|local-command-stdout)\b[^>]*>[\s\S]*?<\/\1>/g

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

// A Hebrew line of a prompt as the pieces its row is laid out from: each Hebrew word, and each
// run of other words ("Claude Code", "ב-Claude Code") so that run keeps its own order. A word
// that ends in a non-Hebrew letter leaves the run open; one that starts with one joins it.
const rtlUnits = (line: string): string[] => {
  const units: string[] = []
  let open = false // the last unit ends in a run of non-Hebrew words
  for (const word of line.split(/\s+/)) {
    if (word === '') continue
    const strong = word.match(/[\p{L}]/gu) ?? []
    const first = strong[0], last = strong[strong.length - 1]
    if (open && !(first && hasRtl(first))) units[units.length - 1] += ' ' + word
    else units.push(word)
    open = !(last && hasRtl(last))
  }
  return units
}

// Which prompts carry an image. A prompt appended while the plugin runs is recorded by its row
// id as it is kept (session.append); one kept before (an earlier session, a reload) is looked up
// by its text in the conversation, read once. Unknown means the app's row, which shows images.
type ApiBlock = { type: string; text?: string }
const imageByRow = new Map<string, boolean>()
const normalize = (t: string): string => t.replace(CONTEXT_BLOCK, '').replace(/\r\n?/g, '\n').trim()
let imageByText: Promise<Map<string, boolean>> | undefined
const readImageByText = async ($: { session: { messages: (a: { as: 'api' }) => Promise<unknown> } }): Promise<Map<string, boolean>> => {
  const map = new Map<string, boolean>()
  const all = await $.session.messages({ as: 'api' })
  if (!Array.isArray(all)) return map
  for (const m of all as { role: string; content: unknown }[]) {
    if (m.role !== 'user' || !Array.isArray(m.content)) continue
    const blocks = m.content as ApiBlock[]
    const withImage = blocks.some(b => b.type === 'image')
    const texts = blocks.filter(b => b.type === 'text' && typeof b.text === 'string').map(b => b.text as string)
    for (const t of [texts.join('\n'), ...texts]) {
      const k = normalize(t)
      map.set(k, (map.get(k) ?? false) || withImage)
    }
  }
  return map
}
const hasImage = async (
  $: { session: { messages: (a: { as: 'api' }) => Promise<unknown> } },
  row: string,
  text: string,
): Promise<boolean | undefined> => {
  const byRow = imageByRow.get(row)
  if (byRow !== undefined) return byRow
  imageByText ??= readImageByText($)
  return (await imageByText).get(normalize(text))
}

export const register: Register = on => {
  on('session.append', { door: 'prompt' }, ($, e, next) => {
    const content = (e.message as { content?: unknown }).content
    imageByRow.set(e.uuid, Array.isArray(content) && (content as ApiBlock[]).some(b => b.type === 'image'))
    // the row may have been drawn before it was kept: draw it again, now that it is known
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.surface === 'terminal' || !hasRtl(e.props.text)) return next(e)
    return next({ ...e, props: { ...e.props, text: fixMarkdown(e.props.text) } })
  })

  on('ui.render', { component: 'CommandOutput' }, ($, e, next) => {
    if (e.surface === 'terminal' || e.props.isErrored || !hasRtl(e.props.text)) return next(e)
    return next({ ...e, props: { ...e.props, text: fixMarkdown(e.props.text) } })
  })

  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (e.surface === 'terminal') return next(e)
    const shown = e.props.text.replace(CONTEXT_BLOCK, '').replace(/\r\n?/g, '\n').trim()
    const lines = shown.split('\n')
    // the person's own prompt, typed here or sent from a phone or the SDK
    const isPrompt =
      e.surface === 'desktop' && ['composer', 'bridge', 'sdk'].includes(e.props.origin.kind) && !e.props.task && !e.props.from && shown !== ''
    // a Text holds at most 10,000 characters and a tree is bounded: a huge prompt keeps the app's row
    const fits = shown.length <= 20000 && lines.every(l => l.length <= 5000)

    // The app's row: a notification, another party's message, a prompt with an image (or one
    // not known yet), a huge one, another surface. It is left-to-right, so each Hebrew line is
    // isolated to keep its own order.
    if (!isPrompt || !fits || (await hasImage($, e.requestId, e.props.text)) !== false) {
      if (!hasRtl(e.props.text)) return next(e)
      const text = e.props.text
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map(l => (isHebrew(l) ? RLI + l + PDI : l))
        .join('\n')
      return next({ ...e, props: { ...e.props, text } })
    }

    // Our own bubble. A Hebrew line is a row of words drawn from the right (row-reverse) that
    // wraps by itself, so every wrapped line starts at the right edge; each word is isolated,
    // so its punctuation lands on the correct side. Other lines are one Text, from the left.
    const { Box, Text } = $.ui.resolve(e)
    const hebrew = isHebrew(shown)
    const side = hebrew ? 'flex-end' : 'flex-start'
    const rows = lines.map((line, i) =>
      isHebrew(line) ? (
        <Box key={'r' + i} flexDirection="row-reverse" flexWrap="wrap" alignSelf="flex-end">
          {rtlUnits(line).map(unit => (
            <Text>{NBSP + RLI + unit + PDI}</Text>
          ))}
        </Box>
      ) : (
        <Box key={'r' + i} alignSelf={line.trim() === '' ? side : 'flex-start'}>
          <Text>{line.trimEnd() || ' '}</Text>
        </Box>
      ),
    )
    return (
      <Box width="100%" flexDirection="column" alignItems={side}>
        <Box
          flexDirection="column"
          alignItems={side}
          backgroundColor={BUBBLE}
          borderStyle="round" // desktop draws Ink's round border as rounded corners
          borderColor={BUBBLE}
          paddingX={2}
          paddingY={1}
        >
          {rows}
        </Box>
      </Box>
    )
  })
}
