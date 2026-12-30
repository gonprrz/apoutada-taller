# Náutica A Poutada · Instrucciones de desarrollo
Revisión 2.1 · 30 de diciembre de 2026 · Referencia funcional V0.8.2

## Para qué trabajamos

- Razón social: Pérez Queiruga e Hijos S.L.
- Nombre comercial: Náutica A Poutada.
- Ámbito: taller de Puebla (A Pobra do Caramiñal).
- Prototipo publicado en ChatGPT Sites de OpenAI. Conservar su enlace y sus datos.

La aplicación es de uso interno. Excluir la tienda de Ribeira. El primer resultado útil es seguir una reparación desde recepción hasta sus líneas de factura de Golden y conocer qué se ha hecho, qué se ha ajustado y qué sigue pendiente de facturar o cobrar. No convertir la app en un segundo ERP.

La primera prioridad de diseño es Mi jornada. Para validar una mejora, comprueba que el parte llegue a Borja y Chefa sin obligar al trabajador a repetir información. José, Brais, Eva y Borja necesitan registrar la actividad con muy pocos toques. Borja también coordina. Chefa revisa el parte y lo contrasta con Golden. Fernando padre dirige, Fer analiza costes y Gonzalo supervisa el desarrollo. Estas funciones orientan la interfaz. Los permisos reales y la autoridad para aprobar excepciones requieren validación expresa.

## Límites y autonomía

- Trabaja en el repositorio abierto. Con una mejora autorizada, implementa, prueba, corrige y documenta autónomamente dentro de su alcance. Ante una petición de análisis, no cambies código. Si una decisión empresarial impide avanzar, formula una pregunta concreta y continúa las partes independientes.
- Usa exclusivamente datos ficticios. No acceder a Drive, OneDrive, carpetas sincronizadas, sesiones, correo, conectores, herramientas de escritorio ni sistemas empresariales. No usar navegador salvo solicitud expresa para una prueba concreta. No probar permisos contra documentos reales. El acceso efectivo de los conectores a Drive sigue sin verificarse. Este archivo no impone aislamiento técnico.
- No leer ni mostrar secretos, tokens, credenciales o archivos de entorno con valores reales. Excluir del repositorio exportaciones privadas, nóminas, fotos, documentos de clientes, bases reales, configuraciones personales, rutas del portátil y pruebas temporales de aislamiento. No enviar datos a servicios externos.
- No alterar permisos, sandbox, Git global ni PATH. No elevar permisos ni sortear restricciones. Si una operación falla, informar y seguir con alternativas permitidas. Sin autorización expresa, no instalar dependencias, publicar, modificar Sites, reiniciar demos, borrar registros o realizar migraciones destructivas.
- Gonzalo gestiona Git desde la terminal. Se permiten consultas locales de estado y diferencias. Sin petición expresa, no preparar el índice, hacer commits, cambiar ramas, sincronizar remotos, ejecutar reset o clean ni descartar cambios ajenos.

## Cómo desarrollar

1. Revisa el estado local y los archivos relevantes. Consulta CONTINUAR.md si existe. Trata instrucciones históricas como contexto. Ante discrepancias distingue comportamiento observado, acuerdos de Gonzalo y propuestas. No inventes políticas, costes ni umbrales.
2. Mantén intacta la copia de referencia V0.8.2. Si falta, indica qué falta. Evoluciona el código existente en una copia de desarrollo. Reutiliza lo que funcione. Justifica cualquier sustitución y demuestra equivalencia antes de retirar una función. Preserva las capacidades útiles y corrige defectos solo dentro del cambio acordado. No copies el modelo de una tarea y un trabajador por OT como restricción de la nueva aplicación.
3. Define criterios de aceptación antes de programar. Consulta docs/PILOTO_OT.md para el diseño propuesto y casos de prueba. No implementar toda la hoja de ruta por iniciativa propia. Elegir la solución más sencilla que pase los casos acordados. El stack, alojamiento e IA siguen abiertos.
4. Tras cada mejora, prueba el cambio y las regresiones afectadas sobre la versión de desarrollo con datos sintéticos. Ejecutar solo las pruebas de la referencia intacta no demuestra que la nueva versión funcione. Indica qué versión probaste. Distingue simulación, ejecución real y comprobaciones pendientes. Responde en español, brevemente, con los cambios, resultados, límites y pasos manuales necesarios.
5. Cada actualización funcional incrementa la versión y registra decisiones, pruebas y pendientes en CONTINUAR.md. Preparar el entorno o editar documentación no cambia la versión de la app.
6. Si una propuesta arriesga datos, aumenta pasos o duplica trabajo, explica el problema con un ejemplo y recomienda una alternativa sencilla. Evita releer archivos sin cambios, auditorías repetidas y salidas extensas. No omitas pruebas necesarias por ahorrar uso.

