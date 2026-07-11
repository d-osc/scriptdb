import { svgSvg, svgPath, svgLine, svgPolyline } from '@elitjs/el'
import type { VNode } from '@elitjs/core'

export function DatabaseIcon(size = 24): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M12 8c5.523 0 10-1.79 10-4s-4.477-4-10-4S2 1.79 2 4s4.477 4 10 4Z' }),
    svgPath({ d: 'M2 4v8c0 2.21 4.477 4 10 4s10-1.79 10-4V4' }),
    svgPath({ d: 'M2 12v8c0 2.21 4.477 4 10 4s10-1.79 10-4v-8' })
  )
}

export function PlayIcon(size = 16): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M6 4l15 8-15 8V4z', fill: 'currentColor' })
  )
}

export function PlusIcon(size = 16): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgLine({ x1: '12', y1: '5', x2: '12', y2: '19' }),
    svgLine({ x1: '5', y1: '12', x2: '19', y2: '12' })
  )
}

export function CloseIcon(size = 14): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgLine({ x1: '18', y1: '6', x2: '6', y2: '18' }),
    svgLine({ x1: '6', y1: '6', x2: '18', y2: '18' })
  )
}

export function EditIcon(size = 14): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }),
    svgPath({ d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' })
  )
}

export function TrashIcon(size = 14): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPolyline({ points: '3 6 5 6 21 6' }),
    svgPath({ d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' })
  )
}
