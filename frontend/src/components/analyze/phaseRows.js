import { formatBytes } from '../../lib/trace'

// Key/value rows for each phase, shared by the detail panel and the sheets.

export function dnsRows(dns) {
  return [
    ['Hostname', dns.hostname],
    ['IPv4', dns.ipv4.length ? dns.ipv4.join('\n') : 'none returned'],
    ['IPv6', dns.ipv6.length ? dns.ipv6.join('\n') : 'none returned'],
  ]
}

export function tcpRows(tcp) {
  return [
    ['Host', tcp.host],
    ['Port', tcp.port],
    ['Result', tcp.ok ? 'connected' : (tcp.failureReason ?? 'failed').toLowerCase().replace('_', ' ')],
  ]
}

export function tlsRows(tls) {
  return [
    ['Version', tls.version ?? '—'],
    ['Cipher', tls.cipher ?? '—'],
    ['Subject', tls.subject ?? '—'],
    ['Issuer', tls.issuer ?? '—'],
  ]
}

export function httpRows(trace) {
  const body = trace.sizeBytes != null ? `${trace.downloadMs} ms · ${formatBytes(trace.sizeBytes)}` : `${trace.downloadMs} ms`
  return [
    ['Status', `${trace.statusCode} · ${trace.protocol}`],
    ['First byte', `${trace.ttfbMs} ms`],
    ['Body', body],
    ['Type', trace.contentType ?? '—'],
    ['Truncated', trace.truncated ? 'yes (limit 10 MB)' : 'no (limit 10 MB)'],
  ]
}
