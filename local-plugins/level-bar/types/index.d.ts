export type Level = string
export type Gauge = { label: string; percent: number; resetsAt?: string }
export type Detail = { rows: { name: string; tokens: number }[]; total: number; max: number; model: string }

declare module 'claude-code' {
  interface PluginState {
    'level-bar': { caveman: Level; ponytail: Level; gauges: Gauge[]; detail: Detail | null }
  }
}
