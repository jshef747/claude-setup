import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { GUIDANCE, rtl } from './rtl'

// A switch: the knob (●) sits right on a green track when on, left on a grey one when off.
const ON_COLOR = '#17DD95'
const ON_TEXT = '#04281A'
const OFF_TRACK = '#8A8A8A33'
const isOn = atom({ plugin: 'rtl-mode', key: 'isOn' } as const, false)

// $.state draws the band and the messages again on a change; $.store keeps it across sessions.
async function set($: EngineInterface, value: boolean) {
  await update($, isOn, () => value)
  await $.store.set('isOn', value)
}

export const register: Register = on => {

  on('session.start', async ($, e, next) => {
    const stored = (await $.store.get('isOn')) === true
    await update($, isOn, () => stored)
    await $.command.register({ name: 'rtl', description: 'Toggle RTL display of Hebrew (/rtl, /rtl on, /rtl off)' })
    return next(e)
  })

  on('command.run', { command: 'rtl' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg && arg !== 'on' && arg !== 'off') return { text: 'Usage: /rtl, /rtl on, /rtl off' }
    const value = arg ? arg === 'on' : !(await read($, isOn))
    await set($, value)
    return { text: `RTL mode ${value ? 'ON' : 'OFF'}` }
  })

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    if (!(await read($, isOn))) return composed
    return { sections: [...composed.sections, { id: 'rtl-mode:guidance', text: GUIDANCE, scope: 'session' as const }] }
  })

  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (!(await read($, isOn))) return next(e)
    return next({ ...e, props: { ...e.props, text: rtl(e.props.text) } })
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (!(await read($, isOn))) return next(e)
    return next({ ...e, props: { ...e.props, text: rtl(e.props.text) } })
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // what the plugins beneath draw here (a status band) stays, under the toggle
    const below = await next(e)
    const value = await read($, isOn)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Box justifyContent="flex-end" paddingX={1}>
          <Button key="rtl" plain label={value ? 'RTL on' : 'RTL off'} onPress={() => set($, !value)}>
            <Text weight="medium" color={value ? undefined : 'subtle'}>RTL </Text>
            {value ? (
              <Text backgroundColor={ON_COLOR} color={ON_TEXT} weight="semibold">{' ON ● '}</Text>
            ) : (
              <Text backgroundColor={OFF_TRACK} color="subtle" weight="semibold">{' ● OFF '}</Text>
            )}
          </Button>
        </Box>
        {below}
      </Box>
    )
  })
}
