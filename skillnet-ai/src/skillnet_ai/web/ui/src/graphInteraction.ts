import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { initialViewport, zoomGraph } from './graphLayout'
import type { Point } from './graphLayout'

export function useGraphViewport(enabled: boolean, height: number) {
  const svg = useRef<SVGSVGElement>(null)
  const [view, setView] = useState(initialViewport)
  const drag = useRef<{ id: number; point: Point } | null>(null)
  function coordinates(x: number, y: number) {
    const matrix = svg.current?.getScreenCTM()
    return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : new DOMPoint(x, y)
  }
  useEffect(() => {
    if (!enabled || !svg.current) return
    const element = svg.current
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const point = coordinates(event.clientX, event.clientY)
      const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1
      setView((previous) => zoomGraph(previous, factor, point))
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [enabled])
  function begin(event: PointerEvent<SVGSVGElement>) {
    if (
      event.button !== 0 ||
      (event.pointerType === 'touch' && view.scale === 1) ||
      !(event.target instanceof Element) ||
      event.target.closest('[role="button"]')
    )
      return
    drag.current = { id: event.pointerId, point: coordinates(event.clientX, event.clientY) }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (current?.id !== event.pointerId) return
    const next = coordinates(event.clientX, event.clientY)
    drag.current = { id: event.pointerId, point: next }
    setView((previous) => ({
      ...previous,
      x: previous.x + next.x - current.point.x,
      y: previous.y + next.y - current.point.y,
    }))
  }
  function end() {
    drag.current = null
  }
  return {
    svg,
    view,
    reset: () => setView(initialViewport),
    zoom: (factor: number) =>
      setView((previous) => zoomGraph(previous, factor, { x: 340, y: height / 2 })),
    handlers: enabled
      ? { onPointerDown: begin, onPointerMove: move, onLostPointerCapture: end }
      : {},
  }
}
