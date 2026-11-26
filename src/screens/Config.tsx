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
  email: string
  onSignOut: () => void
}

export function Config({ uid, prefs, onSaved, email, onSignOut }: Props) {
  const [rows, setRows] = useState<Draft[]>(() =>
    prefs.locs.map((l) => ({ id: l.id, name: l.name, price: toInput(l.price) })),
  )
  const [error, setError] = useState<string | null>(null)

  const update = (i: number, patch: Partial<Draft>) => {
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
    setError(null)
  }

  const remove = (i: number) => {
    const name = rows[i].name.trim() || 'diesen Ort'
    if (window.confirm(`„${name}“ entfernen? Alte Ladungen bleiben erhalten.`))
      setRows(rows.filter((_, j) => j !== i))
  }

  const save = () => {
    const locs: Loc[] = []
    for (const r of rows) {
      const name = r.name.trim()
      if (!name) return setError('Jeder Ort braucht einen Namen.')
      const price = parseNum(r.price)
      if (price != null && (Number.isNaN(price) || price < 0))
        return setError(`Der Preis bei „${name}“ ist keine gültige Zahl.`)
      locs.push({ id: r.id, name, price })
    }
    if (locs.length === 0) return setError('Mindestens ein Ort ist nötig.')
    const loc = locs.some((l) => l.id === prefs.loc) ? prefs.loc : locs[0].id
    savePrefs(uid, { locs, loc })
    onSaved()
  }

  return (
    <>
      <section className="card form">
        <h2>Ladeorte und Preise</h2>
        <p className="hint">
          Der Preis wird bei neuen Ladungen vorgeschlagen. Eine Änderung hier verändert alte
          Ladungen nicht.
        </p>
        {rows.map((r, i) => (
          <div className="loc" key={r.id}>
            <div className="loc-row">
              <label className="field">
                <span className="label">Name</span>
                <input
                  value={r.name}
                  placeholder="z. B. Zuhause"
                  onChange={(e) => update(i, { name: e.target.value })}
                />
              </label>
              <label className="field">
                <span className="label">
                  Preis <span className="unit">€/kWh</span>
                </span>
                <input
                  inputMode="decimal"
                  value={r.price}
                  placeholder="z. B. 0,32"
                  onChange={(e) => update(i, { price: e.target.value })}
                />
              </label>
            </div>
            {rows.length > 1 && (
              <button className="link danger" onClick={() => remove(i)}>
                Diesen Ort entfernen
              </button>
            )}
          </div>
        ))}
        <button
          className="btn"
          onClick={() => setRows([...rows, { id: `loc${Date.now()}`, name: '', price: '' }])}
        >
          + Weiteren Ort hinzufügen
        </button>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary" onClick={save}>
          Speichern
        </button>
      </section>

      <section className="card form" style={{ marginTop: '1rem' }}>
        <h2>Anmeldung</h2>
        <p className="hint">Angemeldet als {email}</p>
        <button className="btn btn-danger" onClick={onSignOut}>
          Abmelden
        </button>
      </section>
    </>
  )
}
