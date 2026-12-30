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
