# Náutica A Poutada · Fase 6.3 · Bloque B.1

**Encargo ejecutable para Codex en VS Code**
**Alcance aprobado por Gonzalo** — Correcciones de integridad previas a Mi jornada
**Rama** — `feature/base-v090`
**Base** — `af6a606c9db48d740e44cc34c08a9f2f88a102d9` · `0.9.0-dev.2`
**Versión objetivo** — `0.9.0-dev.2.1`

## 1. Mandato y autonomía

Lee este encargo completo y ejecuta el bloque B.1. Tienes autonomía para reproducir los hallazgos, formular hipótesis alternativas, diseñar la solución mínima, implementar, probar, corregir, medir y documentar. No te detengas tras presentar un plan. No pidas autorización por archivo o por prueba. Si algo exige una decisión del taller, aísla ese punto, formula una pregunta concreta y continúa lo independiente.

Lee `AGENTS.md` y consulta las secciones pertinentes de `CONTINUAR.md`, `docs/PILOTO_OT.md` y `docs/BLOQUE_B.md`. El último describe el bloque anterior. No lo vuelvas a ejecutar. Respeta las decisiones recientes de Gonzalo y considera históricas las instrucciones de Sites.

Antes de escribir comprueba brevemente rama, HEAD y estado local. Es normal encontrar `docs/BLOQUE_B1.md` sin seguimiento. Consérvalo intacto. Si la rama o la base difieren de las indicadas al comenzar, informa antes de escribir. Respeta cambios ajenos y evita sobrescribirlos. En una reanudación reconoce tu trabajo ya realizado.

- Trabaja solo en el repositorio abierto. Puedes modificar la aplicación y sus pruebas en `app/`, añadir pruebas y actualizar `CONTINUAR.md`. Si hace falta, añade una nota técnica breve en `docs/`. Evita cambios cosméticos ajenos.
- Gonzalo gestiona Git desde PowerShell. Solo consultas locales. Sin preparar índice, commits, ramas, etiquetas, cambios de rama, operaciones remotas, descartes ni limpieza.
- No modifiques `AGENTS.md`, `docs/PILOTO_OT.md`, los encargos, `dist/index.html` de la raíz ni los tres archivos CJS originales. Puedes leer la referencia y ejecutar sus pruebas con datos ficticios.
- Sin instalaciones, actualizaciones de dependencias, cambios globales, permisos elevados, cambios de sandbox o políticas. Usa las dependencias ya instaladas y `npm.cmd` en PowerShell. Si falta algo, identifica la carencia y da el comando exacto para Gonzalo. No lo ejecutes.
- Sin navegador, escritorio, red, Drive, OneDrive, correo, Sites, Golden, Trello, Jibble, conectores, secretos, datos reales o publicaciones. No accedas a las claves originales de localStorage ni a los datos del navegador. Solo simulación local con datos sintéticos y bases temporales aisladas.
- No borres ni reinicies la base activa. No descartes conflictos ni operaciones previas. No comiences el bloque C ni desarrolles servidor, autenticación, sincronización real, PWA, IA o contabilidad. No rediseñes las cinco vistas.
- Comunica en español solo avances útiles y bloqueos reales. Evita repetir auditorías generales.

## 2. Criterio de revisión independiente

La auditoría inicial leyó el código de la base indicada. Para pausas y materiales empleó un sustituto en memoria del almacenamiento. El caso del saldo se reprodujo ejecutando la conversión sobre la demo original. Las conclusiones son hipótesis a contrastar con el código y con Dexie sobre fake-indexeddb. Distingue defecto accesible hoy, limitación del diagnóstico, riesgo del futuro flujo operativo y política empresarial pendiente.

Para cada hallazgo registra evidencia, resultado anterior, cambio mínimo, resultado posterior y prueba asociada. Si el diagnóstico original era incorrecto, explica por qué y conserva el comportamiento correcto. No fuerces una corrección para confirmar la auditoría. Cuando sea posible escribe primero una prueba que reproduzca el defecto, observa el fallo y después hazla pasar. No alteres expectativas válidas ni debilites el tipado para conseguirlo.

Usa los nombres de funciones como guía, pues las líneas pueden variar. Revisa especialmente `Workshop.save/context`, `validateChange`, `relations/consumed`, `change`, `action`, `Diagnostics`, `convert/importLegacy`, `decideClosure`, `times` y la validación de copias.

