# Netrace Frontend Handoff

Everything a frontend developer needs to work on the Netrace UI: stack, endpoints, data shapes, modules, components, state, constants, and known issues.

---

## 1. Stack and setup

| Item | Value |
|---|---|
| Framework | React 19 (`react`, `react-dom` ^19.2.8), function components + hooks, `StrictMode` |
| Build tool | Vite ^8.3.0 (`@vitejs/plugin-react`) |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`. `src/index.css` is only `@import "tailwindcss";` |
| Linter | oxlint (`.oxlintrc.json`) |
| Router | None. Pages switch on a `mode` state in `App.jsx` |
| State library | None. Local `useState` only |
| HTTP | Native `fetch` |
| Language | JavaScript (JSX) with JSDoc typedefs, no TypeScript |

### Scripts (`frontend/package.json`)

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite` | Dev server on http://localhost:5173 |
| `build` | `vite build` | Production build to `dist/` |
| `preview` | `vite preview` | Serve the built bundle |
| `lint` | `oxlint` | Lint |

There is no `test` script. See section 10.

### Dev proxy (`vite.config.js`)

```js
server: { proxy: { '/api': 'http://localhost:8080' } }
```

All API calls use relative `/api/...` paths. In dev, Vite forwards them to the Spring Boot backend on port 8080. The backend has **no CORS config**, so a production deploy must serve the frontend and `/api` from the same origin, or use a reverse proxy.

### Running locally

```bash
cd backend && ./mvnw spring-boot:run
```

```bash
cd frontend && npm install && npm run dev
```

---

## 2. File map

```
frontend/
├─ index.html                       Loads Geist + IBM Plex Mono (Google Fonts), mounts #root
├─ vite.config.js                   React + Tailwind plugins, /api proxy
└─ src/
   ├─ main.jsx
   ├─ App.jsx                       SiteHeader + Analyze | Compare (synced to #compare hash)
   ├─ index.css                     Tailwind import, @theme tokens, grid-paper bg, sweep + hatch styles
   ├─ lib/trace.js                  Normalizers, scale math, formatters, phase constants
   ├─ pages/
   │  ├─ AnalyzerPage.jsx           Single-URL trace
   │  └─ ComparePage.jsx            2–5 URL comparison
   ├─ components/
   │  ├─ SiteHeader.jsx             Logo, mode tabs, tagline
   │  ├─ primitives.jsx             SectionHeader, Card, Eyebrow, Swatch, buttons, icons, KvList, StatusSquare
   │  ├─ UrlField.jsx               GET-prefixed URL input + FieldError
   │  ├─ ErrorPanel.jsx             Red failure card (headline, code · status, message, hint)
   │  ├─ Lanes.jsx                  LaneStack, Lane, Bar, RequestBar, Axis (shared chart geometry)
   │  ├─ analyze/
   │  │  ├─ IdlePreview.jsx         Dashed placeholder lanes
   │  │  ├─ TracingState.jsx        Loading lanes with sweep line
   │  │  ├─ Readout.jsx             01 — status / request time / protocol / final URL + IP
   │  │  ├─ TimingTrace.jsx         02 — probe lanes, request lane, axis, dark detail panel
   │  │  ├─ PhaseSheets.jsx         03 — DNS / TCP / TLS / HTTP sheets
   │  │  └─ phaseRows.js            Key/value rows shared by panel + sheets
   │  └─ compare/
   │     ├─ TargetsCard.jsx         URL list, add field, Compare button
   │     ├─ ResultsTable.jsx        01 — results table
   │     ├─ TimingCompare.jsx       02 — Side by side / By phase / Request split
   │     └─ shared.js               indexLabel()
   ├─ services/
   │  ├─ analyzeService.js          postJson(), analyzeUrl(), AnalysisError
   │  └─ compareService.js          compareUrls()
   └─ utils/
      ├─ errorMessages.js           friendlyHeadline(), errorHint(), statusForCode()
      └─ urlValidation.js           isValidHttpUrl(), urlValidationMessage()
```

