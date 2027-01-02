import { useEffect, useRef, type ReactNode } from 'react'
import type { Job } from '../../domain/journey'

const paths = {
  anchor: 'M12 7V22M5 11H19M2 14Q3 22 12 22Q21 22 22 14M2 14L6 16M22 14L18 16M12 7a2.5 2.5 0 1 1 .01 0',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8',
  pause: 'M7 4h3v16H7zM15 4h3v16h-3z',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  ok: 'M3 12l6 6L21 5',
  play: 'M6 3l14 9L6 21z',
  find: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l7 7',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  time: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 6v6l4 2',
  cup: 'M3 8h14v6q0 5-5 5H8q-5 0-5-5zM17 9h2a3 3 0 0 1 0 6h-2M6 2v2M12 2v2M3 22h16',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
}

export function Icon({name}: {name:keyof typeof paths}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]}/></svg>
}

export function Voice({open}: {open:()=>void}) {
  const wave = [9,18,32,14,44,26,12,36,19,51,28,12].map((height,i) => <em key={i} style={{height}}/>)
  return <button className="voice" onClick={open}>
    <i aria-hidden="true">{wave}<Icon name="mic"/>{[...wave].reverse()}</i>
    Hablar<small>Simulación · Sin grabación</small>
  </button>
}

export function Task({job}: {job:Job}) {
  return <><strong>{job.order.boat}</strong> · {job.task.title}
    <small>{[job.order.info,job.assignment?.role === 'helper' && 'Ayuda',
      job.assignment?.lastPause !== undefined && 'Pausada',job.task.id.slice(0,6)].filter(Boolean).join(' · ')}</small>
    {job.task.instructions && <small>{job.task.instructions}</small>}</>
}

export function Modal({close, children, busy, error, retry}: {
  close:()=>void; children:ReactNode; busy:boolean; error:string; retry?:()=>void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  },[])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <fieldset disabled={busy || !!retry}>{children}</fieldset>
    {error && <p role="alert">{error}</p>}
    {retry && <button disabled={busy} onClick={retry}>Reintentar guardado</button>}
    <button disabled={busy} onClick={close}>Cancelar</button>
  </dialog>
}
