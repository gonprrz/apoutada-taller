import 'fake-indexeddb/auto'
import './distribution'
import { credited } from '../src/domain/transitions'
import { classification, demoDestination } from '../src/domain/destination'
import Dexie from 'dexie'
import { afterEach, expect, it } from 'vitest'
import { differences, exportCopy, readCopy, restore } from '../src/backup/copy'
import { action, author, sample } from '../src/features/diagnostics/samples'
import { convert, example, importLegacy } from '../src/migration/legacy'
import { canonical, check } from '../src/storage/check'
import { change, id, type Change, type Row } from '../src/storage/contract'
import { errorMessage, indexed, initialTables, tables, Workshop } from '../src/storage/database'

const connections = new Set<Dexie>()
const temporary = new Set<string>()
function open(name = 'test-' + crypto.randomUUID().toString()) {
  const db = new Workshop(name)
  connections.add(db)
  temporary.add(name)
  return db
}
afterEach(async () => {
  for (const db of connections) db.close()
  for (const name of temporary) await Dexie.delete(name)
  connections.clear()
  temporary.clear()
})

async function setup() {
  const db = open()
  const device = await db.device()
  const creation = sample(device)
  await db.save(creation)
  const task = creation.rows.find(r => r.kind === 'task')
  const owner = creation.rows.find(r => r.kind === 'assignment')
  check(task && owner)
  const work = action('work', task, owner, device)
  const paused = work.rows.find(r => r.kind === 'task')
  const span = work.rows.find(r => r.kind === 'span')
  check(paused && span)
  const active = { ...span, endedAtMs: undefined }
  const start = change('work', [{ ...paused, paused: false }, active], device, author)
  const pause = change('pause', [{ ...paused, version: 3 }, { ...span, version: 2 }], device, author)
  return { db, device, creation, task, owner, work, paused, span, start, pause }
}

it('recupera OT, relaciones, inicio activo y pausa tras reaperturas', async () => {
  const { db, creation, start, pause, span, task } = await setup()
  expect(await db.save(start)).toBe('saved')
  db.close()
  await db.open()
  expect(await db.records.get(span.id)).toMatchObject({ startedAtMs: span.startedAtMs, endedAtMs: undefined })
  expect(await db.records.get(task.orderId)).toEqual(creation.rows[0])
  expect(await db.save(pause)).toBe('saved')
  db.close()
  await db.open()
  expect(await db.records.get(span.id)).toEqual(pause.rows[1])
  expect(await db.records.get(task.id)).toMatchObject({ version: 3, paused: true })
  expect(await db.operations.get(pause.id)).toEqual({ ...pause, state: 'pending' })
})

it.each(['QuotaExceededError','AbortError'])('revierte escritura intermedia y permite reintento: %s', async name => {
  const { db, start, pause } = await setup()
  await db.save(start)
  const before = await db.snapshot()
  const fail = () => { throw new DOMException('fallo inyectado', name) }
  db.operations.hook('creating', fail)
  await expect(db.save(pause)).rejects.toMatchObject({ name })
  expect(await db.snapshot()).toEqual(before)
  db.operations.hook('creating').unsubscribe(fail)
  expect(await db.save(pause)).toBe('saved')
  expect(await db.save(pause)).toBe('duplicate')
  expect(errorMessage(new DOMException('fallo', name))).toMatch(/espacio|cancelada/)
})

it('rechaza referencias huérfanas, duraciones negativas y fechas inválidas sin guardar', async () => {
  const { db, work, span } = await setup()
  for (const row of [{ ...span, assignmentId: id<'assignment'>() },
    { ...span, endedAtMs: span.startedAtMs - 1 }, { ...span, startedAtMs: NaN }]) {
    await expect(db.save({ ...work, rows: [row] })).rejects.toThrow()
  }
  expect(await db.operations.count()).toBe(1)
})

