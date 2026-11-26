import type { Row } from './calc'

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

const r2 = (n: number | null) => (n == null ? null : Math.round(n * 100) / 100)
const r4 = (n: number | null) => (n == null ? null : Math.round(n * 10000) / 10000)

function table(rows: Row[]): (string | number | null)[][] {
  return rows.map((r) => [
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

const stamp = () => new Date().toISOString().slice(0, 10)

/** Semicolon separated, German decimal comma, UTF-8 with BOM (so Excel reads umlauts). */
export function exportCsv(rows: Row[]) {
  const cell = (v: string | number | null) => {
    if (v == null) return ''
    if (typeof v === 'number') return String(v).replace('.', ',')
    return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }
  const lines = [HEADERS, ...table(rows)].map((l) => l.map(cell).join(';'))
  download(
    new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
    `ladelog-${stamp()}.csv`,
  )
}

/** SheetJS is ~400 kB, so it is only loaded when someone exports. */
export async function exportXlsx(rows: Row[]) {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...table(rows)])
  ws['!cols'] = HEADERS.map((h) => ({ wch: Math.max(10, Math.min(h.length + 2, 24)) }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Ladelog')
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  download(
    new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `ladelog-${stamp()}.xlsx`,
  )
}
