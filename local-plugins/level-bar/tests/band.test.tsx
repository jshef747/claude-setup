import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'level-bar',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

const seed = (gauges: unknown) => (_: unknown, e: { key: string }) => ({ value: { value: ({ gauges, caveman: 'normal', ponytail: 'full', detail: null } as Record<string, unknown>)[e.key], version: 1 } })
const NOW = Date.parse('2098-12-29T21:30:00Z')

test('a gauge past 85% adds a warning row, on every surface', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', seed([
    { label: 'Context', percent: 42 },
    { label: '5h', percent: 91.5, resetsAt: '2099-01-01T00:00:00Z' },
    { label: 'Week', percent: 30, resetsAt: '2099-01-01T00:00:00Z' },
  ]))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /^92%$/ }))?.text).toBe('92%')
    expect((await ui.find({ type: 'Text', text: /5-hour limit/ }))?.text).toMatch(/^5-hour limit 92% used, resets in 2d 2h$/)
    await ui.unmount()
  }
})

test('calm usage keeps the band to one row', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', seed([{ label: 'Context', percent: 10 }]))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /used/ })).toBeUndefined()
  await ui.unmount()
})
