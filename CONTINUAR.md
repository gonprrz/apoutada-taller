# A Poutada · Taller v0.8.2 | 29 de diciembre de 2026

## Prompt para iniciar el siguiente chat

Soy Gonzalo Pérez González. Continúa conmigo el desarrollo iterativo del prototipo de Náutica A Poutada. Lee este documento y el ZIP. Trabaja sobre el sitio existente https://poutada-taller.n-utica-a-po-5481.chatgpt.site, project_id appgprj_6b3286e63a8c81918c67d444d4b6898c. Abre la última versión con Sites y compara con la copia antes de tocar nada. Conserva URL, permisos y registros locales. No crees otro sitio ni sobrescribas una versión posterior. Si no tienes acceso, utiliza la copia local y aclara qué queda pendiente de publicar. Mantén cuatro botones grandes para mecánicos y la operativa de Chefa. Revisa las pruebas y actualiza este documento tras cada cambio. Primero confirma la versión y resume los pendientes. Espera mi siguiente modificación.

## Qué contiene el paquete

- dist/index.html es la aplicación completa en HTML, CSS y JavaScript, sin compilación. Para prueba local ejecutar desde la carpeta extraída «python -m http.server 8000» y abrir http://localhost:8000/dist/ en el mismo ordenador. El micrófono depende de permisos y navegador.
- .openai/hosting.json identifica el proyecto de Sites. Usar las herramientas de Sites para editar y publicar. El identificador no da acceso por sí solo. No incluir credenciales.
- prueba.cjs se ejecuta con «node prueba.cjs». Simula el DOM para comprobar lógica de estados. No sustituye una prueba visual en móvil y escritorio.
- La copia solo contiene el prototipo y documentación. Las pruebas, fotos y registros de cada usuario están en localStorage, clave poutada1, vinculados al origen y al perfil del navegador. Cambiar de chat no borra esos datos. Un HTML local, otro dispositivo o navegador no los comparte. No borrar datos ni restablecer la demo. El Excel sirve de consulta, no restaura el estado. No usar datos de clientes reales.

## Acuerdos de trabajo

Empresa familiar de A Pobra do Caramiñal. Fernando padre dirige, Fernando hijo trabaja la parte financiera, Gonzalo la digitalización. Chefa administra y factura. Borja organiza el taller y trabaja también como mecánico. Brais hace electromecánica, José fibra y pintura, Eva limpieza. Prioridad de 2027: registrar bien y reducir transcripción y ajustes sin explicación. Mantener bajo coste y simplicidad.

1. Mi jornada. Cuatro acciones grandes, dinámicas. En curso, Hablar, Pausar, Avisar y Terminar. Un contador por persona. Cambiar de tarea pausa la anterior. Conservar observación original y descripción estandarizada. Una orden del prototipo representa una tarea. Falta soportar varias tareas y personas por orden de forma completa.
2. Taller de Borja. Kanban con Pendiente (0), En curso o pausa (1), En espera (2), Pendiente de revisión (4), Terminada (3). No reordenar esos códigos almacenados. Las cerradas no deben reanudarse. La revisión de una incidencia es diferente de la validación final.
3. Oficina. Chefa revisa materiales previstos para presupuestar y usados para facturar, sin equiparar revisado con facturado. Excel diario con hojas Brais, Eva, Borja y José. Mes, trabajador, día, embarcación, trabajos realizados, horas trabajadas, total y pestañas Materiales y Actividad. Conservar formato de los registros de febrero a mayo de 2026. Presupuestos, facturación e inventario siguen fuera, en Golden. El borrador de ampliación no envía mensajes.
4. Dirección. Horas, costes de prueba y desviaciones. Separar tiempo previsto, autorizado, real, facturado y cobrado. Servicios a precio cerrado no equivalen a horas. Nunca borrar tiempo real por descuentos.
5. Administración. Catálogo, tarifa, umbrales, historial, CSV y reinicio local. Roles simulados. Sin autenticación real, sin servidor compartido, sin integración de Golden, Trello o Jibble.

## Flujo y comprobaciones de v0.7

