import { civilDay } from './time'
import type { Shift } from '../storage/contract'

export const standard: Shift = { start: '08:00', end: '16:00', startDelay: 15, endDelay: 0 }
const wall = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hourCycle: 'h23',
  hour: '2-digit', minute: '2-digit', second: '2-digit' })
export const localTime = (ms: number) => wall.format(ms)
export const hm = (ms: number) => localTime(ms).slice(0, 5)
const clock = /^([01]\d|2[0-3]):[0-5]\d$/
export function validShift(value: unknown): value is Shift {
  if (!value || typeof value !== 'object' || !('start' in value && 'end' in value &&
    'startDelay' in value && 'endDelay' in value)) return false
  return typeof value.start === 'string' && typeof value.end === 'string' &&
    clock.test(value.start) && clock.test(value.end) && value.start < value.end &&
    [value.startDelay,value.endDelay].every(n => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < 1440)
}

// Madrid contemporáneo. Rechazar horas inexistentes o dobles en cambios de horario.
export function at(day: string, time: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !clock.test(time)) throw Error('Indica fecha y hora válidas.')
  const matches = ['+01:00','+02:00'].map(zone => Date.parse(day + 'T' + time + zone))
    .filter(ms => Number.isFinite(ms) && civilDay(ms) === day && hm(ms) === time)
  if (matches.length !== 1) throw Error('Hora ambigua o inexistente en Madrid. Revisa el horario.')
  return matches[0]
}

export function duration(ms: number) {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return [Math.floor(s/3600), Math.floor(s/60)%60, s%60].map(n => String(n).padStart(2,'0')).join(':')
}

export function gaps(from: number, to: number, rows: {start:number; end:number}[]) {
  const result = []
  let cursor = from
  for (const row of [...rows].sort((a,b) => a.start-b.start)) {
    if (row.start > cursor && cursor < to) result.push({ start: cursor, end: Math.min(to,row.start) })
    cursor = Math.max(cursor,row.end)
  }
  if (cursor < to) result.push({start: cursor, end: to})
  return result
}
