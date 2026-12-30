import { expect, it } from 'vitest'
import { decideClosure, type ClosureInput } from '../src/domain/closure'

const time = (seconds: number) => ({ seconds, unit: 'duration' as const })
const base: ClosureInput = { actual: time(5400), forecast: time(3600), issues: [] }

it.each([
  [3600, 5340, 'direct'], [3600, 5400, 'review'],
  [7200, 8999, 'direct'], [7200, 9000, 'review'],
  [14400, 16200, 'direct'], [14400, 18000, 'review'],
  [0, 3600, 'direct'], [3600, 3500, 'direct'], [3600, 3600, 'direct'],
] as const)('previsión %i, real %i: %s', (plan, real, outcome) => {
  expect(decideClosure({ ...base, forecast: time(plan), actual: time(real) }))
    .toMatchObject({ outcome, deviationSeconds: plan ? real - plan : null })
})

it('sin previsión', () => {
  expect(decideClosure({ actual: time(600), issues: [] }))
    .toMatchObject({ outcome: 'direct', plannedSeconds: null })
})

it.each(['open', 'resolved'] as const)('incidencia sin extra: %s', status => {
  expect(decideClosure({ actual: time(600), issues: [{ status }] }))
    .toMatchObject({ outcome: 'review', reasons: ['issue'] })
})

it.each(['accepted', 'rejected', 'pending'] as const)('ampliación %s', status => {
  const issues: ClosureInput['issues'] = [{
    status: 'resolved', extension: { status, amount: time(1800) },
  }]
  const accepted = status === 'accepted'
  expect(decideClosure({ ...base, issues })).toMatchObject({
    outcome: 'review',
    plannedSeconds: accepted ? 5400 : 3600,
    reasons: accepted ? ['issue'] : ['issue', 'overrun'],
  })
})

it.each([
  [51, 30, 5400, 'direct'], [50, 31, 5400, 'direct'],
  [0, 0, 3601, 'review'], [0, 0, 3600, 'direct'], [0, 0, 0, 'direct'],
  [12.5, 7.5, 4050, 'review'], [12.5, 7.5, 4049, 'direct'],
] as const)('límites %i %% y %i min con %i s', (percent, minutes, seconds, outcome) => {
  expect(decideClosure({ ...base, percent, minutes, actual: time(seconds) }).outcome).toBe(outcome)
})

it('distingue horas-persona y duración', () => {
  const forecast = { seconds: 3600, unit: 'personTime' as const }
  expect(decideClosure({ ...base, forecast }).outcome).toBe('incompatible')
  expect(decideClosure({ ...base, forecast, actual: forecast }).outcome).toBe('direct')
})

it('datos insuficientes', () => {
  expect(decideClosure({ ...base, forecast: { seconds: 60, unit: 'unknown' } }).outcome)
    .toBe('insufficient')
  expect(decideClosure({ ...base, forecast: { seconds: 60 } }).outcome).toBe('insufficient')
  expect(decideClosure({ issues: [] }).outcome).toBe('insufficient')
})

it.each([
  [0.07, 6, 'direct'], [0.07, 7, 'review'],
  [0.07000000000000002, 7, 'direct'], [1e-7, 1, 'review'],
] as const)('porcentaje %s con %i s de exceso', (percent, extra, outcome) => {
  expect(decideClosure({
    forecast: time(10000), actual: time(10000 + extra), issues: [], percent, minutes: 0,
  }).outcome).toBe(outcome)
})

it('compara minutos decimales en el límite exacto', () => {
  const input = { ...base, percent: 0, minutes: 0.35 }
  expect(decideClosure({ ...input, actual: time(3620) }).outcome).toBe('direct')
  expect(decideClosure({ ...input, actual: time(3621) }).outcome).toBe('review')
})

it('valida unidades y precisión al sumar ampliaciones', () => {
  const evaluate = (seconds: number, unit: 'personTime' | 'duration') => decideClosure({
    ...base,
    issues: [{ status: 'open', extension: { status: 'accepted', amount: { seconds, unit } } }],
  })
  expect(evaluate(60, 'personTime').outcome).toBe('incompatible')
  expect(evaluate(Number.MAX_SAFE_INTEGER, 'duration').outcome).toBe('invalid')
  expect(evaluate(-1, 'duration').outcome).toBe('invalid')
  expect(evaluate(0, 'duration')).toMatchObject({ reasons: ['issue', 'overrun'] })
})

it.each([-1, NaN, Infinity, -Infinity])('rechaza %s', value => {
  for (const change of [{ actual: time(value) }, { forecast: time(value) },
    { minutes: value }, { percent: value }]) {
    expect(decideClosure({ ...base, ...change }).outcome).toBe('invalid')
  }
})

it('determinista y sin mutaciones', () => {
  const input = structuredClone(base)
  const first = decideClosure(input)
  expect(decideClosure(input)).toEqual(first)
  expect(input).toEqual(base)
})