it('la salida del ayudante conserva el inicio del responsable y la tarea abierta', async () => {
  const { db, start, span, device, owner, task } = await setup()
  await db.save(start)
  const personId = id<'person'>()
  const helper = { ...owner, personId, id: id<'assignment'>() }
  const help = { ...span, id: id<'span'>(), assignmentId: helper.id,
    startedAtMs: span.startedAtMs + 3600000, endedAtMs: span.startedAtMs + 5400000 }
  const running = { ...task, version: 3, technicalState: 'runningOrPaused', paused: false } as const
  await db.save(change('work', [
    { kind: 'person', id: personId, version: 1, name: 'Ayudante' }, helper, running, help,
  ], device, author))
  const raw = await exportCopy(db)
  const copy = readCopy(raw)
  temporary.add('apoutada-restored-' + copy.checksum)
  const restored = await restore(raw)
  expect(restored.records).toContainEqual(running)
  expect(restored.records).toContainEqual(help)
  const active = restored.records.find(row => row.id === span.id)
  check(active?.kind === 'span')
  expect(active.endedAtMs).toBeUndefined()
})

it('dos conexiones conservan la primera versión y la propuesta obsoleta', async () => {
  const { db, task, work, owner, device } = await setup()
  const other = open(db.name)
  expect(await db.records.get(task.id)).toEqual(await other.records.get(task.id))
  const issue = action('issue', task, owner, device)
  await db.save(work)
  expect(await other.save(issue)).toMatch(/otra pestaña/)
  expect(await db.records.get(task.id)).toEqual(work.rows[0])
  expect(await db.operations.get(issue.id)).toMatchObject({ state: 'conflict', rows: issue.rows })
  expect(await db.records.get(issue.rows[1].id)).toBeUndefined()
})

it('serializa inicios simultáneos para una persona en dos tareas', async () => {
  const { db, task, owner, start, device } = await setup()
  const other = open(db.name)
  const second = { ...task, id: id<'task'>() }
  const assignment = { ...owner, id: id<'assignment'>(), taskId: second.id }
  await db.save(change('create', [second, assignment], device, author))
  const secondStart = change('work', start.rows.map((row): Row => row.kind === 'span'
    ? { ...row, id: id<'span'>(), assignmentId: assignment.id }
    : { ...second, technicalState: 'runningOrPaused', version: 2 }), device, author)
  const results = await Promise.all([db.save(start), other.save(secondStart)])
  expect(results.filter(result => result === 'saved')).toHaveLength(1)
  expect(await db.records.where('kind').equals('span').count()).toBe(1)
  expect(await db.operations.where('state').equals('conflict').count()).toBe(1)
})

it('importa una vez y muestra diferencias sin sobreescribir', async () => {
  const db = open()
  const result = await importLegacy(db, example, author)
  expect(result).toMatchObject({ created: 1, before: 7200, after: 7200, undetailed: 3600 })
  const before = await db.snapshot()
  const source = before.records.find(r => r.kind === 'source')
  check(source)
  expect(JSON.parse(source.original)).toEqual(example)
  expect(before.records.filter(r => r.kind === 'material')).toHaveLength(1)
  const assignment = before.records.find(r => r.kind === 'assignment')
  check(assignment)
  expect(await db.records.get(assignment.personId)).toMatchObject({ name: example.workers[2] })
  expect(await importLegacy(db, example, author)).toMatchObject({ skipped: 1 })
  const edited = structuredClone(example)
  edited.data.jobs[0].s++
  expect((await importLegacy(db, edited, author)).differences).toHaveLength(2)
  expect(await db.snapshot()).toEqual(before)
})

it('recupera el parte de dos horas, dos filtros utilizados y una incidencia tras cerrar', async () => {
  const { db, device, work, paused, owner } = await setup()
  await db.save(work)
  await db.save(action('materials', paused, owner, device))
  await db.save(action('issue', paused, owner, device))
  db.close()
  await db.open()
  const result = await db.diagnostics(paused.id)
  expect(result).toMatchObject({ orders: 1, taskCount: 1, pending: 4, conflicts: 0,
    task: { technicalState: 'review' }, movements: 3 })
  expect(result.spans).toHaveLength(1)
  const [span] = result.spans
  check(span.endedAtMs)
  expect(span.endedAtMs - span.startedAtMs).toBe(7200000)
  expect(result.items.filter(row => row.kind === 'issue')).toHaveLength(1)
  expect(result.items.find(row => row.kind === 'material' && row.movement === 'used'))
    .toMatchObject({ quantity: 2 })
})

