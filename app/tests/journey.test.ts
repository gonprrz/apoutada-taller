import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { Workshop } from '../src/storage/database'
import { prepare, readContext, execute, intent } from '../src/storage/journey'
import { available, journey, phrases, search, selection, type Command, type Person } from '../src/domain/journey'
import { civilDay, times } from '../src/domain/time'
import { at } from '../src/domain/shift'
import { change, id } from '../src/storage/contract'
import { check } from '../src/storage/check'
import { exportCopy, readCopy, restore } from '../src/backup/copy'
import Dexie from 'dexie'

const day = '2027-01-02'
const ms = (time:string) => at(day,time)
const connections: Workshop[] = []
const temporary = new Set<string>()
afterEach(async () => {
  for (const db of connections) db.close()
  for (const name of temporary) await Dexie.delete(name)
  connections.length = 0
  temporary.clear()
})

async function fixture() {
  const name = 'test-' + crypto.randomUUID()
  temporary.add(name)
  const db = new Workshop(name)
  const second = new Workshop(name)
  connections.push(db,second)
  const people = await prepare(db)
  const [jose,brais,eva,borja] = people
  async function view(now:number, person:Person = jose, store = db) {
    return journey(await readContext(store,civilDay(now),person.id),person.id,now)
  }
  async function doAt(time:string|number, cmd:Command, person:Person = jose, store = db) {
    const clock = () => typeof time === 'string' ? ms(time) : time
    const base = await view(clock(),person,store)
    return execute(store,intent(base,cmd,clock),clock)
  }
  const initial = await view(ms('08:00'))
  function job(title:string) {
    const found = initial.jobs.find(j => j.task.title.includes(title))
    check(found)
    return found.task.id
  }
  const a = job('fibra')
  const b = job('motor')
  const help = job('Mover')
  const internal = job('herramientas')
  return { db,second,people,jose,brais,eva,borja,view,doAt,initial,a,b,help,internal }
}

const start = (task:string): Command => ({kind:'start',task})
const pause = {kind:'pause'} as const
const finish = {kind:'finish'} as const
const confirm = {kind:'confirm',completeNotes:true} as const

it('01 · cuatro perfiles, doce cambios y cancelaciones sin tocar el reloj ni crear datos al leer', async () => {
  const f = await fixture()
  await f.doAt('08:00',start(f.a))
  const before = await f.db.snapshot()
  expect((await prepare(f.second)).map(p => p.name)).toEqual(['José','Brais','Eva','Borja'])
  for (const from of f.people) for (const to of f.people) {
    if (from === to) continue
    const base = await f.view(ms('09:00'),from)
    expect((await f.view(ms('09:00'),to)).active !== undefined).toBe(to === f.jose)
    expect((await f.view(ms('09:00'),from)).revision).toBe(base.revision)
  }
  expect(await f.db.snapshot()).toEqual(before)
})

it('02 · dos Brisa, acentos y prioridad; sin selección por posición', async () => {
  const { initial } = await fixture()
  expect(initial.current).toBeUndefined()
  const chosen = initial.jobs[1]
  expect(selection(initial.jobs,chosen.task.id)).toBe(chosen)
  expect(selection(initial.jobs.filter(j => j !== chosen),chosen.task.id)).toBeUndefined()
  expect(initial.paused).toEqual([])
  expect(search(initial.jobs,'BRISA')).toHaveLength(2)
  expect(search(initial.jobs,'electrico')).toHaveLength(1)
  expect(search(initial.jobs,'tono')).toHaveLength(1)
  expect(search(initial.jobs,'',true).map(j => j.task.priority)).toEqual([1,2])
  for (const technicalState of ['waiting','review','finished'] as const) {
    const job = initial.jobs[0]
    expect(available({...job,task:{...job.task,technicalState}})).toBe(false)
  }
})

