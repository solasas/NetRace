import { useState } from 'react'
import ErrorPanel from '../components/ErrorPanel'
import UrlField, { FieldError } from '../components/UrlField'
import IdlePreview from '../components/analyze/IdlePreview'
import PhaseSheets from '../components/analyze/PhaseSheets'
import Readout from '../components/analyze/Readout'
import TimingTrace from '../components/analyze/TimingTrace'
import TracingState from '../components/analyze/TracingState'
import { Arrow, PageNote, PrimaryButton, SectionHeader } from '../components/primitives'
import { normalizeAnalysis, observedStamp } from '../lib/trace'
import { AnalysisError, analyzeUrl } from '../services/analyzeService'
import { friendlyHeadline } from '../utils/errorMessages'
import { urlValidationMessage } from '../utils/urlValidation'

const STATUS = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
}

const EXAMPLE_URL = 'https://example.com'
const VALIDATION_ID = 'analyze-url-error'

function AnalyzerPage() {
  const [url, setUrl] = useState('')
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState(STATUS.IDLE)
  const [submittedUrl, setSubmittedUrl] = useState(null)
  const [trace, setTrace] = useState(null)
  const [observedAt, setObservedAt] = useState(null)
  const [error, setError] = useState(null)

  const isLoading = status === STATUS.LOADING
  const trimmedUrl = url.trim()
  const validationMessage = touched ? urlValidationMessage(trimmedUrl) : null

  async function handleSubmit(e) {
    e.preventDefault()
    if (isLoading) return
    setTouched(true)
    if (urlValidationMessage(trimmedUrl)) return

    setStatus(STATUS.LOADING)
    setSubmittedUrl(trimmedUrl)
    setError(null)

    try {
      const data = await analyzeUrl(trimmedUrl)
      setTrace(normalizeAnalysis(data, trimmedUrl))
      setObservedAt(new Date())
      setStatus(STATUS.SUCCESS)
    } catch (err) {
      const errorCode = err instanceof AnalysisError ? err.errorCode : null
      setError({
        headline: friendlyHeadline(errorCode, err.message),
        message: err.message,
        errorCode,
        status: err instanceof AnalysisError ? err.status : null,
      })
      setStatus(STATUS.ERROR)
    }
  }

  function handleClear() {
    setUrl('')
    setTouched(false)
  }

  function handleUseExample() {
    setUrl(EXAMPLE_URL)
    setTouched(false)
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-14 sm:px-6">
      <header className="flex flex-col gap-4">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.035em]">
          What happens between you and a URL.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          Netrace resolves, connects, handshakes and requests — then shows you each phase as it was
          observed once, from our server.
        </p>
      </header>

      <div className="-mt-2 flex flex-col gap-3">
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit} noValidate>
          <UrlField
            prefix="GET"
            placeholder="https://…"
            aria-label="URL to trace"
            aria-describedby={validationMessage ? VALIDATION_ID : undefined}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => setTouched(true)}
            onClear={handleClear}
            disabled={isLoading}
            invalid={Boolean(validationMessage)}
          />
          <PrimaryButton type="submit" disabled={isLoading} className="h-14 px-8 text-base">
            {isLoading ? 'Tracing…' : (
              <>
                Run trace <Arrow />
              </>
            )}
          </PrimaryButton>
        </form>

        {validationMessage ? (
          <FieldError id={VALIDATION_ID}>{validationMessage}</FieldError>
        ) : status === STATUS.IDLE ? (
          <p className="text-[15px] text-muted">
            Nothing to try?{' '}
            <button
              type="button"
              onClick={handleUseExample}
              className="font-mono text-ink underline underline-offset-4 hover:text-accent"
            >
              Trace {EXAMPLE_URL}
            </button>
          </p>
        ) : (
          <p className="font-mono text-[13px] text-muted">
            DNS → address check → TCP → TLS → HTTP, up to 5 redirects
          </p>
        )}
      </div>

      {status === STATUS.IDLE && (
        <div className="border-t border-dashed border-faint/60 pt-8">
          <IdlePreview />
        </div>
      )}

      {status === STATUS.LOADING && <TracingState url={submittedUrl} />}

      {status === STATUS.ERROR && error && (
        <ErrorPanel
          headline={error.headline}
          message={error.message}
          errorCode={error.errorCode}
          status={error.status}
        />
      )}

      {status === STATUS.SUCCESS && trace && (
        <>
          <section className="flex flex-col gap-5">
            <SectionHeader
              index="01"
              title="Readout"
              meta={`observed ${observedStamp(observedAt)} · submitted ${submittedUrl}`}
            />
            <Readout trace={trace} />
          </section>

          <section className="flex flex-col gap-5">
            <SectionHeader index="02" title="Timing trace" meta={<span className="font-sans text-sm">Select a lane for its details</span>} />
            <TimingTrace key={submittedUrl + observedAt.getTime()} trace={trace} />
          </section>

          <section className="flex flex-col gap-5">
            <SectionHeader index="03" title="Phase sheets" />
            <PhaseSheets trace={trace} />
          </section>

          <PageNote>
            One observation from one location at one moment. Run it again and the numbers will move —
            treat them as a reading, not a ranking.
          </PageNote>
        </>
      )}
    </main>
  )
}

export default AnalyzerPage
