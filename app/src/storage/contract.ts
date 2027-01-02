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

export type Shift = { start: string; end: string; startDelay: number; endDelay: number }
export type Pending = { ref: string; route: 'Borja' | 'Oficina'; detail: string }
export type Day = {
  kind: 'day'
  id: Id<'day'>
  personId: Id<'person'>
  date: string
  resting: boolean
  breakMarked: boolean
  dismissed: ('start' | 'end')[]
  pending: Pending[]
  status: 'Sin confirmar' | 'Confirmada' | 'Confirmada con pendientes'
  confirmation?: { at: number; author: string; completeNotes: boolean; revision: number }
}

export type Entry =
  | Day
  | (WorkOrder & { kind: 'order'; boat: string; info?: string; provisional?: boolean })
  | (Person & { kind: 'person'; shift?: Shift; profile?: number })
  | (Task & { kind: 'task'; title: string; paused?: boolean; priority?: number; instructions?: string; internal?: boolean; enabled?: boolean })
  | (Assignment & { kind: 'assignment'; role?: 'owner' | 'helper' | 'extra'; requestOrigin?: string; lastPause?: number; ended?: boolean })
  | (WorkSpan & { kind: 'span'; correctionOf?: WorkSpan['id']; reason?: string; voided?: boolean })
  | (Issue & { kind: 'issue'; note: string; reporter?: Id<'person'>; date?: string })
  | Material
  | { kind: 'balance'; id: Id<'balance'>; assignmentId: Assignment['id']; seconds: number }
  | { kind: 'source'; id: Id<'source'>; origin: string; original: string }

// Ruta dentro de la instantánea inmutable. Nunca se usa como ID entre lotes.
export type Row = Entry & { version: number; sourceId?: Id<'source'>; sourcePath?: string }
export interface Change {
  exampleLot?: boolean
  id: Id<'operation'>
  type: 'create' | 'work' | 'pause' | 'issue' | 'materials' | 'close' | 'import' | 'journey'
  command?: string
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
