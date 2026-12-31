import { canonical, check, instant, object, text, validate, validateChange } from '../storage/check'
import { indexed, Workshop } from '../storage/database'
import { schema, type Meta, type Operation, type Row } from '../storage/contract'
import { relations } from '../storage/integrity'
import { convert } from '../migration/legacy'

type Snapshot = { records: Row[]; operations: Operation[]; metadata: Meta[] }

// FNV-1a sobre unidades UTF-16. Solo detecta corrupción accidental.
function checksum(data: unknown) {
  const serialized = canonical(data)
  let hash = 2166136261
  for (let i = 0; i < serialized.length; i++) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function integrity(data: unknown): asserts data is Snapshot {
  object(data)
  check(Array.isArray(data.records) && Array.isArray(data.operations) && Array.isArray(data.metadata))
  check(data.metadata.length === 1 && data.metadata[0]?.key === 'device')
  text(data.metadata[0].value)
  const rows: Row[] = []
  for (const row of data.records as unknown[]) {
    validate(row)
    if (row.kind === 'source') check(convert(JSON.parse(row.original)).origin === row.origin)
    rows.push(row)
  }
  check(!relations(rows), 'Relaciones temporales incompatibles')
  const history = new Map<string, Map<number, Row>>()
  const ids = new Set<string>()
  for (const op of data.operations as unknown[]) {
    object(op)
    check(op.state === 'pending' || op.state === 'synced' || op.state === 'conflict')
    if (op.state === 'conflict') text(op.reason)
    validateChange(op)
    if (op.requestedRows !== undefined) {
      validateChange({ ...op, rows: op.requestedRows })
    }
    check(!ids.has(op.id))
    ids.add(op.id)
    if (op.state === 'conflict') continue
    for (const row of op.rows) {
      const versions = history.get(row.id) ?? new Map<number, Row>()
      check(!versions.has(row.version))
      versions.set(row.version, row)
      history.set(row.id, versions)
    }
  }
  check(history.size === rows.length)
  for (const row of rows) {
    const versions = history.get(row.id)
    check(versions?.size === row.version && canonical(versions.get(row.version)) === canonical(row))
    for (const [version, prior] of versions) check(version <= row.version && prior.kind === row.kind)
  }
}

export async function exportCopy(db: Workshop) {
  await db.device()
  return encode(await db.snapshot())
}

export function encode(data: Snapshot) {
  integrity(data)
  const copy = { format: 'apoutada-synthetic', version: 1, schema, exportedAtMs: Date.now(), data }
  return JSON.stringify({ ...copy, checksum: checksum(copy) })
}

export function readCopy(raw: string) {
  let parsed: unknown
  try { parsed = JSON.parse(raw) }
  catch { throw Error('Copia corrupta: JSON ilegible') }
  object(parsed)
  const { checksum: expected, ...copy } = parsed
  // Los índices físicos se reconstruyen al restaurar, sin alterar la instantánea.
  check(copy.format === 'apoutada-synthetic' && copy.version === 1 &&
    (copy.schema === 1 || copy.schema === 2 || copy.schema === schema),
    'La copia seleccionada no es compatible')
  instant(copy.exportedAtMs)
  check(checksum(copy) === expected, 'Copia corrupta o incompleta')
  integrity(copy.data)
  return { data: copy.data, checksum: expected }
}

export function differences(left: Snapshot, right: Snapshot) {
  return (['records','operations','metadata'] as const)
    .filter(key => canonical(left[key]) !== canonical(right[key]))
}

export async function restore(raw: string) {
  const { data, checksum } = readCopy(raw)
  const isolated = new Workshop('apoutada-restored-' + checksum)
  try {
    await isolated.transaction('rw', isolated.tables, async () => {
      const current = await isolated.snapshot()
      if (current.metadata.length || current.records.length || current.operations.length) {
        check(!differences(data, current).length, 'El almacén de prueba ya contiene otros datos')
        return
      }
      await isolated.metadata.bulkAdd(data.metadata)
      await isolated.records.bulkAdd(indexed(data.records))
      await isolated.operations.bulkAdd(data.operations)
      check(!differences(data, await isolated.snapshot()).length, 'Restauración incompleta')
    })
    return await isolated.snapshot()
  } finally {
    isolated.close()
  }
}