it('restaura copia completa dos veces en almacén independiente', async () => {
  const { db, work, task, owner, device, paused } = await setup()
  await db.save(work)
  await db.save(action('materials', paused, owner, device))
  await db.save(action('issue', paused, owner, device))
  await db.save(action('issue', task, owner, device))
  await importLegacy(db, example, author)
  const before = await db.snapshot()
  const raw = await exportCopy(db)
  const copy = readCopy(raw)
  temporary.add('apoutada-restored-' + copy.checksum)
  expect(copy.data).toEqual(before)
  expect(differences(before, await restore(raw))).toEqual([])
  expect(await restore(raw)).toEqual(before)
  expect(await db.snapshot()).toEqual(before)
})

it('rechaza formato, versión, contenido alterado y referencias rotas', async () => {
  const { db, task } = await setup()
  const raw = await exportCopy(db)
  const before = await db.snapshot()
  for (const invalid of ['{', raw.replace('"version":1', '"version":2'), raw.replace(task.orderId, 'inexistente')]) {
    await expect(restore(invalid)).rejects.toThrow()
  }
  expect(await db.snapshot()).toEqual(before)
  await db.records.delete(task.orderId)
  await expect(exportCopy(db)).rejects.toThrow(/Referencia/)
})

it('reenvío entre almacenes sin duplicar tiempos ni confirmar envío', async () => {
  const { db, creation, work } = await setup()
  const receiver = open()
  await receiver.save(creation)
  await db.save(work)
  const pending = await db.operations.get(work.id)
  check(pending)
  expect(await receiver.save(pending)).toBe('saved')
  expect(await receiver.save(pending)).toBe('duplicate')
  expect(await receiver.records.where('kind').equals('span').count()).toBe(1)
  await expect(receiver.save({ ...work, createdAtMs: work.createdAtMs + 1 })).rejects.toThrow(/repetido/)
  expect(await db.operations.get(work.id)).toMatchObject({ state: 'pending' })
})

it('confirma el guardado tras completarse la transacción y conserva referencias provisionales', async () => {
  const { db, device, task } = await setup()
  let committed = false
  db.operations.hook('creating', (_key, _op, tx) => {
    tx.on('complete', () => { committed = true })
  })
  const item: Row = {
    kind: 'material', id: id(), version: 1, taskId: task.id, movement: 'requested',
    description: 'Junta por identificar', unit: 'ud', quantity: 1, author, date: '2026-01-03',
  }
  const request = db.save(change('materials', [item], device, author))
  expect(committed).toBe(false)
  await expect(request).resolves.toBe('saved')
  expect(committed).toBe(true)
  expect(await db.records.where('date').equals(item.date).first()).toEqual(item)
  expect(await db.diagnostics(task.id)).toMatchObject({ movements: 1, pending: 2, conflicts: 0 })
})

it('dos inicios heredados incompatibles quedan para revisión sin sumar horas', async () => {
  const db = open()
  const job = { ...example.data.jobs[0], z: 1, start: 1000 }
  const input = { ...example, data: { jobs: [job, { ...job, start: 2000 }] } }
  const report = await importLegacy(db, input, author)
  expect(report).toMatchObject({ rejected: 2, created: 0, after: 0 })
  expect(await db.records.count()).toBe(0)
  const op = await db.operations.where('state').equals('conflict').first()
  expect(op?.rows.filter(r => r.kind === 'span')).toHaveLength(2)
  expect(await importLegacy(db, input, author)).toMatchObject({ skipped: 2 })
  expect(await db.operations.count()).toBe(1)
})

it('preserva cierre y tiempo offline para revisión en dos dispositivos', async () => {
  const { db, task, work, creation } = await setup()
  const other = open()
  await other.save(creation)
  const close: Change = change('close', [{ ...task, technicalState: 'finished', version: 2 }],
    await other.device(), id())
  await other.save(close)
  await db.save(work)
  expect(await other.save(work)).toMatch(/otra pestaña/)
  expect(await other.records.get(task.id)).toEqual(close.rows[0])
  expect(await other.operations.get(work.id)).toMatchObject({ state: 'conflict', rows: work.rows })
  expect(await other.records.where('kind').equals('span').count()).toBe(0)
  expect(await db.records.where('kind').equals('span').count()).toBe(1)
})

