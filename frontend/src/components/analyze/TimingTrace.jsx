import { useState } from 'react'
import { PHASE, maxDuration, niceScale } from '../../lib/trace'
import { Axis, Bar, Lane, LaneStack } from '../Lanes'
import { KvList, Swatch } from '../primitives'
import { dnsRows, httpRows, tcpRows, tlsRows } from './phaseRows'

const LABEL_W = '7.5rem'
const GUTTER = '4rem'

function GroupLabel({ children, className, note }) {
  return (
    <div className="mb-2 grid grid-cols-[7.5rem_1fr] items-baseline">
      <span className={`font-mono text-xs font-semibold uppercase tracking-[0.12em] ${className}`}>{children}</span>
      <span className="text-[13px] text-muted">{note}</span>
    </div>
  )
}

function ProbeLane({ phase, data, max, selected, onSelect, notApplicable }) {
  return (
    <Lane
      as="button"
      type="button"
      label={phase.label}
      sub={phase.sub}
      selected={selected}
      onClick={() => onSelect(phase.key)}
      aria-pressed={selected}
      disabled={notApplicable}
      className="h-14 disabled:cursor-default disabled:hover:bg-transparent"
    >
      {notApplicable ? (
        <span className="absolute top-1/2 -translate-y-1/2 pl-2 font-mono text-xs text-muted">n/a — plain HTTP</span>
      ) : (
        <Bar ms={data.ms} max={max} className={phase.swatch} height="h-4" dimmed={!data.ok} label={data.ok ? undefined : `${data.ms} ms · failed`} />
      )}
    </Lane>
  )
}

function RequestLane({ trace, max, selected, onSelect }) {
  const total = trace.totalMs
  const width = (total / max) * 100
  const split = total > 0 ? (trace.ttfbMs / total) * 100 : 100
  return (
    <Lane
      as="button"
      type="button"
      label="HTTP"
      sub={PHASE.http.sub}
      selected={selected}
      onClick={() => onSelect('http')}
      aria-pressed={selected}
      className="h-20"
    >
      <span className="absolute inset-x-0 top-1/2 -translate-y-1/2">
        <span className="relative block h-5" style={{ width: `${width}%` }}>
          <span className="absolute inset-y-0 left-0 bg-ttfb" style={{ width: `${split}%` }} />
          <span className="absolute inset-y-0 right-0 bg-dl" style={{ left: `${split}%` }} />
          {/* Boundary marker */}
          <span
            className="absolute -top-5 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] text-muted"
            style={{ left: `${split}%` }}
          >
            ↓ {trace.ttfbMs}
          </span>
          <span className="absolute -bottom-5 left-0 font-mono text-[11px] text-ttfb">TTFB</span>
          {trace.downloadMs > 0 && (
            <span className="absolute -bottom-5 pl-1 font-mono text-[11px] text-dl" style={{ left: `${split}%` }}>
              body
            </span>
          )}
        </span>
        <span
          className="absolute top-1/2 -translate-y-1/2 pl-2 font-mono text-[13px] font-semibold leading-tight"
          style={{ left: `${width}%` }}
        >
          {total}
          <br />
          ms
        </span>
      </span>
    </Lane>
  )
}

function DetailPanel({ trace, selected }) {
  let swatch
  let eyebrow
  let title
  let ms
  let description
  let rows

  if (selected === 'http') {
    swatch = 'bg-ttfb'
    eyebrow = 'HTTP'
    title = 'HTTP request'
    ms = trace.totalMs
    description = `One continuous exchange: ${trace.ttfbMs} ms until the first byte, then ${trace.downloadMs} ms receiving the body.`
    rows = httpRows(trace)
  } else {
    const phase = PHASE[selected]
    const data = trace[selected]
    swatch = phase.swatch
    eyebrow = phase.label
    title = phase.title
    ms = data?.ms
    description = `Measured on its own connection, so it is not part of the ${trace.totalMs} ms request time below.`
    rows = selected === 'dns' ? dnsRows(data) : selected === 'tcp' ? tcpRows(data) : tlsRows(data)
  }

  return (
    <aside className="flex flex-col gap-5 bg-ink p-7 text-white" aria-live="polite">
      <p className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-white/80">
        <Swatch className={swatch} size="h-3 w-3" />
        {eyebrow}
      </p>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
        <p className="shrink-0 font-mono text-3xl font-medium">
          {ms}
          <span className="ml-1 text-sm">ms</span>
        </p>
      </div>
      <p className="text-[15px] leading-relaxed text-white/80">{description}</p>
      <div className="border-t border-white/10">
        <KvList rows={rows} dark />
      </div>
    </aside>
  )
}

function TimingTrace({ trace }) {
  const [selected, setSelected] = useState('http')
  const { max, ticks } = niceScale(maxDuration([trace]))

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="border border-line bg-card px-4 py-6 sm:px-7">
        <GroupLabel className="text-tls" note="Each on its own connection, measured from zero. Don’t add them up.">
          Probes
        </GroupLabel>
        <LaneStack ticks={ticks} max={max} labelWidth={LABEL_W} gutter={GUTTER}>
          {['dns', 'tcp', 'tls'].map((key) => {
            const data = trace[key]
            if (!data && key !== 'tls') return null
            return (
              <ProbeLane
                key={key}
                phase={PHASE[key]}
                data={data}
                max={max}
                notApplicable={key === 'tls' && !data}
                selected={selected === key}
                onSelect={setSelected}
              />
            )
          })}
        </LaneStack>

        <div className="my-5 border-t border-rule" />

        <GroupLabel className="text-dl" note={`One continuous exchange. Its total is the ${trace.totalMs} ms request time.`}>
          Request
        </GroupLabel>
        <LaneStack ticks={ticks} max={max} labelWidth={LABEL_W} gutter={GUTTER}>
          <RequestLane trace={trace} max={max} selected={selected === 'http'} onSelect={setSelected} />
        </LaneStack>
        <Axis ticks={ticks} max={max} labelWidth={LABEL_W} gutter={GUTTER} />
      </div>

      <DetailPanel trace={trace} selected={selected} />
    </div>
  )
}

export default TimingTrace
