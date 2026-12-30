# Náutica A Poutada · Fase 6.3 · Bloque B

**Encargo de programación para Codex en VS Code**  
**Objetivo** — V0.9.0-dev.2 · Persistencia local, integridad y recuperación  
**Rama** — `feature/base-v090` · **Commit de partida** — `abea87d`

Actúa como ingeniero de software senior especializado en TypeScript, React, IndexedDB, Dexie, arquitectura offline-first, integridad transaccional, recuperación de datos y aplicaciones empresariales. Queda autorizado el desarrollo completo del bloque B dentro de los límites de este documento. Lee los 26 apartados antes de actuar.

## 1. Estado actual del proyecto

Gonzalo validó visualmente el bloque A y lo respaldó en GitHub. La rama de trabajo quedó sincronizada con `origin/feature/base-v090` en `abea87d`. La rama `main` y la etiqueta `v0.8.2` permanecen en `e3ef1c0`. La aplicación nueva está en `app/`, versión `0.9.0-dev.1`. El bloque A superó 35 pruebas unitarias, 108 casos de equivalencia y 162 comprobaciones de regresión. TypeScript estricto y compilación correctos. Referencia V0.8.2 intacta.

Comprueba brevemente rama, commit y estado local antes de escribir. Si la rama o el punto de partida han cambiado inesperadamente, informa antes de modificar archivos. El árbol quedó limpio al cierre del bloque A. Gonzalo ha añadido este encargo como `docs/BLOQUE_B.md`. Su presencia sin seguimiento es esperada. Déjalo intacto. Conserva cualquier cambio ajeno.

Lee `AGENTS.md` y consulta las partes pertinentes de `CONTINUAR.md` y `docs/PILOTO_OT.md`. Las instrucciones históricas de Sites no se aplican. Evita repetir auditorías generales o configuraciones. Revisa lo necesario del bloque A, especialmente `app/src/domain/model.ts`, `app/src/domain/closure.ts`, `app/src/storage/contract.ts`, `app/src/App.tsx`, `app/package.json`, `app/tsconfig.json` y `app/vite.config.ts`.

## 2. Autonomía autorizada

Mantienes la autonomía del bloque A. Implementa el encargo completo. Puedes analizar, crear y modificar archivos de la aplicación, diseñar la solución, ampliar justificadamente el modelo y el contrato, desarrollar adaptadores, validaciones, persistencia, migraciones de prueba, copias, restauración, datos ficticios y pruebas unitarias y de integración. Ejecuta validaciones, diagnostica, corrige, refactoriza el código nuevo, repite pruebas y documenta.

Resuelve decisiones técnicas ordinarias sin pedir permiso por archivo, función, prueba o subbloque. Ante un bloqueo continúa las partes independientes. Documenta las decisiones empresariales abiertas y usa representaciones neutrales sin inventar políticas. Responde en español, con avances breves. Optimiza contexto, recursos y tiempo.

## 3. Límites de actuación

Gonzalo gestiona Git desde PowerShell. Solo consultas locales de estado, diferencias e historial. Prohibidas las escrituras en Git, incluidas add, commit, push, pull, merge, switch, checkout, reset, clean y creación o eliminación de ramas o etiquetas.

- Protege `dist/index.html` de la raíz, `prueba.cjs`, `perfiles.cjs`, `exportaciones.cjs`, `AGENTS.md` y `docs/PILOTO_OT.md`.
- Trabaja dentro del repositorio. Sin acceso a archivos privados o externos, Drive, OneDrive, correo, Golden, Trello, Jibble, Sites, conectores, bases empresariales, credenciales ni secretos.
- No uses navegador ni herramientas de escritorio. No publiques. No alteres permisos, sandbox, políticas de ejecución, PATH, Git global ni configuración global.
- No borres datos existentes ni realices migraciones reales. Usa exclusivamente datos sintéticos, sin información real de personal, clientes, embarcaciones, facturas, costes o nóminas.

