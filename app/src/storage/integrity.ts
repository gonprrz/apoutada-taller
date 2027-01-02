import { check } from './check'
import type { Row } from './contract'

// Validación común al conjunto afectado por una escritura y a las copias.
export function relations(rows: Row[]) {
  const index = new Map<string, Row>(rows.map(row => [row.id, row]))
  check(index.size === rows.length, 'Identificadores duplicados')
  function get<K extends Row['kind']>(id: string, kind: K) {
    const row = index.get(id)
    check(row && row.kind === kind, 'Referencia inexistente o incompatible: ' + kind)
    return row
  }
  const days = new Set<string>()
  const ends = new Map<string, number>()
  const spans = rows.filter(r => r.kind === 'span').sort((a,b) => a.startedAtMs - b.startedAtMs)
  for (const row of rows) {
    if (row.sourceId) get(row.sourceId, 'source')
    if ('taskId' in row) get(row.taskId, 'task')
    if (row.kind === 'task') get(row.orderId, 'order')
    if (row.kind === 'assignment' || row.kind === 'day') get(row.personId, 'person')
    if (row.kind === 'day') {
      const key = row.personId + ':' + row.date
      check(!days.has(key),'Jornada duplicada')
      days.add(key)
    }
    if (row.kind === 'issue' && row.reporter) get(row.reporter, 'person')
    if (row.kind === 'balance') get(row.assignmentId, 'assignment')
    if (row.kind === 'material' && row.relatedId) {
      const other = get(row.relatedId, 'material')
      check(other.kind === 'material' && other.id !== row.id &&
        other.taskId === row.taskId && other.unit === row.unit &&
        (!other.reference || !row.reference || other.reference === row.reference))
    }
  }
  let conflict: string | undefined
  for (const span of spans) {
    const assignment = get(span.assignmentId, 'assignment')
    check(assignment.kind === 'assignment')
    const task = get(assignment.taskId, 'task')
    check(task.kind === 'task')
    if (span.correctionOf) {
      const prior = get(span.correctionOf, 'span')
      check(prior.kind === 'span' && prior.id !== span.id && prior.assignmentId === span.assignmentId)
    }
    if (span.endedAtMs === undefined && task.technicalState !== 'review' &&
        (task.technicalState !== 'runningOrPaused' || task.paused)) {
      conflict = 'Contador activo en tarea no disponible'
    }
    if (span.voided) continue
    if ((ends.get(assignment.personId) ?? 0) > span.startedAtMs) {
      conflict = 'Tramos incompatibles para la misma persona'
    }
    ends.set(assignment.personId, span.endedAtMs ?? Infinity)
  }
  return conflict
}

export function materialConflict(context: Row[], changes: Row[]) {
  const materials = context.filter(r => r.kind === 'material')
  const links = new Set(changes.filter(r => r.kind === 'material').map(m => m.relatedId))
  for (const link of links) {
    if (!link) continue
    const withdrawal = materials.find(m => m.id === link)
    check(withdrawal, 'Referencia inexistente de retirada')
    const linked = materials.filter(m => m.relatedId === link)
    if (withdrawal.movement !== 'withdrawn' ||
        linked.some(m => m.movement !== 'used' && m.movement !== 'returned')) {
      return 'Sentido de movimiento incompatible'
    }
    if (linked.some(m => m.unit !== withdrawal.unit || m.taskId !== withdrawal.taskId ||
        m.reference !== withdrawal.reference)) return 'Revisar identidad de material'
    if (linked.reduce((sum, m) => sum + m.quantity, 0) > withdrawal.quantity) {
      return 'Uso y devolución superan la retirada'
    }
  }
}

export function consumed(rows: Row[], taskId: string, reference: string, unit: string) {
  return rows.reduce((total, row) => row.kind === 'material' && row.movement === 'used' &&
    row.taskId === taskId && row.reference === reference && row.unit === unit
    ? total + row.quantity : total, 0)
}