- Crear Bi Japi, limpieza interior de Eva, previsión 1,5 h. Iniciar y avisar de corrosión, +1 h. Se pausa al guardar. Incluso con 0 h se revisa. En Taller debe aparecer en revisión, sin botón de cierre. No reanudar desde el trabajador.
- Borja puede devolver con instrucciones sin ampliar o, para tiempo extra, pasar a Oficina. Solo entonces queda en espera de autorización. Chefa registra respuesta simulada y constancia. Aceptar suma la hora a 2,5 h, sin arrancar el reloj. Rechazar conserva alcance inicial. El cliente no recibe un mensaje real.
- Al terminar una tarea con incidencia, Borja valida el cierre o devuelve al taller. Sin incidencias se cierra directamente salvo exceso que alcance simultáneamente 25 % y 30 min sobre previsión actual. Configurable. Sin previsión y sin incidencia se cierra. Revisar 1 h frente a 1 h 29 y 1 h 30. Probar también en móvil.
- Migración local: al renderizar, las tareas en espera con última incidencia Pendiente sin revisión ni constancia pasan a revisión técnica. Las que ya tienen constancia permanecen en espera. No reconstruye la captura si se abre otro dispositivo.
- Cambios previos: v0.6 separó cierre y revisión final. Anteriormente se añadieron materiales, dictado, Excel diario y cuatro botones. El HTML antiguo de la biblioteca no es la última versión.

## Próximos pasos pendientes de validar

1. Probar el circuito con el equipo y añadir copia/restauración de pruebas antes de cambiar almacenamiento. Dictado por reconocimiento del navegador y reglas simples, no IA completa. Probar gallego, ruido y falta de red. No confundir trabajo iniciado con material consumido.
2. Estimaciones automáticas para Borja todavía pendientes. Baremo histórico provisional de 911 casos en 86 categorías, 49 sin casos en la extracción consultada. Mostrar mediana, rango y número de comparables, permitir corrección y conservar estimación original. Priorizar registros limpios de 2027. Registrar dificultades de acceso, desmontajes e incidencias sin repartir tiempos mixtos arbitrariamente.
3. Diagnóstico previo, autorización inicial externa, registro de ajustes, Excel mensual, controles de solapamiento y revisión de tiempos. No desarrollar inventario ni emisión de facturas salvo nueva decisión.
4. Antes de producción: permisos reales, sincronización entre dispositivos, cola sin conexión, copias, protección de datos, pruebas de uso y costes. Arquitectura posible PWA, IndexedDB y PostgreSQL. No decidida. Mantener separada la jornada laboral de Jibble.
5. Fuentes históricas aparte: APoutada_Consolidado_Costes_2026.db, APoutada_Auditoria_OT_2026.xlsx y APoutada_Auditoria_Horas.xlsx. No se incluyen por confidencialidad. Pedirlas solo si el siguiente trabajo requiere esos datos. No publicar nóminas. Abril, junio y diciembre pendientes en la última fuente de costes. Enero sin horas numéricas de José. No convertir ausencias en ceros. Los registros de enero a mayo suman 2.839 h. El porcentaje real facturado no está determinado.

## V0.8 · Identificación simulada, 28 de diciembre de 2026

Primera visita a Mi jornada sin identidad válida: elegir José, Brais, Eva o Borja. Clave local independiente poutada.worker.v1 con identificadores jose, brais, eva y borja. Mantener el orden de people para las asignaciones numéricas de poutada1. Al identificar se guarda la demo inicial si no existe. No sustituir registros previos. Cambiar desde el nombre, seleccionar, confirmar o cancelar. Los relojes siguen corriendo. Cerrar el formulario activo antes de cambiar. Las cinco vistas se mantienen accesibles para probar, también desde el selector inicial. Borja usa el menú para ir a Taller. Sin PIN, autenticación ni sincronización. Una pestaña de trabajo por navegador. En equipo compartido comprobar el nombre antes de registrar.
Ejecutar node --unhandled-rejections=strict prueba.cjs y node perfiles.cjs con Node moderno. Prueba física pendiente en móvil y ordenador: recarga, bloqueo de pantalla, cambio cancelado y confirmado, pausa, incidencia, regreso desde Taller y Excel. Usar solo datos ficticios. La selección de la primera de varias tareas pausadas queda pendiente para la mejora 3. Para identificar la revisión publicada consultar la versión 8 en Sites y contrastar el commit con el repositorio.

## V0.8.1 · Corrección del cambio de perfil, 29 de diciembre de 2026

