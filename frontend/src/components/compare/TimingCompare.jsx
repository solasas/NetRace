import { useState } from 'react'
import { LEGEND, friendlyTcpFailure, hostOf, maxDuration, niceScale } from '../../lib/trace'
import { friendlyHeadline, statusForCode } from '../../utils/errorMessages'
import { Axis, Bar, Lane, LaneStack, RequestBar } from '../Lanes'
import { SectionHeader, Swatch } from '../primitives'
import { indexLabel } from './shared'

const VIEWS = [
  { key: 'side', label: 'Side by side', title: 'Timing, side by side' },
  { key: 'phase', label: 'By phase', title: 'Timing, by phase' },
  { key: 'split', label: 'Request split', title: 'Timing, request split' },
]

function ViewSwitch({ view, onChange }) {
  return (
    <div className="flex border-[1.5px] border-ink" role="tablist" aria-label="Timing view">
      {VIEWS.map((v) => {
        const active = v.key === view
        return (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(v.key)}
            className={`h-10 px-4 text-sm font-semibold transition-colors ${
              active ? 'bg-ink text-white' : 'bg-card text-ink hover:bg-white'
            }`}
          >
            {v.label}
          </button>
        )
      })}
    </div>
  )
}

function Legend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
      {LEGEND.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <Swatch className={item.swatch} size="h-2.5 w-2.5" />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

function noTimingsMessage(trace) {
  if (trace.errorCode === 'DNS_FAILURE') return 'No timings — the host never resolved, so nothing was connected.'
  if (trace.errorCode === 'INVALID_URL') return 'No timings — the URL was rejected before anything was sent.'
  return `No timings — ${friendlyHeadline(trace.errorCode, trace.error).toLowerCase()}.`
}

function FailureNote({ children }) {
  return (
    <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-2.5 whitespace-nowrap text-[13px] text-bad">
      <span className="hatch-bad block h-3 w-6 border border-bad" aria-hidden="true" />
      {children}
    </span>
  )
}

const SIDE_LABEL = '5.5rem'
const SIDE_GUTTER = '4.5rem'

function SideBySideBlock({ trace, index, max, ticks }) {
  const status = statusForCode(trace.errorCode)
  const lane = 'h-7'

  return (
    <div className="border-b border-line px-5 py-5 sm:px-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="min-w-0 break-all font-mono text-[15px]">
          <span className="mr-2.5 text-muted">{indexLabel(index)}</span>
          <span className="font-semibold">{trace.submittedUrl}</span>
        </p>
        {trace.ok ? (
          <p className="font-mono text-xs text-muted">
            {trace.statusCode} · {trace.protocol} · {trace.totalMs} ms request
          </p>
        ) : (
          <p className="font-mono text-xs text-bad">
            {trace.errorCode ?? 'FAILED'}
            {status ? ` · ${status}` : ''}
          </p>
        )}
      </div>

      <LaneStack ticks={ticks} max={max} labelWidth={SIDE_LABEL} gutter={SIDE_GUTTER}>
        {!trace.dns ? (
          <Lane label={trace.errorCode === 'INVALID_URL' ? 'URL' : 'DNS'} className={lane}>
            <FailureNote>{noTimingsMessage(trace)}</FailureNote>
          </Lane>
        ) : (
          <>
            <Lane label="DNS" className={lane}>
              <Bar ms={trace.dns.ms} max={max} className="bg-dns" />
            </Lane>
            {trace.tcp && (
              <Lane label="TCP" className={lane}>
                <Bar
                  ms={trace.tcp.ms}
                  max={max}
                  className="bg-tcp"
                  dimmed={!trace.tcp.ok}
                  label={trace.tcp.ok ? undefined : `${trace.tcp.ms} ms · ${friendlyTcpFailure(trace.tcp.failureReason)}`}
                  labelClass={trace.tcp.ok ? 'text-ink' : 'text-bad'}
                />
              </Lane>
            )}
            {trace.https ? (
              trace.tls && (
                <Lane label="TLS" className={lane}>
                  <Bar
                    ms={trace.tls.ms}
                    max={max}
                    className="bg-tls"
                    dimmed={!trace.tls.ok}
                    label={trace.tls.ok ? undefined : `${trace.tls.ms} ms · failed`}
                    labelClass={trace.tls.ok ? 'text-ink' : 'text-bad'}
                  />
                </Lane>
              )
            ) : (
              <Lane label="TLS" className={lane}>
                <span className="absolute top-1/2 -translate-y-1/2 pl-2 font-mono text-xs text-muted">n/a — plain HTTP</span>
              </Lane>
            )}
            <Lane label="Request" className={lane}>
              {trace.ok ? (
                <RequestBar ttfbMs={trace.ttfbMs} downloadMs={trace.downloadMs} totalMs={trace.totalMs} max={max} />
              ) : (
                <FailureNote>No response — {friendlyHeadline(trace.errorCode, trace.error).toLowerCase()}.</FailureNote>
              )}
            </Lane>
          </>
        )}
      </LaneStack>
    </div>
  )
}

function SideBySide({ items, max, ticks }) {
  return (
    <>
      {items.map(({ trace, index }) => (
        <SideBySideBlock key={trace.submittedUrl} trace={trace} index={index} max={max} ticks={ticks} />
      ))}
      <div className="px-5 pb-4 pt-2 sm:px-6">
        <Axis ticks={ticks} max={max} labelWidth={SIDE_LABEL} gutter={SIDE_GUTTER} />
      </div>
    </>
  )
}

const PHASE_LABEL = '11rem'

const PHASE_GROUPS = [
  { key: 'dns', label: 'DNS', swatch: 'bg-dns', note: 'Hostname resolution — may reflect a cached answer.' },
  { key: 'tcp', label: 'TCP', swatch: 'bg-tcp', note: 'A fresh connection to each resolved address.' },
  { key: 'tls', label: 'TLS', swatch: 'bg-tls', note: 'Handshake on its own connection. HTTPS only.' },
  { key: 'request', label: 'Request', swatch: 'bg-ttfb', note: 'First byte, then body — the one real request.' },
]

function phaseCell(trace, group, max) {
  if (group.key === 'request') {
    if (!trace.ok) return <span className="absolute top-1/2 -translate-y-1/2 font-mono text-xs text-bad">no response</span>
    return <RequestBar ttfbMs={trace.ttfbMs} downloadMs={trace.downloadMs} totalMs={trace.totalMs} max={max} />
  }
  const data = trace[group.key]
  if (group.key === 'tls' && !trace.https) {
    return <span className="absolute top-1/2 -translate-y-1/2 font-mono text-xs text-muted">n/a — plain HTTP</span>
  }
  if (!data) return <span className="absolute top-1/2 -translate-y-1/2 font-mono text-xs text-muted">—</span>
  return (
    <Bar
      ms={data.ms}
      max={max}
      className={group.swatch}
      dimmed={!data.ok}
      label={data.ok ? undefined : `${data.ms} ms · failed`}
      labelClass={data.ok ? 'text-ink' : 'text-bad'}
    />
  )
}

function ByPhase({ items, max, ticks }) {
  return (
    <div className="flex flex-col gap-6 px-5 py-6 sm:px-6">
      {PHASE_GROUPS.map((group) => (
        <div key={group.key}>
          <p className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em]">
              <Swatch className={group.swatch} />
              {group.label}
            </span>
            <span className="text-[13px] text-muted">{group.note}</span>
          </p>
          <LaneStack ticks={ticks} max={max} labelWidth={PHASE_LABEL} gutter={SIDE_GUTTER}>
            {items.map(({ trace, index }) => (
              <Lane
                key={trace.submittedUrl}
                label={
                  <span className={`normal-case ${trace.ok ? '' : 'text-bad'}`}>
                    <span className="mr-2 text-muted">{indexLabel(index)}</span>
                    {hostOf(trace.submittedUrl)}
                  </span>
                }
                className="h-7"
              >
                {phaseCell(trace, group, max)}
              </Lane>
            ))}
          </LaneStack>
        </div>
      ))}
      <Axis ticks={ticks} max={max} labelWidth={PHASE_LABEL} gutter={SIDE_GUTTER} />
    </div>
  )
}

