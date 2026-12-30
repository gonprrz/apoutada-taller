import type { Issue, Measurement } from './model.ts'

type InputTime = { seconds?: number; unit?: Measurement['unit'] | 'unknown' }
export interface ClosureInput {
  actual?: InputTime
  forecast?: InputTime
  issues: readonly Pick<Issue, 'status' | 'extension'>[]
  percent?: number
  minutes?: number
}

type Reason = 'issue' | 'overrun'
export type Decision =
  | { outcome: 'invalid' | 'insufficient' | 'incompatible' }
  | {
      outcome: 'direct' | 'review'
      reasons: Reason[]
      plannedSeconds: number | null
      deviationSeconds: number | null
    }

// value >= base × threshold. Usar el decimal recibido, incluso en notación
// científica, sin multiplicar en coma flotante antes de comparar.
function reaches(value: bigint, base: bigint, threshold: number): boolean {
  const [digits, exponent = '0'] = threshold.toString().split('e')
  const [whole, fraction = ''] = digits.split('.')
  const scale = fraction.length - Number(exponent)
  return value * 10n ** BigInt(Math.max(scale, 0)) >=
    base * BigInt(whole + fraction) * 10n ** BigInt(Math.max(-scale, 0))
}

export function decideClosure(input: ClosureInput): Decision {
  const { actual, forecast, issues, percent = 25, minutes = 30 } = input
  if (![percent, minutes].every(n => Number.isFinite(n) && n >= 0)) {
    return { outcome: 'invalid' }
  }
  if (issues == null || actual?.seconds === undefined) return { outcome: 'insufficient' }
  if (!Array.isArray(issues)) return { outcome: 'invalid' }
  const times = [actual]
  if (forecast !== undefined) times.push(forecast)
  const accepted: Measurement[] = []
  for (const issue of issues) {
    if (!issue || !['open', 'resolved'].includes(issue.status)) return { outcome: 'invalid' }
    const extra = issue.extension
    if (extra === undefined) continue
    if (!extra || !['accepted', 'pending', 'rejected'].includes(extra.status)) {
      return { outcome: 'invalid' }
    }
    times.push(extra.amount)
    if (extra.status === 'accepted') accepted.push(extra.amount)
  }
  for (const time of times) {
    if (!time || time.seconds === undefined) return { outcome: 'insufficient' }
    if (!Number.isSafeInteger(time.seconds) || time.seconds < 0) return { outcome: 'invalid' }
  }
  const comparable = [actual, ...accepted]
  if (forecast !== undefined) comparable.push(forecast)
  if (comparable.some(t => t.unit !== 'duration' && t.unit !== 'personTime')) {
    return { outcome: 'insufficient' }
  }
  if (comparable.some(t => t.unit !== actual.unit)) return { outcome: 'incompatible' }

  const planned = accepted.reduce((sum, t) => sum + t.seconds, forecast?.seconds ?? 0)
  if (!Number.isSafeInteger(planned)) return { outcome: 'invalid' }
  const delta = actual.seconds - planned
  const reasons: Reason[] = []
  // V0.8.2 incluye también las incidencias resueltas.
  if (issues.length) reasons.push('issue')
  if (planned > 0 && delta > 0 &&
      reaches(BigInt(delta) * 100n, BigInt(planned), percent) &&
      reaches(BigInt(delta), 60n, minutes)) {
    reasons.push('overrun')
  }
  return {
    outcome: reasons.length ? 'review' : 'direct',
    reasons,
    plannedSeconds: forecast || accepted.length ? planned : null,
    deviationSeconds: planned > 0 ? delta : null,
  }
}
