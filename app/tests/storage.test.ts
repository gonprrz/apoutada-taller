import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it } from 'vitest'
import { differences, exportCopy, readCopy, restore } from '../src/backup/copy'
import { action, author, sample } from '../src/features/diagnostics/samples'
import { example, importLegacy } from '../src/migration/legacy'
import { check } from '../src/storage/check'
import { change, id, type Change, type Row } from '../src/storage/contract'
import { errorMessage, initialTables, tables, Workshop } from '../src/storage/database'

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
  await db.records.bulkAdd(history)
  const from = 1500 * 60000
  const start = performance.now()
  const all = await db.records.toArray()
  const filtered = all.filter(r => r.kind === 'span' && r.startedAtMs >= from && r.startedAtMs < from + 600000)
  const scanned = performance.now()
  const indexed = await db.records.where('startedAtMs').between(from, from + 600000).toArray()
  const queried = performance.now()
  expect(indexed).toHaveLength(10)
  expect(indexed).toEqual(expect.arrayContaining(filtered))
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
