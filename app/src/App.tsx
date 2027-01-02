import { useState } from 'react'
import { version } from '../package.json'
import { decideClosure } from './domain/closure'
import Diagnostics from './features/diagnostics/Diagnostics'
import JourneyApp from './features/journey/JourneyApp'
import { scenario } from './storage/journey'

export default function App() {
  const hash = window.location.hash
  if (hash !== '#diagnostico' && hash !== '#copia-jornada') return <JourneyApp />
  return <Development scenarioCopy={hash === '#copia-jornada'} />
}

function Development({scenarioCopy}: {scenarioCopy:boolean}) {
  const [seconds, setSeconds] = useState(8999)
  const decision = decideClosure({
    actual: { seconds, unit: 'duration' },
    forecast: { seconds: 7200, unit: seconds === 0 ? 'unknown' : 'duration' },
    issues: [],
  })
  return (
    <main>
      <header>Náutica A Poutada <small>Desarrollo · V{version}</small></header>
      <a href="./">Volver a Mi jornada</a>
      <h1>{scenarioCopy ? 'Copia de Mi jornada' : 'Gestión de taller'}</h1>
      <section>
        <h2>Cierre técnico</h2>
        <p>Ejemplo ficticio · Previsión de 2 h sin incidencias</p>
        <label>Duración real
          <select value={seconds} onChange={event => setSeconds(Number(event.target.value))}>
            <option value={8999}>2 h 29 min 59 s</option>
            <option value={9000}>2 h 30 min</option>
            <option value={0}>Unidad desconocida</option>
            <option value={-1}>Tiempo negativo</option>
          </select>
        </label>
        <output className={decision.outcome}>{decision.outcome === 'review' ? 'Revisión técnica de Borja'
          : decision.outcome === 'direct' ? 'Cierre técnico directo'
          : decision.outcome === 'invalid' ? 'Error de tiempo' : 'Información insuficiente'}</output>
      </section>
      <Diagnostics name={scenarioCopy ? scenario : undefined} />
    </main>
  )
}
