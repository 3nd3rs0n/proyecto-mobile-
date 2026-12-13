# EVA3 · Depuración de la aplicación móvil

La revisión partió de la versión `f6ecdba`. Las pruebas se realizaron el 11 y el 12 de diciembre de 2026 en el emulador Medium_Phone con Android 17 (API 37), Expo Go, React Native y Hermes. Se revisaron tres problemas: textos cortados con letra grande, guardado prematuro de tareas con ubicación y renderizados innecesarios al cambiar de filtro.

## Herramientas de depuración

- **Consola de React Native DevTools.** Revisé el inicio de la aplicación en Expo Go y confirmé que la sesión de depuración correspondía al emulador Android. [Captura de la consola](evidencias/antes/04-devtools-consola.png)
- **Breakpoint, Scope y Call Stack.** Detuve la ejecución en `src/domain/task-selectors.ts:10`. En Scope aparecían `filter = "all"` y dos tareas. La pila `selectTasks → useTasks → TasksScreen` mostró desde dónde se aplicaba el filtro. [Captura del breakpoint](evidencias/antes/05-devtools-breakpoint.png)
- **React Profiler.** Grabé los cambios de filtro para identificar qué componentes se volvían a dibujar y cuánto tardaba React. Comparé las grabaciones y sus archivos JSON. [Perfil antes](evidencias/antes/06-react-profiler.png) · [JSON antes](evidencias/antes/06-react-profiler.json.json) · [Perfil después](evidencias/despues/06-react-profiler.png) · [JSON después](evidencias/despues/06-react-profiler.json)
- **ADB Logcat.** Android registró un fotograma irregular de seis durante un gesto. También aparecieron avisos de conexión con Metro, asociados al entorno de desarrollo. Durante la revisión no se observó un cierre inesperado de la aplicación. ADB también se usó para capturar el emulador y medir fotogramas con `dumpsys gfxinfo`. [Captura de Logcat](evidencias/antes/07-logcat.png) · [Registro filtrado](evidencias/antes/logcat-app.txt) · [Registro de revisión](evidencias/antes/logcat-revision.txt)

## 1. Accesibilidad con letra grande

**Síntoma.** Con el tamaño de letra al 200 % en Android, «Guardado automático» y «2 pendientes» se cortaban en el borde derecho. El primer texto competía por espacio con el nombre de la app y el segundo con el título «Mis tareas».

**Causa.** Las dos filas estaban diseñadas para mantener todo en una sola línea, incluso cuando los textos ya no cabían.

**Corrección.** Se añadió `flexWrap: 'wrap'` a `topbar` y `sectionHeading`, y se limitó el ancho de sus bloques para que pudieran ajustarse al espacio disponible.

**Verificación.** Al repetir la prueba al 200 %, «Guardado automático» pasó debajo del nombre de la app y «2 pendientes» quedó debajo de «Mis tareas». Ambos textos se leen completos. Al terminar, la letra se devolvió al 100 %. [Antes](evidencias/antes/03-cabecera-letra-grande.png) · [Después](evidencias/despues/01-cabecera-letra-grande.png)

Para revisar este caso, basta con aumentar la letra desde los ajustes de Android y abrir la pantalla de tareas. La captura principal del fallo permite ver los dos cortes a la vez. También se guardaron la pantalla con letra normal y una captura con el menú de desarrollo de Expo superpuesto. [Letra al 100 %](evidencias/antes/01-app-escala-normal.png) · [Menú de Expo](evidencias/antes/02-app-letra-grande.png)

## 2. Guardado de tareas con ubicación pendiente

**Síntoma.** Al escribir un título y pulsar **Ubicación**, se podía presionar **Añadir** mientras aparecía «Buscando tu ubicación…». La tarea se guardaba sin la ubicación solicitada. [Botón activo durante la búsqueda](evidencias/antes/estabilidad-ubicacion/01-busqueda-en-curso.png) · [Tarea guardada sin ubicación](evidencias/antes/estabilidad-ubicacion/02-tarea-guardada.png)

**Causa.** El formulario comprobaba que hubiera un título y que no se estuviera guardando una foto. La búsqueda de ubicación quedaba fuera de esa comprobación. Al guardar, el formulario se reiniciaba y descartaba el resultado pendiente.

**Corrección.** Se añadió `!files.locating` a la condición que habilita el botón y protege el guardado. El formulario indica que se puede esperar la ubicación o cancelar la búsqueda.

```ts
const canSubmit =
  !disabled && !files.savingPhoto && !files.locating && title.trim().length > 0;
```

**Verificación.** Repetí el intento en el emulador. El botón quedó deshabilitado y el título se mantuvo en el formulario. Cuando llegó la dirección, el botón volvió a habilitarse. En una segunda prueba guardé la tarea y comprobé que tenía un enlace al mapa. [Botón deshabilitado](evidencias/despues/estabilidad-ubicacion/01-guardar-deshabilitado.png) · [Dirección recibida](evidencias/despues/estabilidad-ubicacion/02-formulario-recuperado.png) · [Tarea con ubicación](evidencias/despues/estabilidad-ubicacion/03-tarea-con-ubicacion.png)

Este cambio protege el guardado del formulario. Los ajustes de precisión del GPS y de tiempo límite para obtener la dirección ya estaban en el proyecto. También se revisó un aviso de cámara que persistía al volver de Ajustes. Como la corrección ensayada no superó la verificación, se retiró. [Evidencia exploratoria de cámara](evidencias/antes/estabilidad/03-aviso-obsoleto.png)

