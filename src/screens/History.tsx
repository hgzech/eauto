import { useState } from 'react'
import { derive, summarize } from '../lib/calc'
import { exportCsv, exportXlsx, monthLabel, monthOf, monthsIn } from '../lib/export'
import { eur, fmt, fmtTs } from '../lib/format'
import { deleteEntry, saveEntry } from '../lib/store'
import type { Entry, Prefs } from '../lib/types'
import { EntryForm } from './EntryForm'

interface Props {
  uid: string
  prefs: Prefs
  entries: Entry[]
}

export function History({ uid, prefs, entries }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const [exportErr, setExportErr] = useState<string | null>(null)
  const rows = derive(entries)
  const sum = summarize(rows)
  const months = monthsIn(rows)
  // 'all' or 'YYYY-MM'. Defaults to the newest month with entries.
  const [month, setMonth] = useState<string>(() => months[0] ?? 'all')
  const sel = month !== 'all' && months.includes(month) ? month : null
  const selCount = sel ? rows.filter((r) => monthOf(r) === sel).length : rows.length

  const edited = editing ? entries.find((e) => e.id === editing) : undefined
  if (edited) {
    return (
      <EntryForm
        key={edited.id}
        prefs={prefs}
        entries={entries}
        initial={edited}
        onSave={(e) => {
          saveEntry(uid, e)
          setEditing(null)
        }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  if (rows.length === 0) {
    return <p className="empty">Noch keine Ladungen. Die erste Ladung unter „Erfassen“ eintragen.</p>
  }

  const remove = (e: Entry) => {
    if (window.confirm(`Ladung vom ${fmtTs(e.ts)} löschen?`)) deleteEntry(uid, e.id)
  }

  return (
    <>
      <section className="card stats">
        <div>
          <span className="k">Verbrauch im Schnitt</span>
          <span className="val">
            <b>{fmt(sum.avgCons, 1)}</b>
            <span className="unit">kWh/100 km</span>
          </span>
        </div>
        <div>
          <span className="k">Kosten pro 100 km</span>
          <span className="val">
            <b>{fmt(sum.costPer100, 2)}</b>
            <span className="unit">€</span>
          </span>
        </div>
        <div>
          <span className="k">Geladen insgesamt</span>
          <span className="val">
            <b>{fmt(sum.totalKWh, 0)}</b>
            <span className="unit">kWh</span>
          </span>
        </div>
        <div>
          <span className="k">Kosten insgesamt</span>
          <span className="val">
            <b>{fmt(sum.totalCost, 2)}</b>
            <span className="unit">€</span>
          </span>
        </div>
      </section>

      <section className="card exports">
        <label className="field">
          <span className="label">Tabelle herunterladen für</span>
          <select value={sel ?? 'all'} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
            <option value="all">Alle Ladungen</option>
          </select>
        </label>
        <span className="hint">
          {selCount} {selCount === 1 ? 'Ladung' : 'Ladungen'}
          {sel ? ` im ${monthLabel(sel)}` : ' insgesamt'}, mit Summenzeile
        </span>
        <div className="row">
          <button
            className="btn grow"
            onClick={() =>
              exportXlsx(rows, sel).catch((err) => {
                console.error('[eauto] xlsx export failed', err)
                setExportErr('Excel-Export fehlgeschlagen. Bitte CSV versuchen.')
              })
            }
          >
            Excel exportieren
          </button>
          <button className="btn" onClick={() => exportCsv(rows, sel)}>
            CSV
          </button>
        </div>
      </section>
      {exportErr && <p className="error">{exportErr}</p>}

      <ul className="list">
        {[...rows].reverse().map((r) => (
          <li key={r.id} className="card entry">
            <div className="entry-head">
              <span className="when">{fmtTs(r.ts)}</span>
              <span className="where">{r.locName}</span>
            </div>
            <dl className="facts">
              <div>
                <dt>Geladen</dt>
                <dd>{fmt(r.kWh, 1)} kWh</dd>
              </div>
              <div>
                <dt>Kosten</dt>
                <dd>{eur(r.cost)}</dd>
              </div>
              <div>
                <dt>Akku</dt>
                <dd>{fmt(r.sS, 0)} % → {fmt(r.sE, 0)} %</dd>
              </div>
              <div>
                <dt>Gefahren</dt>
                <dd>{r.dKm != null ? `${fmt(r.dKm, 0)} km` : '–'}</dd>
              </div>
              <div>
                <dt>Verbrauch</dt>
                <dd>{r.consSoc != null ? `${fmt(r.consSoc, 1)} kWh/100 km` : '–'}</dd>
              </div>
              <div>
                <dt>Kilometerstand</dt>
                <dd>{fmt(r.km, 0)} km</dd>
              </div>
            </dl>
            <div className="entry-actions">
              <button className="btn" onClick={() => setEditing(r.id)}>
                Bearbeiten
              </button>
              <button className="btn btn-danger" onClick={() => remove(r)}>
                Löschen
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
