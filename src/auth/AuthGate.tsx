import type { ReactNode } from 'react'
import { useAuth } from './AuthProvider'

export function AuthGate({ children }: { children: ReactNode }) {
  const { access, detail, user, signingIn, signIn, signOutNow } = useAuth()

  if (access === 'loading') {
    return (
      <div className="centered">
        <div className="spinner" aria-label="Loading" />
      </div>
    )
  }

  if (access === 'signed-out') {
    return (
      <div className="centered splash">
        <h1 className="wordmark">Ladelog</h1>
        <p className="tagline">Ladungen erfassen, Verbrauch und Kosten im Blick.</p>
        {/* Disabled while a popup is open: an impatient second tap is exactly
            what produced auth/cancelled-popup-request. */}
        <button className="btn btn-primary" onClick={signIn} disabled={signingIn}>
          {signingIn ? 'Warte auf Google…' : 'Mit Google anmelden'}
        </button>
      </div>
    )
  }

  if (access === 'not-allowed' || access === 'blocked') {
    return (
      <div className="centered splash">
        <h1 className="wordmark">Ladelog</h1>
        <p className="tagline">
          {access === 'blocked'
            ? 'Bei der Anmeldung ist etwas schiefgelaufen.'
            : `${user?.email} steht noch nicht auf der Einladungsliste.`}
        </p>
        {detail && <pre className="diag">{detail}</pre>}
        <div className="row">
          {access === 'blocked' && (
            <button className="btn btn-primary" onClick={signIn} disabled={signingIn}>
              Erneut versuchen
            </button>
          )}
          <button className="btn" onClick={signOutNow}>
            Abmelden
          </button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
