# EVA3 · Aporte del integrante B

## Depuración y estabilidad en el emulador

Probé la aplicación en el emulador Medium_Phone con Android 17, Expo Go y Hermes. En React Native DevTools revisé la consola y pausé la ejecución en `src/domain/task-selectors.ts:10`. Scope mostró `filter = "all"` y dos tareas. La pila `selectTasks → useTasks → TasksScreen` permitió identificar dónde se administraba el filtro. Usé ADB Logcat para revisar un aviso real de Android. `InputJankTracker` registró un cuadro irregular de seis durante un gesto. [Consola](evidencias/antes/04-devtools-consola.png) · [Breakpoint](evidencias/antes/05-devtools-breakpoint.png) · [Logcat](evidencias/antes/07-logcat.png)

**Accesibilidad con letra grande.** Al fijar la letra de Android al 200 %, «Guardado automático» y «2 pendientes» se cortaban en el borde derecho. Sus filas horizontales no permitían pasar contenido a una segunda línea. Habilité ese salto y limité el ancho de los elementos. Al repetir la prueba al 200 %, ambos textos se leyeron completos. [Antes](evidencias/antes/03-cabecera-letra-grande.png) · [Después](evidencias/despues/01-cabecera-letra-grande.png)

**Guardado sin la ubicación solicitada.** Al pulsar **Añadir** durante «Buscando tu ubicación…», la tarea se guardaba sin el adjunto. El formulario utilizaba la ubicación disponible en ese instante y, al reiniciarse, invalidaba la consulta pendiente. Incorporé el estado de la búsqueda a la condición de envío. El usuario puede esperar el resultado o cancelar la consulta. En el emulador comprobé que el botón queda deshabilitado mientras se busca, vuelve a habilitarse cuando llega la dirección y permite guardar la tarea con su enlace al mapa. La corrección corresponde al guardado del formulario. Los cambios de precisión GPS y tiempo límite de dirección ya estaban incorporados al repositorio. [Fallo reproducido](evidencias/antes/estabilidad-ubicacion/02-tarea-guardada.png) · [Envío bloqueado](evidencias/despues/estabilidad-ubicacion/01-guardar-deshabilitado.png) · [Tarea con ubicación](evidencias/despues/estabilidad-ubicacion/03-tarea-con-ubicacion.png)

## Rendimiento y verificación

Antes, cambiar entre **Hechas** y **Todas** volvía a renderizar la pantalla completa porque el estado del filtro se administraba en `useTasks`. Moví ese estado a `FilteredTaskList`, que agrupa los botones y la lista. Las exportaciones de React DevTools mostraron que la pantalla, la cabecera, el formulario y el progreso pasaron de renderizarse en **18 de 18 commits a 0 de 14** durante los cambios de filtro. [Flamegraph antes](evidencias/antes/06-react-profiler.png) · [Flamegraph después](evidencias/despues/06-react-profiler.png)

Para comparar tiempos repetí la prueba con las mismas dos tareas almacenadas, una hecha y otra pendiente, la letra al 100 % y la misma secuencia de toques. Ejecuté tres tandas por versión. Cada tanda alternó los filtros seis veces y produjo 12 commits de React y 12 cuadros medidos por Android.

| Indicador | Antes | Después | Resultado |
| --- | ---: | ---: | --- |
| Mediana de las tandas de React | 80,48 ms | 36,47 ms | 44,01 ms menos (54,68 %) |
| Android p50, mediana de las tandas | 34 ms | 34 ms | 0 ms de diferencia |
| Android p95, mediana de las tandas | 36 ms | 36 ms | 0 ms de diferencia |

React realizó menos trabajo al cambiar el filtro. Los tiempos de cuadro de Android, medidos con `dumpsys gfxinfo` en Expo Go, conservaron la misma mediana en esta comparación. El resultado demuestra la mejora del renderizado de React bajo las condiciones ensayadas. [Medición antes](evidencias/antes/rendimiento-controlado/02-mediciones.png) · [Medición después](evidencias/despues/rendimiento-controlado/02-mediciones.png)

La versión final superó **99 pruebas unitarias** y la validación de **TypeScript** sin errores. El [informe técnico EVA3](EVA3_DEPURACION.md) reúne los pasos de reproducción, los cambios de código y las evidencias completas. [Pruebas](evidencias/despues/estabilidad/pruebas-unitarias.txt) · [TypeScript](evidencias/despues/estabilidad/typescript.txt)
