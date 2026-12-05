import { pct } from '../lib/trace'

// Shared lane geometry: a label column on the left, a track on the right.
// Gridlines are drawn once per stack so they run continuously across rows.
// The track keeps a right gutter so the value label after a full-width
// bar still has room.

export function LaneStack({ ticks, max, labelWidth = '7.5rem', gutter = '4rem', className = '', children }) {
  return (
    <div
      className={`relative ${className}`}
      style={{ '--lane-label': labelWidth, '--lane-gutter': gutter }}
    >
      <Gridlines ticks={ticks} max={max} />
      <div className="relative flex flex-col">{children}</div>
    </div>
  )
}

function Gridlines({ ticks, max }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-[var(--lane-label)] right-[var(--lane-gutter)]"
    >
      {ticks.map((t) => (
        <span key={t} className="absolute inset-y-0 w-px bg-line" style={{ left: `${(t / max) * 100}%` }} />
      ))}
    </div>
  )
}

// One row. `as="button"` makes the whole lane selectable.
export function Lane({ label, sub, children, as: Tag = 'div', selected, className = '', ...props }) {
  return (
    <Tag
      className={`grid w-full grid-cols-[var(--lane-label)_1fr] items-center pr-[var(--lane-gutter)] text-left ${
        selected ? 'bg-ink/[0.06]' : ''
      } ${Tag === 'button' ? 'cursor-pointer transition-colors hover:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-ink' : ''} ${className}`}
      {...props}
    >
      <span className="flex min-w-0 flex-col pr-3">
        <span className="truncate font-mono text-xs uppercase tracking-wide text-ink">{label}</span>
        {sub && <span className="truncate text-xs text-muted">{sub}</span>}
      </span>
      <span className="relative block h-full min-h-3">{children}</span>
    </Tag>
  )
}

// A bar that starts at 0, with its value printed just past its end.
export function Bar({ ms, max, className, height = 'h-3', label, labelClass = 'text-ink', dimmed }) {
  const width = pct(ms, max)
  return (
    <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center">
      <span className={`block ${height} ${className} ${dimmed ? 'opacity-40' : ''}`} style={{ width: `${width}%` }} />
      <span
        className={`absolute whitespace-nowrap pl-2 font-mono text-xs font-medium ${labelClass}`}
        style={{ left: `${width}%` }}
      >
        {label ?? `${ms} ms`}
      </span>
    </span>
  )
}

// TTFB + body as one continuous bar with a boundary between them.
export function RequestBar({ ttfbMs, downloadMs, totalMs, max, height = 'h-3', label }) {
  const total = totalMs ?? (ttfbMs ?? 0) + (downloadMs ?? 0)
  const width = pct(total, max)
  const split = ttfbMs != null && total > 0 ? (ttfbMs / total) * 100 : 100
  return (
    <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center">
      <span className={`flex ${height}`} style={{ width: `${width}%` }}>
        <span className="block h-full bg-ttfb" style={{ width: `${split}%` }} />
        <span className="block h-full flex-1 bg-dl" />
      </span>
      <span
        className="absolute whitespace-nowrap pl-2 font-mono text-xs font-semibold text-ink"
        style={{ left: `${width}%` }}
      >
        {label ?? `${total} ms`}
      </span>
    </span>
  )
}

export function Axis({ ticks, max, labelWidth = '7.5rem', gutter = '4rem' }) {
  return (
    <div
      className="relative mt-2 h-9 border-t border-rule"
      style={{ marginLeft: labelWidth, marginRight: gutter }}
      aria-hidden="true"
    >
      {ticks.map((t, i) => {
        const last = i === ticks.length - 1
        return (
          <span
            key={t}
            className={`absolute top-1.5 font-mono text-[11px] leading-tight text-muted ${
              i === 0 ? '' : last ? '-translate-x-full text-right' : '-translate-x-1/2'
            }`}
            style={{ left: `${(t / max) * 100}%` }}
          >
            {t}
            {last && (
              <>
                <br />
                ms
              </>
            )}
          </span>
        )
      })}
    </div>
  )
}
