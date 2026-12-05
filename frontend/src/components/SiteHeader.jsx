// Same mark as the favicon, so the tab icon and the header always match.
function Logo() {
  return <img src="/favicon.svg" alt="" aria-hidden="true" width="28" height="28" className="h-7 w-7" />
}

const TABS = [
  { mode: 'analyze', label: 'Analyze' },
  { mode: 'compare', label: 'Compare' },
]

function SiteHeader({ mode, onModeChange }) {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
        <div className="flex items-center gap-2.5 text-ink">
          <Logo />
          <span className="font-mono text-[17px] font-semibold tracking-tight">netrace</span>
        </div>

        <nav className="flex h-full items-stretch" aria-label="Mode">
          {TABS.map((tab) => {
            const active = mode === tab.mode
            return (
              <button
                key={tab.mode}
                type="button"
                onClick={() => onModeChange(tab.mode)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-4 text-[15px] transition-colors sm:px-5 ${
                  active ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label}
                {active && <span className="absolute inset-x-0 -bottom-px h-[3px] bg-accent" />}
              </button>
            )
          })}
        </nav>

        <p className="hidden justify-self-end font-mono text-xs text-muted md:block">
          observations, not benchmarks
        </p>
      </div>
    </header>
  )
}

export default SiteHeader
