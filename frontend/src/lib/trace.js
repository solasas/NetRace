// Normalizes /api/analyze and /api/compare results into one shape so every
// view reads the same fields. Probe durations (dns/tcp/tls) are independent
// measurements on their own connections - never sum them with each other or
// with the request (totalMs === ttfbMs + downloadMs).

export const PHASE = {
  dns: { key: 'dns', label: 'DNS', sub: 'resolve', title: 'DNS resolution', swatch: 'bg-dns' },
  tcp: { key: 'tcp', label: 'TCP', sub: 'connect', title: 'TCP connect', swatch: 'bg-tcp' },
  tls: { key: 'tls', label: 'TLS', sub: 'handshake', title: 'TLS handshake', swatch: 'bg-tls' },
  http: { key: 'http', label: 'HTTP', sub: 'GET, final hop', title: 'HTTP request', swatch: 'bg-ttfb' },
}

export const LEGEND = [
  { label: 'DNS', swatch: 'bg-dns' },
  { label: 'TCP', swatch: 'bg-tcp' },
  { label: 'TLS', swatch: 'bg-tls' },
  { label: 'First byte', swatch: 'bg-ttfb' },
  { label: 'Body', swatch: 'bg-dl' },
]

export function isHttpsUrl(url) {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export function hostOf(url) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function normDns(d) {
  if (!d) return null
  return {
    hostname: d.hostname,
    ipv4: d.resolvedIpv4 ?? [],
    ipv6: d.resolvedIpv6 ?? [],
    ms: d.durationMs,
    ok: d.success !== false,
  }
}

function normTcp(t) {
  if (!t) return null
  return { host: t.host, port: t.port, ms: t.durationMs, ok: t.success !== false, failureReason: t.failureReason }
}

function normTls(t) {
  if (!t) return null
  return {
    version: t.tlsVersion,
    cipher: t.cipherSuite,
    subject: t.certificateSubject,
    issuer: t.certificateIssuer,
    ms: t.durationMs,
    ok: t.tlsVersion != null,
  }
}

export function normalizeAnalysis(res, submittedUrl) {
  const probes = res.probes ?? {}
  return {
    submittedUrl,
    ok: true,
    https: isHttpsUrl(submittedUrl),
    finalUrl: res.url,
    statusCode: res.statusCode,
    protocol: res.protocol,
    totalMs: res.totalTimeMs,
    ttfbMs: res.ttfbMs,
    downloadMs: res.downloadMs,
    sizeBytes: res.responseSizeBytes ?? null,
    truncated: Boolean(res.bodyTruncated),
    contentType: res.contentType,
    contentLength: res.contentLength,
    redirectCount: res.redirectCount ?? 0,
    dns: normDns(probes.dns),
    tcp: normTcp(probes.tcp),
    tls: normTls(probes.tls),
    errorCode: null,
    error: null,
  }
}

export function normalizeCompareResult(r) {
  return {
    submittedUrl: r.url,
    ok: r.success,
    https: isHttpsUrl(r.url),
    finalUrl: null,
    statusCode: r.statusCode,
    protocol: r.protocol,
    totalMs: r.totalTimeMs,
    ttfbMs: r.ttfbMs ?? null,
    downloadMs: r.downloadMs ?? null,
    dns: normDns(r.dns),
    tcp: normTcp(r.tcp),
    tls: normTls(r.tls),
    errorCode: r.errorCode ?? null,
    error: r.error,
  }
}

// Largest real duration a chart over these traces needs to fit.
export function maxDuration(traces) {
  const values = traces.flatMap((t) => [t.dns?.ms, t.tcp?.ms, t.tls?.ms, t.totalMs])
  return Math.max(1, ...values.filter((v) => typeof v === 'number'))
}

const NICE_STEPS = [1, 2, 2.5, 4, 5]

// Rounds a max up to a clean axis end with at most 5 intervals,
// e.g. 159 -> 0,40,80,120,160 and 202 -> 0,50,...,250.
export function niceScale(rawMax) {
  const rough = Math.max(rawMax, 1) / 5
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  let step = 10 * magnitude
  for (const s of NICE_STEPS) {
    if (s * magnitude >= rough) {
      step = s * magnitude
      break
    }
  }
  const max = Math.ceil(rawMax / step) * step || step
  const ticks = []
  for (let v = 0; v <= max + step / 1000; v += step) ticks.push(Math.round(v * 100) / 100)
  return { max, ticks }
}

// Width (%) for a duration on a 0..max scale. Tiny non-zero values get a
// sliver so they stay visible; the label always shows the real number.
export function pct(ms, max) {
  if (!ms || ms <= 0 || !max) return 0
  return Math.min(100, Math.max((ms / max) * 100, 0.6))
}

export function formatBytes(bytes) {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function observedStamp(date) {
  const time = date.toLocaleTimeString('en-GB', { hour12: false })
  const zone =
    new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value ?? ''
  return `${time} ${zone}`.trim()
}

const REASONS = {
  200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content',
  301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified',
  307: 'Temporary Redirect', 308: 'Permanent Redirect',
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found',
  405: 'Method Not Allowed', 410: 'Gone', 418: "I'm a teapot", 429: 'Too Many Requests',
  500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout',
}

export function reasonPhrase(code) {
  return REASONS[code] ?? ''
}

export function statusTone(code) {
  if (code >= 200 && code < 400) return 'ok'
  if (code >= 400 && code < 500) return 'warn'
  return 'bad'
}

export function friendlyTcpFailure(reason) {
  switch (reason) {
    case 'CONNECTION_REFUSED': return 'refused'
    case 'TIMEOUT': return 'timed out'
    case 'UNREACHABLE': return 'unreachable'
    default: return 'failed'
  }
}