---

## 3. Features

### Analyze, `AnalyzerPage`
- **Idle:** headline, `GET`-prefixed URL field, "Run trace →", a "Nothing to try? Trace https://example.com" link, and dashed placeholder lanes.
- **Invalid input:** checked in the browser after blur or submit. Red field border and "Enter a valid http or https URL." The text stays as typed.
- **Loading:** input greyed out, button reads "Tracing…", and four empty lanes with one orange sweep line. The backend answers once, so there's no per-phase progress.
- **Error:** `ErrorPanel` with the friendly headline, `CODE · status` (or "no response body" when the server didn't answer), the backend's message, and a one-line hint.
- **Success:**
  - **01 Readout:** status + reason phrase, request time (`ttfb to first byte + body`), protocol, final URL, resolved IP, redirect count.
  - **02 Timing trace:** probe lanes (DNS/TCP/TLS, each from 0) and the request lane (TTFB → body, with a `↓ ttfb` boundary marker) on one nice-rounded axis. Clicking a lane fills the dark detail panel (HTTP is selected by default).
  - **03 Phase sheets:** key/value cards for DNS, TCP, TLS and HTTP.

### Compare, `ComparePage`
- **Targets card:** numbered list with × remove buttons, "N of 5", URL field, "+ Add", and "Compare N URLs →" (enabled at 2+). Duplicate URLs are rejected.
- **Loading:** a lane per URL with the sweep line.
- **01 Results table:** status + protocol, DNS / TCP / TLS ms, request `total (ttfb+body)`. A failed row shows `✕ CODE` plus a headline and the backend message across the timing columns.
- **02 Timing:** a Show checkbox per URL, a legend, and three views:
  - **Side by side:** a block per URL with DNS, TCP, TLS and Request lanes on a shared axis. Failures show hatched "No timings…" or "No response…" lanes. Partial probe results still draw.
  - **By phase:** one group per phase, one lane per URL.
  - **Request split:** each request drawn as 100%, first byte vs. body. Probes are excluded.
- Summary meta: `observed HH:MM:SS TZ · N answered · M failed`.

---

## 4. API endpoints

Base path `/api`, JSON in and out, no auth.

### 4.1 `POST /api/analyze`

**Request** (`AnalyzeRequest`)
```json
{ "url": "https://example.com" }
```
| Field | Type | Rules |
|---|---|---|
| `url` | string | `@NotBlank` → "url is required". Must be a valid http/https URL (`UrlValidator`) |

**Pipeline:** validate → DNS → SSRF check on every resolved IP → TCP (first IPv4, else IPv6) → TLS (HTTPS only) → HTTP request (follows up to 5 redirects manually, SSRF-checked at every hop). A DNS, TCP or TLS failure stops the pipeline and returns an error response.

**200 response** (`AnalyzeResponse`)
```json
{
  "url": "https://example.com/",
  "statusCode": 200,
  "protocol": "HTTP/2",
  "contentLength": 1256,
  "contentType": "text/html; charset=UTF-8",
  "ttfbMs": 121,
  "downloadMs": 38,
  "bodyTruncated": false,
  "totalTimeMs": 159,
  "responseSizeBytes": 1256,
  "redirectCount": 0,
  "probes": {
    "dns": { "hostname": "example.com", "resolvedIpv4": ["93.184.216.34"], "resolvedIpv6": [], "durationMs": 18, "success": true },
    "tcp": { "host": "93.184.216.34", "port": 443, "durationMs": 27, "success": true, "failureReason": null },
    "tls": { "tlsVersion": "TLSv1.3", "cipherSuite": "TLS_AES_256_GCM_SHA384", "certificateSubject": "CN=...", "certificateIssuer": "CN=...", "durationMs": 43 }
  }
}
```

| Field | Type | Notes |
|---|---|---|
| `url` | string | **Final** URL after redirects |
| `statusCode` | int | Final response status |
| `protocol` | string | `"HTTP/1.1"` or `"HTTP/2"` (never HTTP/3) |
| `contentLength` | number \| null | From the `Content-Length` header |
| `contentType` | string \| null | From the `Content-Type` header |
| `ttfbMs` | number | Request start → headers parsed |
| `downloadMs` | number | Body download time |
| `bodyTruncated` | boolean | Body exceeded 10 MB and was cut off |
| `totalTimeMs` | number | Always equals `ttfbMs + downloadMs` |
| `responseSizeBytes` | number | Body bytes actually read (capped at 10 MB) |
| `redirectCount` | number | Redirects followed to reach `url` |
| `probes.dns` | DnsResult | Always present on 200 |
| `probes.tcp` | TcpResult | Always present on 200 (`success: true`) |
| `probes.tls` | TlsResult \| null | `null` for `http://` URLs |

> Probe durations are **independent** measurements, each on its own connection. Don't sum them with each other or with `totalTimeMs`.

### 4.2 `POST /api/compare`

**Request** (`CompareRequest`)
```json
{ "urls": ["https://example.com", "https://example.org"] }
```
| Rule | Message |
|---|---|
| `@NotEmpty` | "at least 2 urls are required" |
| `@Size(min=2, max=5)` | "between 2 and 5 urls are required" |
| each `@NotBlank` | "urls must not be blank" |

URLs run concurrently on a shared pool of 5 threads. A per-URL failure comes back inside `results`, not as an HTTP error.

**200 response** (`CompareResponse`)
```json
{
  "results": [
    {
      "url": "https://example.com",
      "success": true,
      "statusCode": 200,
      "protocol": "HTTP/2",
      "totalTimeMs": 159,
      "ttfbMs": 121,
      "downloadMs": 38,
      "error": null,
      "errorCode": null,
      "dns": { "hostname": "...", "resolvedIpv4": [], "resolvedIpv6": [], "durationMs": 18, "success": true },
      "tcp": { "host": "...", "port": 443, "durationMs": 27, "success": true, "failureReason": null },
      "tls": { "tlsVersion": "TLSv1.3", "cipherSuite": "...", "certificateSubject": "...", "certificateIssuer": "...", "durationMs": 43 }
    },
    {
      "url": "https://bad.invalid",
      "success": false,
      "statusCode": null, "protocol": null, "totalTimeMs": null, "ttfbMs": null, "downloadMs": null,
      "error": "Could not resolve host: bad.invalid",
      "errorCode": "DNS_FAILURE",
      "dns": null, "tcp": null, "tls": null
    }
  ]
}
```

| Field | Type | Notes |
|---|---|---|
| `url` | string | URL **as submitted** (not the final URL) |
| `success` | boolean | |
| `statusCode`, `protocol`, `totalTimeMs`, `ttfbMs`, `downloadMs` | nullable | `null` when `success` is false |
| `error` | string \| null | `null` when `success` is true |
| `errorCode` | string \| null | Same codes as §4.4 (`INVALID_URL`, `DNS_FAILURE`, `TIMEOUT`, …), `null` on success |
| `dns` | DnsResult \| null | `null` if the URL was invalid or DNS failed |
| `tcp` | TcpResult \| null | Can have `success: false` with a `failureReason` |
| `tls` | TlsResult \| null | `null` for HTTP. A failed handshake has all string fields `null` and only `durationMs` set |

> `CompareResult` has no `contentType`, `contentLength`, `bodyTruncated`, `responseSizeBytes` or `probes`. `dns`/`tcp`/`tls` are top-level here, but nested under `probes` in `/api/analyze`. `src/lib/trace.js` normalizes both shapes, so views never read the raw API objects.

Partial results: if DNS succeeds, the backend always attempts TCP, TLS and HTTP, even when TCP or TLS failed. If HTTP then fails, the result is `success: false` with `dns`/`tcp`/`tls` filled in.

### 4.3 Shared types

```ts
DnsResult  { hostname: string; resolvedIpv4: string[]; resolvedIpv6: string[]; durationMs: number; success: boolean }
TcpResult  { host: string /* IP */; port: number; durationMs: number; success: boolean;
             failureReason: null | 'CONNECTION_REFUSED' | 'TIMEOUT' | 'UNREACHABLE' | 'UNKNOWN' }
TlsResult  { tlsVersion: string|null; cipherSuite: string|null; certificateSubject: string|null;
             certificateIssuer: string|null; durationMs: number }
```
- `resolvedIpv4` and `resolvedIpv6` are never `null`, but can be empty.
- `TlsResult` has no `success` flag. Use `tlsVersion != null` as the success test.

### 4.4 Error responses (both endpoints)

```json
{ "timestamp": "2026-12-05T10:00:00Z", "status": 502, "error": "DNS_FAILURE", "message": "..." }
```

| `error` code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Bean validation failed, or malformed JSON ("Malformed request body") |
| `INVALID_URL` | 400 | Not a valid http/https URL, or a bad port |
| `BLOCKED_TARGET` | 400 | Resolves to a private, loopback or reserved IP (SSRF guard) |
| `DNS_FAILURE` | 502 | Host doesn't resolve |
| `CONNECTION_FAILURE` | 502 | Refused, no route, TLS connect or handshake failure |
| `INVALID_RESPONSE` | 502 | Bad HTTP response |
| `TIMEOUT` | 504 | TCP connect, TLS or request timed out |
| `ANALYSIS_FAILED` | 500 | Unexpected server error (generic message) |

Backend messages the frontend pattern-matches:
- `"Connection refused by <ip>:<port>"`
- `"No route to host <ip>:<port>"`
- `"Connection to <ip>:<port> timed out"`
- `"TLS handshake with <host> (<ip>:<port>) failed"` / `"... timed out"`
- `"Failed to connect to <host> (...) for the TLS handshake"`
- `"Refusing to analyze <host>: resolves to a private or reserved address (<ip>)"`

### 4.5 Backend limits (`application.properties`, `netrace.analyzer.*`)

| Property | Default | Effect on the UI |
|---|---|---|
| `connect-timeout` | 5s | TCP connect cap |
| `request-timeout` | 10s | Whole HTTP exchange cap, so a request can take ~15s+ in the worst case |
| `max-response-size` | 10MB | Larger bodies set `bodyTruncated: true` |
| `max-redirects` | 5 | |
| `allow-private-targets` | false | When false, localhost and private IPs return `BLOCKED_TARGET` |

---

## 5. Services (`src/services`)

| Export | Signature | Behavior |
|---|---|---|
| `AnalysisError` | `new AnalysisError(message, errorCode, status)` | `.errorCode` is the backend `error` field, `.status` the HTTP status. Both are `null` when the server never answered |
| `postJson` | `async (path, payload, fallbackMessage) => body` | A network failure, a non-JSON body, or a non-2xx response throws `AnalysisError` |
| `analyzeUrl` | `async (url) => AnalyzeResponse` | `POST /api/analyze` |
| `compareUrls` | `async (urls) => CompareResult[]` | `POST /api/compare`, returns `body.results` |

---

## 6. Utils

### `urlValidation.js`
- `isValidHttpUrl(value)`: `true` for `http:` or `https:`.
- `urlValidationMessage(trimmed)`: `'Enter a URL to analyze.'`, `'Enter a valid http or https URL.'`, or `null`.

### `errorMessages.js`
- `friendlyHeadline(code, message)`: headline per code. Includes `BLOCKED_TARGET` → "Private or reserved address", plus regex variants for refused / TLS / timeout messages. A `null` code gives "Could not reach the server".
- `errorHint(code)`: one-line explanation shown in `ErrorPanel`.
- `statusForCode(code)`: the HTTP status the backend uses for a code. Compare rows carry only the code.

---

## 7. Data layer (`src/lib/trace.js`)

**Normalized trace** (output of `normalizeAnalysis(res, submittedUrl)` and `normalizeCompareResult(r)`):

```js
{
  submittedUrl, ok, https, finalUrl, statusCode, protocol,
  totalMs, ttfbMs, downloadMs, sizeBytes, truncated, contentType, contentLength, redirectCount,
  dns: { hostname, ipv4[], ipv6[], ms, ok } | null,
  tcp: { host, port, ms, ok, failureReason } | null,
  tls: { version, cipher, subject, issuer, ms, ok } | null,   // null = plain HTTP or never reached
  errorCode, error,
}
```

| Export | Purpose |
|---|---|
| `PHASE`, `LEGEND` | Labels, titles and swatch classes per phase |
| `maxDuration(traces)` | Largest DNS, TCP, TLS or total value across the traces |
| `niceScale(max)` | Rounds the axis end up to at most 5 clean intervals (159 → 0..160 by 40; 202 → 0..250 by 50) |
| `pct(ms, max)` | Bar width %. Non-zero values get at least 0.6% so they stay visible |
| `formatBytes`, `observedStamp`, `hostOf`, `isHttpsUrl`, `reasonPhrase`, `statusTone`, `friendlyTcpFailure` | Formatting helpers |

**Timing rule:** probes are independent, each on its own connection, and always drawn from 0. Only TTFB → body is sequential (`totalMs === ttfbMs + downloadMs`). Never stack probes onto the request.

---

## 8. Design tokens (`src/index.css`, Tailwind v4 `@theme`)

| Token | Value | Use |
|---|---|---|
| `paper` / `card` / `sunk` | `#f2f1ed` / `#faf9f6` / `#ecebe6` | Page bg (with 24px grid), cards, disabled input |
| `line` / `rule` | `#e4e2dc` / `#3b3b3a` | Hairlines / section rules |
| `ink` / `ink-soft` / `muted` / `faint` | `#17181a` / `#5b5f66` / `#64625d` / `#9a9892` | Text, buttons |
| `dns` / `tcp` / `tls` | `#a9b7e6` / `#5877d3` / `#233e8c` | Probe bars |
| `ttfb` / `dl` | `#e5683a` / `#9b3a12` | First byte / body |
| `accent` | `#e5683a` | Active tab underline, sweep |
| `ok` / `warn` / `bad` / `bad-strong` | `#1e7b45` / `#b7791f` / `#b42318` / `#b3261e` | Status |

Fonts: `font-sans` is Geist, `font-mono` is IBM Plex Mono. Section headers are mono, uppercase, `tracking-[0.14em]`. Numbers, URLs and codes are always mono. Copy says "observed" and treats results as a reading, not a benchmark.

---

## 9. Tests

There is no frontend test runner. The old `Waterfall.test.jsx` was removed along with the component it tested, and it never ran anyway because vitest wasn't installed. To add tests, install `vitest @testing-library/react jsdom`, add a `test` script, and start with `lib/trace.js` (normalizers, `niceScale`).

---

## 10. Known issues and gaps

1. `UrlValidator` accepts only the scheme's standard port (80/443), so a URL like `http://localhost:3000` is rejected as `INVALID_URL` before the address check runs. `http://localhost/` reaches the check and returns `BLOCKED_TARGET`. Both `/api/analyze` and `/api/compare` run the address check before any TCP/TLS connection.
2. There's no request cancellation. Switching tabs mid-request discards the result.
3. There's no CORS on the backend, so you need a same-origin deploy or a proxy.
4. Fonts load from Google Fonts. Self-host them for offline or privacy-sensitive deploys.

---

## 11. Related docs
- `docs/architecture.md`, `docs/measurement.md`, `docs/measurement-phases.md`, `docs/waterfall.md`, `docs/security.md`