it.each([true,false])('actualización aislada con fallo = %s', async failure => {
  const { db, work, task, owner, device } = await setup()
  await db.save(work)
  await db.save(action('materials', task, owner, device))
  const before = await db.snapshot()
  const name = 'test-' + crypto.randomUUID()
  temporary.add(name)
  const original = new Dexie(name)
  connections.add(original)
  original.version(1).stores(initialTables)
  for (const key of ['records','operations','metadata'] as const) {
    await original.table(key).bulkAdd(before[key])
  }
  original.close()
  const upgraded = new Dexie(name)
  connections.add(upgraded)
  upgraded.version(1).stores(initialTables)
  upgraded.version(2).stores(tables).upgrade(async tx => {
    if (failure) {
      await tx.table('records').delete(task.id)
      throw Error('fallo de migración')
    }
  })
  if (failure) {
    await expect(upgraded.open()).rejects.toThrow()
    await original.open()
    for (const key of ['records','operations','metadata'] as const) {
      expect(await original.table(key).toArray()).toEqual(before[key])
    }
  } else {
    await upgraded.open()
    for (const key of ['records','operations','metadata'] as const) {
      expect(await upgraded.table(key).toArray()).toEqual(before[key])
    }
  }
})

it('informa de apertura sin IndexedDB', async () => {
  const isolated = new Dexie('test-' + crypto.randomUUID(), { indexedDB: undefined, IDBKeyRange: undefined })
  connections.add(isolated)
  isolated.version(1).stores(initialTables)
  await expect(isolated.open()).rejects.toMatchObject({ name: 'MissingAPIError' })
})

it('consulta por índices y detecta solapes dentro de 3000 tramos históricos', async () => {
  const { db, task, owner, span, device } = await setup()
  // Carga directa de la tabla de ensayo para aislar el coste de lectura.
  const history = Array.from({ length: 3000 }, (_, i) => ({
    ...span, id: id<'span'>(), startedAtMs: i * 60000, endedAtMs: i * 60000 + 30000,
  }))
  await db.records.bulkAdd(indexed(history, [owner]))
  const from = 1500 * 60000
  const start = performance.now()
  const all = await db.records.toArray()
  const filtered = all.filter(r => r.kind === 'span' && r.startedAtMs >= from && r.startedAtMs < from + 600000)
  const scanned = performance.now()
  const matches = await db.records.where('startedAtMs').between(from, from + 600000).toArray()
  const queried = performance.now()
  expect(matches).toHaveLength(10)
  expect(matches).toEqual(expect.arrayContaining(filtered))
  expect(await db.records.where('orderId').equals(task.orderId).first()).toEqual(task)
  expect(await db.records.where('personId').equals(owner.personId).first()).toEqual(owner)
  expect(await db.records.where('technicalState').equals('pending').count()).toBe(1)
  const next = { ...task, version: 2, technicalState: 'runningOrPaused' } as const
  const save = (offset: number) => db.save(change('work', [next, {
    ...span, startedAtMs: from + offset, endedAtMs: from + offset + 30000,
  }], device, author))
  const validating = performance.now()
  expect(await save(1)).toMatch(/incompatibles/)
  expect(await save(30001)).toMatch(/incompatibles/)
  expect(await save(30000)).toBe('saved')
  const elapsed = performance.now() - validating
  expect((await db.diagnostics(task.id)).spans).toHaveLength(3001)
  console.info('fake-indexeddb (ms): lectura completa, índice, tres escrituras',
    Math.round(scanned - start), Math.round(queried - scanned), Math.round(elapsed))
}, 15000)

const ten = Date.UTC(2026, 11, 31, 10)

// Serialización del esquema 2, sin llamar al exportador nuevo.
function previousCopy(data: Awaited<ReturnType<Workshop['snapshot']>>) {
  const prior = { format: 'apoutada-synthetic', version: 1, schema: 2, exportedAtMs: ten, data }
  const input = canonical(prior)
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619)
  return JSON.stringify({ ...prior, checksum: (hash >>> 0).toString(16).padStart(8, '0') })
}

