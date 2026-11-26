import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { firebaseConfig } from './env'

/**
 * This app lives inside the `remimbers` Firebase project, next to Remimbers
 * and Cards. It shares the project (and so the Google sign-in), but keeps its
 * data in its OWN database, `eauto`, with its own rules and allowlist.
 *
 * The SDK assumes the '(default)' database unless told otherwise. If reads
 * come back empty, check that this id matches the `database` key in
 * firebase.json.
 */
export const DATABASE_ID = 'eauto'

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

// Offline cache: charging spots often have bad reception. A write is durable
// locally at once and syncs later, so the UI never awaits writes.
export const db = initializeFirestore(
  app,
  { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
  DATABASE_ID,
)
