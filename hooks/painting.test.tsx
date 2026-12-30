import { expect, test } from 'claude-code/testing'
import type { SessionContextBreakdown } from 'claude-code'

import { paint, strokesFor, TOTAL } from './painting'

const context = (messages: number) =>
  ({
    categories: [
      { id: 'system_tools', name: 'System tools', tokens: 30_000, color: 'x', isDeferred: false, kind: 'used' },
      { id: 'messages', name: 'Messages', tokens: messages, color: 'x', isDeferred: false, kind: 'used' },
    ],
    totalTokens: 30_000 + messages,
    rawMaxTokens: 400_000,
    autoCompactThreshold: 380_000,
  }) as unknown as SessionContextBreakdown

test('blank at the start, more ink with more context, the seal only when nearly full', () => {
  expect(strokesFor(context(0))).toBe(0)
  const steps = [2_000, 10_000, 40_000, 100_000, 200_000, 300_000].map(n => strokesFor(context(n)))
  expect(steps.every((n, i) => i === 0 || n > (steps[i - 1] ?? 0))).toBe(true)
  expect(strokesFor(context(331_000))).toBe(TOTAL - 1)
  expect(strokesFor(context(340_000))).toBe(TOTAL)
})

test('every reply adds ink to the backdrop, and compacting lifts it', async ($, on) => {
  let messages = 0
  let ink: unknown
  let version = 0
  on('command.register', () => ({ value: { command: 'japanese-ink' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'look' } }))
  on('session.usage', () => ({
    value: { startedAt: 0, rateLimits: [], context: { window: 1_000_000, breakdown: context(messages) } },
  }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('state.get', () => ({ value: { value: ink, version } }))
  on('state.set', (_, e) => {
    ink = e.value
    version += 1
    return { value: { isSet: true, version } }
  })

  const strokes = async (surface: 'desktop' | 'mobile') => {
    const ui = await $.ui.mount({
      plugin: 'japanese-ink',
      component: 'Backdrop',
      surface,
      props: { scene: 'painting', plugin: 'japanese-ink', glass: false },
    })
    const svg = JSON.stringify(await ui.find({ type: 'Svg' }))
    await ui.unmount()
    return svg.length
  }
  const measure = () =>
    $.session.measure({ context: { window: 1_000_000 }, rateLimits: [], changed: ['context'] })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const blank = await strokes('desktop')
  messages = 60_000
  await measure()
  const some = await strokes('desktop')
  expect(some > blank).toBe(true)
  messages = 350_000
  await measure()
  const full = await strokes('mobile')
  expect(full > some).toBe(true)
  messages = 1_000
  await measure()
  expect((await strokes('desktop')) < some).toBe(true)
})

test('the full painting fits the engine limit', () => {
  expect(paint(TOTAL, 0).length < 100_000).toBe(true)
})