it('actualiza esquema 2 con conflictos y saldos, revierte un fallo y restaura la copia anterior', async () => {
  const { db, device, owner, task, work } = await setup()
  const span = work.rows.find(r => r.kind === 'span')
  check(span)
  const historical = { ...span, costDestinationId: id<'destination'>() }
  await db.save({ ...work, rows: [work.rows[0], historical] })
  await db.save(action('issue', task, owner, device))
  await importLegacy(db, example, author)
  const snapshot = await db.snapshot()
  const raw = previousCopy(snapshot)
  temporary.add('apoutada-restored-' + readCopy(raw).checksum)
  await expect(restore(raw.replace('Ensayo', 'Cambio'))).rejects.toThrow()
  expect(await restore(raw)).toEqual(snapshot)
  expect(await restore(raw)).toEqual(snapshot)
  const name = 'test-' + crypto.randomUUID()
  temporary.add(name)
  const old = new Dexie(name)
  connections.add(old)
  old.version(2).stores(tables)
  for (const key of ['records','operations','metadata'] as const) {
    await old.table(key).bulkAdd(snapshot[key])
  }
  old.close()
  const failing = open(name)
  failing.records.hook('updating', () => { throw Error('fallo inyectado') })
  await expect(failing.open().then(() => true)).rejects.toThrow()
  failing.close()
  await old.open()
  expect(old.verno).toBe(2)
  for (const key of ['records','operations','metadata'] as const) {
    expect(await old.table(key).toArray()).toEqual(snapshot[key])
  }
  old.close()
  const upgraded = open(name)
  await upgraded.open()
  expect(upgraded.verno).toBe(3)
  expect(await upgraded.snapshot()).toEqual(snapshot)
  expect(await upgraded.neighbors(owner.personId, span.startedAtMs)).toEqual([historical])
  expect(classification(historical)).toBe('pending')
  const tampered = { ...historical, workerKey: 'otro' }
  expect(() => indexed([tampered], [owner])).toThrow()
})

it('una incidencia histórica exige revisión aun con ampliación aceptada y sin exceso', async () => {
  const { db, task, device, work, paused } = await setup()
  await db.save(work)
  // Estado previo válido del bloque B. La resolución comercial ya existe.
  await db.records.add({ kind: 'issue', id: id(), version: 1, taskId: task.id, status: 'resolved',
    note: 'Anterior', extension: { status: 'accepted', amount: { seconds: 10800, unit: 'duration' } } })
  const finish = (technicalState: 'finished' | 'review') => db.save(change('close',
    [{ ...paused, version: 3, paused: false, technicalState }], device, author))
  expect(await finish('finished')).toMatch(/review/)
  expect(await db.records.get(task.id)).toEqual(paused)
  expect(await finish('review')).toBe('saved')
})

it('sin previsión cierra y con unidad heredada desconocida queda bloqueada', async () => {
  const { db, task, device } = await setup()
  expect(await db.save(change('close', [{ ...task, technicalState: 'finished', version: 2 }],
    device, author))).toBe('saved')
  const job = { ...example.data.jobs[0], z: 1, issues: [], h: 2 }
  await importLegacy(db, { ...example, data: { jobs: [job] } }, author)
  const old = await db.records.where('technicalState').equals('runningOrPaused').first()
  check(old?.kind === 'task')
  expect(await db.save(change('close', [{ ...old, version: 2, technicalState: 'finished' }],
    device, author))).toMatch(/unidad/)
})

it('fallo durante la pausa conserva propuesta, identidad e instante al reintentar', async () => {
  const { db, stop, tracked } = await running()
  const fail = () => { throw Error('fallo inyectado') }
  db.operations.hook('creating', fail)
  await expect(db.save(stop)).rejects.toThrow()
  expect(await db.records.get(tracked.id)).toEqual(tracked)
  expect(await db.operations.get(stop.id)).toBeUndefined()
  db.operations.hook('creating').unsubscribe(fail)
  expect(await db.save(stop)).toBe('saved')
  expect(await db.operations.get(stop.id)).toMatchObject(stop)
  expect(await db.records.get(tracked.id)).toMatchObject({ endedAtMs: noon })
})
const noon = ten + 7200000
const five = noon + 18000000

