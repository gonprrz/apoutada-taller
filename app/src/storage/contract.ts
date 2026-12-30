import type { Assignment, Id, Issue, Person, Task, WorkOrder, WorkSpan } from '../domain/model'

export type RecordData = Person | WorkOrder | Task | Assignment | WorkSpan | Issue
export interface Operation {
  schemaVersion: 1
  id: Id<'operation'>
  authorId: Id<'user'>
  deviceId: Id<'device'>
  createdAtMs: number
  baseVersion?: number
  record: RecordData
  state: 'pending' | 'synced' | 'conflict'
}

export interface StorageContract {
  // Guardar operation.record y su operación de forma atómica o revertir ambos.
  save(operation: Operation & { state: 'pending' }): Promise<
    { ok: true } | { ok: false; error: string }
  >
}