const SPLIT_TICKS = [0, 25, 50, 75, 100]

function RequestSplit({ items }) {
  return (
    <div className="flex flex-col gap-5 px-5 py-6 sm:px-6">
      <p className="max-w-2xl text-[13px] text-muted">
        Each request drawn as 100%: how much of it was waiting for the first byte, and how much was
        receiving the body. Probes are left out — they ran on separate connections.
      </p>
      <LaneStack ticks={SPLIT_TICKS} max={100} labelWidth={PHASE_LABEL} gutter="1rem">
        {items.map(({ trace, index }) => {
          const label = (
            <span className={`normal-case ${trace.ok ? '' : 'text-bad'}`}>
              <span className="mr-2 text-muted">{indexLabel(index)}</span>
              {hostOf(trace.submittedUrl)}
            </span>
          )
          if (!trace.ok || trace.ttfbMs == null) {
            return (
              <Lane key={trace.submittedUrl} label={label} className="h-14">
                <span className="absolute top-1/2 -translate-y-1/2 font-mono text-xs text-bad">
                  {trace.ok ? 'split unavailable' : 'no response'}
                </span>
              </Lane>
            )
          }
          const ttfbPct = trace.totalMs > 0 ? (trace.ttfbMs / trace.totalMs) * 100 : 100
          return (
            <Lane key={trace.submittedUrl} label={label} className="h-14">
              <span className="absolute inset-x-0 top-1/2 -translate-y-1/2">
                <span className="flex h-5 w-full">
                  <span className="flex items-center bg-ttfb pl-2 font-mono text-[11px] font-semibold text-white" style={{ width: `${ttfbPct}%` }}>
                    {ttfbPct >= 12 && `${Math.round(ttfbPct)}%`}
                  </span>
                  <span className="flex flex-1 items-center justify-end bg-dl pr-2 font-mono text-[11px] font-semibold text-white">
                    {100 - ttfbPct >= 12 && `${Math.round(100 - ttfbPct)}%`}
                  </span>
                </span>
                <span className="mt-1 block font-mono text-[11px] text-muted">
                  {trace.ttfbMs} ms first byte · {trace.downloadMs} ms body · {trace.totalMs} ms total
                </span>
              </span>
            </Lane>
          )
        })}
      </LaneStack>
    </div>
  )
}