## 4. Entorno y dependencias

Windows 11, Node.js 22.20.0, npm 10.9.3, React y React DOM 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Vitest 5.1.2, @vitejs/plugin-react 6.4.0, @types/react 19.3.4 y @types/react-dom 19.3.0.

En PowerShell usa `npm.cmd` porque npm.ps1 está bloqueado. No actualices Node ni npm ni reinstales lo existente.

Se aprueba incorporar **dexie** en producción y **fake-indexeddb** en desarrollo. Gonzalo hará la instalación. No instales paquetes por tu cuenta sin autorización adicional expresa.

Cuando las necesites, facilita un único bloque PowerShell desde la raíz que entre en `app/`, consulte versiones estables, motores y dependencias pares, instale cada paquete en su grupo con versiones exactas y termine con `npm.cmd ls --depth=0`. Usa `--save-exact`, `--engine-strict`, `--strict-peer-deps` y `--save-dev` cuando corresponda. Controla errores de PowerShell y comprueba el código de salida tras cada comando externo. No inventes versiones si no puedes consultar el registro.

Avanza en todo lo independiente de la instalación. Al recibir la confirmación de Gonzalo, reanuda desde el punto exacto sin repetir auditorías. Cualquier otra dependencia exige justificación y autorización posterior.

Quedan fuera PostgreSQL, backend, Docker, servicios externos, servidores adicionales, autenticación real, service workers, PWA, IA, sincronización por red, bibliotecas de componentes, gestores globales de estado, motores universales de sincronización y frameworks innecesarios.

## 5. Objetivo empresarial

El taller trabaja con cobertura irregular dentro y fuera de Puebla, en Android, iPhone y ordenadores. Un operario inicia una reparación, trabaja dos horas, registra dos materiales y una incidencia. Si se agota la batería, al volver a abrir la aplicación con el mismo almacenamiento disponible deben recuperarse los registros confirmados.

Distingue información en memoria, pendiente de guardar, guardada localmente, pendiente de sincronización, sincronizada y en conflicto. No afirmes que Borja o Chefa recibieron un aviso sin confirmación real. El almacenamiento local requiere copias independientes. La apertura completa sin conexión queda para la futura PWA y sus pruebas físicas.

## 6. Arquitectura de persistencia

Implementa IndexedDB con Dexie. Separa interfaz React, dominio, contratos, implementación Dexie, validación de entradas externas, migración y copias. Mantén las reglas de negocio independientes de React y Dexie. Centraliza el acceso a tablas fuera de la interfaz. Evoluciona el contrato del bloque A cuando esté justificado y documentado.

Como orientación usa `app/src/domain/`, `storage/`, `migration/`, `backup/`, `features/diagnostics/` y `app/tests/`. Ajusta la estructura a necesidades reales. Evita módulos vacíos, ORM propio, repositorios genéricos universales, event sourcing completo y abstracciones prematuras.

## 7. Base de datos local versionada

Crea una base de desarrollo con nombre propio, independiente de V0.8.2, sin recurrir a localStorage heredado. Versiona el esquema Dexie. Distingue versión de aplicación, esquema, formato de copia, formato heredado y versión de registro cuando proceda.

Persiste órdenes, tareas, personas sintéticas, asignaciones, tramos, incidencias, movimientos básicos de materiales, operaciones pendientes, metadatos e información para importaciones repetibles. Diseña tablas e índices según consultas e integridad reales. No hace falta una tabla por concepto.

Usa identificadores estables generables localmente y conservados al exportar, restaurar e importar. No uses nombres, posiciones, números visibles de OT ni marcas Date.now() aisladas como identidad universal. Documenta relaciones por identificador, trazabilidad, tiempos y versiones.

## 8. Integridad de los registros

Valida en ejecución las entradas de persistencia e importación. Comprueba identificadores, referencias existentes, relaciones coherentes, fechas, duraciones, cantidades, unidades, estados, versiones, duplicados, registros huérfanos y números no finitos.

