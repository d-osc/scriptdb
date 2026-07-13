import { svgSvg, svgPath, svgLine, svgPolyline, svgCircle } from '@elitjs/el'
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

export function SettingsIcon(size = 20): VNode {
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
    svgPath({ d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }),
    svgPath({ d: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' })
  )
}

export function SunIcon(size = 20): VNode {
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
    svgCircle({ cx: '12', cy: '12', r: '4' }),
    svgLine({ x1: '12', y1: '2', x2: '12', y2: '4' }),
    svgLine({ x1: '12', y1: '20', x2: '12', y2: '22' }),
    svgLine({ x1: '4.93', y1: '4.93', x2: '6.34', y2: '6.34' }),
    svgLine({ x1: '17.66', y1: '17.66', x2: '19.07', y2: '19.07' }),
    svgLine({ x1: '2', y1: '12', x2: '4', y2: '12' }),
    svgLine({ x1: '20', y1: '12', x2: '22', y2: '12' }),
    svgLine({ x1: '4.93', y1: '19.07', x2: '6.34', y2: '17.66' }),
    svgLine({ x1: '17.66', y1: '6.34', x2: '19.07', y2: '4.93' })
  )
}

export function MoonIcon(size = 20): VNode {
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
    svgPath({ d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' })
  )
}

export function InfoIcon(size = 20): VNode {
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
    svgCircle({ cx: '12', cy: '12', r: '10' }),
    svgLine({ x1: '12', y1: '16', x2: '12', y2: '12' }),
    svgLine({ x1: '12', y1: '8', x2: '12.01', y2: '8' })
  )
}

export function HomeIcon(size = 20): VNode {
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
    svgPath({ d: 'M3 9.5 12 3l9 6.5' }),
    svgPath({ d: 'M5 9.5V21h14V9.5' }),
    svgPath({ d: 'M9.5 21v-6h5v6' })
  )
}

export function ServiceIcon(size = 20): VNode {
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
    svgPath({ d: 'M5 4h14a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z' }),
    svgPath({ d: 'M5 14h14a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z' }),
    svgLine({ x1: '7', y1: '7', x2: '7.01', y2: '7' }),
    svgLine({ x1: '7', y1: '17', x2: '7.01', y2: '17' })
  )
}

export function ChevronRightIcon(size = 14): VNode {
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
    svgPolyline({ points: '9 6 15 12 9 18' })
  )
}

export function PuzzleIcon(size = 16): VNode {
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
    svgPath({ d: 'M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z' })
  )
}

export function PackageIcon(size = 16): VNode {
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
    svgPath({ d: 'm7.5 4.27 9 5.15' }),
    svgPath({ d: 'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z' }),
    svgPath({ d: 'M3.3 7 12 12l8.7-5' }),
    svgPath({ d: 'M12 22V12' })
  )
}

export function CpuIcon(size = 16): VNode {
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
    svgPath({ d: 'M12 20v2' }),
    svgPath({ d: 'M12 2v2' }),
    svgPath({ d: 'M17 20v2' }),
    svgPath({ d: 'M17 2v2' }),
    svgPath({ d: 'M2 12h2' }),
    svgPath({ d: 'M2 17h2' }),
    svgPath({ d: 'M2 7h2' }),
    svgPath({ d: 'M20 12h2' }),
    svgPath({ d: 'M20 17h2' }),
    svgPath({ d: 'M20 7h2' }),
    svgPath({ d: 'M7 20v2' }),
    svgPath({ d: 'M7 2v2' }),
    svgPath({ d: 'M14 14h-4v-4h4v4Z' }),
    svgPath({ d: 'M14 7v10' }),
    svgPath({ d: 'M17 7H7v10h10V7Z' })
  )
}

export function ServerIcon(size = 16): VNode {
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
    svgPath({ d: 'M5 4h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z' }),
    svgPath({ d: 'M5 13h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Z' }),
    svgLine({ x1: '6', y1: '7', x2: '6.01', y2: '7' }),
    svgLine({ x1: '6', y1: '16', x2: '6.01', y2: '16' }),
    svgLine({ x1: '9', y1: '7', x2: '13', y2: '7' }),
    svgLine({ x1: '9', y1: '16', x2: '13', y2: '16' })
  )
}

export function LayersIcon(size = 16): VNode {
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
    svgPath({ d: 'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z' }),
    svgPath({ d: 'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12' }),
    svgPath({ d: 'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17' })
  )
}
