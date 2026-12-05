import { errorHint } from '../utils/errorMessages'

// Full-width failure card: red header with the friendly headline and the
// backend's code/status, then the backend's own message and a short hint.
function ErrorPanel({ headline, message, errorCode, status }) {
  const codeLabel = errorCode ? `${errorCode}${status ? ` · ${status}` : ''}` : 'no response body'
  const hint = errorHint(errorCode)

  return (
    <section className="border-[1.5px] border-bad-strong bg-card" role="alert">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-bad-strong px-6 py-4 text-white">
        <h3 className="text-xl font-semibold tracking-tight">{headline}</h3>
        <span className="font-mono text-[13px] tracking-wide">{codeLabel}</span>
      </div>
      <div className="flex flex-col gap-4 px-6 py-5">
        {message && message !== headline && (
          <p className="break-words font-mono text-[15px] leading-relaxed text-ink">{message}</p>
        )}
        {hint && <p className="text-[15px] text-muted">{hint}</p>}
      </div>
    </section>
  )
}

export default ErrorPanel