Mantén como desconocido lo que falte. No inventes información, recortes tiempo real a la previsión ni ajustes datos comerciales para ocultar incoherencias. Conserva datos originales, procedencia e identificadores y permite vincular correcciones futuras.

Documenta instantes absolutos, duración, zona horaria y fechas civiles. Considera Europe/Madrid al separar jornadas en Puebla. Distingue instante y fecha de trabajo.

## 9. Escrituras transaccionales

Persiste cada cambio empresarial, los estados relacionados y la operación pendiente en una única transacción Dexie. Al pausar una tarea deben guardarse juntos el cierre del tramo, el cambio de estado correspondiente y la operación pendiente. Simula un fallo intermedio y verifica la reversión total.

Comunica éxito solo al completarse la transacción. Propaga errores. Evita esperas externas o innecesarias dentro de transacciones. Protege frente a doble clic y reintentos de la misma acción.

## 10. Operaciones pendientes e idempotencia

Registra como mínimo ID único de operación, tipo, entidad e ID afectados, autor, dispositivo de origen, instante local de creación, versión de referencia cuando proceda, información suficiente para interpretar o reproducir el cambio y estado pendiente, sincronizado o en conflicto.

El guardado local deja el envío pendiente. Conserva el ID entre reintentos. Mismo ID y contenido debe producir un único efecto temporal y económico. Mismo ID y contenido distinto debe generar una inconsistencia identificable. No implementes servidor ficticio permanente, sincronizador completo ni peticiones externas.

## 11. Concurrencia local

Controla dos conexiones o pestañas sobre la misma base. Comprueba versiones dentro de la transacción o aplica otra estrategia determinista equivalente. Nunca resuelvas todos los conflictos por última escritura.

Dos instancias leen la versión 1. La primera guarda la versión 2. La segunda intenta guardar desde la versión 1. Detecta el conflicto, protege la primera escritura y conserva la información necesaria para revisar ambas propuestas.

Impide dos contadores activos por persona en el mismo almacén, incluso con inicios simultáneos. Garantízalo en persistencia. Conserva para revisión los registros incompatibles recibidos de otras fuentes sin duplicar totales.

## 12. Tiempos de trabajo

Persiste inicio, fin, tramo activo, persona mediante asignación, tarea, destino económico, procedencia y correcciones cuando corresponda. Calcula tiempo a partir de instantes guardados y recupera el inicio tras cerrar y reabrir. Evita depender de setInterval o escribir cada segundo.

Distingue tiempo individual, duración de intervención, horas-persona, espera y saldos históricos sin tramos completos. No reconstruyas intervalos inexistentes. La interfaz completa de Mi jornada corresponde al bloque C.

## 13. Materiales

Diferencia solicitud, retirada, utilización y devolución. Guarda ID, tarea, autor, referencia o descripción provisional, cantidad, unidad, fecha, movimiento relacionado y texto original cuando existan. Conserva referencias desconocidas pendientes de identificación.

Golden sigue como inventario oficial. No implementes inventario completo ni descuentes existencias de Golden. No inventes referencias, precios ni costes. Separa previsto y utilizado. Tres filtros retirados, dos instalados y uno devuelto implican dos consumidos. No restes la devolución de nuevo.

## 14. Migración desde V0.8.2

Consulta en el HTML original solo la estructura necesaria. Implementa importación explícita de objetos o archivos sintéticos versionados. No leas ni escribas automáticamente `poutada1`, `poutada.worker.v1` ni `poutada1.beforeReset`. No migres registros reales.

Valida el formato y conserva identidad y correspondencia numérica de trabajadores, órdenes, tareas, códigos de estado, previsiones, tiempo real, tramos, saldos sin tramos, incidencias, ampliaciones, notas, materiales y procedencia. Conserva de forma controlada y documentada los campos que aún no tengan representación fiel. No descartes información silenciosamente ni inventes fechas, autorizaciones o movimientos.

