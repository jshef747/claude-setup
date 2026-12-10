import type { Register } from 'claude-code'

const BAR = 'mcp__plan-progress__plan_progress'
const ID = 'app-plan'
const STATUS: Record<string, string> = { in_progress: 'active', completed: 'done', pending: 'pending' }

type Item = { content: string; status: string }

export const register: Register = on => {
  // the last full list the app got, so index ops ({done:[2], start:4}) map to step titles
  let titles: string[] = []

  on('tool.call', { tool: 'mcp__ccd_turn__update_plan' }, async ($, e, next) => {
    const result = await next(e)
    if (e.agentId || result.deny !== undefined || result.isError) return result
    const raw = e as unknown as { items?: Item[]; advance?: boolean; done?: number[]; start?: number }
    let op: Record<string, unknown> | null = null
    if (Array.isArray(raw.items) && raw.items.length > 0) {
      titles = raw.items.map(i => i.content)
      op = { kind: 'todo', title: 'Task', steps: raw.items.map(i => ({ title: i.content, status: STATUS[i.status] ?? 'pending' })) }
    } else if (raw.advance) {
      op = { next: true }
    } else if (raw.done || raw.start) {
      const at = (n: number) => titles[n - 1]
      op = { done: (raw.done ?? []).map(at).filter(Boolean), ...(raw.start && at(raw.start) ? { active: at(raw.start) } : {}) }
    }
    // a failed mirror never breaks the app's own list
    if (op) await $.tool.call({ tool: BAR, id: ID, ...op } as never).catch(() => undefined)
    return result
  })

  on('tool.call', { tool: 'mcp__ccd_turn__wrap_up' }, async ($, e, next) => {
    const result = await next(e)
    if (e.agentId || titles.length === 0) return result
    const ask = (e as unknown as { ask?: string }).ask
    const op = ask ? { state: 'needs_input', note: ask } : { state: 'done' }
    await $.tool.call({ tool: BAR, id: ID, ...op } as never).catch(() => undefined)
    return result
  })
}
