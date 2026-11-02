export type Gauge = { label: string; percent: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'usage-bar': { gauges: Gauge[] }
  }
}
