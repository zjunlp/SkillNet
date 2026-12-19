import type { Skill } from './data'
import { skillShortName } from './data'

export type Point = { x: number; y: number }
export const graphWidth = 680
export const graphHeight = 460

export function graphLabel(skill: Skill) {
  const width = (character: string) => (/^[\x00-\x7F]$/.test(character) ? 1 : 2)
  const wrap = (text: string) => {
    let prefix = '',
      size = 0
    for (const character of text) {
      size += width(character)
      if (size > 18) break
      prefix += character
    }
    if (prefix.length === text.length) return [prefix, '']
    const space = prefix.lastIndexOf(' ')
    const split = space > 0 && space >= prefix.length / 3 ? space : prefix.length
    return [text.slice(0, split), text.slice(split).trimStart()]
  }
  const [first, rest] = wrap(skillShortName(skill))
  if (!rest) return [first]
  const [second, overflow] = wrap(rest)
  return [first, overflow ? second.slice(0, -1).trimEnd() + '…' : second]
}

type Viewport = Point & { scale: number }
export const initialViewport: Viewport = { x: 0, y: 0, scale: 1 }
export function zoomGraph(view: Viewport, factor: number, anchor: Point): Viewport {
  const scale = Math.max(0.6, Math.min(2.2, view.scale * factor))
  const ratio = scale / view.scale
  return {
    x: anchor.x - (anchor.x - view.x) * ratio,
    y: anchor.y - (anchor.y - view.y) * ratio,
    scale,
  }
}
