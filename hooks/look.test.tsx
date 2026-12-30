import { expect, test } from 'claude-code/testing'

test('the engine takes the whole look, style included', async ($, on) => {
  const sets: unknown[] = []
  const logs: string[] = []
  on('command.register', () => ({ value: { command: 'japanese-ink' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [], context: { window: 1_000_000 } } }))
  on('store.get', () => ({ value: undefined }))
  on('ui.log', (_, e) => {
    logs.push(JSON.stringify(e))
    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'look' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(logs.join()).toBe('')
  expect(Object.keys(sets[0] as object).sort().join()).toBe('backdrop,colors,style')
})
