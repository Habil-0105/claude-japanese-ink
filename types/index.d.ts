/** Strokes on the paper, and how many of them were there before the last change. */
export type Ink = { count: number; from: number }

declare module 'claude-code' {
  interface PluginState {
    'japanese-ink': { ink: Shaped<Ink> }
  }
}
