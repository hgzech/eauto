import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { DEFAULT_PREFS, type Entry, type Prefs } from './types'

/**
 * All data lives under users/{uid}/ in the `eauto` database:
 *   settings/prefs   -> Prefs (locations, selected location)
 *   entries/{id}     -> Entry
 * The rules allow exactly this subtree to its owner, if on the allowlist.
 *
 * Writes are fire-and-forget: with the offline cache they apply locally at
 * once and resolve only on server ack, so awaiting them would freeze the UI
 * offline. Failures are logged.
 */

const prefsRef = (uid: string) => doc(db, 'users', uid, 'settings', 'prefs')
const entriesRef = (uid: string) => collection(db, 'users', uid, 'entries')

const logErr = (what: string) => (err: unknown) => console.error(`[eauto] ${what} failed`, err)

export interface Data {
  prefs: Prefs
  entries: Entry[]
  loaded: boolean
}

export function useData(uid: string): Data {
  const [prefs, setPrefs] = useState<Prefs | null>(null)
  const [entries, setEntries] = useState<Entry[] | null>(null)

  useEffect(() => {
    const un1 = onSnapshot(
      prefsRef(uid),
      (s) => setPrefs(s.exists() ? (s.data() as Prefs) : DEFAULT_PREFS),
      logErr('prefs listen'),
    )
    const un2 = onSnapshot(
      entriesRef(uid),
      (s) => setEntries(s.docs.map((d) => ({ ...(d.data() as Omit<Entry, 'id'>), id: d.id }))),
      logErr('entries listen'),
    )
    return () => {
      un1()
      un2()
    }
  }, [uid])

  return {
    prefs: prefs ?? DEFAULT_PREFS,
    entries: entries ?? [],
    loaded: prefs !== null && entries !== null,
  }
}

export function savePrefs(uid: string, p: Prefs): void {
  setDoc(prefsRef(uid), p).catch(logErr('save prefs'))
}

export function saveEntry(uid: string, e: Entry): void {
  const { id, ...rest } = e
  setDoc(doc(entriesRef(uid), id), rest).catch(logErr('save entry'))
}

export function deleteEntry(uid: string, id: string): void {
  deleteDoc(doc(entriesRef(uid), id)).catch(logErr('delete entry'))
}