it('pausa incompatible preserva la petición, el cierre y el tramo nuevo tras reapertura y copia', async () => {
  const { db, other, stop, active, tracked, device } = await running()
  const later = { ...tracked, endedAtMs: noon + 3600000, version: 2 }
  await other.save(change('pause', [{ ...active, paused: true, version: 3 }, later], device, author))
  const resumed = { ...tracked, id: id<'span'>(), startedAtMs: noon + 7200000 }
  await other.save(change('work', [{ ...active, version: 4 }, resumed], device, author))
  const result = await db.save(stop)
  expect(result).toMatch(/pestaña/)
  expect(await db.save(stop)).toBe(result)
  other.close()
  db.close()
  await db.open()
  const data = await db.diagnostics(active.id)
  expect(data.disputed).toHaveLength(1)
  expect(data.disputed[0]).toMatchObject(stop)
  expect(data.spans).toContainEqual(later)
  expect(data.spans).toContainEqual(resumed)
  expect(credited(data.spans, data.disputed, five)).toEqual({ confirmed: 7200000, provisional: 14400000 })
  const raw = await exportCopy(db)
  temporary.add('apoutada-restored-' + readCopy(raw).checksum)
  const copy = await restore(raw)
  expect(credited(copy.records.filter(r => r.kind === 'span'), copy.operations, five))
    .toEqual({ confirmed: 7200000, provisional: 14400000 })
})

it('un conflicto pendiente sobre el mismo tramo abierto separa dos horas y cinco provisionales', async () => {
  const { db, stop, active } = await running()
  const stale = { ...stop, rows: [{ ...active, version: 1, paused: true }, stop.rows[1]] }
  expect(await db.save(stale)).toMatch(/pestaña/)
  db.close()
  await db.open()
  const { spans, disputed } = await db.diagnostics(active.id)
  expect(credited(spans, disputed, five)).toEqual({ confirmed: 7200000, provisional: 18000000 })
})

it.each(['pause','issue'] as const)('%s detiene solo a quien comunica', async type => {
  const { db, stop, active, tracked, device } = await running()
  const personId = id<'person'>()
  const assignmentId = id<'assignment'>()
  const helper = { ...tracked, id: id<'span'>(), assignmentId }
  const task = { ...active, version: 3 }
  await db.save(change('work', [task, { kind: 'person', version: 1, id: personId, name: 'Ayuda' },
    { kind: 'assignment', id: assignmentId, version: 1, taskId: task.id, personId }, helper], device, author))
  const notice: Row = { kind: 'issue', id: id(), version: 1, taskId: task.id,
    status: 'open', note: 'Prueba', extension: { status: 'pending', amount: { seconds: 0, unit: 'duration' } } }
  const op = type === 'pause' ? stop : change('issue', [
    { ...task, technicalState: 'review', version: 4 }, stop.rows[1], notice,
  ], device, author)
  expect(await db.save(op)).toBe('saved')
  expect(await db.records.get(helper.id)).toEqual(helper)
  expect(await db.records.get(tracked.id)).toMatchObject({ endedAtMs: noon })
  expect(await db.records.get(task.id)).toMatchObject({
    paused: false, technicalState: type === 'pause' ? 'runningOrPaused' : 'review',
  })
  if (type === 'issue') expect(await db.records.get(notice.id)).toEqual(notice)
})