it('03 · participación fuera de plan, imprevisto e interno conservan responsables', async () => {
  const {db,a,b,internal,doAt,view,brais} = await fixture()
  await doAt('08:00',start(a))
  await doAt('08:10',{kind:'start',task:b,origin:'Iniciativa propia'})
  const other = await view(ms('08:11'))
  expect(other.current?.assignment).toMatchObject({role:'extra',requestOrigin:'Iniciativa propia'})
  expect((await view(ms('08:11'),brais)).jobs.find(j => j.task.id === b)?.assignment?.role).toBe('owner')
  const before = await db.snapshot()
  await expect(doAt('08:15',{kind:'unexpected',boat:'',title:'Nuevo',origin:'Desconocido'})).rejects.toThrow()
  expect(await db.snapshot()).toEqual(before)
  await doAt('08:15',{kind:'unexpected',boat:'Muelle',title:'Revisión',origin:'Desconocido'})
  expect((await view(ms('08:16'))).current?.order.provisional).toBe(true)
  await doAt('08:20',start(internal))
  expect((await view(ms('08:21'))).current?.task.internal).toBe(true)
  expect((await view(ms('08:21'))).day?.pending.some(p => p.route === 'Oficina')).toBe(true)
})

it('04 · hora declarada, correcciones efectivas con versiones y límites personales', async () => {
  const { db,doAt,a,view,brais,b } = await fixture()
  await doAt('08:25',{kind:'start',task:a,from:ms('08:00'),reason:'Sin acceso'})
  const running = await view(ms('08:26'))
  expect(running.active?.startedAtMs).toBe(ms('08:00'))
  expect((await db.operations.where('state').equals('pending').toArray())
    .some(op => op.createdAtMs === ms('08:25') && op.rows.some(r => r.id === running.active?.id))).toBe(true)
  await doAt('09:00',pause)
  const cmd = {kind:'manual',span:running.active?.id,task:a,from:ms('08:10'),to:ms('09:00'),reason:'Error'} as const
  await doAt('10:00',cmd)
  await doAt('10:01',{...cmd,from:ms('08:15')})
  expect((await db.records.get(cmd.span!))?.version).toBe(4)
  expect((await view(ms('10:01'))).confirmed).toBe(45*60000)
  await doAt('10:01',{...cmd,span:undefined,from:ms('09:00'),to:ms('10:00')})
  for (const change of [{reason:''},{from:ms('09:00')},{from:ms('09:30')},{to:ms('11:00')},
    {from:ms('08:00')-86400000},{to:ms('09:01')}]) {
    await expect(doAt('10:02',{...cmd,...change})).rejects.toThrow()
  }
  await expect(doAt('10:02',{...cmd,task:b},brais)).rejects.toThrow()
  await expect(doAt('10:10',{kind:'start',task:a,from:ms('09:59'),reason:'Olvido'})).rejects.toThrow()
  await doAt('10:15',{kind:'request',date:'2027-01-01',proposal:'Añadir 15 minutos',reason:'Olvido'})
  expect((await view(ms('10:16'))).confirmed).toBe(105*60000)
})

it('05 · cambio A-B y regreso. 119 minutos y un hueco de un minuto', async () => {
  const {doAt,a,b,view} = await fixture()
  await doAt('08:00',start(a))
  await doAt('09:15',start(b))
  await doAt('09:45',pause)
  expect((await view(ms('09:45'))).paused.map(j => j.task.id)).toEqual([b,a])
  await doAt('09:46',start(a))
  await doAt('10:00',pause)
  const end = await view(ms('10:00'))
  expect(end.confirmed).toBe(119*60000)
  expect(end.holes).toEqual([{start:ms('09:45'),end:ms('09:46')}])
})

it('06 · cancelación, aborto y reintento de un cambio en dos pestañas', async () => {
  const {doAt,db,second,a,b,view} = await fixture()
  await doAt('08:00',start(a))
  const before = await db.snapshot()
  const clock = () => ms('09:00')
  const request = intent(await view(clock()),start(b),clock)
  expect(await db.snapshot()).toEqual(before)
  const fail = () => { throw new DOMException('Cuota','QuotaExceededError') }
  db.operations.hook('creating',fail)
  await expect(execute(db,request,clock)).rejects.toThrow()
  db.operations.hook('creating').unsubscribe(fail)
  expect(await db.snapshot()).toEqual(before)
  await Promise.all([db,second].map(store => execute(store,request,() => ms('09:02'))))
  expect(await db.operations.count()).toBe(before.operations.length+1)
  expect((await view(ms('09:05'))).active?.startedAtMs).toBe(clock())
  await expect(execute(second,{...request,id:id()},clock)).rejects.toThrow()
  await expect(execute(second,{...request,command:pause},clock)).rejects.toThrow()
})

