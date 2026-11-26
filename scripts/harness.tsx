import { createRoot } from 'react-dom/client'
import '../src/index.css'
import { EntryForm } from '../src/screens/EntryForm'
import { History } from '../src/screens/History'
import { Config } from '../src/screens/Config'
import { DEFAULT_PREFS, type Entry, type Prefs } from '../src/lib/types'

const prefs: Prefs = {
  ...DEFAULT_PREFS,
  locs: [
    { id: 'home', name: 'Zuhause', price: 0.32 },
    { id: 'work', name: 'Arbeit', price: null },
    { id: 'public', name: 'Öffentlich', price: 0.59 },
  ],
}
const entries: Entry[] = [
  { id: '0', ts: '2026-10-27T18:00', loc: 'home', locName: 'Zuhause', mS: 1170, mE: 1200.4, sS: 25, sE: 80, km: 18010, price: 0.32 },
  { id: '1', ts: '2026-11-01T19:10', loc: 'home', locName: 'Zuhause', mS: 1200.4, mE: 1231.2, sS: 22, sE: 80, km: 18250, price: 0.32 },
  { id: '2', ts: '2026-11-06T08:30', loc: 'work', locName: 'Arbeit', mS: 310, mE: 332.5, sS: 35, sE: 78, km: 18490, price: null },
  { id: '3', ts: '2026-11-12T20:05', loc: 'home', locName: 'Zuhause', mS: 1231.2, mE: 1265.9, sS: 18, sE: 85, km: 18790, price: 0.32 },
  { id: '4', ts: '2026-11-20T14:45', loc: 'public', locName: 'Öffentlich', mS: 0, mE: 28.3, sS: 30, sE: 82, km: 19010, price: 0.59 },
]

const view = new URLSearchParams(location.search).get('view') ?? 'log'
const noop = () => {}
const tabs = ['Erfassen', 'Verlauf', 'Konfiguration']
const on = view === 'history' ? 1 : view === 'config' ? 2 : 0

createRoot(document.getElementById('root')!).render(
  <div className="app">
    <header className="top">
      <h1 className="wordmark small">Ladelog</h1>
      <button className="link">Abmelden</button>
    </header>
    <nav className="tabs">
      {tabs.map((t, i) => (
        <button key={t} className={`tab ${i === on ? 'on' : ''}`}>
          {t}
        </button>
      ))}
    </nav>
    <main>
      {view === 'log' && <EntryForm prefs={prefs} entries={entries} onSave={noop} />}
      {view === 'history' && <History uid="harness" prefs={prefs} entries={entries} />}
      {view === 'config' && <Config uid="harness" prefs={prefs} onSaved={noop} />}
    </main>
  </div>,
)
