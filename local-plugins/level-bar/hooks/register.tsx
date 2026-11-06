import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Detail, Gauge, Level } from '../types'

const caveman = atom({ plugin: 'level-bar', key: 'caveman' } as const, 'normal' as Level)
const ponytail = atom({ plugin: 'level-bar', key: 'ponytail' } as const, 'full' as Level)

const gauges = atom({ plugin: 'level-bar', key: 'gauges' } as const, [] as Gauge[])

const detail = atom({ plugin: 'level-bar', key: 'detail' } as const, null as Detail | null)

const kfmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: 'Week' }
const WARN_NAMES: Record<string, string> = { Context: 'Context window', '5h': '5-hour limit', Week: 'Weekly limit' }

// Capsule gauge: a neutral track, one fill coloured by the gauge's zone, a tick where red begins.
const AMBER = 60
const RED = 85
const CAP_W = 72
const CAP_H = 8
const CELLS = 12

type Zone = 'success' | 'warning' | 'error'
const zone = (p: number): Zone => (p >= RED ? 'error' : p >= AMBER ? 'warning' : 'success')
// An Svg is drawn as an image and cannot follow the theme: mid-tone hues that hold on light and dark.
const HEX: Record<Zone, string> = { success: '#3fb950', warning: '#d29922', error: '#f85149' }

const r = CAP_H / 2
const capsuleSvg = (p: number, hex: string, tick: boolean) => {
  const v = Math.max(0, Math.min(p, 100))
  // A sliver under one cap's width still shows as a dot, so 1% never reads as empty.
  const fill = v > 0 ? Math.max(CAP_H, (v / 100) * CAP_W) : 0
  const tx = (RED / 100) * CAP_W
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CAP_W}" height="${CAP_H}" viewBox="0 0 ${CAP_W} ${CAP_H}">` +
    `<rect width="${CAP_W}" height="${CAP_H}" rx="${r}" fill="#8a8a8a" fill-opacity="0.22"/>` +
    (fill ? `<rect width="${fill}" height="${CAP_H}" rx="${r}" fill="${hex}"/>` : '') +
    (tick && v < RED ? `<rect x="${tx - 0.75}" y="1.5" width="1.5" height="${CAP_H - 3}" rx="0.75" fill="${HEX.error}" fill-opacity="0.55"/>` : '') +
    '</svg>'
  )
}

// Terminal: heavy rule for the fill, light rule for the track.
const capsuleCells = (p: number, n: number) => Math.round((Math.max(0, Math.min(p, 100)) / 100) * n)

const until = (iso: string | undefined, now: number) => {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.parse(iso) - now) / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`
}

const warning = (g: Gauge, now: number) => {
  const left = until(g.resetsAt, now)
  const tail = g.label === 'Context' ? 'compact soon' : left ? `resets in ${left}` : ''
  return `${WARN_NAMES[g.label] ?? g.label} ${Math.round(g.percent)}% used${tail ? `, ${tail}` : ''}`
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
    const els = $.ui.resolve(e)
    if (!('Select' in els)) return next(e)
    const { Box, Button, Select, Text } = els
    const isGraphic = 'Svg' in els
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
    const cells = cols >= 90 ? CELLS : cols >= 60 ? 8 : 6
    const nameW = cols >= 60 ? 22 : 14
    const pickCaveman = (v: string) => {
      void update($, caveman, () => v)
      void $.store.set('level-bar.caveman', v)
    }
    const pickPonytail = (v: string) => {
      void update($, ponytail, () => v)
      void $.store.set('level-bar.ponytail', v)
    }

    // A usage gauge takes its zone's colour and shows where red begins; a breakdown row is plain blue.
    const gauge = (p: number, alt: string, isBreakdown = false) => {
      if (isGraphic) {
        const source = capsuleSvg(p, isBreakdown ? '#58a6ff' : HEX[zone(p)], !isBreakdown)
        return <els.Svg source={source} alt={alt} width={CAP_W} height={CAP_H} />
      }
      const n = capsuleCells(p, cells)
      return (
        <Text>
          <Text color={isBreakdown ? 'suggestion' : zone(p)}>{'━'.repeat(n)}</Text>
          <Text dimColor>{'─'.repeat(cells - n)}</Text>
        </Text>
      )
    }

    const hot = list.filter(g => g.percent >= RED)

    return (
      <Box
        flexDirection="column"
        alignItems="center"
        paddingX={cols >= 90 ? 3 : 1}
        paddingY={1}
        gap={1}
      >
        {list.length ? (
          <Box flexDirection="column" alignItems="center">
            <Box justifyContent="center" flexWrap="wrap" alignItems="center" columnGap={2}>
              {list.map(g => (
                <Box key={g.label} flexShrink={0} flexDirection="row" alignItems="center" columnGap={1}>
                  {g.label === 'Context' ? (
                    <Button key="context" plain onPress={toggle}>
                      <Text weight="medium">{`Context ${info ? "▾" : "▸"}`}</Text>
                    </Button>
                  ) : (
                    <Text weight="medium">
                      {g.label}
                    </Text>
                  )}
                  {gauge(g.percent, `${g.label} ${Math.round(g.percent)}% used`)}
                  <Text weight="semibold" tabular color={g.percent >= RED ? 'error' : undefined}>
                    {`${Math.round(g.percent)}%`}
                  </Text>
                  {g.resetsAt ? (
                    <Text color="subtle" size="footnote" tabular>
                      {until(g.resetsAt, now)}
                    </Text>
                  ) : null}
                </Box>
              ))}
            </Box>
            {hot.length ? (
              <Text color="error" size="footnote">
                {hot.map(g => warning(g, now)).join('   ')}
              </Text>
            ) : null}
          </Box>
        ) : null}
        {info ? (
          <Box flexDirection="column" alignItems="center">
            <Text color="subtle" size="footnote">{`${info.model} · ${kfmt(info.total)} / ${kfmt(info.max)} tokens`}</Text>
            {info.rows.map(r => (
              <Box key={r.name} flexDirection="row" alignItems="center" columnGap={1}>
                <Text color="subtle" size="footnote">
                  {r.name.padEnd(nameW)}
                </Text>
                {gauge(Math.min(100, (r.tokens / info.max) * 100 * 4), `${r.name} ${kfmt(r.tokens)} tokens`, true)}
                <Text tabular>{kfmt(r.tokens).padStart(6)}</Text>
                <Text color="subtle" size="footnote" tabular>{`${((r.tokens / info.max) * 100).toFixed(1)}%`}</Text>
              </Box>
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
