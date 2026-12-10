import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { rtl } from './rtl'

// Automatic by default: only lines that hold Hebrew are rewritten, so there is nothing to switch on.
// `/rtl off` is the way out. Stored under 'enabled', not the old 'isOn', so an old manual "off"
// does not carry over into automatic mode.
const isOn = atom({ plugin: 'rtl-mode', key: 'isOn' } as const, true)

const showStatus = ($: EngineInterface, value: boolean) => $.ui.status(value ? 'RTL auto' : 'RTL off')

async function set($: EngineInterface, value: boolean) {
  await update($, isOn, () => value)
  await $.store.set('enabled', value)
  showStatus($, value)
}

export const register: Register = on => {

  on('session.start', async ($, e, next) => {
    const value = (await $.store.get('enabled')) !== false
    await update($, isOn, () => value)
    showStatus($, value)
    await $.command.register({ name: 'rtl', description: 'RTL for Hebrew: automatic by default (/rtl, /rtl on, /rtl off)' })
    return next(e)
  })

  on('command.run', { command: 'rtl' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg && arg !== 'on' && arg !== 'off') return { text: 'Usage: /rtl, /rtl on, /rtl off' }
    const value = arg ? arg === 'on' : !(await read($, isOn))
    await set($, value)
    return { text: value ? 'RTL auto: Hebrew lines are shown right-to-left' : 'RTL off' }
  })

  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (!(await read($, isOn))) return next(e)
    return next({ ...e, props: { ...e.props, text: rtl(e.props.text) } })
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (!(await read($, isOn))) return next(e)
    return next({ ...e, props: { ...e.props, text: rtl(e.props.text) } })
  })
}