Define identidad del origen y detección de duplicados. Importar dos veces el mismo conjunto no debe duplicar órdenes, personas, tareas, horas, materiales, incidencias ni operaciones pendientes. Ante identificadores heredados insuficientes documenta límites y evita coincidencias ambiguas basadas solo en nombres o posiciones entre archivos. Si cambia un conjunto importado, muestra diferencias antes de sobrescribir. No fusiones automáticamente casos dudosos.

Informa de registros procesados, creados, duplicados omitidos, rechazados, advertencias, saldos heredados, diferencias y totales antes y después. No generes datos de ejemplo en cada apertura.

## 15. Copias de seguridad y restauración

Implementa una copia completa, coherente, estructurada y versionada, inicialmente JSON. Incluye identificador y versión del formato, versión del esquema, fecha de exportación, metadatos, registros empresariales, IDs, relaciones, tramos activos y cerrados, operaciones pendientes, conflictos, procedencia, importaciones, historial y demás datos persistidos del bloque. Sin secretos ni credenciales.

Antes de restaurar valida formato, versión, estructura, tipos, IDs, relaciones, duplicados, fechas, cantidades e integridad. Si es sencillo, añade detección de corrupción accidental sin atribuirle autenticidad ni cifrado. Rechaza de forma controlada versiones futuras incompatibles y copias incompletas, corruptas o inválidas sin modificar datos existentes.

Valida, muestra resumen, restaura en un almacén independiente de prueba y compara IDs, relaciones, cantidades y tiempos. Informa de diferencias. No borres la base activa ni sustituyas automáticamente registros existentes. No fusiones bases silenciosamente. La repetición de una restauración no debe duplicar.

Distingue generación, inicio de descarga, recepción efectiva y restauración. No afirmes que una descarga se completó al iniciarla. Copias solo de desarrollo con datos sintéticos. Antes de datos reales habrá que revisar cifrado, custodia y permisos.

## 16. Migraciones del esquema

Define una primera versión coherente y una evolución sin borrar IndexedDB. Cuando sea viable, prueba dos versiones sintéticas en una base aislada. Conserva IDs, relaciones, registros, tiempos, materiales y operaciones pendientes. Simula un fallo durante la actualización y verifica reversión íntegra. No crees versiones ficticias de producción para aumentar el recuento. Gestiona de forma comprensible las conexiones antiguas que bloqueen actualizaciones. Sin procedimientos destructivos sobre la base activa.

## 17. Gestión de errores

Distingue IndexedDB no disponible, fallo de apertura, falta de espacio, transacción abortada, registro inválido, conflicto de versión, importación incompatible, copia corrupta, referencia inexistente, operación duplicada incompatible y actualización bloqueada.

Muestra mensajes accionables en español como «Guardado en este dispositivo», «Pendiente de enviar», «No se ha podido guardar», «Reintentar guardado», «Este registro ha cambiado en otra pestaña» o «La copia seleccionada no es compatible».

Conserva las entradas hasta confirmar el guardado. No comuniques éxitos falsos, sustituyas silenciosamente la persistencia por memoria, ocultes excepciones en catch vacíos ni registres datos privados en consola.

## 18. Prueba temprana de sincronización simulada

Usa dos almacenes o dispositivos simulados, sin red, servidor ni API.

**Reenvío.** A registra trabajo y genera una operación pendiente. Entrégala dos veces al receptor de prueba y demuestra un único efecto.

**Cierre concurrente.** José trabaja sin conexión. Borja cierra la tarea desde otro dispositivo simulado. José registra un tramo adicional. Compara los conjuntos de operaciones. Conserva el cierre y el tiempo comunicado, devuelve un conflicto identificable y deja ambas acciones disponibles para revisión. No borres tiempo, reabras la tarea, decidas prioridades ni dupliques horas.

