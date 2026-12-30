import { expect, test } from 'claude-code/testing'

const RUN = {
  command: 'japanese-ink',
  args: '',
  origin: { kind: 'plugin', name: 'test' },
  presentation: { isFullscreen: false, columns: 80 },
} as const

test('sets the look, and the command turns it off and on', async ($, on) => {
  const calls: string[] = []
  let isOff: unknown
  on('command.register', () => ({ value: { command: 'japanese-ink' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: isOff }))
  on('store.set', (_, e) => {
    isOff = e.value
    return { value: undefined }
  })
  on('theme.set', () => {
    calls.push('set')
    return { value: { isDrawn: true, requestId: 'look' } }
  })
  on('theme.clear', () => {
    calls.push('clear')
    return { value: { isDrawn: true, requestId: 'look' } }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run(RUN)
  await $.command.run(RUN)
  expect(calls.join()).toBe('set,clear,set')
})

test('draws the scene', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'japanese-ink',
      component: 'Backdrop',
      surface,
      props: { scene: 'painting', plugin: 'japanese-ink', glass: false },
    })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    await ui.unmount()
  }
})
