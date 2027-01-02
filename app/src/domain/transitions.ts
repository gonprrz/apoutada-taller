import type { Change, Operation, Row } from '../storage/contract'
import type { WorkSpan } from './model'
import { decideClosure } from './closure'
import { times } from './time'

type TaskRow = Extract<Row, { kind: 'task' }>
type SpanRow = Extract<Row, { kind: 'span' }>

export function hasDispute(rows: Row[], operations: Operation[]) {
  const keys = new Set(rows.filter(r => r.kind === 'assignment').map(r => r.id))
  const tasks = new Set(rows.filter(r => r.kind === 'task').map(r => r.id))
  return operations.some(op => op.state === 'conflict' && op.rows.some(row =>
    row.kind === 'span' && (keys.has(row.assignmentId) ||
      op.rows.some(r => r.kind === 'task' && tasks.has(r.id)))))
}

// Solo el título puede proceder de una edición concurrente independiente.
export function compatiblePause(old: TaskRow, proposed: TaskRow) {
  return old.version >= proposed.version && proposed.version > 1 &&
    old.technicalState === 'runningOrPaused' && !old.paused &&
    proposed.technicalState === old.technicalState && proposed.paused &&
    old.orderId === proposed.orderId && old.sourceId === proposed.sourceId &&
    old.waitingSeconds === proposed.waitingSeconds &&
    old.forecast?.unit === proposed.forecast?.unit && old.forecast?.seconds === proposed.forecast?.seconds
}

// El contexto de cierre incluye todas las asignaciones, tramos e incidencias de la tarea.
export function transition(type: Change['type'], old: TaskRow, next: TaskRow,
  spans: SpanRow[], context: Row[], stopping: boolean, hasWork: boolean) {
  const state = old.technicalState
  const proposed = next.technicalState
  const active = spans.some(s => s.endedAtMs === undefined)
  if (type === 'work' && !hasWork) {
    if (proposed === state && old.paused === next.paused) return
    return 'Falta un tramo para cambiar el estado'
  }
  if (state === 'review' && type === 'pause' && stopping && proposed === state) {
    next.paused = !active
    return
  }
  if (state !== 'pending' && state !== 'runningOrPaused') {
    return 'Tarea bloqueada. Requiere actuación explícita antes de continuar.'
  }
  if (type === 'work' || type === 'pause') {
    if (proposed !== 'runningOrPaused' || (type === 'pause' && !stopping)) return 'Transición de trabajo inválida'
    next.paused = !active
    return
  }
  const issues = context.filter(r => r.kind === 'issue').filter(r => r.taskId === old.id)
  if (type === 'issue') {
    if (proposed !== 'review' || !issues.length || (active && !stopping)) return 'Falta la parada de quien avisa'
    return
  }
  if (type !== 'close' || active) return 'Transición no permitida o hay tramos abiertos'
  if (old.sourceId) return 'Revisar saldo y unidad de previsión heredados'
  const required = closureState(old, spans, issues)
  if (!required) return 'Datos de cierre insuficientes o incompatibles'
  if (proposed !== required) return 'Cierre incompatible. Estado requerido: ' + required
}

export function closureState(old: TaskRow, spans: SpanRow[], issues: Extract<Row, {kind:'issue'}>[]) {
  const unit = old.forecast?.unit ?? issues.find(i => i.extension?.status === 'accepted')?.extension?.amount.unit ?? 'duration'
  const totals = times(spans, 0)
  const ms = unit === 'duration' ? totals.durationMs : totals.personMs
  // Truncar una sola vez, después de unir o sumar todos los intervalos.
  const decision = decideClosure({ forecast: old.forecast, issues, actual: { unit, seconds: Math.floor(ms / 1000) } })
  return decision.outcome === 'direct' ? 'finished' : decision.outcome === 'review' ? 'review' : undefined
}

// Un tramo discutido no acredita tiempo posterior a la primera parada comunicada.
export function credited(spans: WorkSpan[], conflicts: Operation[], now: number) {
  const stops = new Map<string, number>()
  for (const op of conflicts) {
    if (op.state !== 'conflict' || !['pause','issue','close'].includes(op.type)) continue
    for (const row of op.rows) {
      if (row.kind === 'span' && row.endedAtMs !== undefined) {
        stops.set(row.id, Math.min(stops.get(row.id) ?? Infinity, row.endedAtMs))
      }
    }
  }
  let confirmed = 0
  let provisional = 0
  for (const span of spans) {
    const end = span.endedAtMs ?? now
    const limit = stops.get(span.id)
    if (limit === undefined && span.endedAtMs === undefined) provisional += end - span.startedAtMs
    else {
      const agreed = Math.max(span.startedAtMs, Math.min(limit ?? end, end))
      confirmed += agreed - span.startedAtMs
      provisional += Math.max(end, limit ?? end) - agreed
    }
  }
  return { confirmed, provisional }
}
