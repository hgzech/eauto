import { useState } from 'react'
import { parseNum, toInput } from '../lib/format'
import { savePrefs } from '../lib/store'
import type { Loc, Prefs } from '../lib/types'

interface Draft {
  id: string
  name: string
  price: string
}

interface Props {
  uid: string
  prefs: Prefs
  onSaved: () => void
}

export function Config({ uid, prefs, onSaved }: Props) {
  const [rows, setRows] = useState<Draft[]>(() =>
    prefs.locs.map((l) => ({ id: l.id, name: l.name, price: toInput(l.price) })),
  )
  const [error, setError] = useState<string | null>(null)

  const update = (i: number, patch: Partial<Draft>) => {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
    setError(null)
  }

  const save = () => {
    const locs: Loc[] = []
    for (const r of rows) {
      const name = r.name.trim()
      if (!name) return setError('Jeder Standort braucht einen Namen.')
      const price = parseNum(r.price)
      if (price != null && (Number.isNaN(price) || price < 0))
        return setError(`Preis bei „${name}“ ist keine gültige Zahl.`)
      locs.push({ id: r.id, name, price })
    }
    if (locs.length === 0) return setError('Mindestens ein Standort ist nötig.')
    const loc = locs.some((l) => l.id === prefs.loc) ? prefs.loc : locs[0].id
    savePrefs(uid, { locs, loc })
    onSaved()
  }

  return (
    <section className="card form">
      <h2>Standorte</h2>
      <p className="hint">
        Jeder Standort hat einen eigenen Zählerstand. Der Preis ist der Vorschlag für neue
        Ladungen; eine Änderung verändert alte Einträge nicht.
      </p>
      {rows.map((r, i) => (
        <div className="loc-row" key={r.id}>
          <input
            aria-label="Name"
            value={r.name}
            placeholder="Name"
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <input
            aria-label="Preis €/kWh"
            inputMode="decimal"
            value={r.price}
            placeholder="€/kWh"
            onChange={(e) => update(i, { price: e.target.value })}
          />
          <button
            className="link danger"
            disabled={rows.length <= 1}
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
            aria-label={`${r.name} entfernen`}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="btn"
        onClick={() => setRows([...rows, { id: `loc${Date.now()}`, name: '', price: '' }])}
      >
        + Standort
      </button>
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primary" onClick={save}>
        Speichern
      </button>
    </section>
  )
}
