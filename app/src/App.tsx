import { useState } from 'react'
import { version } from '../package.json'
import { decideClosure } from './domain/closure'

export default function App() {
  const [seconds, setSeconds] = useState(8999)
  const decision = decideClosure({
    actual: { seconds, unit: 'duration' },
    forecast: { seconds: 7200, unit: 'duration' },
    issues: [],
  })
  return (
    <main>
      <header>Náutica A Poutada <small>Desarrollo · V{version}</small></header>
      <h1>Gestión de taller</h1>
      <section>
        <h2>Cierre técnico</h2>
        <p>Ejemplo ficticio · Previsión de 2 h sin incidencias</p>
        <label>Duración real
          <select value={seconds} onChange={event => setSeconds(Number(event.target.value))}>
            <option value={8999}>2 h 29 min 59 s</option>
            <option value={9000}>2 h 30 min</option>
          </select>
        </label>
        <output>{decision.outcome === 'review' ? 'Revisión técnica de Borja'
          : decision.outcome === 'direct' ? 'Cierre técnico directo' : 'Revisar datos'}</output>
      </section>
    </main>
  )
}
