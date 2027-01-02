import { legacyStates } from '../domain/model'
import { validShift } from '../domain/shift'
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
    case 'day':
      key(row.personId)
      date(row.date)
      check(typeof row.resting === 'boolean' && typeof row.breakMarked === 'boolean')
      check(!row.resting || row.breakMarked)
      check(Array.isArray(row.dismissed) && row.dismissed.every(v => v === 'start' || v === 'end'))
      check(Array.isArray(row.pending))
      for (const p of row.pending) {
        object(p)
        text(p.ref)
        text(p.detail)
        check(p.route === 'Borja' || p.route === 'Oficina')
      }
      if (row.status !== 'Sin confirmar') {
        check(row.status === (row.pending.length ? 'Confirmada con pendientes' : 'Confirmada'))
        object(row.confirmation)
        instant(row.confirmation.at)
        text(row.confirmation.author)
        check(typeof row.confirmation.completeNotes === 'boolean')
        positive(row.confirmation.revision)
      } else check(row.confirmation === undefined)
      break
    case 'order':
      text(row.boat)
      if (row.info !== undefined) text(row.info)
      if (row.provisional !== undefined) check(typeof row.provisional === 'boolean')
      break
    case 'person':
      text(row.name)
      if (row.profile !== undefined) instant(row.profile)
      if (row.shift !== undefined) check(validShift(row.shift))
      break
    case 'task':
      key(row.orderId)
      text(row.title)
      if (row.priority !== undefined) instant(row.priority)
      if (row.instructions !== undefined) text(row.instructions)
      if (row.internal !== undefined) check(typeof row.internal === 'boolean')
      if (row.enabled !== undefined) check(typeof row.enabled === 'boolean')
      check(Object.values(legacyStates).some(state => state === row.technicalState))
      if (row.paused !== undefined) check(typeof row.paused === 'boolean')
      if (row.waitingSeconds !== undefined) instant(row.waitingSeconds)
      if (row.forecast !== undefined) measure(row.forecast)
      break
    case 'assignment':
      if (row.requestOrigin !== undefined) text(row.requestOrigin)
      if (row.role !== undefined) check(['owner','helper','extra'].some(r => r === row.role))
      if (row.lastPause !== undefined) instant(row.lastPause)
      if (row.ended !== undefined) check(typeof row.ended === 'boolean')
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
      if (row.reason !== undefined) text(row.reason)
      if (row.voided !== undefined) check(row.voided === true && row.endedAtMs === row.startedAtMs)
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
      if (row.reporter !== undefined) key(row.reporter)
      if (row.date !== undefined) date(row.date)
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
  if (value.type === 'journey') text(value.command)
  else check(['create','work','pause','issue','materials','close','import'].some(t => t === value.type))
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
