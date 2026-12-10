## Configuración de emuladores

**Responsable:** Ezequiel Tobar ([@ezequieltobar](https://github.com/ezequieltobar))

Se configuraron cuatro emuladores de Android para probar la app en distintas versiones del sistema y tamaños de pantalla, y se simularon en ellos situaciones difíciles de reproducir en un teléfono físico: GPS, ubicación aproximada, cámara, galería, permisos bloqueados, falta de conexión, rotación, letra grande y modo oscuro. Las pruebas encontraron dos errores que se corrigieron en el código y cuatro casos que pasaron a depuración.

### Por qué estos emuladores

Cada emulador se eligió para comprobar algo concreto, no para sumar dispositivos:

| Emulador | Dispositivo | Android | Por qué este |
|---|---|---|---|
| `EVA3_API30_Pixel4` | Pixel 4 | 11 (API 30) | Teléfono antiguo: antes de la ubicación aproximada y del selector de fotos moderno |
| `EVA3_API31_Pixel6` | Pixel 6 | 12 (API 31) | Primera versión con "Ubicación aproximada" |
| `EVA3_APIlast_Pixel9` | Pixel 9 | 17 (API 37.2) | La versión estable más reciente |
| `EVA3_APIlast_Tablet` | Pixel Tablet | 17 (API 37.2) | Pantalla grande |

- **Imágenes con Google Play**, no AOSP: en Android, convertir coordenadas en dirección usa los servicios de Google.
- **Sin la beta de Android 38:** una versión preliminar puede tener errores propios y no representa a los usuarios.
- **Partición en clases de equivalencia:** no se probó todo en todos los emuladores. Si dos emuladores deberían comportarse igual frente a un escenario, se probó uno. Por ejemplo, la galería cambia en Android 13, así que se probó en Android 11 y Android 17, y no en Android 12.
- **iOS:** el simulador de iOS requiere macOS, y el equipo no tiene uno. iOS se cubrió con un iPhone físico y Expo Go, como en la Unidad 2.

### Guía de configuración

**1. Instalar.** Android Studio con la instalación "Standard" (descarga el SDK y el emulador). Comprobar que la virtualización esté habilitada: Administrador de tareas → Rendimiento → CPU.

**2. Variables de entorno** (PowerShell, una vez; luego cerrar y abrir la terminal y el IDE):
```powershell
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
$path = [Environment]::GetEnvironmentVariable("Path", "User")
[Environment]::SetEnvironmentVariable("Path", "$path;$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:LOCALAPPDATA\Android\Sdk\emulator", "User")
```
Expo usa `ANDROID_HOME` para encontrar el emulador.

**3. Crear los emuladores** en el Device Manager, con imagen **Google Play** x86_64 y los nombres de la tabla (sin espacios, para abrirlos desde la terminal).

**4. Activar el GPS de la tablet.** El perfil Pixel Tablet viene sin GPS (`hw.gps=no`). Con el emulador cerrado:
```powershell
$config = "$env:USERPROFILE\.android\avd\EVA3_APIlast_Tablet.avd\config.ini"
(Get-Content $config) -replace 'hw.gps=no', 'hw.gps=yes' | Set-Content $config
emulator -avd EVA3_APIlast_Tablet -no-snapshot-load
```
`-no-snapshot-load` inicia el emulador desde cero para que Android detecte el GPS. Editar la tablet en el Device Manager puede volver a escribir `hw.gps=no`.

**5. Abrir la app**, un emulador a la vez:
```powershell
emulator -avd EVA3_API30_Pixel4
adb devices                  # esperar a que diga "device", no "offline"
npx expo start --android
```
- Abrir Expo antes de que el emulador termine de arrancar produce `emulator-5554 is in state offline` y `not authorized`. Si `adb devices` sigue en `offline` con Android ya iniciado: `adb kill-server` y `adb start-server`.
- Después de cambiar código, presionar `r` en la terminal de Expo para recargar la app en el emulador.
- Si cambia la red y la app no carga: `npx expo start --localhost --android` (ese día no se puede usar el iPhone físico).

**6. Cámara simulada.** Cada emulador trae una distinta (`hw.camera.back` en `config.ini`): `virtualscene` (una habitación 3D, en el Pixel 4) o `emulated` (un patrón de prueba, en el Pixel 9 y la tablet). Con `webcam0`, el emulador usa la cámara web del PC: Device Manager → editar → Advanced settings → Camera.

### Cómo simular cada escenario

| Escenario | Cómo |
|---|---|
| Ubicación | Extended controls (`···`) → Location → buscar un lugar → Set location. Desde la terminal: `adb emu geo fix -70.6506 -33.4378` (longitud primero). Enviarla mientras la app dice "Buscando…" |
| Ubicación aproximada | Ajustes → Aplicaciones → Expo Go → Permisos → Ubicación → desactivar "Usar ubicación precisa" |
| Fotos en la galería | Arrastrar una imagen al emulador (queda en Descargas). En Android 13 o superior el selector no muestra Descargas: usar una captura de pantalla de Android, que sí entra a la biblioteca |
| Permiso bloqueado | Ajustes → Aplicaciones → Expo Go → Permisos → Cámara → "No permitir" |
| Sin conexión | Modo avión con la app ya abierta (no recargar con `r`: Expo Go necesita la red para cargar la app) |
| Letra grande | Ajustes → Pantalla → Tamaño de fuente al máximo, y además Tamaño de visualización |
| Rotación y modo oscuro | Botón de girar del emulador; Ajustes → Pantalla → Tema oscuro |

**Comandos de diagnóstico** que resolvieron los casos de este trabajo:

| Comando | Para qué |
|---|---|
| `adb devices` | Saber si el emulador está listo (`device`) |
| `adb shell dumpsys location \| Select-String "Location\["` | Ver si Android recibió una ubicación y de qué proveedor (gps o fused) |
| `adb shell getprop ro.build.version.sdk` | Confirmar la versión de Android |
| `Select-String -Path ...\config.ini -Pattern "gps"` | Ver el hardware simulado de un emulador |

### Resultados

La prueba básica (instalar Expo Go, crear una cuenta, entrar y agregar una tarea) funcionó en los cuatro emuladores. En los escenarios: **20 pruebas, 13 OK, 4 con diferencias entre dispositivos, 2 fallas y 1 omitida** (por clase de equivalencia).

| Escenario | Android 11 | Android 12 | Android 17 | Tablet |
|---|---|---|---|---|
| Ubicación GPS | Diferente: sin dirección | OK | OK | OK (tras activar el GPS) |
| Dispositivo sin GPS | — | — | — | OK: avisa a los 10 s |
| Ubicación aproximada | — | OK | OK | — |
| Galería | OK: selector con carpetas | — | Diferente: solo biblioteca | — |
| Cámara | OK | Omitida | OK | Diferente: foto recortada |
| Permiso bloqueado | — | — | OK | — |
| Sin conexión | — | — | OK (tras corregir) | — |
| Rotación | — | — | OK: queda vertical | Diferente: gira |
| Letra grande | Falla (con visualización) | — | Falla | — |
| Modo oscuro | — | — | OK: queda claro | — |

### Hallazgos

**Corregidos en el código**

1. **La ubicación nunca llegaba en el emulador** (PR #8). La app pedía la ubicación con precisión `Balanced`, que no enciende el GPS; el emulador solo simula GPS. `dumpsys location` mostró el GPS habilitado y sin ninguna lectura. Se cambió a `High`: la app pide la ubicación una sola vez, al tocar el botón, así que el gasto de batería es mínimo.
2. **"Buscando…" para siempre sin conexión** (PR #10). El GPS tenía tiempo límite, pero la consulta de la dirección no, y sin internet nunca responde. `dumpsys location` mostró que la lectura del GPS sí llegaba. Se escribió primero una prueba que reproducía el error (se colgaba igual que la app), y luego se aplicó el mismo límite de 10 segundos a la dirección.

**Diferencias según la versión o el dispositivo**

3. **Android 11 no entrega la dirección:** la app muestra las coordenadas, el respaldo programado en la Unidad 2.
4. **La Pixel Tablet viene sin GPS.** Sin GPS, la app avisa a los 10 segundos y se puede seguir usando, igual que en una tablet real solo con Wi-Fi.
5. **La galería no pide permiso en ninguna versión**, pero desde Android 13 el selector solo muestra la biblioteca de fotos, no las carpetas.
6. **En la tablet la app gira** aunque `app.json` la fija en vertical: desde Android 16, en pantallas grandes, Android ignora ese bloqueo. El diseño se adapta en las dos orientaciones.
7. **Con ubicación aproximada y sin conexión no hay ubicación:** esa posición la calculan los servicios de Google con red.

**Pasados a depuración** (detalle en la hoja de trabajo, pestaña "Para B"): textos cortados con letra grande, foto recortada en la tablet, aviso de permiso desactualizado al volver de Ajustes y falta de dirección en Android 11.

**Decisiones de diseño, no errores:** la app queda en vertical en teléfonos (razonable para una lista de tareas) y no tiene tema oscuro (mejora futura).

### Capturas

| Ubicación que no llegaba (Balanced) | Corregida con `High` | Tablet sin GPS |
|:---:|:---:|:---:|
| <img src="../capturas/eva3/10-api30-ubicacion-sin-respuesta.png" width="220"> | <img src="../capturas/eva3/12-api31-ubicacion-high.png" width="220"> | <img src="../capturas/eva3/07-tablet-sin-gps.png" width="220"> |

| Galería en Android 11 | Galería en Android 17 | Sin conexión (corregido) |
|:---:|:---:|:---:|
| <img src="../capturas/eva3/15-api30-galeria.png" width="220"> | <img src="../capturas/eva3/17-api37-galeria.png" width="220"> | <img src="../capturas/eva3/27-api37-sin-conexion-precisa.png" width="220"> |

| Letra grande (Android 17) | Foto recortada en la tablet | Permiso bloqueado |
|:---:|:---:|:---:|
| <img src="../capturas/eva3/29-api37-letra-grande.png" width="220"> | <img src="../capturas/eva3/32-tablet-camara.png" width="220"> | <img src="../capturas/eva3/24-api37-aviso-abrir-ajustes.png" width="220"> |

Las 34 capturas están en `docs/capturas/eva3/`.

### Limitaciones

- Sin Mac no hay simulador de iOS; iOS se probó en un iPhone físico.
- En Expo Go los diálogos de permisos muestran los textos de Expo Go, no los de `app.json`.
- Las cámaras simuladas dan imágenes de baja resolución; con `webcam0` se puede usar la cámara del PC.
