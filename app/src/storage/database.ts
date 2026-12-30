import Dexie, { type Table } from 'dexie'
import { canonical, check, validateChange } from './check'
import { id, schema, type Change, type Operation, type Row, type Meta } from './contract'
import { relations } from './integrity'

export const activeName = 'apoutada-dev-b'
export const initialTables = {
  records: 'id,kind,personId,assignmentId,taskId,&origin',
  operations: 'id,state',
  metadata: 'key',
}
export const tables = {
  ...initialTables,
  records: initialTables.records + ',orderId,technicalState,date,startedAtMs,[taskId+kind],[assignmentId+startedAtMs]',
}
export class Workshop extends Dexie {
  declare records: Table<Row, string>
  declare operations: Table<Operation, string>
  declare metadata: Table<Meta, string>

  constructor(name = activeName, blocked?: () => void) {
    super(name)
    this.version(1).stores(initialTables)
    this.version(schema).stores(tables)
    this.on('blocked', () => blocked?.())
  }

  async device() {
    return this.transaction('rw', this.metadata, async () => {
      const prior = await this.metadata.get('device')
      if (prior) return prior.value
      const value = id<'device'>()
      await this.metadata.add({ key: 'device', value })
      return value
    })
  }

  snapshot() {
    return this.transaction('r', this.tables, async () => ({
      records: await this.records.toArray(),
      operations: await this.operations.toArray(),
      metadata: await this.metadata.toArray(),
    }))
  }

  diagnostics(selected: string) {
    return this.transaction('r', this.records, this.operations, async () => {
      const kind = (value: Row['kind']) => this.records.where('kind').equals(value)
      const tasks = (await kind('task').toArray()).filter(r => r.kind === 'task').filter(t => !t.sourceId)
      const task = tasks.find(t => t.id === selected) ?? tasks[0]
      const orders = await this.records.bulkGet([...new Set(tasks.map(t => t.orderId))])
      const labels = new Map(orders.filter(o => o?.kind === 'order').map(o => [o.id, o.boat]))
      const items = task ? await this.records.where('taskId').equals(task.id).toArray() : []
      const spans = (await kind('span').toArray()).filter(r => r.kind === 'span')
      const balance = (await kind('balance').toArray()).reduce((sum, row) =>
        sum + (row.kind === 'balance' ? row.seconds : 0), 0)
      return {
        tasks, task, labels, items, spans, balance,
        orders: await kind('order').count(), taskCount: await kind('task').count(),
        movements: await kind('material').count(),
        pending: await this.operations.where('state').equals('pending').count(),
        conflicts: await this.operations.where('state').equals('conflict').count(),
      }
    })
  }

  // El histórico ya validado no se solapa. Basta el vecino anterior y el
  // siguiente de cada asignación. Un contador abierto es siempre el último.
  private async context(rows: Row[]) {
    const seen = new Map<string, Row>(rows.map(row => [row.id, row]))
    const add = (row: Row | undefined) => {
      if (row && !seen.has(row.id)) seen.set(row.id, row)
    }
    const intervals = (key: string) => this.records.where('[assignmentId+startedAtMs]')
      .between([key, 0], [key, Infinity], true, true)
    for (const row of rows) {
      if (row.kind === 'task' && row.version > 1) {
        const keys = await this.records.where('[taskId+kind]').equals([row.id, 'assignment']).primaryKeys()
        for (const key of keys) {
          const last = await intervals(key).last()
          if (last?.kind === 'span' && last.endedAtMs === undefined) add(last)
        }
      }
      if (row.kind === 'span') {
        const owner = seen.get(row.assignmentId) ?? await this.records.get(row.assignmentId)
        if (owner?.kind === 'assignment') {
          const keys = await this.records.where('personId').equals(owner.personId).primaryKeys()
          for (const key of keys) {
            const index = this.records.where('[assignmentId+startedAtMs]')
            const start = [key, row.startedAtMs]
            add(await index.between([key, 0], start).last())
            const next = await index.between(start, [key, Infinity]).limit(2).toArray()
            next.forEach(add)
          }
        }
      }
    }
    // El iterador de Map incluye las referencias añadidas durante el recorrido.
    for (const row of seen.values()) {
      const refs = [
        'taskId' in row && row.taskId, 'orderId' in row && row.orderId,
        'personId' in row && row.personId, 'assignmentId' in row && row.assignmentId,
        row.sourceId, row.kind === 'material' && row.relatedId, row.kind === 'span' && row.correctionOf,
      ]
      for (const ref of refs) {
        if (typeof ref === 'string' && !seen.has(ref)) add(await this.records.get(ref))
      }
    }
    return [...seen.values()]
  }

  async save(input: Change) {
    // El receptor conserva el contenido y determina su propio estado local.
    const { id, type, authorId, deviceId, createdAtMs, rows } = structuredClone(input)
    const op = { id, type, authorId, deviceId, createdAtMs, rows }
    validateChange(op)
    return this.transaction('rw', this.records, this.operations, async () => {
      const prior = await this.operations.get(op.id)
      if (prior) {
        const { state, reason, ...original } = prior
        check(canonical(original) === canonical(op), 'ID de operación repetido con contenido distinto')
        return state === 'conflict' ? reason ?? 'Conflicto pendiente de revisión' : 'duplicate'
      }
      const existing = await this.records.bulkGet(op.rows.map(r => r.id))
      let conflict: string | undefined
      for (const [i, row] of op.rows.entries()) {
        const old = existing[i]
        if (row.version !== (old?.version ?? 0) + 1) {
          conflict = 'Este registro ha cambiado en otra pestaña'
          continue
        }
        if (old) {
          check(old.kind === row.kind && old.sourceId === row.sourceId)
          if (old.kind === 'span' && row.kind === 'span') {
            check(old.endedAtMs === undefined && row.endedAtMs !== undefined &&
              old.startedAtMs === row.startedAtMs && old.assignmentId === row.assignmentId &&
              old.costDestinationId === row.costDestinationId)
          } else if (old.kind === 'task' && row.kind === 'task') {
            check(old.orderId === row.orderId)
          } else {
            check(old.kind === 'issue' && row.kind === 'issue' && old.taskId === row.taskId)
          }
        }
      }
      const context = await this.context(op.rows)
      const temporalConflict = relations(context)
      const byId = new Map<string, Row>(context.map(row => [row.id, row]))
      const tasks = new Set(op.rows.filter(row => row.kind === 'task').map(row => row.id))
      for (const span of op.rows.filter(row => row.kind === 'span')) {
        const owner = byId.get(span.assignmentId)
        check(owner?.kind === 'assignment')
        check(tasks.has(owner.taskId),
          'El tramo requiere la versión de su tarea')
      }
      conflict ??= temporalConflict
      if (conflict) {
        await this.operations.add({ ...op, state: 'conflict', reason: conflict })
        return conflict
      }
      await this.records.bulkPut(op.rows)
      await this.operations.add({ ...op, state: 'pending' })
      return 'saved'
    })
  }
}

export function errorMessage(error: unknown) {
  const messages: Record<string, string> = {
    QuotaExceededError: 'Sin espacio. Libera espacio y reintenta el guardado.',
    AbortError: 'Transacción cancelada. Reintenta el guardado.',
    MissingAPIError: 'IndexedDB no disponible en este dispositivo.',
    VersionError: 'Versión incompatible. Cierra las otras pestañas y actualiza la aplicación.',
    OpenFailedError: 'Fallo de apertura de IndexedDB. Comprueba los permisos.',
  }
  return error instanceof Error ? messages[error.name] ?? error.message : 'Error de almacenamiento'
}
