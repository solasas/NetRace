// Small presentational building blocks shared by both pages.

export function SectionHeader({ index, title, meta, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-rule pb-3">
      <h2 className="font-mono text-[13px] font-semibold uppercase tracking-[0.14em] text-ink">
        {index} — {title}
      </h2>
      {meta && <div className="font-mono text-xs text-muted">{meta}</div>}
      {children}
    </div>
  )
}

export function Swatch({ className = '', size = 'h-2.5 w-2.5' }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 ${size} ${className}`} />
}

export function Eyebrow({ children, className = '' }) {
  return (
    <p className={`font-mono text-[11px] uppercase tracking-[0.14em] text-muted ${className}`}>
      {children}
    </p>
  )
}

export function PageNote({ children }) {
  return <p className="max-w-3xl text-sm leading-relaxed text-muted">{children}</p>
}

export function Card({ as: Tag = 'div', className = '', children, ...props }) {
  return (
    <Tag className={`border border-line bg-card ${className}`} {...props}>
      {children}
    </Tag>
  )
}

const BUTTON_BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 px-5 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed'

export function PrimaryButton({ className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`${BUTTON_BASE} bg-ink text-white hover:bg-black disabled:bg-ink-soft disabled:text-white/90 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({ className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`${BUTTON_BASE} border border-ink bg-card text-ink hover:bg-white disabled:border-line disabled:text-faint ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function CloseIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

const TONE = { ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' }

export function StatusSquare({ tone }) {
  return <Swatch className={TONE[tone] ?? 'bg-faint'} size="h-2 w-2" />
}

// Two-column key/value rows used by phase sheets and the detail panel.
export function KvList({ rows, dark = false }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([key, value]) => (
        <div
          key={key}
          className={`grid grid-cols-[6.5rem_1fr] gap-3 border-t py-2.5 text-sm first:border-t-0 ${
            dark ? 'border-white/10' : 'border-line'
          }`}
        >
          <dt className={dark ? 'text-white/60' : 'text-muted'}>{key}</dt>
          <dd className={`min-w-0 whitespace-pre-line break-words font-mono text-[13px] ${dark ? 'text-white' : 'text-ink'}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
