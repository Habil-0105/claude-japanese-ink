import type { SessionContextBreakdown } from 'claude-code'

import { BODIES, CSS, FIBERS, STROKES } from './strokes'
import type { Layer } from './strokes'

export const TOTAL = STROKES.length

const BACK_TO_FRONT: readonly Layer[] = [0, 'sun', 2, 3, 4, 'pine', 6, 'pin']

// How many strokes a conversation has earned. Only its messages count, not the
// instructions and tools every session starts with, so a new session is blank.
// The square root lets early turns show, where a straight line would barely move.
export function strokesFor(context: SessionContextBreakdown): number {
  const messages = context.categories.find(row => (row.id ?? row.name.toLowerCase()) === 'messages')?.tokens ?? 0
  const limit = context.autoCompactThreshold ?? context.rawMaxTokens
  const room = Math.max(1, limit - (context.totalTokens - messages))
  const fill = Math.min(1, messages / room)

  // The last stroke is the seal, held back until the paper is nearly full.
  return fill >= 0.95 ? TOTAL : Math.min(TOTAL - 1, Math.round(Math.sqrt(fill / 0.95) * (TOTAL - 1)))
}

// The sheet with `count` strokes on it. Those from `from` on are painted in.
export function paint(count: number, from: number): string {
  const gap = Math.min(0.5, 8 / Math.max(1, count - from))
  const layers = BACK_TO_FRONT.map(layer => {
    const drawn = STROKES.flatMap(([at, svg], i) => {
      if (at !== layer || i >= count) return []
      return i < from ? [svg] : [`<g class="n" style="animation-delay:${((i - from) * gap).toFixed(2)}s">${svg}</g>`]
    })
    if (drawn.length === 0) return ''
    const move = layer === 'pine' ? 'pine' : layer === 'sun' || layer === 'pin' ? 'pin' : undefined
    const all = (BODIES[layer] ?? '') + drawn.join('')

    return move === undefined ? all : `<g class="${move}">${all}</g>`
  })

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
    `<style>${CSS}</style><rect class="pa" width="1600" height="1000"/>${layers.join('')}<path class="fi" d="${FIBERS}"/></svg>`
  )
}