it.each(['used','returned'] as const)('concurrencia contra retirada: %s', async movement => {
  const { db, task, device, owner } = await setup()
  const other = open(db.name)
  const row = action('materials', task, owner, device).rows[0]
  check(row.kind === 'material')
  const { exampleLot, ...withdrawal } = row
  const save = (target: Workshop, ...rows: Row[]) => target.save(change('materials', rows, device, author))
  await save(db, withdrawal)
  const link = { ...withdrawal, relatedId: withdrawal.id, movement, quantity: 2 }
  const results = await Promise.all([db,other].map(target => save(target, { ...link, id: id<'material'>() })))
  expect(results.filter(r => r === 'saved')).toHaveLength(1)
  expect(await db.records.where('relatedId').equals(withdrawal.id).count()).toBe(1)
  expect(await db.operations.where('state').equals('conflict').count()).toBe(1)
  const another = { ...withdrawal, id: id<'material'>() }
  expect(await save(db, another, { ...link, relatedId: another.id, id: id<'material'>() })).toBe('saved')
  if (movement === 'used') {
    const stored = (await db.diagnostics(task.id)).items
    expect(stored.reduce((n,r) => r.kind === 'material' && r.movement === 'used' ? n + r.quantity : n, 0)).toBe(4)
  }
  expect(await save(db, another)).toMatch(/pestaña/)
  for (const patch of [{ unit: 'kg' }, { reference: 'OTRA' }, { movement: 'requested' as const }]) {
    expect(await save(db, { ...link, ...patch, id: id<'material'>(), quantity: 1 })).not.toBe('saved')
  }
  expect(await save(db, ...[1,2].map(() => ({ ...link, id: id<'material'>(), quantity: 1 })))).toMatch(/superan/)
})

it.each([8999000,8999999,9000000])('cierre con previsión de dos horas y %i ms', async ms => {
  const db = open()
  const creation = sample(await db.device())
  const task = creation.rows.find(r => r.kind === 'task')
  const owner = creation.rows.find(r => r.kind === 'assignment')
  check(task && owner)
  task.forecast = { seconds: 7200, unit: 'personTime' }
  await db.save(creation)
  const work = action('work', task, owner, creation.deviceId)
  const span = work.rows.find(r => r.kind === 'span')
  const paused = work.rows.find(r => r.kind === 'task')
  check(span && paused)
  await db.save({ ...work, rows: [paused, { ...span, startedAtMs: ten, endedAtMs: ten + ms }] })
  const finish = (technicalState: 'finished' | 'review') => db.save(change('close',
    [{ ...paused, version: 3, paused: false, technicalState }], creation.deviceId, author))
  if (ms < 9000000) expect(await finish('finished')).toBe('saved')
  else {
    expect(await finish('finished')).toMatch(/review/)
    expect(await finish('review')).toBe('saved')
  }
})

it.each([2,4])('estado heredado %i bloquea arranque con versión correcta', async z => {
  const db = open()
  await importLegacy(db, { ...example, data: { jobs: [{ ...example.data.jobs[0], z }] } }, author)
  const task = await db.records.where('kind').equals('task').first()
  check(task?.kind === 'task')
  const op = change('work', [{ ...task, version: 2, technicalState: 'runningOrPaused' }], await db.device(), author)
  expect(await db.save(op)).not.toBe('saved')
  expect(await db.records.get(task.id)).toEqual(task)
  await expect(db.save({ ...op, type: 'import' })).rejects.toThrow()
})

it('separa fechas fiables, fracciones, saldos sin entradas y exceso de detalle', async () => {
  const spans = [['2026-01-03',3600,'Manual'],['2026-01-03',3600,'Saldo inicial de demo']]
  const job = { ...example.data.jobs[0], spans }
  const input = { ...example, data: { jobs: [job] } }
  const db = open()
  expect(await importLegacy(db, input, author)).toMatchObject({ after: 7200, undetailed: 3600, initial: 3600, reliable: 3600 })
  expect(await importLegacy(db, input, author)).toMatchObject({ skipped: 1 })
  job.spans = []
  expect(convert(input).undetailed).toBe(7200)
  job.spans = [['2026-01-03',7200.125,'Contador']]
  expect(convert(input)).toMatchObject({ after: 7200, reliable: 7200.125, undetailed: 0 })
  expect(convert(input).warnings.join()).toContain('Diferencia')
})

it('destino económico separado de sociedad y actividad', async () => {
  const { db, tracked, stop } = await running()
  expect(classification(tracked)).toBe('known')
  expect(classification({ ...tracked, costDestinationId: undefined })).toBe('pending')
  expect(classification({ ...tracked, costDestinationId: id() })).toBe('pending')
  const incoherent = { ...tracked, version: 2, endedAtMs: noon, costDestinationId: id<'destination'>() }
  await expect(db.save({ ...stop, rows: [stop.rows[0], incoherent] })).rejects.toThrow()
  expect(await db.records.get(tracked.id)).toMatchObject({ costDestinationId: demoDestination })
})


