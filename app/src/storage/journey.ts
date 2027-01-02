import { id, type Operation, type Row } from './contract'
import { canonical, check, date, instant, text, validateChange } from './check'
import { indexed, Workshop } from './database'
import { relations } from './integrity'
import { available, journey, type Command, type Context, type EntryOf, type Journey, type Person } from '../domain/journey'
import { civilDay } from '../domain/time'
import { at, standard, validShift } from '../domain/shift'
import { closureState, hasDispute, transition } from '../domain/transitions'

export const scenario = 'apoutada-dev-b-jornada-c1'

export function profiles(rows: Row[]) {
  return rows.filter(r => r.kind === 'person').filter(p => p.profile !== undefined)
    .sort((a,b) => (a.profile ?? 0) - (b.profile ?? 0))
}

export async function prepare(db: Workshop) {
  return db.transaction('rw',db.tables,async () => {
    const people = profiles(await db.records.where('kind').equals('person').toArray())
    if (people.length === 4) return people
    check(!await db.records.count() && !await db.operations.count(), 'El almacén contiene otros datos. Revisa el diagnóstico.')
    const team: Person[] = ['José','Brais','Eva','Borja'].map((name,profile) =>
      ({kind:'person',id:id(),version:1,profile,name,shift:standard}))
    const rows: Row[] = [...team]
    const examples: [string,string,string,number,number?][] = [
      ['Mar Azul','Reparar fibra en estribor','Toño · Beneteau Antares 8',0,1],
      ['Brisa','Revisar el motor','Lola · Yamaha F100',1,1],
      ['Estrela','Pulir el casco','Quicksilver 675',2,1],
      ['Brisa','Diagnóstico eléctrico','Lola · Yamaha F100',3,2],
      ['Mar Azul','Mover el barco','Ayuda a José',0,2],
      ['Taller','Ordenar herramientas','Trabajo interno',3],
    ]
    for (const [boat,title,info,owner,priority] of examples) {
      const orderId = id<'order'>()
      const taskId = id<'task'>()
      rows.push({kind:'order',id:orderId,version:1,boat,info},
        {kind:'task',id:taskId,version:1,orderId,technicalState:'pending',title,priority,
          internal: boat === 'Taller', instructions: title === 'Pulir el casco' ? 'Revisar la zona de proa antes de continuar.' : undefined},
        {kind:'assignment',id:id<'assignment'>(),version:1,personId:team[owner].id,taskId,role:'owner'})
      if (title === 'Mover el barco') {
        for (const person of team.slice(1)) rows.push({kind:'assignment',id:id<'assignment'>(),version:1,
          personId:person.id,taskId,role:'helper'})
      }
    }
    const op: Operation = {id:id(),type:'create',authorId:id(),createdAtMs:Date.now(),
      deviceId:await db.device(),rows,state:'pending'}
    validateChange(op)
    check(!relations(rows))
    await db.records.bulkAdd(rows)
    await db.operations.add(op)
    return team
  })
}

// Contexto del escenario aislado. No se carga el historial de operaciones.
export function readContext(db: Workshop, day: string, person?: Person['id']) {
  return db.transaction('r',db.records,db.operations,async (): Promise<Context> => {
    const rows = await db.records.where('kind').anyOf('person','order','task','assignment','balance').toArray()
    const today = await db.records.where('date').equals(day).toArray()
    rows.push(...today)
    const related = today.flatMap(r => r.kind === 'material' && r.relatedId ? [r.relatedId] : [])
    const sources = rows.flatMap(r => r.sourceId ? [r.sourceId] : [])
    const present = new Set<string>(rows.map(r => r.id))
    const missing = [...new Set([...related,...sources])].filter(key => !present.has(key))
    if (missing.length) rows.push(...await db.records.where('id').anyOf(missing).toArray())
    if (person) {
      const start = at(day,'00:00')
      const index = db.records.where('[workerKey+startedAtMs]')
      const before = await index.between([person,0],[person,start]).last()
      if (before?.kind === 'span' && (before.endedAtMs ?? Infinity) > start) rows.push(before)
      rows.push(...await index.between([person,start],[person,Infinity]).toArray())
    }
    const conflicts = await db.operations.where('state').equals('conflict').toArray()
    return {rows,conflicts}
  })
}