Limita esta prueba a los dos casos. Documenta qué demuestra la simulación y qué requiere infraestructura real.

## 19. Pantalla de diagnóstico interactiva

Amplía la interfaz provisional. Mantén «Náutica A Poutada», «Gestión de taller», «Desarrollo» y «V0.9.0-dev.2». Conserva la demostración de previsión de dos horas y los casos 2:29:59 y 2:30:00. Diferencia cierre directo en verde, revisión en ámbar, información insuficiente con estado informativo y error en rojo. Acompaña siempre el color con texto.

Muestra estado de apertura de IndexedDB, versión del esquema, número de órdenes, tareas, tramos y materiales, tiempo registrado, operaciones pendientes, conflictos y resultado de la última operación.

Ofrece controles de desarrollo para que Gonzalo pueda realizar estas acciones sin herramientas técnicas del navegador.

1. Crear una OT ficticia.
2. Registrar un tramo ficticio de dos horas.
3. Registrar materiales de prueba.
4. Registrar una incidencia ficticia.
5. Consultar registros persistidos.
6. Recargar datos desde IndexedDB.
7. Exportar una copia JSON de prueba.
8. Seleccionar una copia y validarla.
9. Restaurarla en un almacén independiente.
10. Comparar originales y restaurados.
11. Ejecutar una importación heredada sintética cuando ayude a verificarla.
12. Mostrar los resultados de cada operación.

Protege frente a pulsaciones accidentales repetidas. No generes registros al recargar ni ofrezcas borrado general de la base activa. Si se requiere limpiar un almacén aislado desde la pantalla, exige confirmación interna explícita y limita el alcance a ese almacén.

Diseño sencillo, profesional, legible, adaptable a móvil y ordenador, en español. Es una herramienta temporal de diagnóstico. Sin dashboard empresarial ficticio ni migración de Mi jornada, Taller, Oficina, Dirección o Administración.

## 20. Pruebas automatizadas

Usa Vitest y fake-indexeddb. Ejecuta la implementación real de persistencia sobre IndexedDB simulado cuando corresponda. Evita limitarte a mocks. Aísla las pruebas, cierra conexiones y limpia exclusivamente bases temporales creadas por las propias pruebas. Sin dependencia del orden ni de Internet. Cubre los 73 escenarios siguientes, agrupando o parametrizando cuando sea razonable. No infles recuentos. Añade casos frontera relevantes. Documenta las limitaciones de fake-indexeddb y de los fallos inyectados. No extrapoles a dispositivos reales.

### A. Persistencia

- 01. Crear la base local.
- 02. Abrir y cerrar.
- 03. Escribir y leer una OT.
- 04. Conservarla tras cerrar y reabrir.
- 05. Conservar relaciones entre entidades.
- 06. Conservar identificadores.
- 07. Recuperar el inicio de un tramo activo.
- 08. Conservar un tramo cerrado.
- 09. Conservar materiales.
- 10. Conservar incidencias.

### B. Transacciones

- 11. Escribir atómicamente registro y operación pendiente.
- 12. Revertir totalmente un fallo intermedio.
- 13. Fallar durante la modificación de una tarea sin dejar cambios parciales.
- 14. Evitar registros huérfanos.
- 15. Reintentar sin duplicar.
- 16. Rechazar ID repetido incompatible.
- 17. Confirmar éxito solo al completar la transacción.

### C. Integridad temporal

- 18. Detectar duración negativa.
- 19. Detectar fecha inválida.
- 20. Conservar el inicio tras reapertura.
- 21. Identificar tiempos incompatibles.
- 22. Impedir dos tramos activos por persona.
- 23. Admitir dos personas simultáneas en una tarea.
- 24. Gestionar una intervención que cruza medianoche.
- 25. Diferenciar duración y horas-persona.

Caso sintético para 23 y 25. José trabaja de 08:00 a 10:00 y Borja de 09:00 a 09:30. Espera 2 horas de intervención y 2,5 horas-persona. No dupliques el intervalo común y no cierres la tarea al terminar la ayuda.