it('06 · destino bloqueado después de seleccionar conserva A', async () => {
  const {doAt,db,second,a,b,view,brais} = await fixture()
  await doAt('08:00',start(a))
  const cmd = intent(await view(ms('08:01')),start(b),() => ms('08:05'))
  await doAt('08:02',start(b),brais,second)
  await doAt('08:03',finish,brais,second)
  const before = await db.snapshot()
  await expect(execute(db,cmd,() => ms('08:05'))).rejects.toThrow()
  expect(await db.snapshot()).toEqual(before)
  expect((await view(ms('08:05'))).current?.task.id).toBe(a)
})

it('07 · pausa inmediata, descanso sin duración y regreso voluntario tras reapertura', async () => {
  const {doAt,a,db,view} = await fixture()
  await doAt('08:00',start(a))
  await doAt('08:00',pause)
  const paused = await view(ms('08:01'))
  expect(paused.active).toBeUndefined()
  expect(paused.confirmed).toBe(0)
  expect(paused.paused[0].task.id).toBe(a)
  expect(paused.day?.breakMarked).toBe(false)
  await doAt('08:10',{kind:'rest'})
  db.close()
  await db.open()
  const resting = await view(ms('09:00'))
  expect(resting.day).toMatchObject({resting:true,breakMarked:true})
  expect(resting.reminder).toBeUndefined()
  await doAt('09:01',{kind:'back'})
  expect((await view(ms('09:02'))).active).toBeUndefined()
})

it('08 · turno propio, avisos vigentes, descarte persistente y sin parada horaria', async () => {
  const {doAt,view,a,jose,second,brais} = await fixture()
  await doAt('07:30',{kind:'shift',shift:{start:'09:00',end:'17:00',startDelay:20,endDelay:5}})
  expect((await view(ms('08:15'))).reminder).toBeUndefined()
  expect((await view(ms('08:15'),brais)).reminder).toBe('start')
  expect((await view(ms('20:00'),brais)).reminder).toBeUndefined()
  expect((await view(ms('09:20'))).reminder).toBe('start')
  await doAt('09:20',{kind:'dismiss',notice:'start'})
  expect((await view(ms('09:21'),jose,second)).reminder).toBeUndefined()
  await doAt('10:00',start(a))
  expect((await view(ms('17:04'))).reminder).toBeUndefined()
  expect((await view(ms('17:05'))).reminder).toBe('end')
  await doAt('17:06',{kind:'dismiss',notice:'end'})
  expect((await view(ms('17:15'))).active).toBeDefined()
  expect((await view(ms('17:15'))).reminder).toBeUndefined()
})

it('09 · confirmación única, invalidación posterior y resumen obsoleto', async () => {
  const {db,second,doAt,a,view,jose} = await fixture()
  await doAt('08:00',start(a))
  await expect(doAt('08:01',confirm)).rejects.toThrow()
  await doAt('09:00',pause)
  expect((await view(ms('09:00'))).holes).toEqual([])
  await doAt('09:00',confirm)
  const before = await db.operations.count()
  await doAt('09:01',confirm)
  expect(await db.operations.count()).toBe(before)
  expect((await view(ms('09:01'))).day?.status).toBe('Confirmada')
  await doAt('09:02',start(a))
  await doAt('09:03',pause)
  const current = await view(ms('09:04'))
  expect(current.day?.status).toBe('Sin confirmar')
  const stale = intent(current,confirm,() => ms('09:06'))
  await doAt('09:05',{kind:'request',date:'2027-01-01',proposal:'Revisar horas',reason:'Olvido'},jose,second)
  await expect(execute(db,stale,() => ms('09:06'))).rejects.toThrow()
  await doAt('09:07',confirm)
  expect((await view(ms('09:08'))).day?.status).toBe('Confirmada con pendientes')
})

