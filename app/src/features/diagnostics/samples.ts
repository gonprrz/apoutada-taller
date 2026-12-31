import { change, id, type Change, type Row } from '../../storage/contract'
import { civilDay } from '../../domain/time'
import { demoDestination } from '../../domain/destination'

export const author = 'diagnostico' as Change['authorId']
export function sample(device: Change['deviceId']) {
  const orderId = id<'order'>()
  const personId = id<'person'>()
  const taskId = id<'task'>()
  return change('create', [
    { kind: 'order', version: 1, id: orderId, boat: 'Ensayo ' + orderId.slice(0, 6) },
    { kind: 'task', version: 1, id: taskId, title: 'Revisión ficticia', orderId, technicalState: 'pending' },
    { kind: 'person', version: 1, id: personId, name: 'Persona de prueba' },
    { kind: 'assignment', version: 1, id: id(), taskId, personId },
  ], device, author)
}

export type TaskRow = Extract<Row, { kind: 'task' }>
export function action(type: 'work' | 'materials' | 'issue', task: TaskRow,
  assignment: Extract<Row, { kind: 'assignment' }>, device: Change['deviceId']) {
  const now = Date.now()
  const taskId = task.id
  const rows: Row[] = []
  if (type === 'work') {
    rows.push({ ...task, version: task.version + 1, technicalState: 'runningOrPaused', paused: true },
      { kind: 'span', id: id(), version: 1, assignmentId: assignment.id,
        costDestinationId: demoDestination, startedAtMs: now - 7200000, endedAtMs: now })
  } else if (type === 'issue') {
    rows.push({ ...task, version: task.version + 1, technicalState: 'review', paused: false },
      { kind: 'issue', id: id(), version: 1, taskId, note: 'Observación ficticia', status: 'open' })
  } else {
    const relatedId = id<'material'>()
    const base = { kind: 'material', exampleLot: true, taskId, author, date: civilDay(now), unit: 'ud',
      description: 'Filtro', reference: 'SIM-01', version: 1 } as const
    rows.push(
      { ...base, id: relatedId, movement: 'withdrawn', quantity: 3 },
      { ...base, id: id<'material'>(), relatedId, movement: 'used', quantity: 2 },
      { ...base, id: id<'material'>(), relatedId, movement: 'returned', quantity: 1 },
    )
  }
  const op = change(type, rows, device, author)
  if (type === 'materials') op.exampleLot = true
  return op
}
