import { statusTone } from '../../lib/trace'
import { friendlyHeadline } from '../../utils/errorMessages'
import { StatusSquare } from '../primitives'
import { indexLabel } from './shared'

const TH = 'px-4 py-4 text-left font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted'
const TD = 'px-4 py-5 align-middle'

function Ms({ value }) {
  return <span className="font-mono text-[15px] text-ink">{value} ms</span>
}

function ResultsTable({ traces }) {
  return (
    <div className="overflow-x-auto border border-line bg-card">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className={`${TH} w-14`}>#</th>
            <th className={TH}>Target</th>
            <th className={TH}>Status</th>
            <th className={`${TH} text-right`}>DNS</th>
            <th className={`${TH} text-right`}>TCP</th>
            <th className={`${TH} text-right`}>TLS</th>
            <th className={`${TH} text-right`}>Request</th>
          </tr>
        </thead>
        <tbody>
          {traces.map((t, i) => (
            <tr key={t.submittedUrl} className="border-b border-line last:border-b-0">
              <td className={`${TD} font-mono text-xs text-muted`}>{indexLabel(i)}</td>
              <td className={`${TD} max-w-[18rem] break-all font-mono text-[15px] text-ink`}>{t.submittedUrl}</td>
              {t.ok ? (
                <>
                  <td className={`${TD} whitespace-nowrap font-mono text-sm`}>
                    <span className="flex items-center gap-2">
                      <StatusSquare tone={statusTone(t.statusCode)} />
                      {t.statusCode} · {t.protocol}
                    </span>
                  </td>
                  <td className={`${TD} text-right`}>{t.dns ? <Ms value={t.dns.ms} /> : '—'}</td>
                  <td className={`${TD} text-right`}>
                    {t.tcp ? (t.tcp.ok ? <Ms value={t.tcp.ms} /> : <span className="font-mono text-sm text-bad">failed</span>) : '—'}
                  </td>
                  <td className={`${TD} text-right`}>
                    {t.tls ? (
                      t.tls.ok ? <Ms value={t.tls.ms} /> : <span className="font-mono text-sm text-bad">failed</span>
                    ) : (
                      <span className="font-mono text-[15px] text-muted">n/a</span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap text-right font-mono`}>
                    <span className="text-[15px] font-semibold">{t.totalMs} ms</span>
                    {t.ttfbMs != null && (
                      <span className="ml-2 text-xs text-muted">
                        ({t.ttfbMs}+{t.downloadMs})
                      </span>
                    )}
                  </td>
                </>
              ) : (
                <>
                  <td className={`${TD} whitespace-nowrap font-mono text-[13px] font-semibold text-bad`}>
                    ✕ {t.errorCode ?? 'FAILED'}
                  </td>
                  <td className={`${TD} text-bad`} colSpan={4}>
                    <span className="text-[15px]">{friendlyHeadline(t.errorCode, t.error)}</span>
                    {t.error && <span className="font-mono text-sm"> — {t.error}</span>}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ResultsTable
