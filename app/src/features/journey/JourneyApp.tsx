import { useEffect, useRef, useState } from 'react'
import { liveQuery } from 'dexie'
import { version } from '../../../package.json'
import logo from '../../poutada.webp'
import { journey, selection, type Command, type Context, type Journey, type Person } from '../../domain/journey'
import { civilDay } from '../../domain/time'
import { duration, hm } from '../../domain/shift'
import { Workshop, errorMessage } from '../../storage/database'
import { execute, intent, prepare, profiles, readContext, scenario, type Intent } from '../../storage/journey'
import { Actions, type Screen } from './Actions'
import { Icon, Modal, Voice } from './Controls'
import './journey.css'

function tab(key: string, value?: string) {
  try {
    if (value !== undefined) sessionStorage.setItem('ap.c1.' + key,value)
    return sessionStorage.getItem('ap.c1.' + key)
  } catch { return null }
}

export default function JourneyApp() {
  const [db] = useState(() => new Workshop(scenario, () => setError('Cierra las otras pestañas para actualizar.')))
  const [profile,setProfile] = useState(() => tab('profile'))
  const [now,tick] = useState(Date.now)
  const [loaded,load] = useState<{id:string|null; day:string; data:Context}>()
  const [refresh,update] = useState(0)
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const lock = useRef(false)
  const [retry,setRetry] = useState<Intent>()
  const [modal,show] = useState<{screen:Screen;view:Journey}>()
  const date = civilDay(now)
  useEffect(() => {
    const sync = () => { tick(Date.now()); update(x => x+1) }
    const timer = window.setInterval(() => tick(Date.now()),1000)
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pageshow',sync)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('pageshow',sync)
      db.close()
    }
  },[db])
  useEffect(() => {
    const subscription = liveQuery(async () => {
      const people = profiles(await db.records.where('kind').equals('person').toArray())
      const person = people.find(p => p.id === profile)
      return readContext(db,date,person?.id)
    }).subscribe({
      next: data => load({id:profile,day:date,data}),
      error: e => { load(undefined); setError('Lectura local fallida. ' + errorMessage(e)) },
    })
    return () => subscription.unsubscribe()
  },[db,profile,date,refresh])

  const data = loaded?.id === profile && loaded.day === date ? loaded.data : undefined
  const people = profiles(data?.rows ?? [])
  const person = people.find(p => p.id === profile)
  const view = person && data ? journey(data,person.id,now) : undefined
  const rest = view?.day?.resting
  const active = view?.active
  const last = view?.paused[0]
  const job = view?.current ?? last

  function close() {
    show(undefined)
    setRetry(undefined)
    setError('')
  }
  function choose(p: Person) {
    close()
    setMessage('')
    tab('profile',p.id)
    setProfile(p.id)
  }
  function open(screen:Screen) {
    if (!view) return
    setError('')
    show({screen,view})
  }
  async function run(request?: Intent) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (!request) {
        await prepare(db)
        setMessage('Escenario local preparado')
      } else {
        const result = await execute(db,request)
        if (request.command.kind === 'start') tab('task.' + request.person,request.command.task)
        setMessage(result)
        close()
        if (request.command.kind === 'pause' && modal && modal.screen !== 'voice') {
          const time = Date.now()
          try {
            const next = journey(await readContext(db,civilDay(time),request.person),request.person,time)
            show({screen:'final',view:next})
          } catch (e) { setError('Parada guardada. Recarga para revisar. ' + errorMessage(e)) }
        }
      }
      tick(Date.now())
      update(x => x+1)
    } catch (e) {
      if (request && e instanceof Error && e.name !== 'Error') setRetry(request)
      setError('No se pudo guardar. ' + errorMessage(e))
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function send(command:Command) {
    const base = modal?.view ?? view
    if (base) void run(intent(base,command))
  }
  const resume = last && <button className="green" onClick={() => send({kind:'start',task:last.task.id})}>
    <Icon name="play"/>Reanudar</button>
  const search = <button onClick={() => open('search')}><Icon name="swap"/>{active ? 'Cambiar' : 'Buscar barco'}</button>
  const list = <button onClick={() => open('tasks')}><Icon name="list"/>Mis tareas</button>

  return <main className="journey">
    <header>
      <span className="brand"><span className="mark"><img alt="A Poutada" src={logo}/></span>Mi jornada</span>
      {person && <button disabled={busy || !!retry} onClick={() => open('profiles')}>{person.name} ⌄</button>}
    </header>
    <div role="status">{busy ? 'Guardando en este dispositivo…' : message}</div>
    {!modal && error && <div role="alert">{error}
      {retry ? <button onClick={() => run(retry)}>Reintentar guardado</button> :
        <button onClick={() => { close(); update(x => x+1) }}>Actualizar datos</button>}
      {retry && <button onClick={close}>Cancelar</button>}
    </div>}
    <section>
      {!data ? <p>Abriendo Mi jornada…</p> : !view ? <>
        <article className="hero"><div className="tag">Simulación local</div>
          <h1>¿Quién va a trabajar?</h1><p>Perfiles de prueba sin contraseña.</p>
        </article>
        {people.length ? <div className="grid">{people.map(p =>
          <button key={p.id} className="navy" onClick={() => choose(p)}>{p.name}</button>)}</div> :
          <><p>Prepara una vez cuatro perfiles y trabajos ficticios en un almacén independiente.</p>
            <button disabled={busy} className="green" onClick={() => run()}>Preparar escenario de prueba</button></>}
      </> : <fieldset disabled={busy || !!retry}>
        <div className="row shift"><span>{hm(now)}</span><span>Turno · {view.shift.start} – {view.shift.end}</span></div>
        {view.incoherent && <p role="alert">Reloj incoherente. Revisa la hora del dispositivo.</p>}
        {!!view.disputes.length && <p className="hint">Tiempo en revisión · Consulta Mis horas</p>}
        {view.reminder === 'start' && <div className="hint">Sin actividad registrada hoy.
          <div className="pair"><button onClick={() => open('search')}>Empezar ahora</button>
          <button onClick={() => open('early')}>Ya había empezado</button></div>
          <button onClick={() => send({kind:'dismiss',notice:'start'})}>Descartar hoy</button></div>}
        {view.reminder === 'end' && <div className="hint">Fin del turno previsto. El contador sigue en marcha.
          <button onClick={() => open('final')}>Revisar y finalizar jornada</button>
          <div className="pair"><button onClick={() => send({kind:'pause'})}>Parar ahora</button>
          <button onClick={() => send({kind:'dismiss',notice:'end'})}>Seguir trabajando</button></div></div>}
        <article className="hero panel">
          <div className={'tag' + (active ? ' live' : '')}>{rest ? 'Descanso' : active ?
            job?.assignment?.role === 'helper' ? 'Ayuda en curso' : 'En curso' : last ? 'Última pausa' : 'Sin tarea activa'}</div>
          <h1>{rest ? 'En descanso' : job?.order.boat ?? 'Hola, ' + view.person.name}</h1>
          <p>{job ? (rest ? job.order.boat + ' · ' : '') + job.task.title : 'Elige tu próximo trabajo.'}</p>
          {job?.task.instructions && <small>{job.task.instructions}</small>}
          {active && <><div className="clock" role="timer" aria-live="off">{view.incoherent ? '—' : duration(now-active.startedAtMs)}</div>
            <small>Desde las {hm(active.startedAtMs)} {civilDay(active.startedAtMs) !== date && civilDay(active.startedAtMs)}</small></>}
          <Voice open={() => open('voice')}/>
        </article>
        {active ? <>
          <div className="pair"><button className="yellow" onClick={() => send({kind:'pause'})}><Icon name="pause"/>Pausar</button>{search}</div>
          <div className="pair"><button className="alert" onClick={() => open('issue')}><Icon name="flag"/>Avisar</button>
            <button className="green" onClick={() => open('finish')}><Icon name="ok"/>
              {job?.assignment?.role === 'helper' ? 'Fin de ayuda' : 'Terminar'}</button></div>
        </> : <>
          <div className="pair">{resume ?? list}{search}</div>
          <div className="pair">{last ? list : <button onClick={() => open('hours')}><Icon name="time"/>Mis horas</button>}
            {rest ? <button onClick={() => send({kind:'back'})}>Volver sin iniciar</button> :
              <button onClick={() => send({kind:'rest'})}><Icon name="cup"/>Descanso</button>}</div>
        </>}
        <button className="extra" onClick={() => open('more')}>Más · {active ? 'Materiales, descanso y notas' : 'Mis horas y opciones'}</button>
        {view.day?.confirmation && <p>✓ {view.day.status}</p>}
      </fieldset>}
    </section>
    <footer><span>Desarrollo · V{version}<br/>Datos ficticios · Solo local</span>
      {import.meta.env.DEV && <div><a href="#copia-jornada" target="_blank" rel="noreferrer">Copias</a>
        <a href="#diagnostico" target="_blank" rel="noreferrer">Diagnóstico</a></div>}</footer>
    {modal && <Modal busy={busy} error={error} close={close} retry={retry ? () => run(retry) : undefined}>
      <Actions key={modal.screen} {...modal} now={now} people={people} profile={choose} submit={send} fail={setError} cancel={close}
        remembered={selection(modal.view.jobs,tab('task.' + modal.view.person.id))}
        remember={job => tab('task.' + modal.view.person.id,job.task.id)}/>
    </Modal>}
  </main>
}
