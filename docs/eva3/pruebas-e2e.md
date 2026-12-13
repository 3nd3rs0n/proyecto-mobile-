## Pruebas end-to-end en el emulador

Las pruebas de `tests/` corren en Node y no manejan la app. Para la parte de pruebas automatizadas en emulador se agregó **Maestro**, que conduce la app como lo haría una persona sobre el AVD. El enunciado nombra Appium; Maestro es la alternativa que el propio enunciado admite para Expo y no requiere escribir un cliente de WebdriverIO. El flujo y el CI quedan listos para ejecutarse en cuanto exista un emulador.

### Qué se agregó

| Archivo | Para qué |
|---|---|
| `.maestro/flujo-completo.yaml` | Flujo E2E: registro, login, crear tarea, filtro, completar y persistencia al reingresar |
| `.maestro/scripts/datos-prueba.js` | Genera correo único y datos por ejecución para no chocar con cuentas previas |
| `.github/workflows/ci.yml` | Calidad continua: `typecheck` + las pruebas de Node en cada Push/PR |
| `.github/workflows/e2e.yml` | E2E en dos versiones de Android (API 30 y 34), manual |

### Cobertura del flujo

1. Abrir el proyecto en Expo Go mediante `exp://127.0.0.1:8081`.
2. Crear una cuenta nueva con correo único.
3. Iniciar sesión con esa cuenta.
4. Crear una tarea con título y descripción.
5. Ver la tarea con el filtro **Pendientes**.
6. Marcarla como completada y verla en **Hechas** y en **Todas**.
7. Cerrar sesión, volver a entrar y comprobar que la tarea sigue guardada.

Los selectores usan `testID` estables (`auth-email`, `auth-password`, `auth-submit`, `task-title`, `task-submit`, `filter-active`, `filter-completed`, `session-logout`) y las etiquetas de accesibilidad.

### Requisitos

- Android Studio con un AVD encendido (ver la guía de emuladores de la EVA3).
- Expo Go instalado en el emulador y el proyecto abierto con `npx expo start`.
- Maestro CLI en Windows: descargar `maestro.zip` de las releases de GitHub, extraerlo en `C:\maestro` y agregar `C:\maestro\bin` al `PATH` (requiere Java 17+). En macOS/Linux: `curl -Ls "https://get.maestro.mobile.dev" | bash`.
- `adb` disponible (incluido en el SDK de Android).

### Ejecutar en local

```powershell
# 1. Encender un AVD
emulator -avd E2E_API34_Pixel6

# 2. En otra terminal, abrir Expo y cargar la app en el emulador
npx expo start --android

# 3. Reenviar el puerto de Metro al emulador y correr el flujo
adb reverse tcp:8081 tcp:8081
npm run e2e
```

`npm run e2e` ejecuta `maestro test .maestro/flujo-completo.yaml`. Si el puerto de Metro no es 8081, se ajusta el `openLink` del flujo.

### Calidad continua

`ci.yml` se dispara en cada Push y Pull Request a `main`: instala con `npm ci`, corre `npm run typecheck` y `npm test`. Así las 99 pruebas de Node se ejecutan automáticamente en cada PR.

`e2e.yml` se ejecuta a mano (`workflow_dispatch`) y levanta la matriz **API 30 y API 34** con el emulador de GitHub Actions, inicia Expo, instala Expo Go y corre Maestro. Se deja manual para no bloquear los PR mientras el emulador en la nube se estabiliza; cuando funcione, se le puede agregar `pull_request:`.

### Resultado de la ejecución real

Ejecutado en Windows con JDK 17 (Temurin), Android SDK, un AVD **Pixel 6 / Android 14 (API 34)** y **Maestro 2.13.0**. El flujo completo pasó:

- Registro de una cuenta nueva e inicio de sesión.
- Creación de una tarea con título y descripción.
- Filtros **Pendientes**, **Hechas** y **Todas**.
- Completar la tarea y ver el progreso en 100%.
- Cierre de sesión, reingreso y comprobación de que la tarea sigue guardada.

La app quedó estable: `npm run typecheck` y 99/99 pruebas de Node en verde.

![Resultado del flujo E2E en el emulador](../evidencias/e2e/resultado.png)

Para repetirlo: arrancar el AVD, `npx expo start --android`, `adb reverse tcp:8081 tcp:8081` y `npm run e2e`.

### Si se exige Appium

La estructura ya separa datos, selectores y pasos. Para migrar a Appium + WebdriverIO se reutilizan los mismos `testID` y se reemplazan los pasos de Maestro por un spec de WDIO con `UiAutomator2`. Maestro se eligió por ser la alternativa Expo recomendada y por no depender de un servidor Appium adicional.