## 3. A-02 · Pausa con una modificación concurrente — prioridad alta

**Riesgo.** Una propuesta obsoleta puede quedar en conflicto mientras el tramo principal sigue abierto. La detección del conflicto es correcta. El peligro consiste en seguir mostrando como trabajo confirmado el tiempo posterior a la pausa solicitada.

**Reproducción.** Con dos conexiones a la misma base temporal, inicia un tramo a las 10:00. A conserva la versión de la tarea. B cambia un dato independiente, por ejemplo el título, y guarda una versión posterior. A solicita pausar a las 12:00 con su versión antigua. Consulta a las 17:00 y tras cerrar y reabrir conexiones. Usa instantes fijos y comprueba el estado persistido, la operación, el resultado que recibe la interfaz y los totales.

**Resultado exigido.**

- Conserva el instante original de pausa, el autor, el tramo, la tarea, el dispositivo y la identidad de la acción. No sustituyas las 12:00 por la hora del reintento.
- Si solo cambió un dato independiente y puedes demostrar que el tramo de esa persona sigue siendo el mismo, admite una pausa transaccional sobre la versión vigente sin sobrescribir la edición ajena. Comprueba las precondiciones dentro de la transacción. Si no puedes demostrar compatibilidad, registra la propuesta para revisión.
- Ante conflicto real conserva ambas acciones. Distingue trabajo acreditado, tiempo provisional y conflicto en el cálculo y en el diagnóstico. A las 17:00 no deben figurar siete horas confirmadas por una pausa solicitada a las 12:00. No presentes una pausa pendiente como guardada definitivamente ni ocultes otros tramos válidos.
- Si ya se cerró el tramo con otra hora o se inició otro, no cierres el tramo nuevo ni sobrescribas el anterior. No reabras automáticamente una tarea. No cierres el trabajo de un ayudante al pausar al responsable ni viceversa.
- Un reenvío de la misma acción no crea otra pausa ni otro conflicto. Una escritura fallida conserva el dato necesario para reintentar y no muestra éxito. Verifica qué ocurre al reiniciar después de guardar un conflicto.
- Comprueba que las copias conservan la evidencia y que la restauración reproduce el resultado. No inventes quién tiene autoridad para resolverlo.

## 4. A-01 · Materiales registrados desde dos pestañas — prioridad alta

**Riesgo.** El ID de operación evita repetir el mismo envío. Dos acciones distintas pueden representar tanto una repetición accidental como dos consumos reales. La auditoría observó que dos ejecuciones de la misma acción de diagnóstico pasan de dos a cuatro filtros. Eso por sí solo no prueba que exista un duplicado empresarial.

**Reproducción.** Abre dos conexiones, lee la misma tarea desde ambas antes de guardar y utiliza el flujo de materiales de la pantalla de diagnóstico. Registra desde A el ejemplo de retirar tres, utilizar dos y devolver uno. Desde B repite la acción con su lectura antigua. Comprueba IDs, versiones, vínculos y totales. Distingue la repetición del ejemplo de una segunda retirada real.

**Resultado exigido.**

- Conserva la idempotencia por operación y rechaza el mismo ID con contenido incompatible. Para el ejemplo de diagnóstico, que pretende registrar un único lote por tarea, impide la doble aplicación desde dos pestañas mediante una comprobación transaccional o una identidad estable del ejemplo.
- En el dominio, distingue identidad del movimiento físico, identidad de operación y referencia de catálogo. Un movimiento identificado dos veces no suma dos veces. Una retirada diferente y legítima de la misma referencia sí se puede contabilizar.
- Cuando exista una retirada vinculada, valida la coherencia de tarea, referencia disponible, unidad, sentido del movimiento y cantidades vinculadas acumuladas, incluyendo lo ya guardado y las filas del lote actual. Comprueba dos consumos o devoluciones concurrentes contra esa misma retirada. Impide que dos escrituras válidas por separado excedan juntas la cantidad disponible sin generar una discrepancia revisable.
- No restes una devolución de lo que ya se contabilizó como utilizado. Mantén tres retirados, dos utilizados y uno devuelto como dos consumidos. No descuentes existencias de Golden.
- No deduzcas duplicidad solo por fecha, persona, tarea, texto, cantidad o referencia. Ante identidad dudosa conserva la evidencia y permite revisión. No borres ni fusiones automáticamente. Mantén materiales provisionales y consumos heredados legítimos sin retirada documentada.
- No construyas un inventario completo. Si una regla comercial es incierta, deja constancia de la discrepancia sin imponer una política definitiva.

