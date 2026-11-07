import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { rtl } from '../hooks/rtl'

const RLM = '‏'
const LRM = '‎'
const RLE = '‫'
const LRE = '‪'
const PDF = '‬'
const R = RLM + RLE
const L = LRM + LRE

test('a Hebrew line opens RTL and isolates its English code spans', () => {
  expect(rtl('הרץ את `npm test` עכשיו')).toBe(`${R}הרץ את ${LRE}\`npm test\`${PDF} עכשיו`)
})

test('an English line with a Hebrew quote holding an English word', () => {
  expect(rtl('Run the "שלום world בדיקה" step')).toBe(`${L}Run the "${RLE}שלום world בדיקה${PDF}" step`)
})

test('an English line wraps a loose Hebrew stretch with its trailing punctuation', () => {
  expect(rtl('The word is שלום עולם, then more text')).toBe(`${L}The word is ${RLE}שלום עולם,${PDF} then more text`)
})

test('quotes, code and links do not vote on the direction', () => {
  // the English quote and code outweigh the Hebrew, but do not count
  expect(rtl('כתוב "a very long english quote" ו `some_long_identifier` כאן')).toBe(
    `${R}כתוב "a very long english quote" ו ${LRE}\`some_long_identifier\`${PDF} כאן`,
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
    `| ${R}שם | Name |\n| --- | --- |\n| ${R}ערך | ${L}the ${RLE}שלום${PDF} value |`,
  )
})

test('gershayim is not a quote mark', () => {
  expect(rtl('צה"ל')).toBe(`${R}צה"ל`)
})

const BAND = {
  plugin: 'rtl-mode',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 3, bodyColumns: 80, scroll: { offset: 0, bodyRows: 3 }, view: {} },
} as const

const run = ($: Engine, args: string) =>
  $.command.run({ command: 'rtl', args, origin: { kind: 'plugin', name: 'test' }, presentation: { isFullscreen: false, columns: 80 } })

const start = async ($: Engine, on: On) => {
  on('command.register', () => ({ value: { command: 'rtl' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
}

test('/rtl toggles, the band follows and the store keeps it', async ($, on) => {
  const store: Record<string, unknown> = {}
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  await start($, on)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /OFF/ }))?.text).toBe(' ● OFF ')

  expect((await run($, 'on')).text).toBe('RTL mode ON')
  expect(store.isOn).toBe(true)
  expect((await ui.find({ type: 'Text', text: /ON ●/ }))?.text).toBe(' ON ● ')

  await ui.press({ key: 'rtl' })
  expect(store.isOn).toBe(false)
  expect((await run($, '')).text).toBe('RTL mode ON')
  await ui.unmount()
})

test('when on, messages are rewritten and the prompt gains guidance', async ($, on) => {
  mock.store(on, { isOn: true })
  let drawn = ''
  on('ui.render', ($, e) => {
    drawn = (e.props as { text: string }).text
    const { Text } = $.ui.resolve(e)
    return <Text>{drawn}</Text>
  })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'x', scope: 'shared' as const }] }))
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

  const composed = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] })
  expect(composed.sections.at(-1)?.id).toBe('rtl-mode:guidance')
})

test('the band keeps what is drawn beneath it', async ($, on) => {
  mock.store(on)
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>status band</Text>
  })
  await start($, on)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /status band/ }))?.text).toBe('status band')
    expect((await ui.find({ type: 'Text', text: /OFF/ }))?.text).toBe(' ● OFF ')
    await ui.unmount()
  }
})
