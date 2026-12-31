import { legacyStates, type Id } from '../domain/model'
import { canonical, check, date, instant, object, positive, text } from '../storage/check'
import { change, id, type Row } from '../storage/contract'
import type { Workshop } from '../storage/database'

export const example = {
  format: '0.8.2', origin: 'lote-prueba-1',
  workers: ['Persona A', 'Persona B', 'Persona C', 'Persona D'],
  data: { jobs: [{
    boat: 'Ejemplo 01', t: 'Limpieza', u: 2, h: 2, s: 7200, z: 4, start: 0,
    spans: [['2026-01-03', 3600, 'Manual']], notes: [['2026-01-03','Nota ficticia']],
    issues: [{ note: 'Prueba', extra: 1, status: 'Aceptada' }],
    mat: [{ name: 'Filtro', q: 2, unit: 'ud', date: '2026-01-03', u: 2,
      type: 'Usado', state: 'Por revisar' }],
  }] },
}

function worker(people: Id<'person'>[], index: unknown) {
  check(typeof index === 'number' && Number.isInteger(index) && people[index])
  return people[index]
}

function legacyHours(hours: unknown) {
  // Mantener las horas originales, incluso con fracciones de segundo.
  check(typeof hours === 'number' && Number.isFinite(hours) && hours >= 0)
}

export function convert(input: unknown) {
  object(input)
  check(input.format === '0.8.2', 'Importación incompatible')
  text(input.origin)
  object(input.data)
  const jobs = input.data.jobs
  check(Array.isArray(jobs) && jobs.length && Array.isArray(input.workers) && input.workers.length === 4)
  const sourceId = id<'source'>()
  const common = { version: 1, sourceId }
  const rows: Row[] = [{ kind: 'source', version: 1, id: sourceId,
    origin: input.origin, original: canonical(input) }]
  const people = input.workers.map((name: unknown, index: number) => {
    text(name)
    const personId = id<'person'>()
    rows.push({ ...common, sourcePath: 'workers/' + index, kind: 'person', id: personId, name })
    return personId
  })
  let before = 0
  let undetailed = 0
  let initial = 0
  let reliable = 0
  const warnings = ['Unidad de previsión heredada y destino económico sin confirmar. Ver original.']
  for (const [index, job] of jobs.entries()) {
    const first = rows.length
    const path = 'data/jobs/' + index
    object(job)
    text(job.boat)
    text(job.t)
    instant(job.s)
    instant(job.start)
    legacyHours(job.h)
    const state = Object.entries(legacyStates).find(([key]) => Number(key) === job.z)
    check(state)
    const orderId = id<'order'>()
    const taskId = id<'task'>()
    const assignmentId = id<'assignment'>()
    rows.push(
      { ...common, kind: 'order', id: orderId, boat: job.boat },
      { ...common, kind: 'task', id: taskId, title: job.t, orderId,
        technicalState: state[1], paused: job.z === 1 && !job.start },
      { ...common, kind: 'assignment', id: assignmentId, taskId, personId: worker(people, job.u) },
    )
    if (job.start) {
      check(job.z === 1)
      rows.push({ ...common, kind: 'span', id: id(), assignmentId, startedAtMs: job.start })
    }
    const spans = job.spans ?? []
    check(Array.isArray(spans))
    let detailed = 0
    for (const span of spans) {
      check(Array.isArray(span))
      date(span[0])
      check(Number.isFinite(span[1]) && span[1] >= 0)
      text(span[2])
      if (span[2] === 'Saldo inicial de demo') initial += span[1]
      else if (span[2] === 'Manual' || span[2] === 'Contador') detailed += span[1]
      else warnings.push('Origen de apunte sin fecha fiable: ' + span[2])
    }
    before += job.s
    reliable += detailed
    undetailed += Math.max(0, job.s - detailed)
    if (detailed !== job.s) warnings.push('Diferencia entre saldo y detalle diario: ' + (job.s - detailed) + ' s')
    // Los apuntes diarios no contienen extremos. El total s se cuenta una sola vez.
    if (job.s) rows.push({ ...common, kind: 'balance', id: id(), assignmentId, seconds: job.s })
    const notes = job.notes ?? []
    check(Array.isArray(notes))
    for (const note of notes) {
      check(Array.isArray(note) && typeof note[1] === 'string')
      date(note[0])
    }
    check(Array.isArray(job.issues))
    for (const [issueIndex, issue] of job.issues.entries()) {
      object(issue)
      text(issue.note)
      text(issue.status)
      check(['Aceptada','Rechazada','Revisión técnica','Pendiente','Revisada sin ampliación','Anotada']
        .includes(issue.status))
      legacyHours(issue.extra)
      rows.push({ ...common, sourcePath: path + '/issues/' + issueIndex,
        kind: 'issue', id: id(), taskId, note: issue.note,
        status: ['Revisión técnica','Pendiente'].includes(issue.status) ? 'open' : 'resolved' })
    }
    const materials = job.mat ?? []
    check(Array.isArray(materials))
    for (const [itemIndex, item] of materials.entries()) {
      object(item)
      text(item.name)
      text(item.unit)
      date(item.date)
      positive(item.q)
      const author = worker(people, item.u)
      check(item.type === 'Usado' || item.type === 'Previsto')
      check(['Por revisar','Revisado','Descartado'].some(s => s === item.state))
      if (item.state === 'Descartado' || item.type === 'Previsto') {
        warnings.push('Material previsto o descartado conservado en el original sin crear movimiento.')
        continue
      }
      rows.push({ ...common, sourcePath: path + '/mat/' + itemIndex,
        kind: 'material', id: id(), taskId, author, date: item.date,
        description: item.name, quantity: item.q, unit: item.unit, movement: 'used' })
    }
    for (const row of rows.slice(first)) row.sourcePath ??= path
  }
  instant(before)
  const after = rows.reduce((sum,r) => sum + (r.kind === 'balance' ? r.seconds : 0), 0)
  return { rows, origin: input.origin, processed: jobs.length, before, after, initial, reliable, undetailed, warnings }
}