## 5. A-03 · Transiciones de tarea — prioridad alta

**Riesgo.** Una fila válida con la versión esperada puede representar un cambio empresarial indebido. Examina las rutas reales de escritura y la distancia entre la función pura de cierre y el almacenamiento.

**Reproducción.** Intenta guardar tareas terminadas, en espera o en revisión como activas mediante una operación ordinaria con versión correcta. Intenta cerrar directamente una tarea con incidencia o exceso suficiente. Comprueba también un cambio de título permitido que no altere el estado.

**Resultado exigido.**

- Centraliza las reglas mínimas en el dominio y compruébalas en el límite de escritura, comparando el estado persistido y el propuesto. Evita que una etiqueta genérica de operación permita saltarse las reglas. Distingue creación, actualización, pausa, incidencia, cierre y carga histórica.
- Permite iniciar desde pendiente y reanudar una pausa válida. Exige una actuación explícita adecuada antes de salir de espera o revisión. Una tarea terminada no se reabre por una escritura ordinaria. Si un flujo excepcional aún no está definido, deja la operación bloqueada con una explicación.
- Conserva los códigos heredados 0, 1, 2, 3 y 4 y su significado. No infieras transiciones por comparación numérica. No uses un único indicador de pausa de la tarea para determinar por sí solo si sigue trabajando otra persona.
- Integra `decideClosure()` en la decisión de cierre técnico ordinario, sin duplicar la fórmula. Emplea datos coherentes, previsión vigente, magnitudes comparables, ampliaciones aceptadas e incidencias incluidas las históricas. Explicita cómo pasas de milisegundos a segundos y prueba los límites 2:29:59 y 2:30:00 para dos horas previstas.
- Sin previsión ni incidencia se mantiene el cierre directo. No confundas una previsión existente con unidad desconocida con la ausencia de previsión. Un resultado inválido, insuficiente o incompatible no autoriza el cierre directo.
- Con incidencia, incluso de cero horas extra, conserva el aviso y el instante de parada de quien avisa. Si hay otros participantes, no inventes una orden global de parada o una autoridad de cierre. Ante política no acordada protege los tramos restantes y señala la necesidad de revisión. No simules permisos reales ni avisos recibidos.
- Separa los casos de importación y restauración de las transiciones ordinarias sin abrir una vía genérica para omitir las validaciones. No alteres datos históricos solo porque su estado final no equivale a una transición actual.
- Comprueba el efecto en `records` y `operations` y la reversión de la transacción ante fallo. Mantén cambios compatibles del bloque B. No implementes la interfaz operativa de Mi jornada.

## 6. M-01 · Saldos iniciales heredados — defecto reproducido

La función `init(j)` de `dist/index.html` puede añadir la fecha del día de apertura a un apunte marcado «Saldo inicial de demo». El conversor suma actualmente su cantidad al detalle diario. El saldo se conserva, pero se exagera la fiabilidad de la fecha.

Reproduce con la demo original en entorno aislado como en `tests/equivalence.mjs`, o con una muestra fiel al formato que genera `init`. No escribas en la referencia ni leas el navegador. Documenta cuál usaste.

- Separa saldo inicial, detalle diario auténtico de contador o registro manual y diferencias sin detalle fiable. Conserva el original y la fecha de procedencia como evidencia, sin convertir esa fecha en trabajo confirmado.
- La demo de referencia auditada contenía 18.190 segundos de saldo inicial y devolvía cero sin detalle. Si reproduces exactamente esa muestra, espera 18.190 segundos conservados y 18.190 sin fecha diaria fiable. No fijes ese número en producción.
- Prueba también saldo de 7.200 s con 3.600 s manuales y 3.600 s de demo, saldo sin entradas, detalle superior al total, fracciones de segundo y segunda importación idéntica. No añadas un tramo inventado ni sumes dos veces el saldo.
- Distingue en el diagnóstico horas de tramos y saldo histórico. Si presentas un total combinado, explica sus componentes y descarta dobles conteos. Conserva el ejemplo previo de 7.200 s con 3.600 s sin detalle.

## 7. M-02 · Lotes con orígenes diferentes

