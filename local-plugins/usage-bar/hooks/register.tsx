import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Gauge } from '../types'

const gauges = atom({ plugin: 'usage-bar', key: 'gauges' } as const, [] as Gauge[])

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: 'Week' }
const WIDTH = 10

const level = (p: number) => (p >= 85 ? 'red' : p >= 60 ? 'yellow' : 'green')

const bar = (p: number) => {
  const filled = Math.min(WIDTH, Math.round((Math.min(p, 100) / 100) * WIDTH))
  return '▓'.repeat(filled) + '░'.repeat(WIDTH - filled)
}

const until = (iso: string | undefined, now: number) => {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.parse(iso) - now) / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return d ? ` ${d}d${h}h` : h ? ` ${h}h${m}m` : ` ${m}m`
}

export const register: Register = on => {
  on('session.measure', async ($, e, next) => {
    const list: Gauge[] = []
    if (e.context.percent !== undefined) list.push({ label: 'Context', percent: e.context.percent })
    for (const r of e.rateLimits) {
      const label = LABELS[r.kind]
      if (label) list.push({ label, percent: r.percentUsed, resetsAt: r.resetsAt })
    }
    await update($, gauges, () => list)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, gauges)
    if (e.props.hasSurvey || list.length === 0) return next(e)
    const now = await $.clock.now()
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box justifyContent="center">
        {list.map((g, i) => (
          <Text key={g.label}>
            {i ? <Text dimColor>{'  ·  '}</Text> : null}
            <Text dimColor>{g.label} </Text>
            <Text color={level(g.percent)}>{bar(g.percent)}</Text>
            <Text bold>{` ${Math.round(g.percent)}%`}</Text>
            <Text dimColor>{until(g.resetsAt, now)}</Text>
          </Text>
        ))}
      </Box>
    )
  })
}