La selección de otro trabajador abre una confirmación interna con ambos nombres y el barco activo, cuando lo hay. Cancelar, cerrar o pulsar Escape conserva la identidad. Confirmar guarda la nueva selección. Se mantiene la identificación inicial directa. El cambio de perfil ya no depende de confirm() del navegador. Las otras acciones que usan confirm() quedan fuera de esta corrección. La causa exacta del fallo original en el navegador del usuario sigue sin verificarse.
Pruebas de perfiles con confirm() bloqueado, 122 comprobaciones incluidas las 12 transiciones. Chrome en vista previa con Costero activo, cancelación, Borja a Brais, Eva, recarga, José y regreso a Borja. Verificar en la ventana original de Sites. La siguiente mejora funcional queda pendiente.

## V0.8.2 · Exportaciones y confirmaciones, 29 de diciembre de 2026

Oficina genera el Excel por fecha aunque no haya movimientos. Administración exporta las órdenes a CSV. Se intenta descargar mediante un enlace visible, con reintento, Guardar como cuando el entorno lo ofrece y copia tabulada por hoja. Solo se confirma guardado cuando el selector de archivos finaliza la escritura. Comprobar recepción efectiva en el dispositivo. Las confirmaciones de cambio de tarea, trabajo interno y restablecimiento se hacen dentro de la aplicación.
Restablecer requiere casilla y confirmación. Se guarda una única copia local en poutada1.beforeReset, recuperable en Administración. Recuperar intercambia los estados. Los relojes activos conservan su fecha de inicio. Una sola pestaña. La copia local no protege contra borrado de datos del navegador. No restablecer las pruebas del usuario. Probar el circuito completo solo con un perfil de navegador aparte y datos ficticios.
Ejecutar también node exportaciones.cjs. No efectuar comprobaciones con navegador salvo nueva indicación. Se recomienda iniciar el desarrollo paralelo en VS Code tras validar esta corrección y mantener Sites como referencia hasta probar el circuito compartido de OT, horas y Excel.

## V0.9.0-dev.1 · Fase 6.3, bloque A completado

Aplicación independiente en app/ con React, TypeScript estricto, Vite y Vitest. src/App.tsx muestra dos ejemplos sintéticos. src/domain/ separa OT, tareas, asignaciones, tramos e incidencias. src/storage/ define el contrato de escritura atómica de registro y operación (esquema 1), sin persistencia operativa.

decideClosure recibe segundos enteros por duración o tiempo-persona. Suma ampliaciones aceptadas y conserva cualquier incidencia histórica y el exceso como motivos simultáneos. Compara los límites decimales sin redondear segundos. Sin previsión positiva deja la desviación sin calcular. A diferencia de la referencia devuelve estados explícitos ante datos insuficientes, incompatibles o inválidos. El cierre es exclusivamente técnico.

Node 22.20.0 desde la raíz: node --experimental-strip-types app/tests/equivalence.mjs superó 108 casos contra la referencia en VM. Las tres regresiones indicadas arriba terminaron con código 0 (12 aserciones, 122 y 28 comprobaciones). Sin pruebas de navegador.

Dependencias directas verificadas en package.json, package-lock.json y node_modules. React y React DOM 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, @vitejs/plugin-react 6.4.0, @types/react 19.3.4 y @types/react-dom 19.3.0. Versionar app/package-lock.json.

Desde app/ en PowerShell, npm.cmd run typecheck, npm.cmd test y npm.cmd run build terminaron con código 0. Pasaron 35 pruebas Vitest y los 108 casos de equivalencia ya mencionados. BigInt compara la representación decimal del límite, incluida la notación científica. Se probaron fronteras de porcentaje y minutos, unidad desconocida, ampliaciones incompatibles y desbordamiento de la suma. Vite generó app/dist/ y se verificó el mismo SHA-256 del HTML original antes y después. Los archivos protegidos coinciden con v0.8.2.

Para arrancar en desarrollo usar npm.cmd run dev desde app/. Pendiente validación visual cuando se autorice. La pantalla solo demuestra la regla de cierre. La V0.9.0 completa sigue en desarrollo. Para el bloque B, previa autorización, concretar persistencia atómica, recuperación y pruebas con copias ficticias.

## V0.9.0-dev.2 · Fase 6.3, bloque B en validación

Persistencia y recuperación sintética. Base apoutada-dev-b, esquema Dexie 1. records agrupa filas discriminadas con clave id e índices kind, personId, assignmentId, taskId y origin único para lotes. operations usa id y state. metadata usa key para el dispositivo. Identificadores UUID locales, autor de diagnóstico simulado. La versión anterior de cada fila es la propuesta menos uno. En una transacción de escritura se comprueban referencias, versión y solapes por persona y se persisten juntas filas y operación pendiente. Conflictos conservan la propuesta separada. Reintento por ID y contenido. Sin entrega remota.