Prueba la misma instantánea con dos identificadores de origen diferentes y un lote modificado con el mismo origen. Mantén la idempotencia ya existente para mismo origen y contenido. Si detectas igualdad del contenido relevante bajo otro origen, informa de posible duplicidad antes de consolidar otra vez, sin perder procedencia. No fusiones personas por el nombre ni por su posición. Dos lotes legítimos pueden parecerse.

Aplica una detección sencilla y exacta cuando proceda. No introduzcas coincidencia difusa, servicios externos ni migración real. Verifica que un lote en conflicto no genere sucesivos conflictos idénticos y que un rechazo deje intactos los totales. Documenta qué queda para la conciliación futura.

## 8. M-03 · Destinos económicos

Comprueba qué garantiza realmente `costDestinationId` y dónde se generan IDs sin destino identificable. Distingue formato válido de referencia existente. Revisa el caso sintético de `samples.ts`.

Define el contrato mínimo que permita identificar o marcar como pendiente el destino de un tramo, separándolo de sociedad y actividad ejecutora. Un tramo solo puede imputarse una vez. Mantén su duración aunque falte clasificación. Si introduces un catálogo mínimo, que sea exclusivamente ficticio y comprueba referencias huérfanas. Si aún no hay entidad fiable, expresa la limitación en tipos o validación y evita clasificar IDs arbitrarios como destinos verificados.

Prueba destino conocido, desconocido, heredado y referencia incoherente. No conviertas una ausencia en ingreso, coste cero o trabajo facturable por defecto. Cliente, garantía, repetición, trabajo interno, preparación de venta e invernaje son ejemplos para discutir, no una política cerrada. No crees un ERP ni una estructura financiera completa.

## 9. M-04 · Coste de las consultas por persona

Revisa `Workshop.context()`. El índice compuesto por asignación e instante permite buscar vecinos, pero la comprobación puede consultar cada asignación histórica de la persona en cada escritura.

Compara con datos sintéticos reproducibles y la misma cantidad total de tramos.

| Caso | Tramos | Distribución |
|---|---:|---|
| Referencia | 3.000 | Una asignación |
| Taller | 3.000 | 1.000 asignaciones de una persona |
| Control | 3.000 | Varias personas y varias tareas |

Mide por separado preparación, consulta y escritura validada. Incluye inicio, pausa, solapamiento entre asignaciones distintas e intervalo contiguo permitido. Registra número de consultas o iteraciones y tiempos de varias ejecuciones, con mediana y entorno. Evita umbrales de milisegundos frágiles. La simulación en memoria no acredita velocidad en móvil.

Si confirmas crecimiento evitable, optimiza la consulta por persona y tiempo. Valora un índice derivado u otra alternativa simple. Si duplicas el ID de persona en un tramo, verifica su coherencia con la asignación y rellena los registros antiguos mediante una migración probada. Mantén las tres tablas salvo evidencia de una ventaja concreta. No sacrifiques detección de solapamientos, integridad, atomicidad o compatibilidad por velocidad. Evita convertir una prueba de medición costosa en una penalización permanente de la batería normal.

## 10. Observaciones menores B-01 y B-02

- **B-01.** Distingue identidad del dispositivo de origen e identidad de un futuro receptor operativo. Conserva la restauración aislada de diagnóstico y su comparación exacta. Documenta que el ID del emisor no se debe adoptar automáticamente al activar una copia en otro dispositivo. No implementes recuperación operativa multidispositivo.
- **B-02.** Conserva accesible el diagnóstico para las pruebas actuales. Documenta su separación futura de Mi jornada. No elimines sus controles ni crees navegación definitiva. Si ajustas mensajes ahora, diferencia guardado local, conflicto, lectura fallida tras guardar y envío pendiente. Una consulta posterior fallida no debe transformar una escritura confirmada en una invitación a repetirla.

## 11. Compatibilidad y alcance de los cambios

