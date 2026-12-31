// Identificadores opacos. No derivarlos del nombre ni del orden de presentación.
export type Id<Kind extends string> = string & { readonly kind: Kind }
export interface Person { id: Id<'person'>; name: string }
export interface WorkOrder { id: Id<'order'> }

export const legacyStates = {
  0: 'pending', 1: 'runningOrPaused', 2: 'waiting', 3: 'finished', 4: 'review',
} as const

export type Unit = 'duration' | 'personTime'
export interface Measurement {
  seconds: number
  unit: Unit
}

export interface Task {
  id: Id<'task'>
  orderId: WorkOrder['id']
  technicalState: typeof legacyStates[keyof typeof legacyStates]
  forecast?: Measurement
  waitingSeconds?: number
}

export interface Assignment {
  id: Id<'assignment'>
  personId: Person['id']
  taskId: Task['id']
}

// La asignación determina persona y tarea. Un único destino por tramo.
// Instantes Unix en ms. Los ajustes comerciales se registrarán aparte.
export interface WorkSpan {
  readonly id: Id<'span'>
  readonly assignmentId: Assignment['id']
  readonly costDestinationId?: Id<'destination'>
  readonly companyId?: Id<'company'>
  readonly activityId?: Id<'activity'>
  readonly startedAtMs: number
  readonly endedAtMs?: number
}

export interface Issue {
  id: Id<'issue'>
  taskId: Task['id']
  status: 'open' | 'resolved'
  extension?: {
    status: 'accepted' | 'rejected' | 'pending'
    amount: Measurement
  }
}
