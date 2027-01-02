import { civilDay } from './time'
import { at, gaps, standard } from './shift'
import { credited } from './transitions'
import type { Id } from './model'
import type { Operation, Row } from '../storage/contract'

export type EntryOf<K extends Row['kind']> = Extract<Row,{kind:K}>
export type Person = EntryOf<'person'>
export type Job = { task: EntryOf<'task'>; order: EntryOf<'order'>; assignment?: EntryOf<'assignment'> }
export type Context = { rows: Row[]; conflicts: Operation[] }
export const label = (job: Job) => job.order.boat + ' · ' + job.task.title
export function available(job: Job) {
  return job.task.enabled !== false && !job.task.sourceId && !job.assignment?.ended &&
    ['pending','runningOrPaused'].includes(job.task.technicalState)
}
export const normalize = (s: string) => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function search(jobs: Job[], query: string, mine = false) {
  return jobs.filter(j => available(j) && (!mine || j.assignment) &&
    normalize([label(j),j.order.info,j.task.id].join(' ')).includes(normalize(query)))
    .sort((a,b) => (a.task.priority ?? Infinity) - (b.task.priority ?? Infinity) ||
      label(a).localeCompare(label(b),'es') || a.task.id.localeCompare(b.task.id))
}

export function selection(jobs: Job[], id: string | null) {
  return jobs.find(j => j.task.id === id && available(j))
}

export function journey(context: Context, personId: Id<'person'>, now: number) {
  const { rows, conflicts } = context
  const person = rows.find(r => r.id === personId)
  if (person?.kind !== 'person') throw Error('Vuelve a elegir perfil.')
  const date = civilDay(now)
  const day = rows.filter(r => r.kind === 'day').find(d => d.personId === personId && d.date === date)
  const shift = person.shift ?? standard
  const owners = rows.filter(r => r.kind === 'assignment').filter(a => a.personId === personId)
  const tasks = rows.filter(r => r.kind === 'task')
  const orders = new Map(rows.filter(r => r.kind === 'order').map(o => [o.id,o]))
  const jobs: Job[] = tasks.map(task => {
    const order = orders.get(task.orderId)
    if (!order) throw Error('Falta la orden de la tarea.')
    return { task, order, assignment: owners.find(a => a.taskId === task.id) }
  })
  const mine = new Map(jobs.filter(j => j.assignment).map(j => [j.assignment?.id,j]))
  const own = rows.filter(r => r.kind === 'span').filter(s => mine.has(s.assignmentId) && !s.voided)
  const active = own.find(s => s.endedAtMs === undefined)
  const current = active && mine.get(active.assignmentId)
  const paused = search(jobs,'',true).filter(j => j.assignment?.lastPause !== undefined &&
    j.task.technicalState === 'runningOrPaused' && j !== current)
    .sort((a,b) => (b.assignment?.lastPause ?? 0) - (a.assignment?.lastPause ?? 0))
  const midnight = at(date,'00:00')
  const incoherent = own.some(s => s.startedAtMs > now || (s.endedAtMs ?? now) > now)
  const lines = own.flatMap(span => {
    const job = mine.get(span.assignmentId)
    const start = Math.max(midnight,span.startedAtMs)
    const end = Math.min(now,span.endedAtMs ?? now)
    if (!job || end <= start) return []
    const totals = credited([{ ...span, startedAtMs: start }],conflicts,now)
    return [{job,span,start,end,...totals}]
  }).sort((a,b) => a.start-b.start)
  const totals = new Map<string,number>()
  for (const line of lines) {
    const key = label(line.job) + ' · ' + line.job.task.id.slice(0,6)
    totals.set(key,(totals.get(key) ?? 0) + line.confirmed)
  }
  const confirmed = lines.reduce((n,r) => n+r.confirmed,0)
  const provisional = lines.reduce((n,r) => n+r.provisional,0)
  const balance = rows.reduce((n,r) => r.kind === 'balance' && mine.has(r.assignmentId) ? n+r.seconds : n,0)
  // Un turno de prueba puede coincidir con una hora duplicada o inexistente.
  // Se omiten los avisos de ese turno sin bloquear el registro de actividad.
  let from: number, to: number
  try {
    from = at(date,shift.start)
    to = at(date,shift.end)
  } catch {
    from = to = Infinity
  }
  const holes = gaps(from,Math.min(now,to),lines)
  const notice = day?.resting ? undefined :
    active && now >= to + shift.endDelay * 60000 ? 'end' :
    !active && !lines.length && now >= from + shift.startDelay * 60000 && now < to ? 'start' : undefined
  const reminder = notice && !day?.dismissed.includes(notice) ? notice : undefined
  const materials = rows.filter(r => r.kind === 'material').filter(m => m.author === personId && m.date === date)
  const issues = rows.filter(r => r.kind === 'issue').filter(i => i.reporter === personId && i.date === date)
  const disputes = conflicts.filter(op => op.rows.some(r => r.kind === 'span' && mine.has(r.assignmentId)))
  const relevant = new Set(own.map(s => s.assignmentId))
  const work = jobs.filter(j => j.assignment && relevant.has(j.assignment.id)).flatMap(j => [j.task,j.order])
  const revision = [person, day, ...own, ...owners, ...work, ...materials, ...issues]
    .map(r => r && r.id + '.' + r.version).sort().join('|') + disputes.map(o => o.id).join('|')
  return { person, date, day, shift, jobs, active, current, paused, lines, totals, confirmed, provisional,
    balance, incoherent, holes, reminder, materials, issues, disputes, revision }
}
export type Journey = ReturnType<typeof journey>

export type Command =
  | { kind: 'start'; task: string; from?: number; reason?: string; origin?: string }
  | { kind: 'unexpected'; boat: string; title: string; origin: string }
  | { kind: 'pause' | 'finish' | 'rest' | 'back' }
  | { kind: 'issue'; reason: string; detail: string }
  | { kind: 'manual'; task: string; span?: string; from: number; to: number; reason: string }
  | { kind: 'request'; date: string; proposal: string; reason: string }
  | { kind: 'dismiss'; notice: 'start' | 'end' }
  | { kind: 'confirm'; completeNotes: boolean }
  | { kind: 'shift'; shift: Person['shift'] }

export function phrases(view: Journey) {
  const list: { phrase:string; action: Command | 'hours' | string[] }[] = [
    { phrase:'Quero ver as miñas horas', action:'hours' },
  ]
  if (view.active) list.push(
    { phrase:'Pauso este trabajo', action:{kind:'pause'} },
    { phrase:'Xa rematei', action:{kind:'finish'} },
    { phrase:'Hay una fuga', action:{kind:'issue',reason:'Fuga',detail:'Simulación'} })
  else if (view.paused.length) list.push({phrase:'Sigo co traballo anterior',
    action:{kind:'start',task:view.paused[0].task.id}})
  if (!view.day?.resting) list.push({phrase:'Vou descansar',action:{kind:'rest'}})
  const jobs = search(view.jobs,'').filter(j => j !== view.current)
  for (const boat of new Set(jobs.map(j => j.order.boat))) {
    list.push({phrase:'Voy al ' + boat, action:jobs.filter(j => j.order.boat === boat).map(j => j.task.id)})
  }
  return list
}
