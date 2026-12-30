import { expect, it } from 'vitest'
import { byDay, times } from '../src/domain/time'
import { convert, example } from '../src/migration/legacy'
import { check, validate } from '../src/storage/check'
import { id, type Row } from '../src/storage/contract'
import { consumed, relations } from '../src/storage/integrity'
import { action, sample } from '../src/features/diagnostics/samples'
import { encode, readCopy } from '../src/backup/copy'

it('separa jornadas de Puebla sin asumir días de 24 horas', () => {
  const split = byDay(Date.parse('2026-03-28T22:30Z'), Date.parse('2026-03-29T22:30Z'))
  expect([...split.values()]).toEqual([1800000, 23 * 3600000, 1800000])
})

it('dos personas comparten tarea sin duplicar la duración', () => {
  const rows = sample(id()).rows
  const assignment = rows.find(row => row.kind === 'assignment')
  check(assignment)
  const personId = id<'person'>()
  const helper = { ...assignment, id: id<'assignment'>(), personId }
  const start = Date.parse('2026-02-02T08:00:00+01:00')
  const span = { kind: 'span', version: 1, costDestinationId: id<'destination'>(),
    assignmentId: assignment.id, id: id<'span'>(), startedAtMs: start, endedAtMs: start + 7200000 } as const
  const second = { ...span, id: id<'span'>(), assignmentId: helper.id,
    startedAtMs: start + 3600000, endedAtMs: start + 5400000 }
  rows.push({ kind: 'person', version: 1, id: personId, name: 'Ayuda' }, helper, span, second)
  expect(relations(rows)).toBeUndefined()
  expect(times([span, second], start + 7200000)).toEqual({ durationMs: 7200000, personMs: 9000000 })
  expect(relations([...rows, { ...second, id: id<'span'>() }])).toMatch(/incompatibles/)
})

it('valida cantidades, fechas y referencias pendientes sin descontar devoluciones', () => {
  const device = id<'device'>()
  const { rows } = sample(device)
  const task = rows.find(r => r.kind === 'task')
  const owner = rows.find(r => r.kind === 'assignment')
  check(task && owner)
  const materials = action('materials', task, owner, device).rows
  expect(materials.map(r => r.kind === 'material' && [r.movement,r.quantity]))
    .toEqual([['withdrawn',3],['used',2],['returned',1]])
  const unknown: Row = { kind: 'material', id: id(), version: 1, taskId: task.id, author: 'sim',
    quantity: 1, unit: 'ud', date: '2026-02-28', description: 'Sin identificar', movement: 'requested' }
  materials.push(unknown)
  materials.forEach(validate)
  expect(consumed(materials,task.id,'SIM-01','ud')).toBe(2)
  expect(() => validate({ ...unknown, date: '2026-02-30' })).toThrow()
  expect(() => validate({ ...unknown, quantity: Infinity })).toThrow()
})

it('conserva los cinco códigos y el saldo incluso sin detalle diario', () => {
  const jobs = [0,1,2,3,4].map(z => ({ ...example.data.jobs[0], z, spans: [] }))
  const result = convert({ ...example, data: { jobs } })
  expect(result.rows.filter(r => r.kind === 'task').map(t => t.technicalState))
    .toEqual(['pending','runningOrPaused','waiting','finished','review'])
  expect(result.undetailed).toBe(36000)
  expect(result.rows.some(r => r.kind === 'span')).toBe(false)
  expect(relations(result.rows)).toBeUndefined()
})

it.each([{ u: 9 }, { s: -1 }, { z: 8 }, { h: NaN }, { start: 5 }])('rechaza origen inválido %j', patch => {
  expect(() => convert({ ...example, data: { jobs: [{ ...example.data.jobs[0], ...patch }] } })).toThrow()
})

it('valida la copia en memoria, historial, relaciones, versión y contenido', () => {
  const op = sample(id())
  const data = {
    records: op.rows,
    operations: [{ ...op, state: 'pending' as const }],
    metadata: [{ key: 'device' as const, value: op.deviceId }],
  }
  const raw = encode(data)
  expect(readCopy(raw).data).toEqual(data)
  expect(() => readCopy(raw.replace(/"schema":\d+/, '"schema":99'))).toThrow(/compatible/)
  expect(() => readCopy(raw.replace(op.id, 'otro'))).toThrow(/corrupta/)
  expect(() => readCopy('{')).toThrow(/JSON/)
  expect(() => encode({ ...data, operations: [] })).toThrow()
  expect(() => encode({ ...data, records: op.rows.slice(1) })).toThrow(/Referencia/)
  expect(() => encode({ ...data, records: op.rows.concat(op.rows) })).toThrow(/duplicados/)
})
