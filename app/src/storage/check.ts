import { legacyStates } from '../domain/model'
import type { Change, Row } from './contract'

export function check(value: unknown, message = 'Registro inválido'): asserts value {
  if (!value) throw Error(message)
}
export function object(value: unknown): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
}
export function text(value: unknown): asserts value is string {
  check(typeof value === 'string' && value.trim())
}
function key(value: unknown) {
  text(value)
  check(/^[\w.-]{1,128}$/.test(value))
}
export function positive(n: unknown): asserts n is number {
  check(typeof n === 'number' && Number.isFinite(n) && n > 0)
}
export function instant(n: unknown): asserts n is number {
  check(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000)
}
export function date(d: unknown): asserts d is string {
  text(d)
  check(/^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d), 'Fecha inválida')
}
function measure(value: unknown) {
  object(value)
  instant(value.seconds)
  check(value.unit === 'duration' || value.unit === 'personTime')
}
export function validate(row: unknown): asserts row is Row {
  object(row)
  check(!('workerKey' in row), 'Clave derivada inesperada')
  key(row.id)
  positive(row.version)
  check(Number.isSafeInteger(row.version))
  if (row.sourceId !== undefined) {
    key(row.sourceId)
    text(row.sourcePath)
  }
  switch (row.kind) {
    case 'order': text(row.boat); break
    case 'person': text(row.name); break
    case 'task':
      key(row.orderId)
      text(row.title)
      check(Object.values(legacyStates).some(state => state === row.technicalState))
      if (row.paused !== undefined) check(typeof row.paused === 'boolean')
      if (row.waitingSeconds !== undefined) instant(row.waitingSeconds)
      if (row.forecast !== undefined) measure(row.forecast)
      break
    case 'assignment':
      key(row.personId)
      key(row.taskId)
      break
    case 'span':
      key(row.assignmentId)
      if (row.companyId !== undefined) key(row.companyId)
      if (row.activityId !== undefined) key(row.activityId)
      if (row.costDestinationId !== undefined) key(row.costDestinationId)
      if (row.correctionOf !== undefined) key(row.correctionOf)
      instant(row.startedAtMs)
      if (row.endedAtMs !== undefined) {
        instant(row.endedAtMs)
        check(row.endedAtMs >= row.startedAtMs, 'Duración negativa')
      }
      break
    case 'balance':
      key(row.assignmentId)
      key(row.sourceId)
      instant(row.seconds)
      break
    case 'issue':
      key(row.taskId)
      text(row.note)
      check(row.status === 'open' || row.status === 'resolved')
      if (row.extension !== undefined) {
        object(row.extension)
        const status = row.extension.status
        check(['accepted', 'pending', 'rejected'].some(s => s === status))
        measure(row.extension.amount)
      }
      break
    case 'material':
      if (row.exampleLot !== undefined) check(typeof row.exampleLot === 'boolean')
      key(row.taskId)
      text(row.author)
      date(row.date)
      text(row.description)
      text(row.unit)
      positive(row.quantity)
      check(['requested', 'withdrawn', 'used', 'returned'].some(s => s === row.movement))
      if (row.reference !== undefined) text(row.reference)
      if (row.original !== undefined) text(row.original)
      if (row.relatedId !== undefined) key(row.relatedId)
      break
    case 'source':
      key(row.origin)
      text(row.original)
      break
    default: throw Error('Entidad desconocida')
  }
}

export function validateChange(value: unknown): asserts value is Change {
  object(value)
  if (value.exampleLot !== undefined) check(value.exampleLot === true && value.type === 'materials')
  key(value.id)
  key(value.authorId)
  key(value.deviceId)
  instant(value.createdAtMs)
  check(['create','work','pause','issue','materials','close','import'].some(t => t === value.type))
  check(Array.isArray(value.rows) && value.rows.length)
  const ids = new Set<string>()
  for (const row of value.rows) {
    validate(row)
    check(!ids.has(row.id), 'ID duplicado')
    ids.add(row.id)
  }
}

export function canonical(value: unknown): string {
  return JSON.stringify(value, (_, item: unknown) => {
    if (typeof item === 'number') check(Number.isFinite(item))
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
    }
    return item
  })
}