## 3. Renderizados innecesarios al cambiar de filtro

**Síntoma.** Al alternar los filtros, se volvían a dibujar la cabecera, el formulario y el progreso, aunque solo cambiaba la lista de tareas.

**Causa.** `useTasks` guardaba el filtro dentro de `TasksScreen`. Cambiarlo hacía que React actualizara toda la pantalla.

**Corrección.** El estado del filtro pasó a `FilteredTaskList`, donde se encuentran los botones y la lista. El selector y las acciones de las tareas se mantuvieron.

**Verificación.** En el emulador, **Hechas** mostró la lista vacía cuando no había tareas completadas y **Todas** recuperó las dos tareas pendientes. En los perfiles, `TasksScreen`, `AppHeader`, `ProgressCard` y `TaskForm` pasaron de renderizarse en **18 de 18 actualizaciones a 0 de 14**. DevTools identificó a `FilteredTaskList` como el nuevo origen de las actualizaciones. [Filtro Hechas](evidencias/despues/02-filtro-hechas.png) · [Filtro Todas](evidencias/despues/03-filtro-todas.png)

### Comparación controlada

En el mismo emulador usé **Descansar** completada y **Trabajo** pendiente, con sus mismas descripciones y ubicaciones, y la letra al 100 %. Hice **tres tandas por versión**. Cada una empezó en **Todas** y alternó seis veces entre **Hechas** y **Todas**, con las mismas coordenadas y pausas de 350 ms entre toques. Cada tanda registró 12 actualizaciones de React y 12 fotogramas de Android. Las dos variantes conservaron los arreglos de accesibilidad y guardado. Retiré la instrumentación temporal al terminar. [Condiciones antes](evidencias/antes/rendimiento-controlado/condiciones.txt) · [Condiciones después](evidencias/despues/rendimiento-controlado/condiciones.txt)

Para registrar los tiempos, usé el Profiler de React alrededor de la pantalla de tareas. Cada actualización quedó anotada en Logcat. Los tiempos de Android se tomaron del proceso de Expo Go con `dumpsys gfxinfo`. Sus contadores se reiniciaron al comienzo de cada tanda. Así quedaron registradas por separado la duración del trabajo de React y la de los fotogramas de Android. [Tareas antes](evidencias/antes/rendimiento-controlado/01-mismas-tareas.png) · [Tareas después](evidencias/despues/rendimiento-controlado/01-mismas-tareas.png)

| Indicador | Antes | Después | Resultado |
| --- | ---: | ---: | --- |
| Tiempo de renderizado de React, mediana de las tres tandas | **80,48 ms** | **36,47 ms** | **44,01 ms menos (54,68 %)** |
| Tiempo de fotograma Android, p50 | 34 ms | 34 ms | Sin cambio |
| Tiempo de fotograma Android, p95 | 36 ms | 36 ms | Sin cambio |

Las comparaciones de p50 y p95 usan la mediana de las tres tandas. Las capturas y los registros conservan los valores de cada una. [Mediciones antes](evidencias/antes/rendimiento-controlado/02-mediciones.png) · [Mediciones después](evidencias/despues/rendimiento-controlado/02-mediciones.png) · [Registros por versión, antes](evidencias/antes/rendimiento-controlado/) · [Registros por versión, después](evidencias/despues/rendimiento-controlado/)

Las medianas de React por tanda fueron **80,48**, **90,51** y **69,99 ms** antes del cambio, y **36,51**, **31,80** y **36,47 ms** después. Incluso la tanda posterior más lenta quedó por debajo de la tanda anterior más rápida. En Android hubo diferencias entre tandas y se registraron 12 fotogramas fuera de plazo por tanda en ambas versiones. [Tiempos de React antes](evidencias/antes/rendimiento-controlado/react-logcat.txt) · [Tiempos de React después](evidencias/despues/rendimiento-controlado/react-logcat.txt)

**Mediciones exploratorias.** El primer perfil registró un cambio de 81,071 a 32,534 ms, pero las dos grabaciones mostraban distintas cantidades de tarjetas al aplicar el filtro. En la prueba inicial de Android, el p50 aumentó de 20 a 34 ms y el p95, de 48 a 69 ms. La comparación controlada confirmó el ahorro de trabajo en React. El rendimiento nativo de Android no mostró una mejora reproducible. [Medición inicial de Android](evidencias/antes/08-medicion-inicial.png) · [Medición posterior exploratoria](evidencias/despues/04-medicion-posterior.png) · [Datos de Android antes](evidencias/antes/medicion-gfxinfo.txt) · [Datos de Android después](evidencias/despues/medicion-gfxinfo.txt)

## Pruebas y conclusión

En la versión final, `npm test` registró **99 pruebas unitarias aprobadas y 0 fallidas**. `npm run typecheck` terminó sin errores. [Pruebas unitarias](evidencias/despues/estabilidad/pruebas-unitarias.txt) · [TypeScript](evidencias/despues/estabilidad/typescript.txt)

La depuración permitió recuperar la lectura con letra grande, evitar que se perdiera la ubicación al guardar y reducir el trabajo de React al filtrar. Las capturas del emulador respaldan las correcciones funcionales y las tres tandas con la misma carga respaldan la mejora de renderizado.
