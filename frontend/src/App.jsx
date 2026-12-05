import { useEffect, useState } from 'react'
import SiteHeader from './components/SiteHeader'
import AnalyzerPage from './pages/AnalyzerPage'
import ComparePage from './pages/ComparePage'

function modeFromHash() {
  return window.location.hash === '#compare' ? 'compare' : 'analyze'
}

function App() {
  const [mode, setMode] = useState(modeFromHash)

  useEffect(() => {
    const onHashChange = () => setMode(modeFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function handleModeChange(next) {
    window.location.hash = next === 'compare' ? 'compare' : ''
    setMode(next)
  }

  return (
    <div className="min-h-screen">
      <SiteHeader mode={mode} onModeChange={handleModeChange} />
      {mode === 'compare' ? <ComparePage /> : <AnalyzerPage />}
    </div>
  )
}

export default App
