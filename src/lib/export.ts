import { summarize, type Row } from './calc'

const HEADERS = [
  'Datum',
  'Standort',
  'Zähler Start kWh',
  'Zähler Ende kWh',
  'Geladen kWh',
  'Preis €/kWh',
  'Kosten €',
  'SoC Start %',
  'SoC Ende %',
  'Kilometerstand',
  'km seit letzter Ladung',
  'Verbrauch kWh/100km (SoC-basiert)',
  'Verbrauch kWh/100km (nur geladene kWh)',
  'Hochger. Kapazität kWh',
]

type Cell = string | number | null

const r2 = (n: number | null) => (n == null ? null : Math.round(n * 100) / 100)
const r4 = (n: number | null) => (n == null ? null : Math.round(n * 10000) / 10000)

/** 'YYYY-MM' of an entry (its ts is local 'YYYY-MM-DDTHH:mm'). */
export const monthOf = (r: { ts: string }) => r.ts.slice(0, 7)

/** 'YYYY-MM' -> 'November 2026' */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
}

/** Months that have entries, newest first. */
export function monthsIn(rows: Row[]): string[] {
  return [...new Set(rows.map(monthOf))].sort().reverse()
}

/**
 * The export table for one month ('YYYY-MM') or everything (null).
 *
 * `rows` must be ALL rows, derived over the whole history: the first charge of
 * a month gets its km and consumption from the last charge before it, which
 * may be in the previous month. Filter after deriving, never before.
 */
export function table(rows: Row[], month: string | null): Cell[][] {
  const sel = month ? rows.filter((r) => monthOf(r) === month) : rows
  const body: Cell[][] = sel.map((r) => [
    r.ts.replace('T', ' '),
    r.locName,
    r.mS,
    r.mE,
    r2(r.kWh),
    r4(r.price),
    r2(r.cost),
    r.sS,
    r.sE,
    r.km,
    r.dKm,
    r2(r.consSoc),
    r2(r.consSimple),
    r2(r.cap),
  ])
  if (sel.length === 0) return [HEADERS]
  const s = summarize(sel)
  const km = sel.reduce((a, r) => a + (r.dKm ?? 0), 0)
  // Totals: kWh, cost, km; consumption as the km-weighted average.
  const total: Cell[] = [
    'Summe',
    `${sel.length} Ladungen`,
    null,
    null,
    r2(s.totalKWh),
    null,
    r2(s.totalCost),
    null,
    null,
    null,
    km,
    r2(s.avgCons),
    km > 0 ? r2((sel.reduce((a, r) => a + (r.dKm != null ? r.kWh : 0), 0) / km) * 100) : null,
    null,
  ]
  return [HEADERS, ...body, [], total]
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const fileName = (month: string | null, ext: string) =>
  `ladelog-${month ?? 'alle-' + new Date().toISOString().slice(0, 10)}.${ext}`

/** Semicolon separated, German decimal comma, UTF-8 with BOM (so Excel reads umlauts). */
export function exportCsv(rows: Row[], month: string | null) {
  const cell = (v: Cell) => {
    if (v == null) return ''
    if (typeof v === 'number') return String(v).replace('.', ',')
    return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }
  const lines = table(rows, month).map((l) => l.map(cell).join(';'))
  download(
    new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
    fileName(month, 'csv'),
  )
}

/** SheetJS is ~400 kB, so it is only loaded when someone exports. */
export async function exportXlsx(rows: Row[], month: string | null) {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.aoa_to_sheet(table(rows, month))
  ws['!cols'] = HEADERS.map((h) => ({ wch: Math.max(10, Math.min(h.length + 2, 24)) }))
  const wb = XLSX.utils.book_new()
  // Sheet names max 31 chars, no special chars; 'November 2026' is fine.
  XLSX.utils.book_append_sheet(wb, ws, month ? monthLabel(month) : 'Ladelog')
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  download(
    new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    fileName(month, 'xlsx'),
  )
}
