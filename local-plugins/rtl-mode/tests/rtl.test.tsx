import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { rtl } from '../hooks/rtl'

const RLM = '‏'
const LRM = '‎'
const RLE = '‫'
const LRE = '‪'
const LRI = '⁦'
const RLI = '⁧'
const PDI = '⁩'
const R = RLM + RLE
const L = LRM + LRE

test('a Hebrew line opens RTL and isolates its English code spans', () => {
  expect(rtl('הרץ את `npm test` עכשיו')).toBe(`${R}הרץ את ${LRI}\`npm test\`${PDI} עכשיו`)
})

test('an English line with a Hebrew quote holding an English word', () => {
  expect(rtl('Run the "שלום world בדיקה" step')).toBe(`${L}Run the "${RLI}שלום world בדיקה${PDI}" step`)
})

test('an English line wraps a loose Hebrew stretch with its trailing punctuation', () => {
  expect(rtl('The word is שלום עולם, then more text')).toBe(`${L}The word is ${RLI}שלום עולם,${PDI} then more text`)
})

test('quotes, code and links do not vote on the direction', () => {
  // the English quote and code outweigh the Hebrew, but do not count
  expect(rtl('כתוב "a very long english quote" ו `some_long_identifier` כאן')).toBe(
    `${R}כתוב "${LRI}a very long english quote${PDI}" ו ${LRI}\`some_long_identifier\`${PDI} כאן`,
  )
  expect(rtl('See [מדריך ארוך מאוד](https://x.io) now')).toBe(`${L}See [מדריך ארוך מאוד](https://x.io) now`)
})

test('marks go after markdown prefixes, with nothing at the line end', () => {
  expect(rtl('## כותרת')).toBe(`## ${R}כותרת`)
  expect(rtl('- פריט')).toBe(`- ${R}פריט`)
  expect(rtl('> 1. ציטוט')).toBe(`> 1. ${R}ציטוט`)
})

test('code blocks and lines without Hebrew stay as they are', () => {
  const text = 'English only\n```\nשורה בקוד\n```\nשלום'
  expect(rtl(text)).toBe(`English only\n\`\`\`\nשורה בקוד\n\`\`\`\n${R}שלום`)
})

test('each table cell gets its own direction', () => {
  const text = '| שם | Name |\n| --- | --- |\n| ערך | the שלום value |'
  expect(rtl(text)).toBe(
    `| ${R}שם | Name |\n| --- | --- |\n| ${R}ערך | ${L}the ${RLI}שלום${PDI} value |`,
  )
})

test('a line that opens with Hebrew stays RTL even when English outnumbers it', () => {
  expect(rtl('➡️ כן, Cloudflare Worker.')).toBe(`${R}➡️ כן, ${LRI}Cloudflare Worker${PDI}.`)
})

test('punctuation between English pieces in a Hebrew line follows the Hebrew line', () => {
  // the colon ends one isolate, so "merge commit" and the link do not read as one reversed phrase
  expect(rtl('נכנס ב merge commit: [repo#45](https://x.io).')).toBe(
    `${R}נכנס ב ${LRI}merge commit${PDI}: ${LRI}[repo#45](https://x.io)${PDI}.`,
  )
  expect(rtl('ב iOS 18: SwiftUI, Xcode 26 ו PR')).toBe(
    `${R}ב ${LRI}iOS 18${PDI}: ${LRI}SwiftUI${PDI}, ${LRI}Xcode 26${PDI} ו ${LRI}PR${PDI}`,
  )
  // English words and code with only spaces between them stay one phrase
  expect(rtl('הרץ run `npm test` עכשיו')).toBe(`${R}הרץ ${LRI}run \`npm test\`${PDI} עכשיו`)
})

test('gershayim is not a quote mark', () => {
  expect(rtl('צה"ל')).toBe(`${R}צה"ל`)
})

const run = ($: Engine, args: string) =>
  $.command.run({ command: 'rtl', args, origin: { kind: 'plugin', name: 'test' }, presentation: { isFullscreen: false, columns: 80 } })

const start = async ($: Engine, on: On) => {
  on('command.register', () => ({ value: { command: 'rtl' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
}

test('automatic by default; /rtl toggles, the store and the status line follow', async ($, on) => {
  const store: Record<string, unknown> = { isOn: false } // an old manual "off" does not carry over
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  let status: string | undefined
  on('ui.status', (_, e) => {
    status = e.text
    return { value: undefined }
  })
  await start($, on)
  expect(status).toBe('RTL auto')

  expect((await run($, '')).text).toBe('RTL off')
  expect(store.enabled).toBe(false)
  expect(status).toBe('RTL off')
  expect((await run($, 'on')).text).toBe('RTL auto: Hebrew lines are shown right-to-left')
  expect(store.enabled).toBe(true)
  expect(status).toBe('RTL auto')
  expect((await run($, 'x')).text).toBe('Usage: /rtl, /rtl on, /rtl off')
})

const compose = ($: Engine) =>
  $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] })

test('messages are rewritten; guidance joins only once Hebrew is written', async ($, on) => {
  mock.store(on)
  let drawn = ''
  on('ui.render', ($, e) => {
    drawn = (e.props as { text: string }).text
    const { Text } = $.ui.resolve(e)
    return <Text>{drawn}</Text>
  })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'x', scope: 'shared' as const }] }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  await start($, on)

  const ui = await $.ui.mount({
    plugin: 'rtl-mode',
    component: 'AssistantMessage',
    requestId: 'm1',
    surface: 'desktop',
    props: { text: 'שלום', isFirstOfReply: true },
  })
  expect(drawn).toBe(`${R}שלום`)
  await ui.unmount()

  await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })
  expect((await compose($)).sections.at(-1)?.id).toBe('intro')
  await $.prompt.submit({ text: 'שלום', wait: false, origin: { kind: 'composer' } })
  expect((await compose($)).sections.at(-1)?.id).toBe('rtl-mode:guidance')

  await run($, 'off')
  expect((await compose($)).sections.at(-1)?.id).toBe('intro')
})
