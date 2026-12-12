# Evidencias iniciales EVA3

Revisión `f6ecdba`, 11 de diciembre de 2026. Emulador Medium_Phone con Android 17 (API 37), resolución 1080 × 2400 y Expo Go 58.0.6. La medición inicial usó dos tareas pendientes y el tamaño de letra al 100 %.

## Evidencias completas

| Criterio | Evidencia |
| --- | --- |
| Aplicación al 100 % | [Pantalla inicial](01-app-escala-normal.png) |
| Accesibilidad al 200 % | [Cabecera](03-cabecera-letra-grande.png) y [menú de desarrollo de Expo superpuesto](02-app-letra-grande.png) |
| Consola de React Native DevTools | [Consola de la sesión abierta](04-devtools-consola.png) |
| ADB Logcat | [Captura en PowerShell](07-logcat.png) y [registro del proceso](logcat-app.txt) |
| Medición inicial de Android | [Captura en PowerShell](08-medicion-inicial.png) y [salida de gfxinfo](medicion-gfxinfo.txt) |

**Accesibilidad.** Al 200 %, «Guardado automático» y «2 pendientes» se cortan en el borde derecho. La prueba cambió temporalmente el tamaño de letra en Android y después lo restauró al 100 %. Ambas filas usan disposición horizontal sin salto de línea. En `src/components/app-header.tsx:40` comienza `topbar` y en `App.tsx:269` comienza `sectionHeading`.

**Logcat.** `InputJankTracker` registró un cuadro irregular de seis durante un gesto (16,7 %). La captura muestra esas líneas del registro guardado. Las advertencias anteriores de conexión LAN con Metro corresponden al entorno. La revisión no confirmó un crash nativo de la app.

**Medición inicial.** Tras reiniciar los contadores de `gfxinfo`, se alternó **Hechas → Todas** diez veces con 350 ms entre toques. Android reportó 20 cuadros, 20 fuera de plazo (8 según el criterio heredado), p50 de 20 ms, p90 de 34 ms y p95 de 48 ms. Es una muestra del proceso de Expo Go. La grabación de React muestra el costo de renderizado por componente. El código vuelve a calcular los selectores al renderizar `useTasks` y monta las tarjetas visibles según el filtro dentro de un `ScrollView`.


## Depuración completada

- [Breakpoint, Scope y Call Stack](05-devtools-breakpoint.png). La ejecución está detenida en `src/domain/task-selectors.ts:10`, con `filter = "all"` y dos tareas. La pila muestra `selectTasks → useTasks → TasksScreen`.
- [React Profiler](06-react-profiler.png) y [exportación original](06-react-profiler.json.json). Se registraron 18 commits. El primero tuvo 81,071 ms de renderizado, 2,010 ms de layout effects y 1,021 ms de passive effects.
- [Informe de depuración y comparación](../../EVA3_DEPURACION.md).
