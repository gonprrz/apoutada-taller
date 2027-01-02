import { useEffect, useRef, useState } from 'react'
import { credited } from '../../domain/transitions'
import { classification } from '../../domain/destination'
import { differences, exportCopy, readCopy, restore } from '../../backup/copy'
import { example, importLegacy } from '../../migration/legacy'
import { errorMessage, Workshop } from '../../storage/database'
import { schema, type Change } from '../../storage/contract'
import { consumed } from '../../storage/integrity'
import { action, author, sample } from './samples'

type Snapshot = Awaited<ReturnType<Workshop['snapshot']>>

export default function Diagnostics({ name }: { name?: string }) {
  const [message, setMessage] = useState('Abriendo IndexedDB…')
  const [db] = useState(() => new Workshop(name, () => setMessage('Actualización bloqueada. Cierra las demás pestañas.')))
  const [data, setData] = useState<Awaited<ReturnType<Workshop['diagnostics']>>>()
  const selected = useRef('')
  const [details, setDetails] = useState('')
  const [raw, setRaw] = useState('')
  const [restored, setRestored] = useState<Snapshot>()
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState<Change>()
  const lock = useRef(false)

  async function run(work: () => Promise<string>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setDetails('')
    setFailed(false)
    setMessage('Operación pendiente…')
    try {
      const result = await work()
      try {
        setData(await db.diagnostics(selected.current))
        setMessage(result)
      } catch (error) {
        setFailed(true)
        setData(undefined)
        setMessage(result + ' · Lectura posterior fallida. Recarga los datos. ' + errorMessage(error))
      }
    } catch (error) {
      setFailed(true)
      setMessage('Operación sin confirmar. ' + errorMessage(error))
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  function reload() {
    return run(async () => {
      await db.open()
      await db.device()
      return 'Registros leídos de IndexedDB'
    })
  }
  useEffect(() => {
    void reload()
    return () => db.close()
  }, [db])

  const task = data?.task
  const assignment = data?.items.find(r => r.kind === 'assignment')
  const spans = data?.spans ?? []
  const used = task ? consumed(data.items, task.id, 'SIM-01', 'ud') : 0
  const now = Date.now()
  const totals = credited(spans, data?.disputed ?? [], now)
  const hours = (ms: number) => ms < 0 ? 'Revisar reloj' : (ms / 3600000).toFixed(2) + ' h-persona'

  async function save(op: Change) {
    setRetry(op)
    const result = await db.save(op)
    setRetry(undefined)
    if (result === 'duplicate') return 'Registro ya existente. Se conservan los datos locales.'
    if (result !== 'saved' && result !== 'duplicate') {
      setFailed(true)
      return 'Conflicto registrado. ' + result
    }
    const created = op.rows.find(r => r.kind === 'task')
    if (created) selected.current = created.id
    return 'Guardado en este dispositivo · Pendiente de enviar'
  }

  function record(type: 'work' | 'materials' | 'issue') {
    return run(async () => {
      if (!task || assignment?.kind !== 'assignment') throw Error('Selecciona una tarea')
      return save(action(type, task, assignment, await db.device()))
    })
  }

  async function download() {
    const blob = new Blob([await exportCopy(db)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'taller-sintetico.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    return 'Copia generada. Descarga solicitada. Comprueba el archivo en Descargas.'
  }

  return <section onClickCapture={event => {
    if (event.detail > 1 && event.target instanceof HTMLButtonElement) event.stopPropagation()
  }}>
    <h2>Diagnóstico local</h2>
    <p>IndexedDB · {db.isOpen() ? 'Abierta' : 'Sin abrir'} · Esquema {schema}</p>
    <output className={failed ? 'invalid' : 'insufficient'}>{message}</output>
    <div className="controls">
      <button disabled={busy} onClick={reload}>Recargar datos</button>
      {retry && <button disabled={busy} onClick={() => run(() => save(retry))}>Reintentar guardado</button>}
    </div>
    {data && <>
      <p>Órdenes: {data.orders} · Tareas: {data.taskCount}
        {' · '}Tramos: {spans.length} · Movimientos: {data.movements}</p>
      <p>Tiempo acreditado: {hours(totals.confirmed)} · Provisional: {hours(totals.provisional)}
        {' · '}Saldo heredado: {data.balance} s</p>
      <p>Tramos con destino pendiente: {spans.filter(s => classification(s) === 'pending').length}</p>
      <p>Pendientes de enviar: {data.pending} · Conflictos: {data.conflicts}</p>
      <button disabled={busy} onClick={() => run(async () => {
        setDetails(JSON.stringify(await db.snapshot(), null, 2))
        return 'Registros y operaciones leídos'
      })}>Consultar registros y operaciones</button>
      {details && <pre>{details}</pre>}
      {!name && <><h3>Datos ficticios</h3>
      <button disabled={busy || !!retry} onClick={() => run(async () => save(sample(await db.device())))}>
        Crear OT ficticia</button>
      {task && <label>Orden de prueba
        <select disabled={busy} value={task.id} onChange={event => {
          selected.current = event.target.value
          void reload()
        }}>
          {data.tasks.map(t => <option key={t.id} value={t.id}>{data.labels.get(t.orderId)}</option>)}
        </select>
        Filtros utilizados: {used}
      </label>}
      <div className="controls">
        <button disabled={busy || !!retry || task?.technicalState !== 'pending'} onClick={() => record('work')}>Registrar 2 h</button>
        <button disabled={busy || !!retry || !task || used > 0}
          onClick={() => record('materials')}>Registrar materiales</button>
        <button disabled={busy || !!retry || !task || task.technicalState === 'review'} onClick={() => record('issue')}>Registrar incidencia</button>
        <button disabled={busy} onClick={() => run(async () => {
          const report = await importLegacy(db, example, author)
          setFailed(report.rejected > 0)
          return [
            'OT procesadas: ' + report.processed, 'creadas: ' + report.created,
            'omitidas: ' + report.skipped, 'rechazadas: ' + report.rejected,
            'saldo de origen: ' + report.before + ' s', 'saldo local del lote: ' + report.after + ' s',
            'saldo inicial: ' + report.initial + ' s', 'detalle diario: ' + report.reliable + ' s',
            'sin detalle fiable: ' + report.undetailed + ' s', ...report.warnings, ...report.differences,
          ].join(' · ')
        })}>
          Importar ejemplo V0.8.2</button>
      </div>
      </>}
      <h3>Copias JSON de prueba</h3>
      <p><button disabled={busy} onClick={() => run(download)}>Exportar copia</button></p>
      <label>Seleccionar y validar copia
        <input type="file" accept=".json" disabled={busy} onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void run(async () => {
            setRaw('')
            setPreview('')
            setRestored(undefined)
            const content = await file.text()
            const copy = readCopy(content)
            setRaw(content)
            setPreview(copy.data.records.length + ' registros · ' + copy.data.operations.length + ' operaciones')
            return 'Copia válida'
          })
        }}/>
      </label>
      <p>{preview}</p>
      <div className="controls">
        <button disabled={busy || !raw} onClick={() => run(async () => {
          setRestored(await restore(raw))
          return 'Restauración verificada en almacén independiente'
        })}>Restaurar por separado</button>
        <button disabled={busy || !restored} onClick={() => run(async () => {
          if (!restored) throw Error('Falta restaurar la copia')
          const diff = differences(await db.snapshot(), restored)
          return diff.length ? 'Diferencias con la base activa: ' + diff.join(', ') : 'Coincidencia completa'
        })}>Comparar con la base activa</button>
      </div>
    </>}
  </section>
}