export function intent(view: Journey, command: Command, clock = Date.now) {
  const target = 'task' in command ? view.jobs.find(j => j.task.id === command.task) : undefined
  return { id:id<'operation'>(), person:view.person.id, at:clock(), day:view.date,
    revision:view.revision, active:view.active?.id, currentVersion:view.current?.task.version,
    targetVersion:target?.task.version, command }
}
export type Intent = ReturnType<typeof intent>
const stale = 'Datos modificados. Revisa la jornada y vuelve a elegir.'
const invalidTime = 'Revisa la fecha y las horas. Usa intervalos de hoy sin tiempo futuro.'
const overlap = 'Coincide con otro tramo. Revisa Mis horas.'

export async function execute(db: Workshop, input: Intent, clock = Date.now) {
  const request = structuredClone(input)
  const { person, at:now, command:cmd } = request
  const signature = canonical(request)
  return db.transaction('rw',db.tables,async () => {
    const previous = await db.operations.get(request.id)
    if (previous) {
      check(previous.type === 'journey' && previous.command === signature, 'Identidad de acción incompatible')
      return 'Ya guardado en este dispositivo'
    }
    instant(now)
    const today = civilDay(now)
    const real = clock()
    check(now <= real && today === request.day && civilDay(real) === today, invalidTime)
    const context = await readContext(db,today,person)
    const view = journey(context,person,now)
    const { active, current } = view
    if (cmd.kind === 'confirm' && view.day?.confirmation) return 'Jornada ya confirmada'
    if (cmd.kind === 'dismiss' && view.day?.dismissed.includes(cmd.notice)) return 'Aviso ya descartado'
    check(view.revision === request.revision && active?.id === request.active &&
      current?.task.version === request.currentVersion, stale)
    check(!view.incoherent,'Reloj incoherente. Revisa la hora del dispositivo.')
    const draft: EntryOf<'day'> = view.day ? { ...structuredClone(view.day), version:view.day.version+1 } : {
      id:id(),kind:'day',version:1,personId:person,date:today,resting:false,breakMarked:false,
      dismissed:[],pending:[],status:'Sin confirmar',
    }
    if (!['dismiss','confirm','shift'].includes(cmd.kind)) {
      delete draft.confirmation
      draft.status = 'Sin confirmar'
    }
    const changed: Row[] = [draft]
    const rows = new Map<string,Row>(context.rows.map(row => [row.id,row]))
    const put = (row: Row) => {
      rows.set(row.id,row)
      changed.push(row)
    }
    const pending = (ref:string, detail:string, route:'Borja'|'Oficina' = 'Borja') => {
      if (!draft.pending.some(p => p.ref === ref && p.detail === detail)) draft.pending.push({ref,detail,route})
    }
    const starting = cmd.kind === 'start' || cmd.kind === 'unexpected'
    let result = 'Guardado en este dispositivo · Pendiente de enviar'
    if (active && current && (starting || ['pause','rest','finish','issue'].includes(cmd.kind))) {
      const {task,assignment} = current
      check(assignment && active.startedAtMs <= now, invalidTime)
      check(!('from' in cmd && cmd.from !== undefined),'Pausa antes de declarar una hora anterior.')
      const owners = context.rows.filter(r => r.kind === 'assignment').filter(a => a.taskId === task.id)
      const keys = owners.map(a => a.id)
      const participants = await db.records.where('assignmentId').anyOf(keys).toArray()
      for (const row of participants) rows.set(row.id,row)
      const stopped = { ...active, version:active.version+1, endedAtMs:now,
        voided:now === active.startedAtMs ? true : undefined }
      put(stopped)
      const spans = participants.filter(r => r.kind === 'span').map(s => s.id === active.id ? stopped : s)
      const others = spans.some(s => s.endedAtMs === undefined)
      const next = { ...task,version:task.version+1,paused:!others }
      const owner = { ...assignment, version:assignment.version+1 }
      if (civilDay(active.startedAtMs) !== today) pending(active.id,'Contador iniciado en un día anterior')
      if (cmd.kind === 'issue') {
        text(cmd.reason)
        const issue: EntryOf<'issue'> = {kind:'issue',id:id(),version:1,taskId:task.id,
          reporter:person,date:today,status:'open',note:[cmd.reason,cmd.detail.trim()].filter(Boolean).join(' · ')}
        put(issue)
        next.technicalState = 'review'
        const invalid = transition('issue',task,next,spans,[issue],true,true)
        // Otra persona puede haber avisado ya mientras este contador continuaba.
        if (task.technicalState !== 'review') check(!invalid,invalid)
        pending(issue.id,'Incidencia: ' + issue.note)
        result = 'Contador detenido · Revisión local pendiente de Borja'
      } else if (cmd.kind === 'finish') {
        owner.ended = true
        const disputed = hasDispute([task,...owners],context.conflicts)
        if (assignment.role === 'helper') result = 'Ayuda terminada · Guardada localmente'
        else if (others || owners.length > 1 || task.technicalState === 'review') {
          pending(task.id,'Revisar cierre de participación compartida')
          result = 'Participación terminada · Cierre pendiente de Borja'
        } else {
          check(task.technicalState === 'runningOrPaused' && !task.sourceId, 'Cierre no disponible')
          const issues = (await db.records.where('[taskId+kind]').equals([task.id,'issue']).toArray())
            .filter(r => r.kind === 'issue')
          const previousDay = spans.some(s => s.endedAtMs !== undefined &&
            civilDay(s.startedAtMs) !== civilDay(s.endedAtMs))
          const decision = disputed || previousDay ? 'review' : closureState(task,spans,issues)
          next.technicalState = decision ?? 'review'
          if (decision !== 'finished') pending(task.id,'Revisar cierre técnico')
          result = decision === 'finished' ? 'Cierre técnico guardado localmente' : 'Pendiente de revisión de Borja'
        }
      } else {
        owner.lastPause = Math.max(now,...view.jobs.map(j => (j.assignment?.lastPause ?? 0)+1))
      }
      put(owner)
      put(next)
    } else if (['pause','finish','issue'].includes(cmd.kind)) throw Error(stale)

    if (starting || cmd.kind === 'manual') {
      const manual = cmd.kind === 'manual'
      const from = cmd.kind === 'unexpected' ? now : cmd.from ?? now
      const to = manual ? cmd.to : undefined
      const reason = cmd.kind === 'unexpected' ? undefined : cmd.reason?.trim()
      instant(from)
      check(civilDay(from) === today && from <= now, invalidTime)
      if (manual || (cmd.kind === 'start' && cmd.from !== undefined)) check(reason,'Escribe un motivo.')
      if (manual) {
        instant(cmd.to)
        check(cmd.to > from && cmd.to <= now && civilDay(cmd.to) === today,invalidTime)
      }
      let task: EntryOf<'task'>
      let assignment: EntryOf<'assignment'> | undefined
      if (cmd.kind === 'unexpected') {
        text(cmd.boat)
        text(cmd.title)
        text(cmd.origin)
        const order: EntryOf<'order'> = {kind:'order',id:id(),boat:cmd.boat.trim(),version:1,provisional:true}
        put(order)
        task = {kind:'task',id:id(),version:0,orderId:order.id,title:cmd.title.trim(),technicalState:'pending'}
        pending(task.id,'Imprevisto sin OT · Vinculación y destino pendientes','Oficina')
      } else {
        const job = view.jobs.find(j => j.task.id === cmd.task)
        check(job && job.task.version === request.targetVersion, stale)
        check(manual || (available(job) && job.task.id !== current?.task.id),'Tarea no disponible')
        task = job.task
        assignment = job.assignment
      }
      if (!assignment) {
        check(!manual,'Selecciona una tarea propia')
        const origin = cmd.origin?.trim() || 'Desconocido'
        assignment = {kind:'assignment',id:id(),version:1,personId:person,taskId:task.id,role:'extra',requestOrigin:origin}
        put(assignment)
        pending(assignment.id,'Fuera de planificación · ' + origin)
      }
      const original = manual && cmd.span ? rows.get(cmd.span) : undefined
      if (manual && cmd.span) {
        check(original?.kind === 'span' && original.assignmentId === assignment.id && !original.voided &&
          original.endedAtMs !== undefined && civilDay(original.startedAtMs) === today &&
          civilDay(original.endedAtMs) === today,'Solo puedes corregir tramos propios cerrados de hoy.')
      }
      const base = original?.kind === 'span' ? original : undefined
      const span: EntryOf<'span'> = { ...base, kind:'span', id:base?.id ?? id(),version:(base?.version ?? 0)+1,
        assignmentId:assignment.id,startedAtMs:from,endedAtMs:to,reason }
      for (const neighbor of await db.neighbors(person,from)) {
        if (neighbor.kind === 'span' && !rows.has(neighbor.id)) rows.set(neighbor.id,neighbor)
      }
      put(span)
      if (manual) {
        if (task.technicalState === 'finished' || task.technicalState === 'review') {
          pending(span.id,'Rectificación posterior al cierre · ' + reason)
        }
      } else {
        put({...task,version:task.version+1,technicalState:'runningOrPaused',paused:false})
        draft.resting = false
      }
    } else if (cmd.kind === 'rest') {
      draft.resting = true
      draft.breakMarked = true
    } else if (cmd.kind === 'back') {
      check(draft.resting,stale)
      draft.resting = false
    } else if (cmd.kind === 'request') {
      date(cmd.date)
      check(cmd.date < today,'Elige un día anterior.')
      text(cmd.reason)
      text(cmd.proposal)
      pending(request.id,cmd.date + ' · ' + cmd.proposal + ' · ' + cmd.reason)
    } else if (cmd.kind === 'dismiss') {
      check(view.reminder === cmd.notice,stale)
      draft.dismissed.push(cmd.notice)
    } else if (cmd.kind === 'shift') {
      check(validShift(cmd.shift),'Revisa el turno diurno y los avisos.')
      put({...view.person,version:view.person.version+1,shift:cmd.shift})
    } else if (cmd.kind === 'confirm') {
      check(!active,'Detén el contador y revisa las horas.')
      for (const op of view.disputes) pending(op.id,'Resolver discrepancia de tiempo')
      for (const m of view.materials) if (!m.reference) pending(m.id,'Material pendiente de identificar','Oficina')
      draft.status = draft.pending.length ? 'Confirmada con pendientes' : 'Confirmada'
      draft.confirmation = {at:now,author:person,revision:draft.version,completeNotes:cmd.completeNotes}
      result = draft.status + ' · Guardada en este dispositivo'
    } else check(['pause','issue','finish'].includes(cmd.kind),'Acción desconocida')
    const op: Operation = {id:request.id,type:'journey',command:signature,createdAtMs:now,
      authorId:('user-' + person) as Operation['authorId'],deviceId:await db.device(),rows:changed,state:'pending'}
    validateChange(op)
    const contextRows = [...rows.values()]
    const conflict = relations(contextRows)
    check(!conflict,conflict?.includes('incompatibles') ? overlap : conflict)
    await db.records.bulkPut(indexed(changed,contextRows))
    await db.operations.add(op)
    return result
  })
}
