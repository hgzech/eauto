import { useState } from 'react'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { AuthGate } from './auth/AuthGate'
import { saveEntry, savePrefs, useData } from './lib/store'
import { EntryForm } from './screens/EntryForm'
import { History } from './screens/History'
import { Config } from './screens/Config'

type Tab = 'log' | 'history' | 'config'
const TABS: [Tab, string][] = [
  ['log', 'Erfassen'],
  ['history', 'Verlauf'],
  ['config', 'Orte & Preise'],
]

function Ladelog({ uid, email }: { uid: string; email: string }) {
  const { signOutNow } = useAuth()
  const { prefs, entries, loaded } = useData(uid)
  const [tab, setTab] = useState<Tab>('log')
  // Bumped after each save so the form remounts empty, with fresh carry-over.
  const [formKey, setFormKey] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)

  if (!loaded) {
    return (
      <div className="centered">
        <div className="spinner" aria-label="Lädt" />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="top">
        <h1 className="wordmark small">Ladelog</h1>
      </header>

      <nav className="tabs">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            className={`tab ${tab === t ? 'on' : ''}`}
            onClick={() => {
              setTab(t)
              setFlash(null)
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {flash && <p className="flash">{flash}</p>}
        {tab === 'log' && (
          <EntryForm
            key={formKey}
            prefs={prefs}
            entries={entries}
            onSave={(e, loc) => {
              saveEntry(uid, e)
              if (loc !== prefs.loc) savePrefs(uid, { ...prefs, loc })
              setFormKey(formKey + 1)
              setFlash(`Gespeichert: ${e.locName}, ${(e.mE - e.mS).toFixed(1).replace('.', ',')} kWh`)
            }}
          />
        )}
        {tab === 'history' && <History uid={uid} prefs={prefs} entries={entries} />}
        {tab === 'config' && (
          <Config
            key={JSON.stringify(prefs)}
            uid={uid}
            prefs={prefs}
            email={email}
            onSignOut={() => {
              if (window.confirm('Wirklich abmelden?')) signOutNow()
            }}
            onSaved={() => {
              setFlash('Orte und Preise gespeichert.')
              setTab('log')
            }}
          />
        )}
      </main>
    </div>
  )
}

function Home() {
  const { user } = useAuth()
  return user ? <Ladelog key={user.uid} uid={user.uid} email={user.email ?? ''} /> : null
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <Home />
      </AuthGate>
    </AuthProvider>
  )
}
