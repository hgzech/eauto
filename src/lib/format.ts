/** German number parsing and formatting. */

/** '1.234,5' or '1234.5' or '12,5' -> number; '' -> null; junk -> NaN */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(/\s/g, '')
  if (t === '') return null
  // A comma means German style: dots are thousands separators.
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return /^-?\d*\.?\d+$/.test(norm) || /^-?\d+\.$/.test(norm) ? Number(norm) : NaN
}

const fmtCache = new Map<number, Intl.NumberFormat>()
export function fmt(n: number | null | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '–'
  let f = fmtCache.get(digits)
  if (!f) {
    f = new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    fmtCache.set(digits, f)
  }
  return f.format(n)
}

/** Number for an input field: German comma, no grouping, trailing zeros trimmed. */
export function toInput(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return ''
  return String(Math.round(n * 1e6) / 1e6).replace('.', ',')
}

export const eur = (n: number | null | undefined) => (n == null ? '–' : `${fmt(n, 2)} €`)

/** 'YYYY-MM-DDTHH:mm' -> '26.11.2026 21:05' */
export function fmtTs(ts: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(ts)
  return m ? `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}` : ts
}

/** Current local time as 'YYYY-MM-DDTHH:mm'. */
export function nowLocal(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 'YYYY-MM-DDTHH:mm' -> '26.11.2026, 21:50 Uhr' (always German, whatever the phone's language) */
export function fmtTsLong(ts: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(ts)
  if (!m) return ts
  return `${m[3]}.${m[2]}.${m[1]}, ${m[4]}:${m[5]} Uhr`
}