Instantes Unix en ms, fecha civil Europe/Madrid, saldos y previsiones en segundos. La unión de intervalos se calcula por intervención y el tiempo-persona por suma. Los materiales se contabilizan por utilización, sin volver a restar devoluciones. El contrato de A evoluciona a cambios de varias entidades para permitir pausas atómicas. La interfaz de diagnóstico usa exclusivamente ejemplos.

Importación explícita de instantánea sintética 0.8.2 con origin estable y cuatro workers en orden heredado. Conservar el mismo origin en cada reintento. Los índices solo localizan datos dentro de la instantánea original preservada mediante sourceId y sourcePath. Otro origen se trata como lote independiente. Un cambio se presenta para revisión sin fusión. Se conserva s como saldo y el detalle diario, notas, previsiones, ampliaciones y materiales previstos/descartados en el original. No se infieren intervalos, destino ni unidad de previsión. JSON de desarrollo formato 1 con historial, metadatos y comprobación accidental FNV-1a, sin autenticidad ni cifrado. Restauración aislada por suma de comprobación, sin sustituir el almacén activo.

Pendiente instalación exacta de dexie y fake-indexeddb por Gonzalo. npm.cmd run typecheck, npm.cmd test y npm.cmd run build devolvieron 1 por dependencias ausentes. Ejecución parcial Vitest: 35 casos A y 10 nuevos de dominio, migración y copia en memoria superados. Equivalencia independiente: 108 casos. Regresiones originales: 12, 122 y 28 comprobaciones, salida 0. Pendientes validaciones completas, incluidos fallos inyectados, dos conexiones, actualización de esquema aislada y dos simulaciones sin red. fake-indexeddb no acredita cuota, batería ni persistencia física.

Tras validar, prueba manual desde app/ con npm.cmd run dev. Crear OT, registrar dos horas, materiales e incidencia, recargar, exportar, verificar recepción, validar y restaurar por separado. Comparar antes de añadir más datos. Importar dos veces el ejemplo y verificar omisión. Probar apertura en dispositivos cuando se autorice. Antes de C acordar tareas compartidas, revisión de conflictos y tratamiento de incidencias resueltas. Antes de datos reales revisar permisos, cifrado, custodia y restauración.

### Cierre técnico del bloque B · V0.9.0-dev.2

Gonzalo instaló dexie 4.4.7 y fake-indexeddb 6.2.9 (desarrollo). Versiones exactas verificadas. npm.cmd run typecheck, npm.cmd test y npm.cmd run build terminaron con código 0. Vitest ejecutó 64 pruebas (35 de A, 10 nuevas de dominio y copia, 19 nuevas de integración). Además, 108 equivalencias y las tres regresiones originales (12, 122 y 28 comprobaciones) pasaron. Salida en app/dist/. Referencia protegida sin diferencias contra v0.8.2.

Se conservan las tres tablas. Esquema 2 añade en records orderId, technicalState, date, startedAtMs, [taskId+kind] y [assignmentId+startedAtMs]. Los registros y la copia formato 1 conservan su estructura. Validación con vecinos temporales por asignación sobre histórico ya validado. Coste dependiente del número de asignaciones por persona. Los contadores se recuperan por instantes. El diagnóstico lee tareas, tramos y saldos para sus totales y consulta movimientos de la selección. Reserva la instantánea completa para detalle explícito, copia y comparación. La comprobación de la copia recorre todos los registros e historial y ordena intervalos.

Medición aislada en fake-indexeddb con 3000 tramos precargados de una asignación. Consultar diez tramos tardó 12 ms por recorrido y 1 ms por índice. Dos propuestas solapadas y un alta contigua tardaron juntas 6 ms. Una muestra en memoria, sin garantía de latencia física. Antes de ampliar volumen, medir muchas asignaciones por persona y memoria de las copias con adjuntos. Valorar entonces un índice por persona e instante o aislar tramos si se justifica.

Cobertura de docs/BLOQUE_B.md, apartado 20. Casos agrupados por comportamiento en app/tests/local.test.ts y storage.test.ts.