- Mantén la base `apoutada-dev-b`, esquema de partida 2, formato de copia 1 y las versiones de registro. La versión de la app es independiente del esquema. Solo incrementa esquema o formato por necesidad demostrada.
- No cambies la base de nombre para ocultar incompatibilidades. Si haces una migración, prueba apertura desde la versión anterior con registros, operaciones, saldos y conflictos. Simula fallo y verifica reversión. No reescribas el historial sin trazabilidad. Conserva el soporte para copias válidas anteriores o proporciona conversión explícita, comprobada y no destructiva.
- Incluye una muestra sintética del formato anterior creada con la lógica anterior o una representación fiel. Una copia creada y restaurada solo con código nuevo no demuestra compatibilidad. Verifica rechazo de archivos corruptos, restauración aislada repetida y coincidencia de relaciones, cantidades y tiempos.
- No cambies la semántica comercial de Golden. No des por acordada la política de incidencias resueltas o de tareas compartidas. Registra las decisiones que requieren a Borja, Chefa o Dirección.
- Conserva TypeScript estricto. Evita supresiones de errores, atajos mediante any y pruebas debilitadas. Mantén el código comprensible para un único responsable técnico. No añadas infraestructura ni dependencias.
- Actualiza a `0.9.0-dev.2.1` en `app/package.json`, metadatos de versión del proyecto en `app/package-lock.json` y pantalla. Si la pantalla lee el paquete, evita duplicar la constante. Mantén las versiones de los paquetes instalados.

## 12. Validación y cierre

Utiliza Vitest y Dexie real sobre fake-indexeddb. Para concurrencia abre dos conexiones independientes a la misma base temporal y usa instantes controlados. Prueba repeticiones, fallos y reapertura. Aísla y limpia solo bases creadas por las propias pruebas. Conserva el alcance de las 64 pruebas Vitest anteriores, 108 equivalencias y regresiones originales. No cuentes estas cifras como ejecuciones nuevas sin verificarlas. Evita sumar escenarios solapados como si fueran pruebas independientes.

Ejecuta desde `app/` y registra el resultado individual.

~~~powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
~~~

Desde la raíz, ejecuta las comprobaciones siguientes.

~~~powershell
node --unhandled-rejections=strict prueba.cjs
node perfiles.cjs
node exportaciones.cjs
git diff --check
git status --short -uall
git diff --stat
git diff --exit-code v0.8.2 -- dist/index.html prueba.cjs perfiles.cjs exportaciones.cjs
~~~

Comprueba también los archivos nuevos sin seguimiento, que no aparecen en el diff ordinario. Verifica que la salida de compilación queda en `app/dist/`, que se preservan los archivos protegidos y que no hay datos privados ni artefactos generados para versionar. Corrige dentro del alcance y repite las validaciones afectadas.

Añade una sección a `CONTINUAR.md` con las decisiones, migraciones si las hay, pruebas, mediciones, límites y pendientes. No reescribas el historial. No incluyas rutas personales. Deja información suficiente para retomar el trabajo en un chat nuevo antes del bloque C.

## 13. Informe de entrega y decisión sobre Mi jornada

Entrega en español un informe breve y verificable.

1. Indica rama, base, versión resultante y archivos modificados o creados. Separa el encargo aportado por Gonzalo.
2. Presenta una tabla de los nueve hallazgos A-01 a A-03, M-01 a M-04 y B-01 a B-02. Para cada uno indica si se confirmó, matizó, descartó o sigue pendiente, su evidencia, corrección y prueba. Si no se reproduce, explica las condiciones ensayadas.
3. Expón los resultados exactos del escenario de pausa a las 12:00 consultada a las 17:00, de los dos registros de filtros y de los saldos de demo. Incluye el resultado al reabrir, reenviar y restaurar cuando corresponda.
4. Compara consultas y tiempos por distribución antes y después de optimizar. Señala coste residual y límites de la simulación.
5. Informa de tipado, compilación, pruebas nuevas, regresiones, compatibilidad de copias y esquema, con códigos de salida. Distingue pruebas ejecutadas, simulaciones, inspección estática y comprobaciones manuales pendientes.
6. Da a Gonzalo pasos manuales breves, con resultados esperados, solo para funciones visibles en la pantalla actual. Si un caso solo puede verificarse mediante prueba automatizada, dilo.
7. Indica riesgos abiertos, decisiones del equipo, archivos para el siguiente commit y mensaje sugerido. No ejecutes Git de escritura.
8. Emite una recomendación razonada para iniciar o aplazar Mi jornada. No declares resuelto un riesgo alto sin evidencia suficiente. Si persiste un riesgo que pueda inflar horas, duplicar materiales o permitir transiciones indebidas, describe el bloqueo y la corrección mínima pendiente.

**Fin del alcance.** Detente al entregar B.1. El paso al bloque C requiere una decisión posterior de Gonzalo. Comienza ahora la revisión y la implementación autorizadas.
