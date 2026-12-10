import { expect, test } from 'claude-code/testing'

test('update_plan and wrap_up are mirrored into the app-plan bar', async ($, on) => {
  const bar: Record<string, unknown>[] = []
  on('tool.call', (_, e) => {
    if (e.tool === 'mcp__plan-progress__plan_progress') bar.push(e as unknown as Record<string, unknown>)
    return { result: 'ok' }
  })

  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'A', status: 'in_progress' }, { content: 'B', status: 'pending' }, { content: 'C', status: 'pending' }], scope: 'first_task' } as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', advance: true } as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', done: [2], start: 3 } as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__wrap_up', recap: 'r', ask: 'Ship it?' } as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__wrap_up', recap: 'r' } as never)

  expect(bar.map(({ tool_use_id, tool, ...rest }) => rest)).toEqual([
    { id: 'app-plan', kind: 'todo', title: 'Task', steps: [{ title: 'A', status: 'active' }, { title: 'B', status: 'pending' }, { title: 'C', status: 'pending' }] },
    { id: 'app-plan', next: true },
    { id: 'app-plan', done: ['B'], active: 'C' },
    { id: 'app-plan', state: 'needs_input', note: 'Ship it?' },
    { id: 'app-plan', state: 'done' },
  ])
})