| Casos | Evidencia |
|---|---|
| 01–10 | Apertura, reapertura de OT, IDs, relaciones y parte completo con inicio, cierre, filtros e incidencia. |
| 11–17 | Transacción confirmada por evento complete, fallos tras escribir filas, rechazo de huérfanos y reintentos por ID. |
| 18–25 | Fechas y duraciones inválidas, solapes, inicios simultáneos, ayuda, jornada de 23 h y unión de intervalos. |
| 26–30 | Dos conexiones, versión obsoleta, primera escritura conservada, propuesta en conflicto y carrera de inicios. |
| 31–40 | Lote repetido, cinco códigos, persona por índice, instantánea original con notas y ampliación, materiales, saldos, cambios y rechazo. |
| 41–53 | Copia validada y comparada íntegramente, restauración repetida y aislada, versión futura, daño, duplicados, relaciones y conflictos. |
| 54–59 | Cuota y aborto inyectados, API ausente, reversión, reintento y confirmación solo al completar. Bloqueo de pestañas reales pendiente. |
| 60–65 | Dos almacenes simulados. Reenvío único e ID incompatible. El cierre se mantiene y la propuesta temporal queda en conflicto sin duplicar totales. No hay acuse remoto. |
| 66–70 | Tres retirados, dos utilizados, uno devuelto, consumo dos y solicitud sin referencia identificada. |
| 71–73 | Actualización 1 a 2 con filas y operaciones reales de prueba, y reversión al fallar tras una eliminación en base temporal. |

Prueba física pendiente de Gonzalo. En una base inicialmente vacía el circuito de diagnóstico deja una OT, una tarea, un tramo de dos horas, tres movimientos, dos filtros utilizados y cuatro operaciones pendientes. Guardar la copia fuera del navegador y verificar comparación antes de modificar el original. La importación de ejemplo añade 7200 s históricos, 3600 sin detalle diario. Repetirla omite una OT. Validar también persistencia al cerrar el navegador y mensajes de error. Pendientes del futuro bloque C: decidir uso compartido, permisos y resolución de incidencias antes de trasladar Mi jornada.

## V0.9.0-dev.2.1 · Bloque B.1 · 31 de diciembre de 2026

Base af6a606, rama feature/base-v090. Correcciones de integridad previas a Mi jornada. Se observaron cinco fallos de regresión antes de corregir. Evidencia con Dexie 4.4.7 y fake-indexeddb 6.2.9 en app/tests/storage.test.ts, salvo indicación.

| Hallazgo | Evidencia y decisión |
|---|---|
| A-01 confirmado para diagnóstico | Dos acciones distintas de dos conexiones sumaban 4 filtros. Ahora el lote de ejemplo se comprueba dentro de la transacción y queda en 2. Otra retirada física identificada permite llegar a 4. Se comprueban sentido, referencia, unidad, tarea y suma de usos y devoluciones vinculados. El ID de fila identifica el movimiento, separado del ID de envío. Exceso concurrente queda en conflicto. |
| A-02 confirmado | Tras cambio de título, inicio 10 h y pausa 12 h, a las 17 h se computaban 7 h. La pausa se aplica sobre la tarea vigente solo si sigue siendo compatible el tramo y se guarda también la propuesta original. Tras reapertura, reenvío y copia quedan 2 h. En conflicto sobre tramo abierto, 2 h acreditadas y 5 provisionales. Con cierre a las 13 h y reinicio a las 14 h, 2 acreditadas y 4 provisionales. El tramo nuevo sigue abierto. |
| A-03 confirmado | Se reactivaba una tarea terminada. Se comparan estados y versiones, se bloquean salidas ordinarias de espera, revisión y terminada y se usa decideClosure al cerrar. Se truncan ms a segundos tras sumar o unir intervalos. 2:29:59 y 2:29:59.999 cierran, 2:30:00 exige revisión con previsión de 2 h. La incidencia conserva la actividad del ayudante y obliga a revisión. Sin unidad heredada, cierre bloqueado. |
| M-01 confirmado | Muestra fiel de init con cinco saldos de demo. De 18190 s conservados, antes 0 sin fecha fiable y ahora 18190. Se separan Manual, Contador y saldo inicial, con el apunte original preservado. Probados fracciones, detalle superior, ausencia y mezcla. |
| M-02 confirmado | Otro origen con igual instantánea duplicaba la OT. Comparación canónica excluyendo origin, conservación de una propuesta para revisión y un solo saldo de 7200 s. Los lotes parecidos requieren conciliación humana. |
| M-03 matizado | Un ID válido no verificaba un destino. Solo demo-taller identifica el ejemplo. Ausencias y UUID antiguos quedan pendientes. Sociedad y actividad son opcionales independientes. Se rechazan cambios de destino al cerrar el tramo. |
| M-04 confirmado | Se conserva apoutada-dev-b y sus tres tablas. Esquema 3 añade relatedId y [workerKey+startedAtMs]. workerKey deriva de la asignación al guardar, migrar y restaurar. Se excluye del historial y de la copia lógica. Se rechaza una clave aportada por el llamante. Probados esquema 2 a 3, fallo inyectado con reversión y copia de formato 1 serializada como en esquema 2, restaurada dos veces. |
| B-01 preventivo | Restaurar en aislamiento conserva el dispositivo emisor para comparación exacta. La futura activación operativa deberá generar la identidad propia del receptor. |
| B-02 confirmado por inspección | Separamos el resultado de escritura del fallo de lectura posterior y retiramos los controles obsoletos hasta recargar. Mantener el diagnóstico separado de la navegación operativa futura. Pendiente validación visual. |

