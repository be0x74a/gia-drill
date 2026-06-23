import type { SvgSpec } from '../generators/types'

interface ShapeSvgProps {
  spec: SvgSpec
  className?: string
}

/**
 * Renders an inline SVG shape from an SvgSpec. Shared by OptionList,
 * QuestionCard (stimulus) and Review so the rendering stays consistent.
 */
export default function ShapeSvg({ spec, className }: ShapeSvgProps) {
  return (
    <svg
      viewBox={spec.viewBox}
      className={className ?? 'w-full max-w-[140px] aspect-square mx-auto'}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {spec.paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          transform={p.transform}
          fill={p.fill ?? 'none'}
          // Ensure shapes have a crisp outline on light/dark backgrounds even
          // when the generator provides only a fill and no explicit stroke.
          stroke={p.stroke ?? 'var(--ink)'}
          strokeWidth={p.stroke ? undefined : 1}
        />
      ))}
    </svg>
  )
}
