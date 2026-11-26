import { useState } from 'react'
import { lastKm, lastMeter } from '../lib/calc'
import { eur, fmt, fmtTsLong, nowLocal, parseNum, toInput } from '../lib/format'
import type { Entry, Prefs } from '../lib/types'

interface Props {
  prefs: Prefs
  entries: Entry[]
  /** present when editing an existing entry */
  initial?: Entry
  onSave: (e: Entry, newLoc: string) => void
  onCancel?: () => void
}

type Field = 'mS' | 'mE' | 'sS' | 'sE' | 'km' | 'price'

export function EntryForm({ prefs, entries, initial, onSave, onCancel }: Props) {
  const startLoc =
    initial?.loc ?? (prefs.locs.some((l) => l.id === prefs.loc) ? prefs.loc : prefs.locs[0]?.id)
  const priceOf = (id: string) => prefs.locs.find((l) => l.id === id)?.price ?? null

  const [loc, setLoc] = useState<string>(startLoc ?? '')
  const [ts, setTs] = useState(initial?.ts ?? nowLocal())
  const [v, setV] = useState<Record<Field, string>>(() =>
    initial
      ? {
          mS: toInput(initial.mS),
          mE: toInput(initial.mE),
          sS: toInput(initial.sS),
          sE: toInput(initial.sE),
          km: toInput(initial.km),
          price: toInput(initial.price),
        }
      : {
          mS: toInput(lastMeter(entries, startLoc ?? '')),
          mE: '',
          sS: '',
          sE: '',
          km: '',
          price: toInput(priceOf(startLoc ?? '')),
        },
  )
  const [error, setError] = useState<string | null>(null)

  const set = (f: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV({ ...v, [f]: e.target.value })
    setError(null)
  }

  const pickLoc = (id: string) => {
    setLoc(id)
    setError(null)
    // Carry-over is a new-entry convenience; an edit keeps what was recorded.
    if (!initial) {
      setV({ ...v, mS: toInput(lastMeter(entries, id)), price: toInput(priceOf(id)) })
    }
  }

  const n = Object.fromEntries(
    (Object.keys(v) as Field[]).map((k) => [k, parseNum(v[k])]),
  ) as Record<Field, number | null>
  const ok = (x: number | null): x is number => x != null && !Number.isNaN(x)
  const kWh = ok(n.mS) && ok(n.mE) ? n.mE - n.mS : null
  const cost = kWh != null && ok(n.price) ? kWh * n.price : null
  const prevKm = lastKm(initial ? entries.filter((e) => e.id !== initial.id) : entries)

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const req: [Field, string][] = [
      ['mS', 'Zähler Start'],
      ['mE', 'Zähler Ende'],
      ['sS', 'Akku Start'],
      ['sE', 'Akku Ende'],
      ['km', 'Kilometerstand'],
    ]
    for (const [f, label] of req) {
      if (!ok(n[f])) return setError(`${label} fehlt oder ist keine Zahl.`)
    }
    if (n.price != null && (Number.isNaN(n.price) || n.price < 0))
      return setError('Preis ist keine gültige Zahl.')
    const { mS, mE, sS, sE, km } = n as Record<Field, number>
    if (mE < mS) return setError('Zähler Ende darf nicht unter Zähler Start liegen.')
    if (sS < 0 || sE > 100) return setError('Akku muss zwischen 0 und 100 % liegen.')
    if (sE <= sS) return setError('Akku Ende muss höher sein als Akku Start.')
    if (!ts) return setError('Datum fehlt.')
    const l = prefs.locs.find((x) => x.id === loc)
    if (!l) return setError('Bitte einen Standort wählen.')
    onSave(
      {
        id: initial?.id ?? String(Date.now()),
        ts,
        loc,
        locName: l.name,
        mS,
        mE,
        sS,
        sE,
        km,
        price: n.price,
      },
      loc,
    )
  }

  const num = (f: Field, label: string, unit: string, hint?: string, wide = false) => (
    <label className={`field${wide ? ' wide' : ''}`}>
      <span className="label">
        {label} <span className="unit">{unit}</span>
      </span>
      <input inputMode="decimal" autoComplete="off" value={v[f]} onChange={set(f)} />
      {hint && <span className="hint">{hint}</span>}
    </label>
  )

  return (
    <form className="card form" onSubmit={submit}>
      <div>
        <p className="section-label">Wo wurde geladen?</p>
        <div className="chips" role="radiogroup" aria-label="Standort">
        {prefs.locs.map((l) => (
          <button
            type="button"
            key={l.id}
            role="radio"
            aria-checked={loc === l.id}
            className={`chip ${loc === l.id ? 'on' : ''}`}
            onClick={() => pickLoc(l.id)}
          >
            {l.name}
          </button>
        ))}
        </div>
      </div>

      <label className="field">
        <span className="label">Datum und Uhrzeit</span>
        {/*
          The phone's own date field formats in the phone's language and on iOS
          ignores its CSS width. So we show German text ourselves and lay the
          real (invisible) input over it: a tap still opens the native picker.
        */}
        <span className="dt">
          <span className="dt-text">
            {fmtTsLong(ts)
              .split(', ')
              .map((part, i, all) => (
                <span key={i}>{i < all.length - 1 ? `${part},` : part}</span>
              ))}
          </span>
          <span className="dt-edit" aria-hidden="true">
            ändern
          </span>
          <input
            className="dt-native"
            type="datetime-local"
            lang="de-DE"
            value={ts}
            aria-label="Datum und Uhrzeit"
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.()
              } catch {
                // older browsers open the picker on tap anyway
              }
            }}
            onChange={(e) => {
              // iOS offers "Löschen" in its picker; an empty date makes no sense here.
              if (e.target.value) setTs(e.target.value)
            }}
          />
        </span>
      </label>

      <div className="grid2">
        {num('mS', 'Zähler Start', 'kWh')}
        {num('mE', 'Zähler Ende', 'kWh')}
        {num('sS', 'Akku Start', '%')}
        {num('sE', 'Akku Ende', '%')}
        {num('km', 'Kilometerstand', 'km', prevKm != null ? `Letzter Stand: ${fmt(prevKm, 0)} km` : undefined, true)}
        {num('price', 'Preis', '€/kWh', undefined, true)}
      </div>

      <div className="preview">
        <div>
          <span>Geladen</span>
          <b>{kWh != null ? `${fmt(kWh, 1)} kWh` : '–'}</b>
        </div>
        <div>
          <span>Kosten</span>
          <b>{eur(cost)}</b>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="row">
        <button className="btn btn-primary grow" type="submit">
          {initial ? 'Änderung speichern' : 'Ladung speichern'}
        </button>
        {onCancel && (
          <button className="btn" type="button" onClick={onCancel}>
            Abbrechen
          </button>
        )}
      </div>
    </form>
  )
}
