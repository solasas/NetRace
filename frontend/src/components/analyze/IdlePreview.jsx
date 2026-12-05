import { Lane, LaneStack } from '../Lanes'

const TICKS = [0, 1, 2, 3, 4]

// Dashed placeholder lanes: shows the shape of a result before there is one.
function IdlePreview() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] text-muted">You’ll get one reading of each phase:</p>
      <LaneStack ticks={TICKS} max={4} labelWidth="6.5rem" gutter="1rem">
        <GhostLane label="DNS" width={12} className="border-dns" />
        <GhostLane label="TCP" width={17} className="border-tcp" />
        <GhostLane label="TLS" width={27} className="border-tls" />
        <Lane label="Request" className="h-8">
          <span className="absolute inset-x-0 top-1/2 flex h-2.5 -translate-y-1/2" style={{ width: '82%' }}>
            <span className="h-full border border-dashed border-ttfb" style={{ width: '76%' }} />
            <span className="h-full flex-1 border border-l-0 border-dashed border-dl" />
          </span>
        </Lane>
      </LaneStack>
    </div>
  )
}

function GhostLane({ label, width, className }) {
  return (
    <Lane label={label} className="h-8">
      <span
        className={`absolute top-1/2 h-2.5 -translate-y-1/2 border border-dashed ${className}`}
        style={{ width: `${width}%` }}
      />
    </Lane>
  )
}

export default IdlePreview
