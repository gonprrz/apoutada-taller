import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { decideClosure } from '../src/domain/closure.ts'

const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8')
const script = html.split('<script>')[1].split('</script>')[0]
const nodes = {}
const reference = runInNewContext(script + '\n;({plan,routeEnd,S})', {
  document: {
    body: { classList: { toggle() {} } },
    getElementById(id) { return nodes[id] ??= {} },
    querySelectorAll() { return [] },
  },
  dlg: { addEventListener() {} },
  localStorage: { getItem() { return null } },
  setInterval() {},
})

const measurement = seconds => ({ seconds, unit: 'duration' })
const statuses = { accepted: 'Aceptada', rejected: 'Rechazada', pending: 'Pendiente' }
let count = 0
for (const [hours, seconds] of [[0, 600], [1, 5340], [1, 5400], [2, 8999],
  [2, 9000], [4, 16200], [4, 18000], [1, 3600], [1, 3601]]) {
  for (const status of [null, 'accepted', 'rejected', 'pending']) {
    for (const [percent, minutes] of [[25, 30], [0, 0], [50, 15]]) {
      Object.assign(reference.S, { percent, minutes })
      const job = { h: hours, s: seconds, start: 0,
        issues: status ? [{ status: statuses[status], extra: 0.5 }] : [] }
      reference.routeEnd(job)
      const result = decideClosure({
        actual: measurement(seconds), forecast: measurement(hours * 3600), percent, minutes,
        issues: status ? [{ status: 'open', extension: { status, amount: measurement(1800) } }] : [],
      })
      const context = JSON.stringify({ hours, seconds, status, percent, minutes })
      assert.equal(result.plannedSeconds, reference.plan(job) * 3600, context)
      assert.equal(result.outcome, job.z === 4 ? 'review' : 'direct', context)
      assert.equal(result.reasons.includes('issue'), job.reason.includes('incidencia'), context)
      assert.equal(result.reasons.includes('overrun'), job.reason.includes('Exceso'), context)
      count++
    }
  }
}
console.log(count, 'casos equivalentes a V0.8.2')
