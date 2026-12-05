import { useState } from 'react'
import ErrorPanel from '../components/ErrorPanel'
import { Lane, LaneStack } from '../components/Lanes'
import ResultsTable from '../components/compare/ResultsTable'
import TargetsCard from '../components/compare/TargetsCard'
import TimingCompare from '../components/compare/TimingCompare'
import { indexLabel } from '../components/compare/shared'
import { PageNote, SectionHeader } from '../components/primitives'
import { hostOf, normalizeCompareResult, observedStamp } from '../lib/trace'
import { AnalysisError } from '../services/analyzeService'
import { compareUrls } from '../services/compareService'
import { friendlyHeadline } from '../utils/errorMessages'
import { urlValidationMessage } from '../utils/urlValidation'

const STATUS = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
}

const MIN_URLS = 2
const MAX_URLS = 5

function addValidationMessage(trimmed, urls) {
  const base = urlValidationMessage(trimmed)
  if (base) return base === 'Enter a URL to analyze.' ? 'Enter a URL to add.' : base
  if (urls.includes(trimmed)) return 'That URL is already in the list.'
  return null
}

function ComparingState({ urls }) {
  return (
    <section className="flex flex-col gap-5" aria-live="polite" aria-busy="true">
      <SectionHeader index="01" title="Results" meta={`tracing ${urls.length} URLs side by side`} />
      <div className="relative border border-line bg-card px-6 py-5">
        <LaneStack ticks={[0, 1, 2, 3, 4]} max={4} labelWidth="14rem" gutter="1rem">
          {urls.map((u, i) => (
            <Lane
              key={u}
              className="h-9"
              label={
                <span className="normal-case">
                  <span className="mr-2 text-muted">{indexLabel(i)}</span>
                  {hostOf(u)}
                </span>
              }
            />
          ))}
        </LaneStack>
        <div className="pointer-events-none absolute inset-y-5 left-[calc(14rem+1.5rem)] right-10" aria-hidden="true">
          <span className="animate-sweep absolute inset-y-0 w-0.5 bg-accent shadow-[0_0_0_5px_rgb(229_104_58/0.14)]" />
        </div>
      </div>
      <PageNote>
        Every URL runs at once on the same server; the results arrive together. A slow host can hold
        the whole comparison for up to about 15 seconds.
      </PageNote>
    </section>
  )
}

function ComparePage() {
  const [urls, setUrls] = useState([])
  const [urlInput, setUrlInput] = useState('')
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState(STATUS.IDLE)
  const [traces, setTraces] = useState(null)
  const [observedAt, setObservedAt] = useState(null)
  const [error, setError] = useState(null)

  const isLoading = status === STATUS.LOADING
  const trimmedInput = urlInput.trim()
  const atMaxUrls = urls.length >= MAX_URLS
  const validationMessage =
    touched && !atMaxUrls && trimmedInput.length > 0 ? addValidationMessage(trimmedInput, urls) : null

  function handleAddUrl(e) {
    e.preventDefault()
    if (atMaxUrls || isLoading) return
    setTouched(true)
    if (addValidationMessage(trimmedInput, urls)) return
    setUrls((current) => [...current, trimmedInput])
    setUrlInput('')
    setTouched(false)
  }

  function handleRemoveUrl(urlToRemove) {
    setUrls((current) => current.filter((u) => u !== urlToRemove))
  }

  async function handleCompare() {
    if (urls.length < MIN_URLS || isLoading) return

    setStatus(STATUS.LOADING)
    setError(null)
    setTouched(false)

    try {
      const results = await compareUrls(urls)
      setTraces(results.map(normalizeCompareResult))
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

  const failed = traces?.filter((t) => !t.ok).length ?? 0
  const answered = (traces?.length ?? 0) - failed

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14">
        <header className="flex flex-col gap-5">
          <h1 className="text-[clamp(2.25rem,4.5vw,3rem)] font-bold leading-[1.02] tracking-[-0.035em]">
            Trace up to five URLs at once.
          </h1>
          <p className="text-[17px] leading-relaxed text-muted">
            They run side by side on the same server. A URL that fails keeps its row and its error —
            the rest still report.
          </p>
        </header>

        <TargetsCard
          urls={urls}
          maxUrls={MAX_URLS}
          minUrls={MIN_URLS}
          input={urlInput}
          onInputChange={(e) => setUrlInput(e.target.value)}
          onInputBlur={() => setTouched(true)}
          onInputClear={() => {
            setUrlInput('')
            setTouched(false)
          }}
          validationMessage={validationMessage}
          onAdd={handleAddUrl}
          onRemove={handleRemoveUrl}
          onCompare={handleCompare}
          isLoading={isLoading}
        />
      </div>

      {isLoading && <ComparingState urls={urls} />}

      {status === STATUS.ERROR && error && (
        <ErrorPanel
          headline={error.headline}
          message={error.message}
          errorCode={error.errorCode}
          status={error.status}
        />
      )}

      {status === STATUS.SUCCESS && traces && (
        <>
          <section className="flex flex-col gap-5">
            <SectionHeader
              index="01"
              title="Results"
              meta={`observed ${observedStamp(observedAt)} · ${answered} answered · ${failed} failed`}
            />
            <ResultsTable traces={traces} />
          </section>

          <TimingCompare key={observedAt.getTime()} traces={traces} />

          <PageNote>
            Single observation per URL, taken at the same moment from the same place. Differences this
            small can flip on the next run.
          </PageNote>
        </>
      )}
    </main>
  )
}

export default ComparePage