## Compatibilidad con la V0.8.2

- Conservar las cinco vistas. Mi jornada prioriza cuatro acciones grandes y el perfil visible. Taller gestiona el tablero. Oficina revisa materiales y exporta partes. Dirección analiza desviaciones. Administración configura el prototipo. Mantener el acceso a cambio de tarea sin sobrecargar la pantalla.
- Un solo contador activo por persona. Cambiar de perfil no altera relojes. Confirmar un cambio de tarea termina el tramo anterior y deja su tarea en pausa. Cancelar no altera tiempos. No reanudar trabajos en espera, en revisión o cerrados. No escoger arbitrariamente la primera tarea entre varias pausadas.
- Preservar el significado de los códigos heredados al migrar. Pendiente 0, en curso o pausa 1, espera 2, terminada 3, revisión 4. No deducir avance del orden numérico.
- En la referencia, una incidencia guardada detiene el contador y va a revisión técnica incluso con cero horas extra. Borja puede devolver con instrucciones o pasar una ampliación a Oficina. Aceptar actualiza previsión sin arrancar reloj. Rechazar conserva el alcance anterior. No enviar borradores al cliente.
- La V0.8.2 comprueba si queda alguna incidencia en el historial al finalizar, sin filtrar por resolución. Al terminar con incidencia, Borja valida o devuelve. Sin incidencia, revisar el exceso solo cuando se alcancen ambos umbrales sobre la previsión vigente, por defecto 25 % y 30 min. Sin previsión ni incidencia, cierre técnico directo. Nada de ello equivale a aprobación comercial, factura o cobro.
- Preservar Excel diario con Brais, Eva, Borja, José, Materiales y Actividad, totales y formato, CSV y alternativas de copia. Distinguir generación del archivo, descarga y recuperación de datos.
- Proteger poutada1, poutada.worker.v1 y poutada1.beforeReset. Un origen local distinto no comparte registros con Sites. No reconstruir tramos inexistentes. Probar migración y restauración en copias ficticias. Los perfiles simulados no autentican usuarios.

## Reglas para la nueva aplicación

- Una OT admite varias tareas, asignaciones y personas. Cada tramo pertenece a una persona, una tarea y un único destino económico. Distinguir duración, horas-persona y tiempo de espera. Registrar la unidad de cada previsión y comparar solo magnitudes equivalentes. Conservar el tiempo real y el historial de correcciones.
- Separar previsión, alcance autorizado, ejecución, propuesta de facturación, aprobación interna, factura y cobro. No convertir precios cerrados ni cobros monetarios en horas. Todo ajuste registra autor, fecha y motivo. Una aprobación interna no sustituye al consentimiento del cliente.
- Golden conserva presupuesto, facturación, inventario oficial y contabilidad. No presuponer API. Registrar solicitudes, retiradas, consumos y devoluciones por separado. Conciliar sin descontar dos veces. Una referencia desconocida requiere revisión sin inventar precios.
- Identificar sociedad y actividad en los registros económicos. Separar taller, ventas e invernaje. No confundir trabajo interno con ingreso externo ni imputar dos veces mano de obra. Un coste desconocido queda pendiente y el margen incompleto es provisional. Reservar costes individuales a gerencia y comprobar permisos en servidor antes de datos reales.
- Conservar texto original y descripción estandarizada. El dictado actual usa reglas simples. Las futuras propuestas de IA requieren confirmación. Priorizar castellano y gallego, ruido y alternativa manual. Históricos anteriores a 2027 solo como referencia provisional.
- Diseñar desde el inicio para trabajar sin conexión, con permisos por rol y recuperación de datos. El registro básico debe funcionar sin red ni dictado. Mostrar pendiente, sincronizado o conflicto, conservar eventos al cerrar y reintentar sin duplicados. No prometer información remota actualizada sin conexión. Trello continúa hasta validar sustitución. Jibble aún no se usa. Distinguir presencia laboral de tiempo imputado.
- Diseñar estados separados para incidencias abiertas y resueltas sin borrar el historial. Antes de cambiar la lógica de cierre, validar con Borja qué estados bloquean y cómo afectan a otros participantes.

## Regresión de referencia

Tras importar la referencia, ejecutar desde la carpeta que contiene los scripts y dist/index.html. Comprobar cada código de salida. Usar Python estándar 3.13 si procede y verificar el intérprete porque python puede apuntar a MSYS2.

```powershell
node --unhandled-rejections=strict prueba.cjs
node perfiles.cjs
node exportaciones.cjs
```

Estas pruebas no validan por sí solas móvil, permisos efectivos, concurrencia, uso sin red, descargas o conciliación real.
