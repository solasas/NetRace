import { KvList, Swatch } from '../primitives'
import { dnsRows, httpRows, tcpRows, tlsRows } from './phaseRows'

function Sheet({ swatch, title, ms, children }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 bg-card p-6">
      <header className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h3 className="flex items-center gap-2.5 text-lg font-semibold">
          <Swatch className={swatch} size="h-3 w-3" />
          {title}
        </h3>
        {ms != null && <span className="font-mono text-sm font-medium">{ms} ms</span>}
      </header>
      {children}
    </section>
  )
}

function PhaseSheets({ trace }) {
  return (
    <div className="grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-2 xl:grid-cols-4">
      <Sheet swatch="bg-dns" title="DNS" ms={trace.dns?.ms}>
        {trace.dns ? <KvList rows={dnsRows(trace.dns)} /> : <p className="text-sm text-muted">No DNS data.</p>}
      </Sheet>
      <Sheet swatch="bg-tcp" title="TCP" ms={trace.tcp?.ms}>
        {trace.tcp ? (
          <KvList rows={tcpRows(trace.tcp).map(([k, v]) => [k, k === 'Result' ? <span key="r" className={trace.tcp.ok ? 'text-ok' : 'text-bad'}>{v}</span> : v])} />
        ) : (
          <p className="text-sm text-muted">No TCP data.</p>
        )}
      </Sheet>
      <Sheet swatch="bg-tls" title="TLS" ms={trace.tls?.ms}>
        {trace.tls ? (
          <KvList rows={tlsRows(trace.tls)} />
        ) : (
          <p className="font-mono text-[13px] text-muted">n/a — plain HTTP, no handshake.</p>
        )}
      </Sheet>
      <Sheet swatch="bg-ttfb" title="HTTP" ms={trace.totalMs}>
        <KvList rows={httpRows(trace)} />
      </Sheet>
    </div>
  )
}

export default PhaseSheets
