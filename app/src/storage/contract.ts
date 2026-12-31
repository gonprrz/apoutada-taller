import type { Assignment, Id, Issue, Person, Task, WorkOrder, WorkSpan } from '../domain/model'

export const schema = 3
export type Meta = { key: 'device'; value: Id<'device'> }

export function id<K extends string>(): Id<K> {
  return crypto.randomUUID() as Id<K>
}

export type Material = {
  kind: 'material'
  exampleLot?: boolean
  id: Id<'material'>
  taskId: Task['id']
  author: string
  movement: 'requested' | 'withdrawn' | 'used' | 'returned'
  quantity: number
  unit: string
  date: string
  description: string
  reference?: string
  relatedId?: Id<'material'>
  original?: string
}

export type Entry =
  | (WorkOrder & { kind: 'order'; boat: string })
  | (Person & { kind: 'person' })
  | (Task & { kind: 'task'; title: string; paused?: boolean })
  | (Assignment & { kind: 'assignment' })
  | (WorkSpan & { kind: 'span'; correctionOf?: WorkSpan['id'] })
  | (Issue & { kind: 'issue'; note: string })
  | Material
  | { kind: 'balance'; id: Id<'balance'>; assignmentId: Assignment['id']; seconds: number }
  | { kind: 'source'; id: Id<'source'>; origin: string; original: string }

// Ruta dentro de la instantánea inmutable. Nunca se usa como ID entre lotes.
export type Row = Entry & { version: number; sourceId?: Id<'source'>; sourcePath?: string }
export interface Change {
  exampleLot?: boolean
  id: Id<'operation'>
  type: 'create' | 'work' | 'pause' | 'issue' | 'materials' | 'close' | 'import'
  authorId: Id<'user'>
  deviceId: Id<'device'>
  createdAtMs: number
  // Cada fila incluye su entidad, ID y versión propuesta. Base = versión - 1.
  rows: Row[]
}
export interface Operation extends Change {
  requestedRows?: Row[]
  state: 'pending' | 'synced' | 'conflict'
  reason?: string
}

export function change(type: Change['type'], rows: Row[], deviceId: Id<'device'>,
  authorId: Id<'user'>): Change {
  return { id: id(), type, rows, authorId, deviceId, createdAtMs: Date.now() }
}