### D. Concurrencia

- 26. Dos conexiones leen la misma versión.
- 27. Detectar modificación concurrente.
- 28. Conservar la primera escritura correcta.
- 29. Prevenir sobrescritura silenciosa.
- 30. Gestionar intentos concurrentes de iniciar dos tramos para una persona.

### E. Migración heredada

- 31. Importar un conjunto ficticio V0.8.2.
- 32. Repetir la importación sin duplicar.
- 33. Conservar códigos de estado.
- 34. Conservar correspondencia de personas.
- 35. Conservar incidencias y ampliaciones.
- 36. Conservar materiales y notas.
- 37. Conservar saldos sin inventar tramos.
- 38. Detectar datos heredados inválidos.
- 39. Detectar una importación modificada.
- 40. Comparar totales antes y después.

### F. Copias y restauración

- 41. Exportar copia completa.
- 42. Validar copia correcta.
- 43. Restaurar en base independiente.
- 44. Comparar identificadores.
- 45. Comparar tiempos.
- 46. Comparar materiales.
- 47. Comparar operaciones pendientes.
- 48. Rechazar JSON corrupto.
- 49. Rechazar versión futura incompatible.
- 50. Rechazar relaciones inválidas.
- 51. Proteger la base original.
- 52. Repetir restauración sin duplicados.
- 53. Conservar conflictos pendientes.

### G. Errores

- 54. Fallo de escritura.
- 55. Simulación de espacio insuficiente.
- 56. Transacción abortada.
- 57. Apertura no disponible o bloqueada.
- 58. Recuperación mediante reintento.
- 59. Ausencia de falsas confirmaciones de guardado.

### H. Operaciones y sincronización simulada

- 60. Operación pendiente tras escritura local.
- 61. Reenvío doble sin duplicación.
- 62. Mismo ID con contenido diferente.
- 63. Conflicto entre cierre y registro sin conexión.
- 64. Conservación de ambas acciones incompatibles.
- 65. Ausencia de sincronización confirmada sin evidencia de recepción.

### I. Materiales

- 66. Tres filtros retirados.
- 67. Dos filtros utilizados.
- 68. Un filtro devuelto.
- 69. Consumo neto de dos filtros.
- 70. Referencia desconocida conservada para revisión.

### J. Evolución del esquema

- 71. Actualización del esquema de prueba.
- 72. Conservación de registros durante la actualización.
- 73. Reversión de una actualización fallida.

## 21. Regresión del bloque A

Conserva la funcionalidad del bloque A, sus 35 pruebas y los 108 casos de equivalencia. Justifica cualquier adaptación técnica manteniendo o mejorando garantías. No cambies resultados esperados para ocultar fallos, debilites el modo estricto ni recurras a any, conversiones inseguras o supresiones de errores como solución general. No alteres la regla de cierre sin justificación dentro del alcance.

Desde `app/` ejecuta y comprueba por separado los códigos de salida.

~~~powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
~~~

Desde la raíz del repositorio ejecuta las regresiones y consultas.

~~~powershell
node --unhandled-rejections=strict prueba.cjs
node perfiles.cjs
node exportaciones.cjs
git diff --check
git status --short -uall
~~~

Verifica pruebas unitarias, integración, equivalencias, regresiones, tipos, compilación, archivos generados, exclusiones de Git, integridad de archivos protegidos y ausencia de datos privados. Conserva la salida de compilación en `app/dist/`. Corrige y repite las validaciones afectadas. Sin navegador.

## 22. Calidad y mantenibilidad

Prioriza código comprensible para un responsable técnico principal, funciones pequeñas, tipado estricto, pocas dependencias, separación de responsabilidades, transacciones correctas, errores útiles y pruebas reproducibles.

