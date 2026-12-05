import { reasonPhrase, statusTone } from '../../lib/trace'
import { Eyebrow, StatusSquare } from '../primitives'

const TONE_TEXT = { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad' }

function Cell({ label, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 bg-card p-6">
      <Eyebrow>{label}</Eyebrow>
      {children}
    </div>
  )
}

function Readout({ trace }) {
  const tone = statusTone(trace.statusCode)
  const resolvedIp = trace.tcp?.host ?? trace.dns?.ipv4[0] ?? trace.dns?.ipv6[0] ?? '—'

  return (
    <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      <Cell label="Status">
        <p className="flex items-baseline gap-2">
          <span className="font-mono text-5xl font-medium tracking-tight">{trace.statusCode}</span>
          <span className={`flex items-center gap-1.5 text-[15px] font-medium ${TONE_TEXT[tone]}`}>
            <StatusSquare tone={tone} />
            {reasonPhrase(trace.statusCode)}
          </span>
        </p>
      </Cell>

      <Cell label="Request time">
        <div>
          <p className="font-mono text-5xl font-medium tracking-tight">
            {trace.totalMs}
            <span className="ml-1 text-xl">ms</span>
          </p>
          <p className="mt-2 font-mono text-[13px] text-muted">
            {trace.ttfbMs} to first byte + {trace.downloadMs} body
          </p>
        </div>
      </Cell>

      <Cell label="Protocol">
        <p className="font-mono text-4xl font-medium tracking-tight">{trace.protocol}</p>
      </Cell>

      <Cell label="Final URL · Resolved IP">
        <div className="flex flex-col gap-1 font-mono text-[15px]">
          <p className="break-all text-ink">{trace.finalUrl}</p>
          <p className="text-muted">{resolvedIp}</p>
          {trace.redirectCount > 0 && (
            <p className="text-xs text-muted">
              after {trace.redirectCount} redirect{trace.redirectCount === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </Cell>
    </div>
  )
}

export default Readout
