# Mi jornada · V0.9.0-dev.3

## Alcance y datos

Ensayo local con datos ficticios. Desde app/ ejecutar `npm.cmd run dev` y usar la dirección local indicada por Vite. Conservar el mismo origen. La entrada normal ofrece preparar explícitamente el escenario apoutada-dev-b-jornada-c1. Repetir la preparación conserva los perfiles y el trabajo. No se incorpora automáticamente información de apoutada-dev-b ni de Sites.

Se conservan esquema 3, tres tablas y copia lógica 1. Los registros de jornada agrupan persona y día civil de Madrid, descanso, descartes, pendientes y confirmación. Las asignaciones conservan responsable, ayuda o participación adicional. requestOrigin puede repetirse y queda separado de origin, clave única de importación. Los imprevistos son provisionales. Las operaciones guardan autor, dispositivo, instante, intención y versiones. Solo los identificadores de perfil y selección usan sessionStorage. La última selección se indica en la lista si sigue disponible.

Cada acción vuelve a leer las versiones y los tramos en una transacción. Un cambio usa un instante común. Si falla la cola se revierte también el trabajo. Reintentar reutiliza la intención. Ante datos obsoletos cancelar, revisar Mis horas y elegir de nuevo. El contador procede del inicio persistido, sin escrituras por segundo. Una parada en el mismo instante anula ese tramo sin añadir tiempo. La corrección sustituye la versión efectiva y conserva el historial. Un cambio de actividad tras confirmar exige revisar otra vez.

El descanso solo conserva estado y marca diaria. Los extremos de los trabajos y la auditoría pueden revelar huecos. El turno diurno de prueba es 08:00–16:00 con avisos +15 y +0 configurables. Si una hora de turno es ambigua o inexistente se omiten los avisos horarios ese día. Las horas declaradas ambiguas se rechazan. Los cierres compartidos, discutidos o con cruce de día quedan para revisión. Confirmar no factura ni envía datos.

## Evidencia automática

En app/ pasaron `npm.cmd run typecheck`, `npm.cmd test` y `npm.cmd run build`. Vitest ejecutó 105 pruebas en cuatro archivos, 19 nuevas de jornada. El script comprobó además 108 equivalencias con V0.8.2. Vite generó app/dist. Sin instalaciones ni cambios en la referencia.

| Casos del encargo | Evidencia en tests/journey.test.ts |
|---|---|
| 01–03 | Doce cambios de contexto sin escrituras, ID eliminado, búsquedas, bloqueos, responsables, participación adicional, imprevisto e interno. |
| 04–06 | Correcciones, motivo y límites, 119 minutos y un hueco, cancelación antes de ejecutar, cuota simulada tras escribir, dos conexiones, destino bloqueado y reintento único. |
| 07–09 | Descanso, pausa inmediata, turnos individuales, descartes, huecos, revisión obsoleta y estados de confirmación. |
| 10–12 | Ayuda e incidencia simultáneas con otro contador, 2 h frente a 2,5 horas-persona, umbrales, historial, conflicto, reapertura, medianoche y reloj atrasado. |
| 13–14 | Copia y restauración independiente con operaciones, frases ambiguas y propuesta de descanso equivalente al comando manual. |

Las suites anteriores cubren además migración, reversión, saldos, índices y protección de materiales. Node y fake-indexeddb prueban lógica y transacciones. Las cancelaciones se simulan sin enviar el comando. No acreditan la interacción real con los diálogos, las cuotas del dispositivo ni la entrega de eventos entre pestañas.

## Guía manual pendiente

1. Preparar el escenario si se ofrece. Elegir José → Mis tareas → Mar Azul · Reparar fibra en estribor → Empezar ahora. Esperar unos segundos y recargar con F5. Debe conservar el inicio. Bloquear y desbloquear. Cerrar y volver a abrir, eligiendo José si hace falta.
2. Cambiar a Eva, cancelar y después confirmar. Comprobar que José sigue activo y no se comparten formularios. En José, Cambiar → Brisa. Distinguir ambas tareas, cancelar y repetir confirmando motor. Pausar y comprobar que se ofrece motor primero. Revisar la continuidad en Más → Mis horas.
3. En dos pestañas del mismo origen intentar dos cambios desde el mismo tramo. Debe quedar un único contador. Modificar un resumen abierto desde la otra pestaña y comprobar el rechazo del resumen antiguo. Probar también el descarte de un aviso.
4. Con la aplicación ya cargada, cortar la red y probar descanso, vuelta voluntaria y Hablar en ambos idiomas. Cancelar propuestas y consultar el resumen sin confirmar. Reconectar y verificar los tramos. Comprobar en móvil Android e iOS, anchos de 320 a 430 px y escritorio el recorte del símbolo, contraste, teclado, foco, botones, diálogos y ausencia de desplazamiento lateral.
5. Mis horas → Finalizar jornada. Parar expresamente, revisar huecos, confirmar con pendientes y corregir un tramo propio con motivo. Debe volver a Sin confirmar. Verificar que la tarea pausada no queda cerrada.
6. En desarrollo entrar en Copias desde Mi jornada. Generar y descargar la copia ficticia, seleccionar ese archivo, restaurar por separado y comparar sin actividad intermedia. Esperar coincidencia completa. La recuperación crea una base independiente, sin reemplazar la activa. Diagnóstico conserva el circuito anterior y Recargar datos.

No usar datos reales. Sin autenticación, envío, arranque en frío sin red, audio ni coordinación entre dispositivos. Los perfiles son simulados. Materiales y notas tienen lectura limitada. Queda pendiente el falso exceso decimal al comparar 0,3 L con 0,1 + 0,2. No se introducen tolerancias ni captura de fracciones. Las decisiones de autoridad colectiva y conciliación siguen abiertas.
