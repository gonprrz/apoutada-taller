import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { indexed, Workshop } from '../src/storage/database'
import { id, change, type Row } from '../src/storage/contract'
import { author } from '../src/features/diagnostics/samples'

// Activación explícita desde storage.test.ts. Mismos 3000 intervalos en cada caso.
async function measure(count: number, workers: number) {
  const db = new Workshop('bench-' + crypto.randomUUID())
  try {
    const begin = performance.now()
    const device = await db.device()
    const people = Array.from({ length: workers }, () => id<'person'>())
    const assignments = Array.from({ length: count }, () => id<'assignment'>())
    const orderId = id<'order'>()
    const rows: Row[] = [{ id: orderId, kind: 'order', boat: 'Ensayo', version: 1 }]
    for (const person of people) rows.push({ kind: 'person', id: person, name: 'Prueba', version: 1 })
    const tasks = assignments.map((key, i) => {
      const task = { id: id<'task'>(), orderId, kind: 'task', title: 'Histórico',
        technicalState: 'runningOrPaused', paused: true, version: 1 } as const
      rows.push(task, { kind: 'assignment', id: key, personId: people[i % workers], taskId: task.id, version: 1 })
      return task
    })
    for (let i = 0; i < 3000; i++) {
      rows.push({ kind: 'span', id: id<'span'>(), assignmentId: assignments[i % count],
        version: 1, startedAtMs: i * 60000, endedAtMs: i * 60000 + 30000, costDestinationId: id() })
    }
    await db.records.bulkAdd(indexed(rows))
    const ready = performance.now()
    await db.neighbors(people[0], 180000000)
    const queried = performance.now()
    const task = { ...tasks[0], version: 2, paused: false }
    const span = { kind: 'span', id: id<'span'>(), assignmentId: assignments[0],
      version: 1, startedAtMs: 179970000, costDestinationId: id<'destination'>() } as const
    const save = (start: number) => db.save(change('work', [task, { ...span, startedAtMs: start }], device, author))
    expect(await save(workers === 1 ? 179950000 : 174010000)).toMatch(/incompatibles/)
    const overlap = performance.now()
    expect(await save(span.startedAtMs)).toBe('saved')
    const started = performance.now()
    expect(await db.save(change('pause', [{ ...task, version: 3, paused: true },
      { ...span, version: 2, endedAtMs: 180000000 }], device, author))).toBe('saved')
    return [ready - begin, queried - ready, overlap - queried, started - overlap, performance.now() - started]
  } finally { await db.delete() }
}

if (import.meta.env.VITE_MEASURE === '1') {
  it.each([[1,1],[1000,1],[1000,100]])('%i asignaciones, %i personas', async (count, workers) => {
    const runs: number[][] = []
    for (let i = 0; i < 3; i++) runs.push(await measure(count, workers))
    console.info(count, workers, runs[0].map((_,i) =>
      runs.map(run => run[i]).sort((a,b) => a-b)[1].toFixed(2)))
  }, 90000)
}