Evita duplicar reglas, estado global innecesario, consultas dispersas en React, dependencias circulares, escrituras redundantes o cada segundo, código muerto, abstracciones sin uso y cargar tablas completas cuando baste un índice. Revisa críticamente la implementación y simplifica sin perder garantías. No amplíes al bloque C.

## 23. Control de versiones y documentación

Actualiza la nueva aplicación a `0.9.0-dev.2`. Mantén coherentes `app/package.json`, `app/package-lock.json` y versión visible. Conserva la referencia histórica.

Añade una sección a `CONTINUAR.md` sin reescribir el historial. Documenta objetivo, arquitectura, versiones realmente instaladas, esquema, tablas e índices, identificadores, versiones, garantías transaccionales, errores, concurrencia, copias, restauración, compatibilidad heredada, límites de migración, pruebas ejecutadas, resultados, riesgos, comprobaciones manuales y preparación del bloque C.

Si aporta claridad, crea un documento técnico breve en `docs/` distinto de este encargo. Evita duplicaciones, datos privados, secretos, datos reales o rutas personales.

## 24. Criterios de finalización

Evalúa los 21 criterios. Señala expresamente lo pendiente o validado solo mediante simulación.

1. IndexedDB y Dexie integrados.
2. Guardado y recuperación de registros sintéticos.
3. Escritura conjunta y atómica del cambio y su operación pendiente.
4. Fallos de escritura sin incoherencias.
5. Reintentos sin duplicados.
6. Protección frente a modificaciones concurrentes.
7. Recuperación de tramos activos tras cerrar y reabrir.
8. Importación heredada repetible.
9. Saldos históricos diferenciados.
10. Generación y validación de copia completa.
11. Restauración en base independiente.
12. Coincidencia de los registros restaurados y originales.
13. Protección ante copias corruptas.
14. Simulación capaz de detectar los conflictos empresariales definidos.
15. Pantalla de diagnóstico interactiva.
16. Funcionalidad del bloque A preservada.
17. Pruebas nuevas satisfactorias.
18. Regresiones originales superadas.
19. TypeScript y compilación correctos.
20. Referencia V0.8.2 intacta.
21. Documentación actualizada.

Las comprobaciones de navegador y dispositivos físicos quedan para Gonzalo. No declares validación física a partir de simulaciones.

## 25. Informe final

Entrega un informe conciso que distinga resultados ejecutados, simulados, analizados y pendientes. Incluye los siguientes puntos.

1. Estado general del bloque B.
2. Versión implementada.
3. Archivos creados y modificados.
4. Dependencias incorporadas.
5. Arquitectura de almacenamiento.
6. Tablas, índices y relaciones.
7. Funcionamiento de transacciones.
8. Gestión de errores y concurrencia.
9. Copias y restauración.
10. Resultado de migración sintética V0.8.2.
11. Resultado de sincronización simulada.
12. Tabla de comandos, resultados y códigos de salida.
13. Recuentos separados de pruebas nuevas, equivalencias y comprobaciones heredadas.
14. Problemas encontrados y correcciones.
15. Limitaciones técnicas y empresariales.
16. Pasos manuales exactos para Gonzalo y resultados esperados.
17. Archivos que deben incluirse en el próximo commit. Distingue este encargo de los cambios implementados.
18. Mensaje de commit sugerido.
19. Recomendaciones para el bloque C.

Ante impedimentos, indica exactamente qué falta y la acción mínima para continuar. No declares terminada la V0.9.0 completa.

## 26. Instrucción final

Queda autorizado el desarrollo autónomo completo del bloque B conforme a este encargo. Organízalo internamente en subbloques sin pedir aprobación independiente para cada uno. Continúa hasta completar implementación, pruebas, correcciones y documentación, salvo impedimento real que requiera intervención de Gonzalo.

Gonzalo instalará las dos dependencias aprobadas en PowerShell y gestionará Git. Optimiza recursos y evita repetir trabajo. No comiences el bloque C.

**Comienza ahora.**
