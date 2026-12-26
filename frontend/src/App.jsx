import { useEffect, useState } from 'react'
import { api, DATASET_URL } from './lib'
import { BTN, ErrorBox, WRAP } from './components/ui'
import Home from './pages/Home'
import Planner from './pages/Planner'
import Network from './pages/Network'
import Models from './pages/Models'
import Evidence from './pages/Evidence'
import About from './pages/About'

const PAGES = { home: Home, planner: Planner, network: Network, models: Models, evidence: Evidence, about: About }
const NAV = [
  ['home', 'Home'],
  ['about', 'About'],
  ['network', 'Network'],
  ['models', 'Models'],
  ['evidence', 'Evidence'],
]
const DEFAULT_DATE = '2025-09-25'
export const DEPLOYED_MODELS = ['Random Forest', 'XGBoost']

function currentPage() {
  const p = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0]
  return PAGES[p] ? p : 'home'
}

export default function App() {
  const [page, setPage] = useState(currentPage)
  const [menuOpen, setMenuOpen] = useState(false)
  const [meta, setMeta] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')
  // form state lives here so it survives switching pages
  const [planner, setPlanner] = useState(null)
  const [network, setNetwork] = useState(null)

  useEffect(() => {
    const onHash = () => {
      setPage(currentPage())
      setMenuOpen(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title =
      (page === 'home' ? '' : page[0].toUpperCase() + page.slice(1) + ' | ') +
      'MobilityIQ: Transit demand prediction and decision support'
  }, [page])

  useEffect(() => {
    api('meta')
      .then((m) => {
        setMeta(m)
        setPlanner({
          station: m.stations.includes('Indiranagar') ? 'Indiranagar' : m.stations[0],
          date: DEFAULT_DATE,
          hour: 18,
          model: m.final,
        })
        setNetwork({ date: DEFAULT_DATE, hour: 9, model: m.final })
      })
      .catch((e) => setError(e.message || 'Could not reach the API.'))
    api('analysis')
      .then(setAnalysis)
      .catch(() => {})
  }, [])

  const Current = PAGES[page]

  return (
    <div className="flex min-h-screen flex-col">
      <nav className="sticky top-0 z-20 bg-ink text-white">
        <div className={`${WRAP} flex h-15.5 items-center gap-5.5`}>
          <a href="#/" className="flex items-center gap-2.5 font-display text-lg font-extrabold whitespace-nowrap no-underline">
            <span className="size-6.5 rounded-full border-[5px] border-leaf bg-plum shadow-[0_0_0_3px_var(--color-ink),0_0_0_5px_#fff3]" />
            MobilityIQ
          </a>
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="ml-auto cursor-pointer rounded-lg border-[1.5px] border-white/35 px-2.75 py-1.5 text-lg wide:hidden"
          >
            &#9776;
          </button>
          <div
            className={`${menuOpen ? 'flex' : 'hidden'} absolute inset-x-0 top-15.5 flex-col gap-1 bg-ink px-6 pt-2.5 pb-4.5 wide:static wide:ml-auto wide:flex wide:flex-row wide:p-0`}
          >
            {NAV.map(([id, label]) => (
              <a
                key={id}
                href={id === 'home' ? '#/' : `#/${id}`}
                className={`rounded-lg px-3.25 py-2 font-medium no-underline hover:bg-white/8 hover:text-white ${
                  page === id ? 'bg-white/12 text-white shadow-[inset_0_-3px_var(--color-leaf)]' : 'text-[#cfc9e8]'
                }`}
              >
                {label}
              </a>
            ))}
            <a href="#/planner" className={`${BTN} bg-leaf wide:ml-2`}>
              Open planner
            </a>
          </div>
        </div>
        <div className="metro-line h-1" />
      </nav>

      <main className="flex-1">
        {error ? (
          <ErrorBox className="m-5">{error}</ErrorBox>
        ) : !meta ? (
          <p className="p-10 text-center text-mut">Loading…</p>
        ) : (
          <Current
            meta={meta}
            analysis={analysis}
            planner={planner}
            setPlanner={setPlanner}
            network={network}
            setNetwork={setNetwork}
          />
        )}
      </main>

      <footer className="mt-12.5 bg-ink text-sm text-[#bdb6dc]">
        <div className="metro-line h-1" />
        <div className={`${WRAP} pt-10.5 pb-5.5`}>
          <div className="grid gap-7.5 wide:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
            <div>
              <FootHead>MobilityIQ</FootHead>
              <p className="max-w-[34ch]">
                Transit demand prediction and decision support. This research prototype turns past ridership into
                forecasts and service recommendations.
              </p>
            </div>
            <div>
              <FootHead>Explore</FootHead>
              <FootLink href="#/planner">Planner</FootLink>
              <FootLink href="#/network">Network view</FootLink>
              <FootLink href="#/models">Model results</FootLink>
              <FootLink href="#/evidence">Evidence</FootLink>
            </div>
            <div>
              <FootHead>Learn</FootHead>
              <FootLink href="#/about">How it works</FootLink>
              <FootLink href="#/about">Limitations</FootLink>
              <FootLink href={DATASET_URL} target="_blank" rel="noopener">
                Dataset on GitHub
              </FootLink>
            </div>
            <div>
              <FootHead>Research project</FootHead>
              <p>
                MCA Semester III
                <br />
                SIES College of Management Studies
                <br />
                Department of Computer Application
              </p>
            </div>
          </div>
          <div className="mt-7 border-t border-white/15 pt-4 text-[12.5px]">
            Data: BMRCL via RTI, compiled by Vonter, ODbL-1.0. Forecasts are estimates and not operational instructions.
          </div>
        </div>
      </footer>
    </div>
  )
}

function FootHead({ children }) {
  return <h4 className="mb-2.5 text-[15px] font-bold text-white">{children}</h4>
}

function FootLink({ children, ...rest }) {
  return (
    <a className="block py-0.75 no-underline hover:text-white" {...rest}>
      {children}
    </a>
  )
}
