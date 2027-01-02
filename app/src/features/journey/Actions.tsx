import { useState } from 'react'
import { available, label, phrases, search, type Command, type Job, type Journey, type Person } from '../../domain/journey'
import { at, duration, hm, localTime } from '../../domain/shift'
import { civilDay } from '../../domain/time'
import { Task } from './Controls'

export type Screen = 'profiles' | 'tasks' | 'search' | 'more' | 'issue' | 'finish' | 'voice' |
  'hours' | 'final' | 'manual' | 'request' | 'unexpected' | 'shift' | 'early' | 'materials' | 'notes'

interface Props {
  screen: Screen
  view: Journey
  now: number
  remembered?: Job
  remember: (job: Job)=>void
  people: Person[]
  submit: (command:Command)=>void
  profile: (person:Person)=>void
  fail: (message:string)=>void
  cancel: ()=>void
}

export function Actions({screen,view:v,now,people,submit,profile,fail,cancel,remembered,remember}: Props) {
  const [page,go] = useState(screen)
  const [query,filter] = useState('')
  const [selected,select] = useState<Job>()
  const [nextPerson,choose] = useState<Person>()
  const [proposal,propose] = useState<Command>()
  const [phrase,say] = useState('')
  const [choices,limit] = useState<string[]>()
  const [editing,edit] = useState<Journey['lines'][number]>()
  const [early,setEarly] = useState(screen === 'early')
  const [origin,source] = useState('Desconocido')
  const [complete,mark] = useState(false)
  const current = v.current
  const stop = current && <p>Parar <b>{label(current)}</b></p>
  const jobs = search(v.jobs,query,page === 'tasks').filter(j => j !== current && (!choices || choices.includes(j.task.id)))
  const open = (s:Screen) => { fail(''); go(s) }
  const title = (t:string) => <h2 id="modal-title">{t}</h2>
  const confirm = (t:string) => <button className="green" type="submit">{t}</button>
  const reason = <label>Motivo<input required name="reason"/></label>
  const requester = <label>Origen o solicitante<input name="origin" required value={origin}
    onChange={event => source(event.target.value)} onFocus={event => event.target.select()}/></label>
  const submitForm = (build:(get:(name:string)=>string)=>Command) => (event:React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    try { submit(build(key => String(fields.get(key) ?? '').trim())) }
    catch (e) { fail(e instanceof Error ? e.message : 'Revisa los datos.') }
  }

  if (nextPerson) return <>{title('¿Cambiar a ' + nextPerson.name + '?')}
    <p>Los contadores seguirán como están.</p>
    <button className="green" onClick={() => profile(nextPerson)}>Confirmar cambio</button></>

  if (selected) return <form onSubmit={submitForm(get => ({
    kind:'start',task:selected.task.id,origin,
    ...(early ? {from:at(v.date,get('from')),reason:get('reason')} : {}),
  }))}>
    {title(current ? 'Confirmar cambio' : 'Confirmar inicio')}
    {phrase && <p>«{phrase}»</p>}{stop}
    <p>Empezar <Task job={selected}/></p>
    {!selected.assignment && <><p>Fuera de planificación · Revisión de Borja</p>{requester}</>}
    {!current && <label><input type="checkbox" checked={early} onChange={e => setEarly(e.target.checked)}/> Ya había empezado</label>}
    {early && <><label>Inicio de hoy<input required type="time" name="from"/></label>{reason}</>}
    {confirm(current || phrase ? 'Confirmar' : 'Empezar ahora')}
  </form>

  if (proposal) return <>{title('Revisar antes de guardar')}
    {phrase && <p className="quote">«{phrase}»</p>}{stop}
    <p>{proposal.kind === 'finish' ? (current?.assignment?.role === 'helper' ? 'Finalizar mi ayuda' : 'Terminar mi participación') :
      proposal.kind === 'issue' ? 'Guardar incidencia para revisión local de Borja' :
      proposal.kind === 'rest' ? 'Marcar descanso' : 'Pausar'}</p>
    <button className="green" onClick={() => submit(proposal)}>Confirmar</button></>

  switch (page) {
    case 'profiles': return <>{title('Cambiar perfil')}
      {people.map(p => <button key={p.id} disabled={p.id === v.person.id} onClick={() => choose(p)}>{p.name}</button>)}</>
    case 'tasks':
    case 'search':
    case 'early': return <>
      {title(choices ? '¿Qué tarea?' : page === 'tasks' ? 'Mis tareas' : 'Buscar trabajo')}
      {phrase && <p>«{phrase}»</p>}
      <input aria-label="Buscar" placeholder="Barco, cliente, motor o tarea" value={query} onChange={e => filter(e.target.value)}/>
      {jobs.map(j => <button key={j.task.id} className="item" onClick={() => { remember(j); select(j) }}>
        <Task job={j}/>{remembered?.task.id === j.task.id && <small>Última selección</small>}
      </button>)}
      {!jobs.length && <p>Sin tareas disponibles.</p>}
      {!choices && <button onClick={() => open('unexpected')}>Trabajo imprevisto</button>}
    </>
    case 'more': return <>{title('Más opciones')}
      <button onClick={() => open('hours')}>Mis horas</button>
      {v.day?.resting ? <button onClick={() => submit({kind:'back'})}>Volver sin iniciar trabajo</button> :
        <button onClick={() => submit({kind:'rest'})}>Descanso</button>}
      <button onClick={() => open('materials')}>Materiales</button>
      <button onClick={() => open('notes')}>Anotaciones</button>
      <p>Las ayudas asignadas aparecen en Mis tareas. La gestión avanzada queda pendiente.</p>
      <button onClick={() => open('unexpected')}>Trabajo imprevisto</button>
      {v.jobs.filter(j => j.task.internal && available(j) && j !== current).map(j =>
        <button key={j.task.id} onClick={() => select(j)}>Trabajo interno</button>)}
      <button onClick={() => open('shift')}>Turno de prueba</button>
    </>
    case 'materials':
    case 'notes': return <>{title(page === 'materials' ? 'Materiales de hoy' : 'Anotaciones')}
      {page === 'materials' ? v.materials.map(m => <p key={m.id}>{m.quantity} {m.unit} · {m.description}</p>) :
        <p>{current?.task.instructions ?? 'Sin instrucciones disponibles.'}</p>}
      <p>El alta desde Mi jornada queda pendiente para otro bloque.</p></>
    case 'unexpected': return <form onSubmit={submitForm(get => ({
      kind:'unexpected',boat:get('boat'),title:get('title'),origin:get('origin'),
    }))}>{title('Trabajo imprevisto')}{stop}
      <label>Barco o referencia<input required name="boat"/></label>
      <label>Trabajo<input required name="title"/></label>{requester}
      <p>Pendiente de vincular a OT.</p>{confirm(current ? 'Confirmar cambio' : 'Empezar ahora')}</form>
    case 'issue': return <form onSubmit={submitForm(get => ({kind:'issue',reason:get('reason'),detail:get('detail')}))}>
      {title('Avisar de una incidencia')}{stop}{reason}
      <label>Detalle<textarea name="detail"/></label>
      <p>Se detendrá tu contador y quedará pendiente de revisión de Borja. Sin envío real.</p>
      {confirm('Confirmar aviso y parar')}</form>
    case 'finish': return <>{title(current?.assignment?.role === 'helper' ? '¿Finalizar mi ayuda?' : '¿Terminar mi trabajo?')}
      {stop}<p>Si la tarea es compartida solo terminará tu participación.</p>
      <button className="green" onClick={() => submit({kind:'finish'})}>Confirmar</button></>
    case 'voice': return <>{title('Hablar · Simulación')}
      <p>Elige una frase. Sin micrófono ni grabación.</p>
      {phrases(v).map(option => <button className="phrase" key={option.phrase} onClick={() => {
        say(option.phrase)
        const action = option.action
        if (action === 'hours') return open('hours')
        if (Array.isArray(action)) {
          if (action.length === 1) select(v.jobs.find(j => j.task.id === action[0]))
          else { limit(action); open('search') }
        } else if (action.kind === 'start') select(v.jobs.find(j => j.task.id === action.task))
        else propose(action)
      }}>«{option.phrase}»</button>)}</>
    case 'shift': return <form onSubmit={submitForm(get => ({kind:'shift',shift:{
      start:get('start'),end:get('end'),startDelay:Number(get('delay')),endDelay:Number(get('late')),
    }}))}>{title('Turno orientativo de ' + v.person.name)}
      <label>Inicio<input name="start" type="time" required defaultValue={v.shift.start}/></label>
      <label>Fin<input name="end" type="time" required defaultValue={v.shift.end}/></label>
      <label>Aviso de inicio · minutos después<input name="delay" type="number" min="0" required defaultValue={v.shift.startDelay}/></label>
      <label>Aviso de fin · minutos después<input name="late" type="number" min="0" required defaultValue={v.shift.endDelay}/></label>
      {confirm('Guardar turno')}</form>
    case 'request': return <form onSubmit={submitForm(get => ({kind:'request',date:get('date'),
      proposal:get('proposal'),reason:get('reason')}))}>{title('Solicitar revisión a Borja')}
      <label>Día anterior<input type="date" name="date" required/></label>
      <label>Propuesta<textarea name="proposal" required/></label>{reason}{confirm('Guardar solicitud local')}</form>
    case 'manual': return <form onSubmit={submitForm(get => ({
      kind:'manual',task:editing?.job.task.id ?? get('task'),span:editing?.span.id,
      from:editing && hm(editing.start) === get('from') ? editing.start : at(v.date,get('from')),
      to:editing && hm(editing.end) === get('to') ? editing.end : at(v.date,get('to')),reason:get('reason'),
    }))}>{title(editing ? 'Corregir tramo' : 'Añadir trabajo de hoy')}
      {editing ? <p>{label(editing.job)}</p> : <label>Tarea propia<select required name="task" defaultValue="">
        <option value="">Elige trabajo</option>{v.jobs.filter(j => j.assignment).map(j =>
          <option value={j.task.id} key={j.task.id}>{label(j)}</option>)}</select></label>}
      <label>Inicio<input type="time" name="from" required defaultValue={editing && hm(editing.start)}/></label>
      <label>Fin<input type="time" name="to" required defaultValue={editing && hm(editing.end)}/></label>
      {reason}{confirm('Guardar con motivo')}</form>
    case 'hours':
    case 'final': return <>{title((page === 'final' ? 'Finalizar jornada' : 'Mis horas') + ' · ' + v.person.name)}
      <p>{v.date} · {v.shift.start} – {v.shift.end} · {v.day?.status ?? 'Sin confirmar'}</p>
      <strong>Imputado acreditado · {duration(v.confirmed)}</strong>
      <p>Provisional · {duration(v.provisional)}</p>
      <small>Saldo histórico sin fecha · {v.balance ? duration(v.balance*1000) : 'Sin datos'}</small>
      <p>{v.day?.breakMarked ? 'Descanso marcado' : 'Sin marca de descanso'}</p>
      {v.current && <div className="hint">{label(v.current)} · En curso
        <button onClick={() => submit({kind:'pause'})}>Parar ahora ({localTime(now)}) y revisar</button>
        <button onClick={cancel}>Seguir trabajando</button></div>}
      {v.lines.map(line => <article key={line.span.id}><Task job={line.job}/>
        <p>{localTime(line.start)} – {line.span.endedAtMs ? localTime(line.end) : 'En curso'}</p>
        <small>{line.job.task.internal ? 'Interno · ' : ''}{duration(line.end-line.start)} {line.span.reason}</small>
        {!!line.provisional && <small>En revisión · {duration(line.provisional)} provisionales</small>}
        {line.span.endedAtMs && civilDay(line.span.startedAtMs) === v.date &&
          <button onClick={() => { edit(line); open('manual') }}>Corregir</button>}
      </article>)}
      <h3>Acreditado por barco y tarea</h3>
      {[...v.totals].map(([key,ms]) => <p key={key}>{key} · {duration(ms)}</p>)}
      <p>Materiales · {v.materials.map(m => m.description + ' × ' + m.quantity).join(', ') || 'Sin apuntes atribuibles'}</p>
      <p>Incidencias · {v.issues.map(i => i.note).join(', ') || 'Sin avisos propios'}</p>
      {v.day?.pending.map((p,i) => <p key={i}>{p.route} · {p.detail}</p>)}
      {!!v.disputes.length && <p>Tiempo discutido · Revisión pendiente</p>}
      <button onClick={() => open('manual')}>Añadir trabajo omitido</button>
      <button onClick={() => open('request')}>Solicitar corrección de otro día</button>
      {page === 'hours' ? <button className="green" onClick={() => open('final')}>Finalizar jornada</button> :
        !v.active && !v.day?.confirmation && <>
          {!!v.holes.length && <div className="hint">Hay intervalos sin actividad en el turno transcurrido.
            {!v.day?.breakMarked && v.holes.map(h => <p key={h.start}>{hm(h.start)} – {hm(h.end)}</p>)}
            <label><input type="checkbox" checked={complete} onChange={e => mark(e.target.checked)}/> No falta trabajo por anotar</label>
          </div>}
          <button className="green" onClick={() => submit({kind:'confirm',completeNotes:complete})}>Confirmar jornada</button>
        </>}
    </>
  }
}
