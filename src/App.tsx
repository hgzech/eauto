import { AuthProvider, useAuth } from './auth/AuthProvider'
import { AuthGate } from './auth/AuthGate'

function Home() {
  const { user, signOutNow } = useAuth()
  return (
    <div className="centered splash">
      <h1 className="wordmark">eauto</h1>
      <p className="tagline">Signed in as {user?.email}. Nothing here yet.</p>
      <button className="btn" onClick={signOutNow}>
        Sign out
      </button>
    </div>
  )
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
