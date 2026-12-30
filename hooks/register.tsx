import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { paint, strokesFor } from './painting'
import type { Ink } from '../types'

const BLANK: Ink = { count: 0, from: 0 }
const ink = atom({ plugin: 'japanese-ink', key: 'ink' } as const, BLANK, { shape: 'ink-1' })

const { theme, problems } = makeColors({
  label: 'Japanese Ink',
  light: {
    // Vermilion, crimson, matcha, ochre and indigo.
    roles: { accent: '#b5382a', danger: '#a3243b', success: '#567545', warning: '#a06f1c', pro: '#3f5a86' },
    gray: {
      anchors: {
        'surface-0': '#efe7d6',
        'surface-1': '#f5efe1',
        'surface-2': '#faf6ec',
        'text-primary': '#211e1a',
        'text-secondary': '#4a443b',
        'text-muted': '#665e50',
      },
    },
  },
  dark: {
    roles: { accent: '#d9604c', danger: '#dd5a70', success: '#93ad7c', warning: '#d0a354', pro: '#8fa6cf' },
    gray: {
      anchors: {
        'surface-0': '#161513',
        'surface-1': '#1c1b18',
        'surface-2': '#22211e',
        'surface-3': '#292724',
        'text-primary': '#ece5d6',
        'text-secondary': '#c9c1b1',
        'text-muted': '#a29a8b',
      },
    },
  },
})

// Color names follow light and dark. The red edge is the one mark of color.
const STYLE: ThemeStyle = {
  Text: { fontFamily: ['serif'] },
  Heading: { fontFamily: ['serif'], fontWeight: 'medium', letterSpacing: 0.5 },
  UserMessage: {
    backgroundColor: 'surface-2',
    fill: {
      vector: {
        viewBox: 96,
        slice: 12,
        paths: [
          { d: 'M0 0H96V96H0Z', color: 'surface-2' },
          { d: 'M0 0H3V96H0Z', color: '#c23b2a' },
        ],
      },
    },
    paddingX: 18,
    paddingY: 10,
  },
  ToolUse: { backgroundColor: 'surface-1', radius: 2, paddingX: 8 },
}

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'painting', glass: { blur: 6, opacity: 0.55 } },
}

async function ignite($: EngineInterface) {
  try {
    return await $.theme.set({ ...LOOK, style: STYLE })
  } catch (error) {
    // An older app takes no `style`.
    $.ui.log(String(error))
    return $.theme.set(LOOK)
  }
}

// Lays the strokes the conversation has earned. After /compact or /clear there
// are fewer, and the rest lift off the paper.
async function dip($: EngineInterface) {
  const { context } = await $.session.usage({ breakdown: 'summary' })
  if (context.breakdown === undefined) return
  const count = strokesFor(context.breakdown)
  await update($, ink, was => (was.count === count ? was : { count, from: Math.min(was.count, count) }))
}

// Says in plain words whether an app is drawing the look, and on what.
async function report($: EngineInterface): Promise<string> {
  const isOff = (await $.store.get('isOff')) === true
  const apps = (await $.session.surfaces()).join(', ') || 'none'
  if (isOff) return `Japanese Ink is switched off. Apps attached: ${apps}.`
  const set = await ignite($)
  const { count } = await read($, ink)
  const drawn = set.isDrawn ? 'an attached app says it draws themes' : `not drawn: ${set.reason}`

  return `Japanese Ink is on; ${drawn}. Apps attached: ${apps}. Strokes: ${count}.`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'japanese-ink', description: 'Turn the Japanese Ink look on or off' })
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.log(unpainted)
    if ((await $.store.get('isOff')) !== true) await ignite($)
    const started = await next(e)
    // The paper stays as it was if the session can't be measured yet.
    await dip($).catch(error => $.ui.log(String(error), { to: 'debug' }))

    return started
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) await dip($)

    return next(e)
  })

  on('command.run', { command: 'japanese-ink' }, async ($, e) => {
    if (e.args.trim() === 'status') return { text: await report($) }
    const isOff = (await $.store.get('isOff')) !== true
    await $.store.set('isOff', isOff)

    if (isOff) {
      await $.theme.clear()
      return { text: 'Japanese Ink is off. Run /japanese-ink to bring it back.' }
    }
    const set = await ignite($)

    return { text: set.isDrawn ? 'Japanese Ink is on.' : `Japanese Ink is on, but not drawn here: ${set.reason}` }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.plugin !== 'japanese-ink') return next(e)
    const { Svg } = $.ui.resolve(e)

    const { count, from } = await read($, ink)

    return <Svg source={paint(count, from)} alt="An ink painting that grows with the conversation" isInteractive />
  })
}