Medianas en ms de tres ejecuciones por distribución sobre 3000 tramos. Windows 11 y Node 22.20, fake-indexeddb en memoria. Cada celda representa antes / después. Los intentos de solape, inicio contiguo y pausa incluyen validación y escritura. La preparación incluye carga directa de los datos de ensayo.

| Asignaciones / personas | Preparación | Vecinos | Solape | Inicio | Pausa |
|---|---|---|---|---|---|
| 1 / 1 | 429.66 / 507.60 | 0.58 / 0.51 | 1.34 / 1.59 | 2.94 / 2.05 | 2.22 / 2.45 |
| 1000 / 1 | 733.69 / 871.29 | 83.37 / 0.29 | 120.12 / 0.93 | 83.29 / 2.01 | 74.72 / 2.17 |
| 1000 / 100 | 757.86 / 888.86 | 0.67 / 0.31 | 2.24 / 1.08 | 1.71 / 1.72 | 2.08 / 1.57 |

Antes se consultaban las claves de persona y dos rangos por asignación (3, 2001 y 21 consultas lógicas). Ahora dos rangos por persona. Aumenta la preparación y el espacio del índice. Quedan el recorrido por participantes de cada tarea, el histórico al cerrar, los totales del diagnóstico y las instantáneas de copia. Medición opcional con VITE_MEASURE=1 en el proceso de Vitest y filtro de nombre «asignaciones, .*personas» sobre tests/storage.test.ts. No extrapolar al móvil.

Validación final desde app/ con npm.cmd run typecheck, npm.cmd test y npm.cmd run build, salida 0. 86 Vitest (64 previas y 22 nuevas), 108 equivalencias y tres regresiones originales (12, 122 y 28 comprobaciones) correctas. Sin navegación ni datos reales. Prueba manual adicional: abrir la misma OT en dos pestañas antes de registrar materiales, pulsar en ambas y recargar. Deben quedar tres movimientos y dos utilizados. La pausa concurrente y los cierres se verifican por pruebas automatizadas.

Recomendación: se puede preparar C tras decisión de Gonzalo. Antes de habilitar excepciones acordar con Borja quién detiene o cierra tareas compartidas y resuelve conflictos, con Chefa cómo conciliar materiales y lotes dudosos y con Dirección el catálogo real de destinos. Pendientes pruebas físicas de actualización, conservación local, descargas y recuperación.

## 02/01/2027 · Bloque C.1 · V0.9.0-dev.3

Mi jornada es la entrada normal de app/. Escenario sintético explícito e independiente, perfiles por pestaña, búsqueda, participación mixta, imprevistos, reloj persistente, cambios atómicos, pausas, ayuda, descanso, incidencias, simulación de voz y revisión diaria con correcciones y solicitudes. Confirmar la jornada no cierra la OT. Los tiempos discutidos no fundamentan cierres definitivos.

Dexie conserva esquema 3 y copia lógica 1. Se añaden jornadas, metadatos de participación y operaciones idempotentes. Se corrigió una colisión con el índice único de importación separando el origen del encargo. Sin dependencias nuevas. Diagnóstico B.1 y copias de jornada están separados en desarrollo.

Desde app/ pasaron npm.cmd run typecheck, npm.cmd test (105 pruebas y 108 equivalencias) y npm.cmd run build. Iniciar con npm.cmd run dev. Véase [validación C.1](docs/VALIDACION_C1.md) para recuperación, alcance y pruebas físicas pendientes. Sin navegador, datos reales ni C.2.