function TimingCompare({ traces }) {
  const [view, setView] = useState('side')
  const [hidden, setHidden] = useState(() => new Set())

  const items = traces.map((trace, index) => ({ trace, index })).filter(({ index }) => !hidden.has(index))
  const { max, ticks } = niceScale(maxDuration(items.map((i) => i.trace)))
  const current = VIEWS.find((v) => v.key === view)

  function toggle(index) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <section className="flex flex-col gap-5">
      <SectionHeader index="02" title={current.title}>
        <ViewSwitch view={view} onChange={setView} />
      </SectionHeader>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <legend className="sr-only">Show URLs</legend>
          <span aria-hidden="true" className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            Show
          </span>
          {traces.map((t, i) => (
            <label
              key={t.submittedUrl}
              className={`flex cursor-pointer items-center gap-2 font-mono text-[13px] ${t.ok ? 'text-ink' : 'text-bad'}`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 cursor-pointer accent-ink"
                checked={!hidden.has(i)}
                onChange={() => toggle(i)}
              />
              {indexLabel(i)} {hostOf(t.submittedUrl)}
            </label>
          ))}
        </fieldset>
        <Legend />
      </div>

      <div className="border border-line bg-card">
        {items.length === 0 ? (
          <p className="px-6 py-10 text-center text-[15px] text-muted">All URLs are hidden. Tick one above to show it.</p>
        ) : view === 'side' ? (
          <SideBySide items={items} max={max} ticks={ticks} />
        ) : view === 'phase' ? (
          <ByPhase items={items} max={max} ticks={ticks} />
        ) : (
          <RequestSplit items={items} />
        )}
      </div>
    </section>
  )
}

export default TimingCompare
