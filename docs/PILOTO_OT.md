# Piloto de una orden completa · Propuesta para validar con el equipo

Revisión 2.1 · 30 de diciembre de 2026

Este documento organiza el trabajo pendiente. No autoriza cambios de código ni el uso de datos reales. La referencia V0.8.2 tiene perfiles locales, una tarea por orden y factura simulada. La prueba de extremo a extremo sigue pendiente.

## Primera entrega en tres incrementos

1. Recepción y ejecución. Chefa identifica cliente, barco, motor cuando proceda, tipo de trabajo, petición, fecha objetivo, presupuesto y alcance autorizado. Distinguir diagnóstico de reparación. Borja planifica responsable, ayudas, prioridad y espera por piezas, autorización o pruebas. El trabajador inicia, cambia, pausa o termina su participación. Mostrar instrucciones al volver. Ofrecer nota de reanudación breve y motivo rápido en interrupciones relevantes. Evitar texto obligatorio en cada pausa.
2. Revisión previa a factura. Ver en una pantalla horas reales y propuestas, cambios autorizados, consumos netos, referencias por resolver, comprobaciones técnicas y ajustes sin motivo. Chefa debe poder abrir directamente la discrepancia. Distinguir revisión técnica, prueba bajo carga y prueba de mar si aplican. Validar quién resuelve cada bloqueo antes del piloto.
3. Conciliación con Golden. Empezar con enlace manual y ejemplos sintéticos. Mostrar por separado pendiente de facturar, facturado parcial o total, abonos y saldo pendiente de cobro con fecha de corte. Si falta evidencia, mostrar desconocido. Una garantía puede no generar factura nueva. No automatizar importaciones hasta conocer las columnas disponibles.

## Datos mínimos y controles

- IDs estables para sociedad, actividad, persona, cliente, embarcación, motor y artículo. Buscar por nombre, matrícula o casco sin usar el nombre como clave. Admitir varios motores y conservar titular y montaje vigentes en la fecha del trabajo.
- OT → tareas → asignaciones → tramos individuales. Guardar inicio, fin, pausas, origen, autor y rectificaciones vinculadas. Mantener saldos heredados como tales. Evitar solapamientos por persona. Si dos dispositivos generan eventos incompatibles, conservar ambos y remitir a revisión sin duplicar totales.
- Separar actividad ejecutora y destino de coste. Un trabajo del taller puede destinarse a cliente, preparación de venta, garantía, repetición o trabajo interno. Una garantía enlaza la OT original. Separar estancia, maniobras y reparación. No sumar cargos internos al ingreso consolidado.
- Presupuesto versionado, alcance, límites, persona que aprueba, fecha, canal, evidencia y motivo. Distinguir estimación técnica de autorización externa. Si se prevé exceder lo aprobado, dejar el extra pendiente y avisar sin recortar el tiempo real. No fijar umbrales comerciales nuevos sin acuerdo.
- Cada material conserva tarea, autor, referencia o descripción provisional, cantidad, unidad, ubicación, fecha y movimiento de origen. Distinguir solicitado, retirado, utilizado, devuelto, revisado, salida de Golden y facturado. Un escáner es opcional. Corregir con movimiento vinculado.
- Relacionar OT y líneas de factura mediante asignaciones con cantidad o importe y unidad. Admitir varias facturas por OT y varias OT por factura. Evitar doble asignación. Conservar importes decimales, base, impuestos, total y abonos. Si un cobro parcial afecta a varias OT y falta desglose, informar a nivel factura sin repartirlo arbitrariamente.
- Importaciones futuras en zona de revisión por lote, archivo, hoja, fila y fecha de corte. Clave de documento por sociedad, ejercicio, tipo, serie y número, más línea estable cuando exista. Preservar ceros iniciales. Una fila de Excel no es por sí sola una clave estable. Comprobar signos, IVA y decimales. Repeticiones exactas no alteran totales. Mandar diferencias o coincidencias ambiguas a revisión.
- Costes con origen, fecha y método. Revisar si extras, instalación o transporte ya vienen incluidos. Distinguir coste interno de tarifa de venta. No derivar costes individuales ni márgenes definitivos de agregados sin validar.

## Casos de aceptación con datos inventados

