import Dexie, { type Table } from 'dexie'
import { canonical, check, validateChange } from './check'
import { id, schema, type Change, type Operation, type Row, type Meta } from './contract'
import { relations, materialConflict } from './integrity'
import { compatiblePause, transition, hasDispute } from '../domain/transitions'
import { stageImport } from '../migration/legacy'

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
export const indexedTables = {
  ...tables,
  records: tables.records + ',[workerKey+startedAtMs],relatedId',
}

type Stored = Row & { workerKey?: string }

// Índice físico derivado. La asignación sigue siendo la única fuente de identidad.
export function indexed(rows: Row[], references: Row[] = rows): Stored[] {
  const people = new Map(references.filter(r => r.kind === 'assignment').map(r => [r.id, r.personId]))
  return rows.map(row => {
    check(!('workerKey' in row), 'Clave derivada inesperada')
    if (row.kind !== 'span') return row
    const workerKey = people.get(row.assignmentId)
    check(workerKey, 'Asignación inexistente')
    return { ...row, workerKey }
  })
}

export class Workshop extends Dexie {
  declare records: Table<Row, string>
  declare operations: Table<Operation, string>
  declare metadata: Table<Meta, string>

  constructor(name = activeName, blocked?: () => void) {
    super(name)
    this.version(1).stores(initialTables)
    this.version(2).stores(tables)
    this.version(schema).stores(indexedTables).upgrade(async tx => {
      const records = tx.table<Row, string>('records')
      const owners = await records.where('kind').equals('assignment').toArray()
      const spans = await records.where('kind').equals('span').toArray()
      await records.bulkPut(indexed(spans, owners))
    })
    this.records.hook('reading', (row: Stored | undefined) => {
      if (row) delete row.workerKey
      return row
    })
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

  async neighbors(person: string, startMs: number) {
    const index = this.records.where('[workerKey+startedAtMs]')
    const start = [person, startMs]
    const before = await index.between([person, 0], start).last()
    const after = await index.between(start, [person, Infinity]).limit(2).toArray()
    return before ? [before, ...after] : after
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
      const disputed = await this.operations.where('state').equals('conflict').toArray()
      return {
        tasks, task, labels, items, spans, balance, disputed,
        orders: await kind('order').count(), taskCount: await kind('task').count(),
        movements: await kind('material').count(),
        pending: await this.operations.where('state').equals('pending').count(),
        conflicts: disputed.length,
      }
    })
  }

  // El histórico ya validado no se solapa. Basta el vecino anterior y el
  // siguiente de cada asignación. Un contador abierto es siempre el último.
  private async context(rows: Row[], closing: boolean) {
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
          if (closing) (await intervals(key).toArray()).forEach(add)
          else {
            const last = await intervals(key).last()
            if (last?.kind === 'span' && last.endedAtMs === undefined) add(last)
          }
        }
        if (closing) {
          const issues = await this.records.where('[taskId+kind]').equals([row.id, 'issue']).toArray()
          issues.forEach(add)
        }
      }
      if (row.kind === 'material' && row.relatedId) {
        const linked = await this.records.where('relatedId').equals(row.relatedId).toArray()
        linked.forEach(add)
      }
      if (row.kind === 'span') {
        const owner = seen.get(row.assignmentId) ?? await this.records.get(row.assignmentId)
        if (owner?.kind === 'assignment') {
          const neighbors = await this.neighbors(owner.personId, row.startedAtMs)
          neighbors.forEach(add)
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

  private transitions(op: Change, existing: (Row | undefined)[], context: Row[]) {
    const { rows, type } = op
    const tasks = rows.filter(r => r.kind === 'task')
    const spans = rows.filter(r => r.kind === 'span')
    const issues = rows.filter(r => r.kind === 'issue')
    if (type === 'materials') {
      check(rows.every(r => r.kind === 'material' && !!r.exampleLot === !!op.exampleLot))
      return
    }
    check(!rows.some(r => r.kind === 'material'))
    if (type === 'create') {
      check(existing.every(old => !old) && !spans.length && !issues.length &&
        tasks.every(t => t.technicalState === 'pending' && !t.paused))
      return
    }
    check(tasks.length === 1)
    const next = tasks[0]
    const old = existing[rows.indexOf(next)]
    check(old?.kind === 'task')
    check(old.waitingSeconds === next.waitingSeconds && canonical(old.forecast) === canonical(next.forecast),
      'La previsión y la espera requieren una revisión independiente')
    check(type === 'issue' ? issues.length === 1 && issues[0].taskId === next.id : !issues.length)
    const stopping = spans.length === 1 && spans[0].endedAtMs !== undefined &&
      existing[rows.indexOf(spans[0])]?.kind === 'span'
    if (type === 'pause' || (type !== 'work' && spans.length)) check(stopping, 'Falta el tramo activo original')
    const owners = new Set(context.filter(r => r.kind === 'assignment')
      .filter(r => r.taskId === next.id).map(a => a.id))
    const relevant = context.filter(r => r.kind === 'span').filter(s => owners.has(s.assignmentId))
    if (type === 'work' && spans.some(row => row.version !== 1)) return 'Use una pausa para detener el tramo'
    return transition(type, old, next, relevant, context, stopping, spans.length > 0)
  }

  importSnapshot(input: unknown, author: Change['authorId']) {
    return stageImport(this, input, author, proposal => this.persist(proposal))
  }

  async save(input: Change) {
    check(input.type !== 'import' && input.type !== 'journey' &&
      !input.rows.some(r => r.kind === 'source' || r.kind === 'balance' || r.kind === 'day'),
      'Use el importador de instantáneas')
    return this.persist(input)
  }

  private async persist(input: Change) {
    // El receptor conserva el contenido y determina su propio estado local.
    const { id, type, authorId, deviceId, createdAtMs, rows } = structuredClone(input)
    const op: Change = { id, type, authorId, deviceId, createdAtMs, rows }
    if (input.exampleLot) op.exampleLot = true
    validateChange(op)
    return this.transaction('rw', this.records, this.operations, async () => {
      const prior = await this.operations.get(op.id)
      if (prior) {
        const { state, reason, requestedRows, ...original } = prior
        check(canonical({ ...original, rows: requestedRows ?? original.rows }) === canonical(op) ||
          canonical(original) === canonical(op), 'ID de operación repetido con contenido distinto')
        return state === 'conflict' ? reason ?? 'Conflicto pendiente de revisión' : 'duplicate'
      }
      const existing = await this.records.bulkGet(op.rows.map(r => r.id))
      const request = structuredClone(rows)
      let conflict: string | undefined
      if (op.exampleLot) {
        const first = rows.find(row => row.kind === 'material')
        check(first && rows.every(r => r.kind === 'material' && r.taskId === first.taskId))
        const previous = await this.records.where('[taskId+kind]').equals([first.taskId, 'material'])
          .filter(r => r.kind === 'material' && r.exampleLot === true).first()
        if (previous) return 'duplicate'
      }
      for (const [i, row] of op.rows.entries()) {
        const old = existing[i]
        if (type === 'pause' && old?.kind === 'task' && row.kind === 'task' && compatiblePause(old, row)) {
          row.title = old.title
          row.version = old.version + 1
        }
        if (row.version !== (old?.version ?? 0) + 1) {
          conflict = 'Este registro ha cambiado en otra pestaña'
          continue
        }
        if (old) {
          check(old.kind === row.kind && old.sourceId === row.sourceId)
          if (old.kind === 'span' && row.kind === 'span') {
            check(old.endedAtMs === undefined && row.endedAtMs !== undefined &&
              old.startedAtMs === row.startedAtMs && old.assignmentId === row.assignmentId &&
              old.costDestinationId === row.costDestinationId &&
              old.activityId === row.activityId && old.companyId === row.companyId)
          } else if (old.kind === 'task' && row.kind === 'task') {
            check(old.orderId === row.orderId)
          } else {
            check(old.kind === 'issue' && row.kind === 'issue' && old.taskId === row.taskId)
          }
        }
      }
      const context = await this.context(op.rows, type === 'close')
      const byId = new Map<string, Row>(context.map(row => [row.id, row]))
      const tasks = new Set(op.rows.filter(row => row.kind === 'task').map(row => row.id))
      for (const span of op.rows.filter(row => row.kind === 'span')) {
        const owner = byId.get(span.assignmentId)
        check(owner?.kind === 'assignment')
        check(tasks.has(owner.taskId),
          'El tramo requiere la versión de su tarea')
      }
      if (type !== 'import' && !conflict) {
        if (type === 'close') {
          const disputed = await this.operations.where('state').equals('conflict').toArray()
          if (hasDispute(context, disputed)) conflict = 'Tiempo discutido. Revisar con Borja.'
        }
        conflict ??= this.transitions(op, existing, context)
        conflict ??= materialConflict(context, rows)
      }
      conflict ??= relations(context)
      if (conflict) {
        await this.operations.add({ ...op, rows: request, state: 'conflict', reason: conflict })
        return conflict
      }
      await this.records.bulkPut(indexed(op.rows, context))
      const saved: Operation = { ...op, state: 'pending' }
      if (canonical(request) !== canonical(rows)) saved.requestedRows = request
      await this.operations.add(saved)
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
