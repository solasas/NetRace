import { hostOf } from '../../lib/trace'
import { Lane, LaneStack } from '../Lanes'

const TICKS = [0, 1, 2, 3, 4]

// The backend answers once with every phase, so instead of fake per-phase
// progress this shows empty lanes with a single sweep.
function TracingState({ url }) {
  return (
    <section className="flex flex-col gap-5" aria-live="polite" aria-busy="true">
      <h2 className="text-2xl font-semibold tracking-tight">Tracing {hostOf(url)}</h2>
      <div className="relative">
        <LaneStack ticks={TICKS} max={4} labelWidth="6.5rem" gutter="1rem">
          {['DNS', 'TCP', 'TLS', 'Request'].map((label) => (
            <Lane key={label} label={label} className="h-9" />
          ))}
        </LaneStack>
        <div className="pointer-events-none absolute inset-y-0 left-[6.5rem] right-4" aria-hidden="true">
          <span className="animate-sweep absolute inset-y-0 w-0.5 bg-accent shadow-[0_0_0_5px_rgb(229_104_58/0.14)]" />
        </div>
      </div>
      <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
        The server runs every phase, then answers once — so phases appear together, not one by one.
        A slow host can take up to about 15 seconds.
      </p>
    </section>
  )
}

export default TracingState
