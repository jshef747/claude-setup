import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Detail, Gauge, Level } from '../types'

const caveman = atom({ plugin: 'level-bar', key: 'caveman' } as const, 'normal' as Level)
const ponytail = atom({ plugin: 'level-bar', key: 'ponytail' } as const, 'full' as Level)

const gauges = atom({ plugin: 'level-bar', key: 'gauges' } as const, [] as Gauge[])

const detail = atom({ plugin: 'level-bar', key: 'detail' } as const, null as Detail | null)

const kfmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: 'Week' }
const tone = (p: number) => (p >= 85 ? 'red' : p >= 60 ? 'yellow' : 'green')
const bar = (p: number, width: number) => {
  const filled = Math.min(width, Math.round((Math.min(p, 100) / 100) * width))
  return '▓'.repeat(filled) + '░'.repeat(width - filled)
}
const until = (iso: string | undefined, now: number) => {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.parse(iso) - now) / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return d ? ` ${d}d${h}h` : h ? ` ${h}h${m}m` : ` ${m}m`
}

const CAVEMAN = ['off', 'normal', 'ultra', 'wenyan']
const PONYTAIL = ['off', 'lite', 'full', 'ultra']

const CAVEMAN_RULES: Record<string, string> = {
  normal: 'Caveman level normal: answer first, no ceremony or recap, drop filler words, keep every technical fact, code, path and number verbatim. Plain prose for security warnings, irreversible actions, and anything persisted (code, comments, commits, docs).',
  ultra: 'Caveman level ultra: maximum compression. Fragments, one word when one word is enough, each fact once. Keep code, paths, numbers, errors verbatim and never drop not/no/never/only. Plain prose for security warnings, irreversible actions, and anything persisted.',
  wenyan: 'Caveman level wenyan: answer in terse Classical Chinese (文言文). Technical terms, code, paths, errors stay verbatim. Plain prose for security warnings, irreversible actions, and anything persisted.',
}
const PONYTAIL_RULES: Record<string, string> = {
  lite: 'Ponytail level lite: build what is asked, but name the lazier alternative in one line.',
  full: 'Ponytail level full: lazy senior dev. Ladder: needs to exist? already in codebase? stdlib? native feature? installed dependency? one line? only then minimum code. Shortest working diff once the problem is understood; no unrequested abstractions; code first, then at most three short lines on what was skipped. Never skip validation at trust boundaries, security, or anything requested.',
  ultra: 'Ponytail level ultra: YAGNI extremist. Deletion before addition. Ship the one-liner and challenge the rest of the requirement in the same breath. Never skip validation at trust boundaries, security, or anything requested.',
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const c = await $.store.get('level-bar.caveman')
    if (typeof c === 'string' && CAVEMAN.includes(c)) await update($, caveman, () => c)
    const p = await $.store.get('level-bar.ponytail')
    if (typeof p === 'string' && PONYTAIL.includes(p)) await update($, ponytail, () => p)
    return next(e)
  })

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

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)
    const c = await read($, caveman)
    const p = await read($, ponytail)
    const lines = [
      c === 'off'
        ? 'Caveman is OFF: ignore any earlier caveman instruction and answer in normal prose.'
        : CAVEMAN_RULES[c],
      p === 'off'
        ? 'Ponytail is OFF: ignore any earlier ponytail instruction.'
        : PONYTAIL_RULES[p],
    ]
    return {
      sections: [
        ...out.sections,
        { id: 'level-bar:levels', scope: 'session', text: `User-selected levels (override any other caveman/ponytail level):\n${lines.join('\n')}` },
      ],
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Select, Text } = $.ui.resolve(e)
    const c = await read($, caveman)
    const p = await read($, ponytail)
    const list = await read($, gauges)
    const info = await read($, detail)
    const toggle = async () => {
      if (info) return update($, detail, () => null)
      const { context } = await $.session.usage({ breakdown: 'summary' })
      const b = context.breakdown
      if (!b) return
      const rows = b.categories
        .filter(c => !c.isDeferred && c.tokens > 0)
        .map(c => ({ name: c.name, tokens: c.tokens }))
      await update($, detail, () => ({ rows, total: b.totalTokens, max: b.rawMaxTokens, model: b.model }))
    }
    const now = await $.clock.now()
    // ponytail: width tiers from the band's own cell width, so a split chat wraps instead of clipping
    const cols = e.props.bodyColumns
    const barW = cols >= 90 ? 10 : cols >= 60 ? 6 : 4
    const nameW = cols >= 60 ? 22 : 14
    const pickCaveman = (v: string) => {
      void update($, caveman, () => v)
      void $.store.set('level-bar.caveman', v)
    }
    const pickPonytail = (v: string) => {
      void update($, ponytail, () => v)
      void $.store.set('level-bar.ponytail', v)
    }
    return (
      <Box flexDirection="column" alignItems="center" paddingX={cols >= 90 ? 3 : 1} paddingY={1} gap={1}>
        {list.length ? (
          <Box justifyContent="center" flexWrap="wrap" columnGap={3}>
            {list.map(g => (
              <Box key={g.label} flexShrink={0}>
                {g.label === 'Context' ? (
                  <Button key="context" plain dimColor label={`📊 Context ${info ? '▾' : '▸'}`} onPress={toggle} />
                ) : (
                  <Text dimColor>{g.label === '5h' ? '⏱ 5h' : '📅 Week'}</Text>
                )}
                <Text color={tone(g.percent)}>{` ${bar(g.percent, barW)}`}</Text>
                <Text bold>{` ${Math.round(g.percent)}%`}</Text>
                <Text dimColor>{until(g.resetsAt, now)}</Text>
              </Box>
            ))}
          </Box>
        ) : null}
        {info ? (
          <Box flexDirection="column" alignItems="center">
            <Text dimColor>{`${info.model} · ${kfmt(info.total)} / ${kfmt(info.max)} tokens`}</Text>
            {info.rows.map(r => (
              <Text key={r.name}>
                <Text dimColor>{r.name.padEnd(nameW)}</Text>
                <Text color="cyan">{bar((r.tokens / info.max) * 100 * 4, barW)}</Text>
                <Text>{` ${kfmt(r.tokens).padStart(6)} `}</Text>
                <Text dimColor>{`${((r.tokens / info.max) * 100).toFixed(1)}%`}</Text>
              </Text>
            ))}
          </Box>
        ) : null}
        <Box justifyContent="center" flexWrap="wrap" columnGap={3}>
          <Select key="caveman" label="🪨 Caveman " value={c} options={CAVEMAN.map(value => ({ value }))} onSelect={pickCaveman} />
          <Select key="ponytail" label="🐴 Ponytail " value={p} options={PONYTAIL.map(value => ({ value }))} onSelect={pickPonytail} />
        </Box>
      </Box>
    )
  })
}
