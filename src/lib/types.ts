/** A charging location with its own meter and a default price. */
export interface Loc {
  id: string
  name: string
  /** Default €/kWh, or null if unknown. */
  price: number | null
}

/** Stored at users/{uid}/settings/prefs. */
export interface Prefs {
  locs: Loc[]
  /** id of the currently selected location */
  loc: string
}

/** One charge. Stored at users/{uid}/entries/{id}. */
export interface Entry {
  id: string
  /** local date-time, 'YYYY-MM-DDTHH:mm' (sorts as text) */
  ts: string
  loc: string
  /** location name at the time of the entry */
  locName: string
  /** meter start / end, kWh */
  mS: number
  mE: number
  /** state of charge start / end, % */
  sS: number
  sE: number
  /** odometer, km */
  km: number
  /** €/kWh at that time, or null */
  price: number | null
}

export const DEFAULT_PREFS: Prefs = {
  locs: [
    { id: 'home', name: 'Zuhause', price: null },
    { id: 'work', name: 'Arbeit', price: null },
    { id: 'public', name: 'Öffentlich', price: null },
  ],
  loc: 'home',
}
