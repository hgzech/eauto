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
    return <p className="empty">Noch keine Ladungen. Die erste unter „Erfassen“ eintragen.</p>
  }

  const remove = (e: Entry) => {
    if (window.confirm(`Ladung vom ${fmtTs(e.ts)} löschen?`)) deleteEntry(uid, e.id)
  }

  return (
    <>
      <section className="card stats">
        <div>
          <span className="k">Ø Verbrauch</span>
          <b>{fmt(sum.avgCons, 1)}</b>
          <span className="unit">kWh/100 km</span>
        </div>
        <div>
          <span className="k">Ø Kosten</span>
          <b>{fmt(sum.costPer100, 2)}</b>
          <span className="unit">€/100 km</span>
        </div>
        <div>
          <span className="k">Geladen</span>
          <b>{fmt(sum.totalKWh, 0)}</b>
          <span className="unit">kWh gesamt</span>
        </div>
        <div>
          <span className="k">Kosten</span>
          <b>{fmt(sum.totalCost, 2)}</b>
          <span className="unit">€ gesamt</span>
        </div>
      </section>

      <section className="card exports">
        <label className="field">
          <span className="label">Export</span>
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
          <button className="btn grow" onClick={() => exportCsv(rows, sel)}>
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
            <div className="entry-body">
              <span>
                <b>{fmt(r.kWh, 1)}</b> kWh
              </span>
              <span>
                {fmt(r.sS, 0)} → {fmt(r.sE, 0)} %
              </span>
              <span>{eur(r.cost)}</span>
              <span>{r.dKm != null ? `${fmt(r.dKm, 0)} km` : '–'}</span>
              <span>{r.consSoc != null ? `${fmt(r.consSoc, 1)} kWh/100 km` : 'kein Verbrauch'}</span>
              <span className="muted">km {fmt(r.km, 0)}</span>
            </div>
            <div className="entry-actions">
              <button className="link" onClick={() => setEditing(r.id)}>
                Bearbeiten
              </button>
              <button className="link danger" onClick={() => remove(r)}>
                Löschen
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
