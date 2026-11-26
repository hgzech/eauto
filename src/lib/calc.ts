import type { Entry } from './types'

/** An entry plus everything derived from it. */
export interface Row extends Entry {
  /** charged energy at the meter, kWh */
  kWh: number
  /** € for this charge, null without a price */
  cost: number | null
  /** km since the previous charge (any location), null for the first or if not > 0 */
  dKm: number | null
  /** estimated battery capacity, kWh: kWh / (SoC end - SoC start) * 100 */
  cap: number | null
  /**
   * kWh/100 km used since the previous charge, SoC based:
   * cap * (prev SoC end - SoC start) / 100 / dKm * 100.
   * Includes charging losses, because cap comes from the meter.
   */
  consSoc: number | null
  /** kWh/100 km from charged energy only: kWh / dKm * 100 (export only) */
  consSimple: number | null
}

export interface Summary {
  /** km-weighted average of consSoc */
  avgCons: number | null
  totalKWh: number
  totalCost: number
  /** € per 100 km over entries with a price and a valid dKm */
  costPer100: number | null
  count: number
}

const byTime = (a: Entry, b: Entry) =>
  a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0

/** Rows in chronological order (oldest first). */
export function derive(entries: Entry[]): Row[] {
  const sorted = [...entries].sort(byTime)
  return sorted.map((e, i) => {
    const prev = i > 0 ? sorted[i - 1] : null
    const kWh = e.mE - e.mS
    const cost = e.price != null ? kWh * e.price : null
    const d = prev ? e.km - prev.km : null
    const dKm = d != null && d > 0 ? d : null
    const cap = e.sE > e.sS ? (kWh / (e.sE - e.sS)) * 100 : null
    const consSoc =
      prev && cap != null && dKm != null
        ? ((cap * (prev.sE - e.sS)) / 100 / dKm) * 100
        : null
    const consSimple = dKm != null ? (kWh / dKm) * 100 : null
    return { ...e, kWh, cost, dKm, cap, consSoc, consSimple }
  })
}

export function summarize(rows: Row[]): Summary {
  let consKm = 0
  let consSum = 0
  let costKm = 0
  let costSum = 0
  let totalKWh = 0
  let totalCost = 0
  for (const r of rows) {
    totalKWh += r.kWh
    if (r.cost != null) totalCost += r.cost
    if (r.consSoc != null && r.dKm != null) {
      consSum += r.consSoc * r.dKm
      consKm += r.dKm
    }
    if (r.cost != null && r.dKm != null) {
      costSum += r.cost
      costKm += r.dKm
    }
  }
  return {
    avgCons: consKm > 0 ? consSum / consKm : null,
    totalKWh,
    totalCost,
    costPer100: costKm > 0 ? (costSum / costKm) * 100 : null,
    count: rows.length,
  }
}

/** Last end meter at a location, to prefill the next start meter. */
export function lastMeter(entries: Entry[], loc: string): number | null {
  let best: Entry | null = null
  for (const e of entries) {
    if (e.loc === loc && (!best || byTime(e, best) > 0)) best = e
  }
  return best ? best.mE : null
}

/** Latest odometer reading over all locations. */
export function lastKm(entries: Entry[]): number | null {
  let best: Entry | null = null
  for (const e of entries) if (!best || byTime(e, best) > 0) best = e
  return best ? best.km : null
}