| Caso | Resultado que debe verificarse |
|---|---|
| José 08:00–10:00 y Borja 09:00–09:30 en la misma tarea | 2 h de trabajo sin contar dos veces el intervalo y 2,5 h-persona. Si se facturan 2 h por tiempo, justificar la diferencia de 0,5 h. La salida del ayudante no cierra la tarea del responsable. |
| Una persona cambia A → B, pausa B y vuelve | Identifica B como última pausa y permite elegir A. Cancelar no modifica nada. Dos relojes simultáneos de una persona se señalan. |
| 20 h reales y 12 facturadas por tiempo | Se mantienen 20 h y se explica el destino de las 8 h. Si quedan pendientes de otra factura no son automáticamente descuento o pérdida. |
| Servicio cerrado más 2 h explícitas y una estancia | Solo 2 h facturadas expresamente. No dividir el precio cerrado por tarifa. |
| Tres filtros retirados, dos instalados y uno devuelto sin usar | Consumo de dos. No volver a restar la devolución del consumo registrado. Importar dos veces la misma factura no duplica documentos ni salidas. Referencia desconocida visible para Chefa. |
| Diagnóstico autorizado y ampliación rechazada | Conservar trabajo real y alcance inicial. El extra no queda autorizado. Aceptar una ampliación en otro caso no inicia reloj. |
| Previsión 1 h, sin incidencia | A 1 h 29 min cierre directo. A 1 h 30 min revisión. Con previsión 4 h, 30 min extra aún no alcanzan el 25 %. |
| Dos OT, una factura mixta y un abono parcial | Cada línea asignada una vez. Mantener el saldo de factura si se desconoce el reparto del cobro. |
| Retoma o preparación de barco propio, garantía y repetición | Coste en su destino, vínculo con operación u orden original, sin crear ingresos ficticios. Si falta coste, margen provisional. |
| Sin cobertura, cierre de app y doble reenvío | Recuperar eventos locales pendientes y aceptar cada uno una sola vez. Un conflicto conserva ambas versiones para revisión. |
| Previsión 2 h sin incidencias, límites predeterminados | A 2 h 29 min 59 s cierre directo. A 2 h 30 min revisión. Sin previsión ni incidencia, cierre técnico directo. |
| Incidencia sin tiempo adicional y sin cobertura | Parar el contador de quien avisa, guardar el tramo y mostrar envío pendiente. Informar de entrega solo tras confirmación. No reanudar automáticamente. |
| Ayuda simultánea y previsión en horas-persona | Comparar la previsión con la suma individual. Si se desconoce la unidad, pedir aclaración antes de calcular desviaciones. |
| Ampliación sin evidencia, material sin identificar y factura parcial | Mantener el cierre técnico si procede. Mostrar a Chefa los dos bloqueos, la factura vinculada y el cobro desconocido si falta evidencia. |

## Primera prueba integral propuesta

Seguir una OT ficticia desde un diagnóstico autorizado hasta una factura parcial simulada. Incluir una ayuda, una interrupción, una incidencia, una ampliación, dos filtros instalados y una devolución. Verificar que cada tramo y material se contabiliza una sola vez. Chefa debe poder explicar cada diferencia desde su pantalla. Comprobar qué queda por autorizar, facturar y cobrar por separado.

## Prueba temprana de voz propuesta

Usar frases ficticias en castellano y gallego, con ruido y sin él. Ejemplo «Estiven dúas horas co motor do barco de Antonio, cambiei dous filtros e hai que revisar unha fuga». Partir de la tarea activa. Con varios Antonio, pedir solo el dato necesario para identificar la embarcación. Con 100 minutos registrados mostrar los 20 minutos de diferencia sin sumar ni sustituir tiempos. La fuga queda por revisar. Confirmar antes de guardar. Medir errores y tiempo frente a entrada manual. No enviar audio a terceros. Si falta dictado, el registro manual sigue disponible.

## Decisiones abiertas antes de implementar cada flujo

- Borja y equipo. Acordar quién termina una tarea compartida, qué ocurre con los demás contadores ante una incidencia y cuándo una incidencia resuelta deja de bloquear el cierre.
- Taller y Oficina. Acordar unidad de previsión, tiempos auxiliares y datos mínimos para iniciar diagnóstico. Los intervalos sin imputar no se asignan por defecto.
- Gonzalo y equipo. Identificar dispositivos compartidos, validar cambio de usuario sin mostrar datos ajenos y decidir quién resuelve conflictos de sincronización.
- Oficina y Dirección. Confirmar origen de costes, condiciones de garantía y criterio de cierre administrativo independiente del cobro.

## Validación antes de ampliar

- Confirmar con Borja, Chefa y Fernando qué puede devolver o cerrar cada rol, quién aprueba ajustes y qué evidencia se admite. Revisar qué exporta Golden realmente.
- Empezar con casos ficticios. Para un piloto real exigir autorización, aislamiento y permisos por rol comprobados, copias cifradas y restauración ensayada. Mantener el circuito anterior en paralelo.
- Propuesta de una semana con un operario, Chefa y apoyo puntual de Borja y Fernando. Revisar diez OT completas. Si faltan casos, ampliar la muestra. Medir tiempo de registro, materiales omitidos, horas sin destino o sin justificar, días de cierre a factura y duplicados. Acordar umbrales con el equipo antes de decidir el paso a producción.
- Dejar para etapas posteriores retomas completas, plantillas comerciales, gestión de plazas, escaneo, IA avanzada y sustitución de Trello. La tesorería a 13 semanas corresponde a un trabajo paralelo de dirección. No condicionar su preparación al desarrollo del taller.
