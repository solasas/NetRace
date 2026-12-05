# Netrace

Netrace (originally planned under the working name "Network Black Box") is a developer tool that analyzes the **real, observed** network performance of a public HTTP or HTTPS URL — DNS resolution, TCP connect, TLS handshake, the HTTP request/response itself, time to first byte (TTFB), download time, total duration, status code, resolved IP, and negotiated HTTP version. Every number comes from a real request the backend makes to the target; nothing is estimated, simulated, or synthesized.

## 1. What Netrace Is

You give Netrace a URL. The backend makes a real HTTP(S) request to it using standard Java networking APIs (not an estimate, not a client-side approximation — browsers can't observe raw DNS/TCP/TLS timing at all), and separately runs a few dedicated, one-off diagnostic probes (a fresh DNS resolution, a fresh TCP connect, and for HTTPS a fresh TLS handshake) purely to report what those phases look like in isolation. The frontend renders all of it: a readout of the headline numbers, a timing trace (probe lanes plus the request's first-byte → body timeline, with a detail panel per lane), and a sheet per phase. A comparison mode runs 2–5 URLs side by side on the same server.

The one thing Netrace is opinionated about: it will not report a number as more precise, or more related to another number, than it actually is. See [Measurement Limitations](#11-measurement-limitations) below — this matters enough that it shapes the response shape itself, not just the docs.

## 2. Stage 1 Scope

Stage 1's target: a user submits a single or multiple public URLs, the backend makes real HTTP(S) requests to them, and the frontend displays the observed measurements in interactive dashboards with waterfall-style timelines and multi-URL comparison views. As of this document, that target is **implemented**:

| Feature | Status | Details |
|---|---|---|
| **Single-URL Analysis** | ✅ Complete | |
| DNS resolution | ✅ | Independent diagnostic probe |
| TCP connection establishment | ✅ | Independent diagnostic probe |
| TLS handshake (HTTPS) | ✅ | Independent diagnostic probe with cert details |
| HTTP request/response | ✅ | Real request with TTFB + download breakdown |
| Time to First Byte (TTFB) | ✅ | Headers available timing |
| Response download time | ✅ | Body receive timing |
| Total observed request duration | ✅ | ttfbMs + downloadMs |
| HTTP status code | ✅ | From response |
| Resolved IP address | ✅ | From DNS probe |
| HTTP protocol/version | ✅ | HTTP/1.1, HTTP/2 (see [limitations](#11-measurement-limitations) on HTTP/3) |
| Response size tracking | ✅ | Actual bytes read + Content-Length header |
| Redirect chain tracking | ✅ | Count + final URL capture |
| Timing trace | ✅ | Probe lanes + request lane on one axis, selectable lanes with a detail panel |
| Phase sheets | ✅ | DNS / TCP / TLS / HTTP metadata cards |
| **Multi-URL Comparison** | ✅ Complete | Compare 2–5 URLs concurrently |
| Results table | ✅ | Status, DNS / TCP / TLS, request `total (first byte + body)`, per-URL error code |
| Side by side view | ✅ | Each URL's lanes on a shared axis, failures kept in place |
| By phase view | ✅ | One group per phase, one lane per URL |
| Request split view | ✅ | First byte vs. body as a share of each request (probes excluded) |
| URL visibility toggle | ✅ | Show/hide URLs without re-request |
| Partial-failure reporting | ✅ | A URL that fails keeps the phases it completed and its error |
| Keyboard accessibility | ✅ | Lanes and view switches are buttons/tabs with ARIA state |

Stage 1 explicitly excludes persistence, authentication, and historical tracking — those are later stages, not gaps in this one. See [Current Roadmap](#13-current-roadmap) for future enhancements.

## 3. Architecture

```mermaid
flowchart LR
    User(["User"]) -->|enters URLs| Frontend["Frontend\nReact + Vite"]
    Frontend -->|"POST /api/analyze { url }\nPOST /api/compare { urls }"| Backend["Backend\nSpring Boot"]
    Backend -->|"real HTTP(S) request\n+ dedicated DNS/TCP/TLS probes"| Target["Target URL\n(user-supplied)"]
    Target -->|"real response"| Backend
    Backend -->|"JSON measurements"| Frontend
    Frontend -->|renders readout + timing trace + phase sheets| User
```

- **Frontend** (`frontend/`) — a React/Vite single-page app. Collects URLs, calls the backend's `/api/analyze` and `/api/compare` endpoints, and renders the returned measurements. It never talks to the target URL directly.
- **Backend** (`backend/`) — a Spring Boot application. It is the only component that performs the actual network request to the user-supplied URL. It also performs the SSRF validation described in [Security Considerations](#12-security-considerations) before connecting to anything.
- **Target URL** — any public HTTP/HTTPS endpoint the user asks about. Untrusted input, treated as a security-sensitive operation.

Full depth on each of these lives in dedicated docs, not duplicated here:
- [docs/architecture.md](docs/architecture.md) — why measurement happens server-side, component responsibilities.
- [docs/measurement.md](docs/measurement.md) — the complete timing methodology, including exactly why fields can't be freely summed.
- [docs/security.md](docs/security.md) — the full SSRF threat model, what's protected, and disclosed limitations.
- [docs/frontend-handoff.md](docs/frontend-handoff.md) — frontend structure, API field reference, components and design tokens.

## 4. Technology Stack

- **Backend:** Java 21, Spring Boot, Maven (via the `./mvnw` wrapper — no local Maven install needed), Spring WebMVC
- **Frontend:** React 19, JavaScript (no TypeScript), Vite, Tailwind CSS v4, Geist + IBM Plex Mono (Google Fonts)

## 5. Installation

Prerequisites:
- **JDK 21** or newer
- **Node.js** (a recent LTS version) and npm

Clone the repository, then set up each half independently — there is no single top-level install step:

```bash
git clone git@github.com:solasas/Netrace.git
cd Netrace
```

Backend dependencies are fetched automatically by the Maven wrapper the first time you run it (see below); frontend dependencies need an explicit `npm install` (see [Running the Frontend](#7-running-the-frontend)).

## 6. Running the Backend

```bash
cd backend
./mvnw spring-boot:run
```

Starts on `http://localhost:8080`. The application endpoints are `POST /api/analyze` (one URL) and `POST /api/compare` (2–5 URLs).

To run the backend test suite (unit and integration tests, including the SSRF-specific suites):

```bash
cd backend
./mvnw test
```

### Configuration

Configurable via `backend/src/main/resources/application.properties`, environment variables, or `--` command-line arguments (standard Spring Boot property sources):

| Property | Default | Controls |
|---|---|---|
| `netrace.analyzer.connect-timeout` | `5s` | Max time to establish a TCP connection to the target URL. Exceeding it surfaces as a `TIMEOUT` error. |
| `netrace.analyzer.request-timeout` | `10s` | Max time for the full request/response exchange once connected, including downloading the response body. Exceeding it also surfaces as a `TIMEOUT` error. Applies per redirect hop, not as one shared budget across a redirect chain. |
| `netrace.analyzer.max-response-size` | `10MB` | Max response body size read before the download is abandoned and `bodyTruncated: true` is reported, rather than buffering an unbounded body. |
| `netrace.analyzer.max-redirects` | `5` | Max number of redirects followed for one analysis. Each hop is individually validated against the SSRF guard before it's followed. Exceeding it surfaces as an `INVALID_RESPONSE` error. |
| `netrace.analyzer.allow-private-targets` | `false` | When `true`, disables the SSRF guard entirely, allowing analysis of loopback/private/link-local targets. Off by default; only appropriate for a controlled internal/testing deployment — see [Security Considerations](#12-security-considerations). |

Durations accept Spring Boot's shorthand (e.g. `5s`, `500ms`, `2m`); `max-response-size` accepts data-size shorthand (e.g. `10MB`, `512KB`). Example override:

```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments=--netrace.analyzer.request-timeout=3s
```

## 7. Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

Starts the Vite dev server on `http://localhost:5173`. The dev server proxies `/api/*` requests to `http://localhost:8080`, so run the backend alongside it (see above) for traces to work — the frontend never needs its own copy of the backend's base URL.

## 8. Example Request

```bash
curl -X POST http://localhost:8080/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

The request body is `{ "url": "<http or https URL>" }` — that's the entire request contract. A missing or blank `url` fails validation before any network activity happens. Only the scheme's standard port (80 for http, 443 for https) is accepted, so `http://host:3000` is an `INVALID_URL` unless `allow-private-targets` is on.

To compare several URLs at once:

```bash
curl -X POST http://localhost:8080/api/compare \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://example.com", "https://example.org", "https://bad.invalid"]}'
```

`urls` must hold 2–5 entries. Each URL is analyzed concurrently and independently: one URL failing never fails the request.

## 9. Example Response

A real response captured from a local run against `https://example.com`:

```json
{
  "url": "https://example.com",
  "statusCode": 200,
  "protocol": "HTTP/2",
  "contentLength": null,
  "contentType": "text/html; charset=utf-8",
  "ttfbMs": 183,
  "downloadMs": 2,
  "bodyTruncated": false,
  "totalTimeMs": 185,
  "responseSizeBytes": 577,
  "redirectCount": 0,
  "probes": {
    "dns": {
      "hostname": "example.com",
      "resolvedIpv4": ["172.66.147.243", "104.20.23.154"],
      "resolvedIpv6": ["2606:4700:10:0:0:0:ac42:93f3", "2606:4700:10:0:0:0:6814:179a"],
      "durationMs": 48,
      "success": true
    },
    "tcp": {
      "host": "172.66.147.243",
      "port": 443,
      "durationMs": 41,
      "success": true,
      "failureReason": null
    },
    "tls": {
      "tlsVersion": "TLSv1.3",
      "cipherSuite": "TLS_AES_256_GCM_SHA384",
      "certificateSubject": "CN=example.com",
      "certificateIssuer": "CN=Cloudflare TLS Issuing ECC CA 3,O=SSL Corporation,C=US",
      "durationMs": 219
    }
  }
}
```

`contentLength` is `null` here because this particular response used chunked transfer encoding rather than declaring a `Content-Length` header — that's reported honestly as "unknown," never coerced to `0`. For a plain-HTTP URL, `probes.tls` is `null`. See [docs/measurement.md](docs/measurement.md) for what every field means and, critically, which ones can and cannot be added together.

Errors share one consistent shape (`{timestamp, status, error, message}`), regardless of which layer caught the problem. For example, requesting `http://localhost/`:

```json
{
  "timestamp": "2026-09-25T21:31:35.824553Z",
  "status": 400,
  "error": "BLOCKED_TARGET",
  "message": "Refusing to analyze localhost: resolves to a private or reserved address (127.0.0.1)"
}
```

In a `/api/compare` response, each entry in `results` carries its own outcome instead: `success`, `statusCode`, `protocol`, `totalTimeMs`, `ttfbMs`, `downloadMs`, top-level `dns`/`tcp`/`tls`, and on failure `error` (the message) plus `errorCode` (the same codes listed below). A URL whose DNS succeeded but whose request then failed keeps its probe results.

`error` is one of `VALIDATION_FAILED`, `INVALID_URL`, `BLOCKED_TARGET`, `DNS_FAILURE`, `CONNECTION_FAILURE`, `TIMEOUT`, `INVALID_RESPONSE`, or `ANALYSIS_FAILED` (an unexpected server-side error — `message` for that one is always a fixed generic string; the real exception is only logged server-side, never returned to the client).

## 10. Features in Action

### Analyze (one URL)
- **Idle** — a `GET`-prefixed URL field, "Run trace", a one-click `https://example.com` example, and dashed placeholder lanes showing what you'll get.
- **Invalid input** — checked in the browser on blur/submit before anything is sent; the field keeps what you typed.
- **Tracing** — the backend answers once with every phase, so the UI shows one honest in-progress sweep rather than fake per-phase progress.
- **Errors** — a red panel with a plain-language headline, the backend's code and HTTP status (e.g. `BLOCKED_TARGET · 400`), its exact message, and a one-line explanation.
- **Result**
  - **01 Readout** — status + reason phrase, request time split into first byte + body, protocol, final URL and resolved IP.
  - **02 Timing trace** — DNS / TCP / TLS probe lanes (each from zero) and the HTTP request lane (first byte → body, boundary marked) on one rounded axis. Select a lane to see its details in the side panel.
  - **03 Phase sheets** — DNS addresses, TCP host/port/result, TLS version/cipher/certificate, HTTP status/first byte/body size/content type/truncation.

### Compare (2–5 URLs)
- **Targets card** — numbered list, duplicates rejected, "Compare N URLs".
- **01 Results** — one row per URL: status and protocol, DNS / TCP / TLS, request `total (first byte + body)`. A failed URL keeps its row with its error code and message.
- **02 Timing** — three views over the same data, with per-URL show/hide:
  - **Side by side** — each URL's lanes on a shared axis; failures show what completed and why the rest didn't.
  - **By phase** — DNS, TCP, TLS and Request grouped, one lane per URL.
  - **Request split** — each request as 100%: waiting for the first byte vs. receiving the body.

Screenshots are not captured yet.

## 11. Measurement Limitations

The full methodology is in [docs/measurement.md](docs/measurement.md); the two points that matter most if you only read one paragraph:

- **`dns`, `tcp`, `tls`, `ttfbMs`, and `downloadMs` cannot be freely summed.** `dns`/`tcp`/`tls` are independent, one-off probes over their own dedicated connections — never the connection the real HTTP request uses. The real request performs its own separate internal DNS+TCP+TLS setup, bundled invisibly inside `ttfbMs`, because the JDK's `HttpClient` exposes no way to observe those sub-steps separately. Adding the probe durations to `ttfbMs` double-counts network setup that happens twice, not once. The **only** guaranteed identity is `totalTimeMs == ttfbMs + downloadMs`.
- **HTTP/3 is not, and cannot currently be, reported.** `java.net.http.HttpClient` (the JDK API this project deliberately uses for real, unapproximated measurements) has exactly two `Version` values, `HTTP_1_1` and `HTTP_2`. This is locked in by a test that will fail to compile if a future JDK ever adds a third value, specifically so that gets a deliberate decision rather than a silent misreport.

The [timing trace](docs/measurement.md#waterfall-visualization-assumptions) built from these numbers makes the same distinction visually: DNS/TCP/TLS are drawn as independent lanes that each start at zero on a shared scale, never chained onto the request lane, because chaining them would visually assert a single timeline the measurement methodology doesn't support. Compare's Request split view likewise leaves the probes out of its percentages.

## 12. Security Considerations

Netrace's entire purpose is making a real, server-side request to a user-supplied URL — a textbook Server-Side Request Forgery (SSRF) surface. The full threat model, what's protected, and (just as importantly) what's explicitly **not** fully closed is in [docs/security.md](docs/security.md). Summary:

**Protected:** every resolved IP address (not hostname text, which is trivially bypassed) is checked against loopback, private IPv4 (RFC 1918), link-local (including cloud metadata endpoints like `169.254.169.254`), IPv6 unique-local/site-local, wildcard, carrier-grade NAT, broadcast, multicast, and IPv4-mapped-IPv6 ranges — before the dedicated DNS/TCP/TLS probes connect (in both `/api/analyze` and `/api/compare`), before the real HTTP request connects, and before following **every** redirect hop individually (redirects previously bypassed all validation entirely; this was the most significant gap found and fixed during the security review). A redirect to a non-`http(s)` scheme is rejected outright.

**Not fully closed — disclosed, not silently assumed:**
- **DNS rebinding.** The pre-flight validation check and the actual connection are two separate DNS resolutions a few milliseconds apart; a narrow window exists where an attacker's DNS server could answer them differently. Fully closing this would need IP-pinning that the standard `HttpClient` API doesn't support without a much larger, JVM-wide custom resolver.
- **No shared timeout budget across a redirect chain** — each hop gets its own full `request-timeout`.
- The OS/JVM DNS resolver itself is trusted; there's no DNSSEC validation.
- `netrace.analyzer.allow-private-targets` is an all-or-nothing bypass, not scoped to a specific host.

## 13. Current Roadmap

**Stage 1 (Complete):**
- ✅ Single-URL analysis with readout, timing trace and phase sheets
- ✅ Multi-URL comparison (2–5 URLs) with side by side, by phase and request split views
- ✅ SSRF guard on every probe and request, in both endpoints
- ✅ Keyboard accessibility and responsive layout
- ✅ Frontend handoff documentation

**Near-term (Stage 1 polish, not yet done):**
- Screenshots in section 10 above.
- A frontend automated test suite — none exists yet; frontend changes are verified by manual browser testing. `frontend/src/lib/trace.js` (normalizers, axis scaling) is the natural place to start.
- Narrowing the DNS-rebinding window described above, and covering more of IANA's special-purpose address registry in the SSRF guard, if a concrete need shows up.

**Beyond Stage 1 (explicitly out of scope for now):**
- Persistence / history of past analyses.
- Authentication.
- Historical trend tracking.
- Resource waterfall (full-page asset timing).
- Core Web Vitals integration.

See [docs/waterfall.md](docs/waterfall.md) for how to read the timing visualizations. See [docs/measurement-phases.md](docs/measurement-phases.md) for how Stage 1's measurements were built up incrementally.

## Project Structure

```
backend/    Spring Boot application (network analysis engine + REST API)
frontend/   React + Vite + Tailwind UI (pages, components, lib/trace.js data layer)
docs/       Architecture, measurement methodology, security, and frontend handoff docs
```

## Engineering Principles

- Measurements reflect real, observed network behavior — never faked or presented as more precise than they are.
- Arbitrary URL fetching is treated as a security-sensitive operation (SSRF-aware).
- Standard library APIs are preferred over extra dependencies.
- No over-engineering: only what Stage 1 needs.