it.each(['finish','issue'] as const)('10 · ayuda compartida y %s sin detener al responsable', async kind => {
  const {doAt,view,help,brais,b,db} = await fixture()
  await doAt('08:00',start(help))
  await doAt('08:00',start(b),brais)
  await doAt('09:00',start(help),brais)
  await doAt('09:30',kind === 'finish' ? finish : {kind,reason:'Fuga',detail:'Sin extra'},brais)
  const helper = await view(ms('09:31'),brais)
  expect(helper.paused[0].task.id).toBe(b)
  expect(helper.active).toBeUndefined()
  expect(helper.issues).toHaveLength(kind === 'issue' ? 1 : 0)
  expect((await view(ms('09:31'))).active).toBeDefined()
  await doAt('10:00',pause)
  const assignments = await db.records.where('taskId').equals(help).primaryKeys()
  const spans = (await db.records.where('assignmentId').anyOf(assignments).toArray()).filter(r => r.kind === 'span')
  expect(times(spans,ms('10:00'))).toEqual({durationMs:7200000,personMs:9000000})
})

it.each([
  ['09:29','finished',false],
  ['09:30','review',false],
  ['08:01','review',true],
] as const)('11 · previsión de una hora, cierre a las %s, estado %s, historial %s', async (end,state,history) => {
  const {db,a,doAt,initial} = await fixture()
  const task = initial.jobs.find(j => j.task.id === a)!.task
  await db.records.put({...task,forecast:{seconds:3600,unit:'personTime'}})
  if (history) await db.records.add({kind:'issue',version:1,id:id(),taskId:a,note:'Resuelta',status:'resolved'})
  await doAt('08:00',start(a))
  await doAt(end,finish)
  expect(await db.records.get(a)).toMatchObject({technicalState:state})
})

it('11 · un conflicto temporal fuerza revisión al terminar', async () => {
  const {db,a,view,doAt} = await fixture()
  await doAt('08:00',start(a))
  const {active,current} = await view(ms('09:00'))
  check(active && current)
  const stale = change('pause',[{...current.task,version:1,paused:true},
    {...active,version:2,endedAtMs:ms('09:00')}],await db.device(),id())
  expect(await db.save(stale)).toMatch(/pestaña/)
  await doAt('10:00',finish)
  expect(await db.records.get(a)).toMatchObject({technicalState:'review'})
  expect((await view(ms('10:01'))).provisional).toBe(3600000)
})

it('12 · medianoche, reloj incoherente y recuperación sin escrituras periódicas', async () => {
  const {db,view,a,doAt} = await fixture()
  await doAt('23:30',start(a))
  const count = await db.operations.count()
  db.close()
  await db.open()
  expect((await view(ms('23:20'))).incoherent).toBe(true)
  await expect(doAt('23:20',pause)).rejects.toThrow()
  const next = at('2027-01-03','00:30')
  expect((await view(next)).provisional).toBe(1800000)
  expect(await db.operations.count()).toBe(count)
  await doAt(next,pause)
  const result = await view(next)
  expect(result.confirmed).toBe(1800000)
  expect(result.day?.pending).toHaveLength(1)
})

it('13 · restaura versiones, cambio, solicitud y confirmación sin alterar el original', async () => {
  const {db,doAt,a,b} = await fixture()
  await doAt('08:00',start(a))
  await doAt('09:00',start(b))
  await doAt('09:30',pause)
  await doAt('10:00',{kind:'manual',task:a,reason:'Olvido',from:ms('09:30'),to:ms('09:45')})
  await doAt('10:00',confirm)
  const raw = await exportCopy(db)
  temporary.add('apoutada-restored-' + readCopy(raw).checksum)
  const before = await db.snapshot()
  expect(await restore(raw)).toEqual(before)
  expect(await db.snapshot()).toEqual(before)
})

it('14 · frases simuladas con selección, cancelación y efecto manual equivalente', async () => {
  const {db,initial,a,view,doAt} = await fixture()
  const before = await db.snapshot()
  const menu = phrases(initial)
  expect(menu.find(p => p.phrase.includes('Brisa'))?.action).toHaveLength(2)
  expect(menu.find(p => p.action === 'hours')).toBeDefined()
  expect(await db.snapshot()).toEqual(before)
  await doAt('08:00',start(a))
  const active = await view(ms('08:30'))
  const proposal = phrases(active).find(p => p.phrase.includes('descansar'))?.action
  check(proposal && proposal !== 'hours' && !Array.isArray(proposal))
  expect(proposal).toEqual({kind:'rest'})
  await doAt('08:30',proposal)
  expect((await view(ms('08:31'))).confirmed).toBe(1800000)
})