function content(original: string) {
  const data: unknown = JSON.parse(original)
  object(data)
  const { origin, ...snapshot } = data
  return canonical(snapshot)
}

export function importLegacy(db: Workshop, input: unknown, author: Id<'user'>) {
  return db.importSnapshot(input, author)
}

export async function stageImport(db: Workshop, input: unknown, author: Id<'user'>,
  persist: (proposal: ReturnType<typeof change>) => Promise<string>) {
  const { rows, origin, ...summary } = convert(input)
  const original = canonical(input)
  const device = await db.device()
  return db.transaction('rw', db.records, db.operations, async () => {
    const prior = await db.records.where('origin').equals(origin).first()
    if (prior?.kind === 'source') {
      const match = prior.original === original
      const previous = match ? summary.after : convert(JSON.parse(prior.original)).after
      return { ...summary, after: previous, created: 0, skipped: match ? summary.processed : 0,
        rejected: match ? 0 : summary.processed,
        differences: match ? [] : [prior.original, original] }
    }
    // Los lotes en conflicto no han escrito ninguna fila en records.
    const pending = await db.operations.where('state').equals('conflict')
      .filter(op => op.type === 'import' && op.rows.some(r => r.kind === 'source' && r.origin === origin))
      .first()
    const source = pending?.rows.find(r => r.kind === 'source')
    if (source) {
      const match = source.original === original
      return { ...summary, after: 0, created: 0, skipped: match ? summary.processed : 0,
        rejected: match ? 0 : summary.processed,
        differences: match ? ['Lote ya pendiente de revisión'] : [source.original, original] }
    }
    const identity = content(original)
    const similar = await db.records.where('kind').equals('source')
      .filter(row => row.kind === 'source' && content(row.original) === identity).first()
    const proposal = change('import', rows, device, author)
    if (similar?.kind === 'source') {
      const reason = 'Posible duplicado del origen ' + similar.origin
      await db.operations.add({ ...proposal, state: 'conflict', reason })
      return { ...summary, after: 0, created: 0, skipped: 0, rejected: summary.processed, differences: [reason] }
    }
    const result = await persist(proposal)
    const saved = result === 'saved'
    return { ...summary, after: saved ? summary.after : 0, created: saved ? summary.processed : 0, skipped: 0,
      rejected: saved ? 0 : summary.processed, differences: saved ? [] : [result] }
  })
}