async function running() {
  const { db, start, pause, task, span, device, owner } = await setup()
  const other = open(db.name)
  const active = { ...task, technicalState: 'runningOrPaused', paused: false, version: 2 } as const
  const tracked = { ...span, startedAtMs: ten, endedAtMs: undefined }
  await db.save({ ...start, rows: [active, tracked] })
  const stop = { ...pause, createdAtMs: noon, rows: [
    { ...active, version: 3, paused: true }, { ...tracked, version: 2, endedAtMs: noon },
  ] }
  return { db, other, stop, active, tracked, device, owner }
}

it('pausa a las 12 tras editar título en otra conexión', async () => {
  const { db, other, stop, active, tracked, device } = await running()
  await other.save(change('work', [{ ...active, title: 'Editado', version: 3 }], device, author))
  const result = await db.save(stop)
  db.close()
  other.close()
  await db.open()
  const saved = await db.records.get(tracked.id)
  check(saved?.kind === 'span')
  expect([result, (saved.endedAtMs ?? five) - ten]).toEqual(['saved',7200000])
  expect(await db.records.get(active.id)).toMatchObject({ title: 'Editado', paused: true })
  expect(await db.save(stop)).toBe('duplicate')
  expect(await db.operations.get(stop.id)).toMatchObject({ createdAtMs: noon, authorId: author, deviceId: device })
  const raw = await exportCopy(db)
  temporary.add('apoutada-restored-' + readCopy(raw).checksum)
  expect(await restore(raw)).toEqual(await db.snapshot())
})

it('un único ejemplo de filtros por tarea entre conexiones', async () => {
  const { db, task, device, owner } = await setup()
  const other = open(db.name)
  const stale = await other.records.get(task.id)
  check(stale?.kind === 'task')
  const a = action('materials', task, owner, device)
  const b = action('materials', stale, owner, device)
  expect(a.id).not.toBe(b.id)
  await db.save(a)
  expect(await other.save(b)).toBe('duplicate')
  expect(await db.operations.get(a.id)).toMatchObject({ state: 'pending', rows: a.rows })
  expect(await db.records.get(task.id)).toEqual(task)
  expect(await other.records.where('relatedId').equals(a.rows[0].id).count()).toBe(2)
  const items = (await db.diagnostics(task.id)).items
  expect(items.filter(r => r.kind === 'material' && r.movement === 'used')
    .reduce((n,r) => n + (r.kind === 'material' ? r.quantity : 0), 0)).toBe(2)
})

it('tarea terminada protegida frente a inicio ordinario', async () => {
  const { db, task, device, work, paused } = await setup()
  await db.save(change('close', [{ ...task, version: 2, technicalState: 'finished' }], device, author))
  await db.save({ ...work, rows: [{ ...paused, version: 3 }, work.rows[1]] })
  expect(await db.records.get(task.id)).toMatchObject({ technicalState: 'finished' })
})

it('saldo inicial de demo sin fecha fiable', () => {
  const jobs = [6140,2700,2150,3600,3600].map(s => ({ ...example.data.jobs[0], s,
    spans: [['2026-12-31', s, 'Saldo inicial de demo']] }))
  const report = convert({ ...example, data: { jobs } })
  expect([report.after, report.undetailed]).toEqual([18190,18190])
})

it('el cambio de origen no consolida una instantánea idéntica', async () => {
  const db = open()
  await importLegacy(db, example, author)
  const second = { ...example, origin: 'otro' }
  expect(await importLegacy(db, second, author)).toMatchObject({ rejected: 1, created: 0 })
  expect(await importLegacy(db, second, author)).toMatchObject({ skipped: 1 })
  expect(await db.operations.where('state').equals('conflict').count()).toBe(1)
  expect((await db.diagnostics('')).balance).toBe(7200)
  expect(await db.records.where('kind').equals('order').count()).toBe(1)
})
