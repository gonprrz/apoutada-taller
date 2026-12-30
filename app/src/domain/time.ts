import type { WorkSpan } from './model'

const madrid = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
})
export const civilDay = (ms: number) => madrid.format(ms)

// Buscar la siguiente medianoche civil, incluso en días de 23 o 25 horas.
export function byDay(start: number, end: number) {
  const days = new Map<string, number>()
  while (start < end) {
    const day = civilDay(start)
    let low = start
    let high = Math.min(end, start + 26 * 3600000)
    while (high - low > 1) {
      const mid = low + Math.floor((high - low) / 2)
      if (civilDay(mid) === day) low = mid
      else high = mid
    }
    days.set(day, high - start)
    start = high
  }
  return days
}

export function times(spans: WorkSpan[], now: number) {
  let personMs = 0
  let durationMs = 0
  let until = -Infinity
  for (const span of [...spans].sort((a, b) => a.startedAtMs - b.startedAtMs)) {
    const end = span.endedAtMs ?? now
    if (end < span.startedAtMs) throw Error('Revise el reloj del dispositivo')
    personMs += end - span.startedAtMs
    durationMs += Math.max(0, end - Math.max(until, span.startedAtMs))
    until = Math.max(until, end)
  }
  return { personMs, durationMs }
}
