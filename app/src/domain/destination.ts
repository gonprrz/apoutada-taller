import type { Id, WorkSpan } from './model'

// Catálogo de ensayo. Los UUID opacos de la versión anterior quedan por identificar.
export const demoDestination = 'demo-taller' as Id<'destination'>
export function classification(span: WorkSpan) {
  return span.costDestinationId === demoDestination ? 'known' : 'pending'
}
