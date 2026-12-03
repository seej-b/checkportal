# Changelog — CheckPortal

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y el versionado sigue [Semantic Versioning](https://semver.org/lang/es/).

## [0.12.1] - 2026-10-05

### Añadido — Cambio de contraseña de usuarios
- `PATCH /api/users/:id/password` (tras `requireAuth`): valida `id` numérico (400), clave ≥8 (400), existencia (404); `bcrypt.hashSync(10)` + `UPDATE password_hash`; éxito `200 {ok:true, message:'Contraseña actualizada correctamente'}`; errores vía `sendError`.
- Frontend: `updateUserPassword()` en `admin/api.ts`; `ResetPasswordModal` Dark Mode (nueva/confirmar, indicador de coincidencia, toggle `Eye`/`EyeOff`); botón `Key` por fila en `UsersTable`; estados `toReset/resetBusy/resetError` en `UsersPage`.

## [0.12.0] - 2026-10-05

### Añadido — Migraciones SQLite, panel admin y errores JSON estándar
- `server/db/migrations.ts`: runner `migrate()` con registro `MIGRATIONS` (`v1`: tabla `users` + seed `admin`), `PRAGMA user_version` en transacción; futuras versiones se aplican solo si pendientes, sin tocar datos del volumen `./data:/app/data`.
- `server/lib/httpError.ts`: `ApiError(status, code, message)` + `toApiError()`/`sendError()` con envelope `{ok:false, error, code?}` (400, 401, 403, 404, 503; 500 solo real).
- `server/routes/users.routes.ts` (tras `requireAuth`): `GET /api/users` sin `password_hash`, `POST /api/users` (usuario ≥3, clave ≥8, `bcrypt`, duplicado → 400 `USERNAME_TAKEN`), `DELETE /api/users/:id` (auto-eliminación → 403 `SELF_DELETE`, inexistente → 404).
- Frontend `src/features/admin/` (`api`, `UsersPage`, `UsersTable`, `UserFormModal`, `ConfirmDeleteModal` Dark Mode) + ruta `/usuarios` protegida + sección Administración en Sidebar (icono `Users`).

## [0.11.1] - 2026-10-05

### Corregido — Init SQLite resiliente y errores JSON en auth
- `database.ts`: `DB_PATH` perezoso (`dbPath()`), `mkdirSync(recursive)` con `DbUnavailableError` explícito (`SQLITE_CANTOPEN`/permisos), `WAL` + `foreign_keys`, `isDbError()` y `closeDb()` que invalida caché.
- `initDb.ts`: fases aisladas (esquema / conteo / seed) con `PRAGMA user_version = 1` idempotente, sin sobreescribir usuarios existentes.
- `auth.routes.ts`: `try/catch` en `login/logout/me`; BD caída → `503 {ok:false, code:'DB_UNAVAILABLE', error:'Base de datos no disponible'}`; credencial inválida → `401`; fallo de firma → `500` JSON.
- `index.ts`: middleware global de errores que siempre responde `{ok:false, message:'Error interno del servidor'}` con anti-caché en `/api`, nunca HTML.

## [0.11.0] - 2026-10-05

### Añadido — Autenticación SQLite, rutas protegidas y logout anti-caché
- Backend: `better-sqlite3` en WAL (`server/db/database.ts`, `DB_PATH` `/app/data/checkportal.db` con fallback local `./data/`), `initDb()` con tabla `users(id, username, password_hash, role, created_at)` y seed `admin` (`ADMIN_USERNAME` / `ADMIN_PASSWORD`).
- Auth API: `POST /api/auth/login` (bcrypt + JWT 8h en cookie httpOnly `cp_session`), `POST /api/auth/logout` (`clearCookie`), `GET /api/auth/me`; `requireAuth` acepta cookie o `Bearer`.
- Seguridad: `POST /api/baja` ahora exige JWT; `noCache` (`Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`, `Pragma: no-cache`, `Expires: 0`) en `/api/*` y fallback SPA.
- Frontend: `src/features/auth/` (`AuthContext`, `ProtectedRoute`, `api.ts`, `LoginPage` Dark Mode zinc-950/sky-600); `/login` pública y las 5 rutas del Sidebar tras `ProtectedRoute`; botón "Cerrar sesión" en Topbar/Sidebar con `POST /logout` + `localStorage.clear()` + `sessionStorage.clear()` + `window.location.replace('/login')`.
- Docker: volumen `./data:/app/data`, toolchain `python3/make/g++` para `better-sqlite3`, `/app/data` con owner `node` y `USER node`.

## [0.10.0] - 2026-09-22

### Añadido — Scroll calibrado, selección de texto y veredicto ejecutivo
- Scroll antirruido: `registerWheel` (medición silenciosa para `WheelTest`) vs `registerScrollGesture` (detección para `ScrollQualityTest`). Inversión solo con 2+ pulsos opuestos consecutivos; el evaluador exige muestra >20 eventos para FAIL (muestra pequeña → WARN).
- `TextSelectionDragTest`: 3 párrafos reales; caída de selección con botón presionado = FAIL micro-switch en arrastre, integrado al evaluador.
- `DiagnosticSummaryCard` ejecutiva: cabecera con icono (CheckCircle2/AlertTriangle/XCircle), tabla Métrica/Medición/Estado y acciones (adjuntar Log; baja en Snipe-IT si FAIL o WARN).
- Cascada estricta documentada en `combineVerdicts` (cualquier FAIL → RECHAZADO; WARN sin FAIL → OBSERVACIONES; PASS solo al 100%).

## [0.9.0] - 2026-09-22

### Añadido — Calidad de scroll e inversión del encoder
- `useMouseTest`: tendencia de scroll (`scrollUpEvents`/`scrollDownEvents`/`invertedEvents` + `stabilityPct`). Un giro opuesto a una tendencia activa (3+ eventos seguidos) cuenta como invertido con log WARN.
- `mouseEvaluator`: estabilidad >95% = Scroll Fluido (PASS); 85–95% = Ligeros Saltos (WARN); <85% = Inversión Errática del Encoder (FAIL → RECHAZADO).
- `ScrollQualityTest`: simulador chat desplazable con `overscroll-contain`, barra semántica en vivo y badge parpadeante de inversión. Integrado en `/ratones` y en el veredicto final.

## [0.8.1] - 2026-09-22

### Corregido — Validación estricta por botón en ClickPads
- `useMouseTest.attemptClick(button, expected)`: cada casilla solo acepta su `e.button` (L=0, Central=1, R=2, M4=3, M5=4); botón equivocado → aviso WARN “Se presionó X en la casilla de Y” sin marcar ni contaminar contadores/intervalos.
- `ClickPads` y `DoubleClickTest` usan `attemptClick`; doble clic <50 ms, contadores globales y Drag & Hold intactos.

## [0.8.0] - 2026-09-22

### Añadido — Captura de errores de descriptor USB y criterio de baja
- Detección de VID:PID `0x0000` y fallos de descriptor en `useHidUsb`, `useTypedHidDevice` (try/catch robusto, `NotFoundError`/`AbortError` = cancelación silenciosa) con log FAIL “Error de hardware USB: Dispositivo no reconocido / Fallo en lectura de descriptor (Device Descriptor Request Failed)”. Suscripciones de `useDeviceSession` blindadas con try/catch.
- `usbErrorEvaluator`: tras 3 reintentos sin identidad → RECHAZADO (baja por firmware/circuito); error inicial + identidad válida posterior → RECUPERABLE (“Error de reconocimiento USB inicial solventado tras reconexión/movimiento de cable”).
- `DeviceHeaderCard` (Teclados/Ratones): badge rojo “USB No Reconocido (Fallo de Descriptor)” + botón “Reintentar lectura de Descriptor USB”. El veredicto de Teclados/Ratones se fuerza a RECHAZADO con botón de baja habilitado.

## [0.7.2] - 2026-09-22

### Corregido — Bloqueo estricto F1–F12 y teclas de sistema en captura
- `PROTECTED_KEYS` unificada (F1–F12 + Tab, Space, Meta, Alt, Menú, Escape): el `keydown` principal ahora se registra en **fase de captura** con `preventDefault()` + `stopPropagation()` inmediatos fuera de textarea/inputs, y registra cada tecla como probada (verde).
- Se eliminó el interceptor Meta separado (v0.5.1) al quedar absorbido por el manejador único: sin doble registro. Limpieza estricta al salir de `/teclados`.

## [0.7.1] - 2026-09-22

### Corregido — Filtrado estricto por tipo de dispositivo en DeviceHeaderCard
- `kind='audio'` (Diademas): solo `audioinput`/`audiooutput` de MediaDevices, sin fallback HID.
- `kind='keyboard'` (Teclados): sin fallback a audio; WebHID filtrado `usagePage 0x01 / usage 0x06`. Sin permiso/nombre → “Teclado Estándar USB / PS2” + “Escuchando pulsaciones físicas...”.
- `kind='mouse'` (Ratones): sin fallback a audio; WebHID `usagePage 0x01 / usage 0x02 (Mouse) ó 0x01 (Pointer)`. Sin vínculo → “Ratón Óptico / Dispositivo Señalador” + “Escuchando eventos de movimiento y clics...”.
- Botón “Vincular HID (Nombre Real)” en Teclados/Ratones: `requestDevice()` filtrado por tipo para VID:PID y marca exactos.

## [0.7.0] - 2026-09-22

### Añadido — Aislamiento de Sesión por Dispositivo + Motor de Veredicto
- `useDeviceSession` (shared): escucha `devicechange` + `connect`/`disconnect` HID/USB. Desconexión en prueba activa → estado `disconnected` + banner; nuevo dispositivo → `generation++` (los módulos limpian historial y aíslan contadores).
- `DeviceHeaderCard`: cabecera por módulo con nombre/VID:PID, badge Conectado (verde) / En diagnóstico (azul) / Desconectado (rojo) y ciclo Reiniciar / Finalizar / Siguiente dispositivo.
- Evaluadores objetivos (`mouseEvaluator`, `headsetEvaluator`, `keyboardEvaluator`): PASS/WARN/FAIL sin falsos positivos (doble clic <50 ms, caídas drag, MUTE <2%, canales L/R, cobertura, N-Key, pegadas, cortes de cable).
- `DiagnosticSummaryCard`: veredicto APTO / CON OBSERVACIONES / RECHAZADO con métricas, adjuntar al Log, baja Snipe-IT y banner de siguiente dispositivo.

## [0.6.3] - 2026-09-22

### Corregido — Prueba de rueda sin scroll de página
- `WheelTest` con listener nativo `wheel` no pasivo (`{ passive: false }`) sobre la zona: `preventDefault()` + `stopPropagation()` para que la página no se mueva al girar la rueda dentro del recuadro. Se eliminó el `onWheel` de React (pasivo) para evitar doble conteo.
- Zona ampliada (min-h 160 px, padding generoso, borde punteado prominente) con instrucción explícita y flechas grandes UP/DOWN que se iluminan (verde/azul con resplandor) al hacer scroll en su dirección.

## [0.6.2] - 2026-09-22

### Mejorado — Claridad del Monitor de Estabilidad de Cable
- Título “Estabilidad de Cable USB / Audio (Monitoreo Global)” + texto de ayuda con alcance exacto: cualquier periférico (Diadema, Teclado, Ratón o Webcam); se aplica en Dashboard y en las 4 páginas que reutilizan el componente.
- Logs con origen: cada micro-desconexión re-enumera el inventario y reporta la categoría que cambió (`AUDIO`, `VIDEO`, `HID`, `USB`); p. ej. “Falso contacto detectado en dispositivo de AUDIO/HID”. Escucha `devicechange` + `connect`/`disconnect` HID/USB durante la ventana.

## [0.6.1] - 2026-09-22

### Corregido — Dashboard desacoplado del backend
- `DashboardPage` ya no consulta `/api/health`: eliminado `SystemStatusCard` (indicador “API sin conexión” / “Estado del sistema”). El Panel es 100% cliente: 4 módulos, conteo local de periféricos y monitor de cable.
- Validación de API trasladada a **Diademas**: botón on-demand “Verificar conexión” (`GET /api/health` solo al pulsarlo) + chequeo previo al confirmar la baja. Sin polling ni reintentos automáticos: si el backend está apagado no hay spam de `ECONNREFUSED` en desarrollo.

## [0.6.0] - 2026-09-22

### Cambiado — Panel de Diagnóstico (Dashboard Principal)
- Leyenda arcaica de Fase 1 eliminada; subtítulo operativo actual.
- Las 4 tarjetas (Core Hardware, Diademas, Teclados, Ratones) muestran badge verde **“Listo”** (`pass`) con descripción funcional y botón “Abrir módulo” a su ruta.
- `SystemStatusCard`: contexto seguro (HTTPS/localhost) + conectividad Snipe-IT (`GET /api/health`, con reintento) en tiempo real.
- `DevicesSummaryCard`: conteo dinámico Audio / Video / HID / USB + total y última marca `devicechange`, alimentado por `useDevices` + `useHidUsb`.
- `CableStabilityMonitor` (15 s) embebido en el Panel como acceso directo global de intermitencia.

## [0.5.1] - 2026-09-22

### Corregido — Aislamiento total de la tecla Windows (Meta)
- Interceptor estricto en **fase de captura** (`{ capture: true }`) para `MetaLeft`/`MetaRight` (`e.key === 'Meta'` como respaldo): `preventDefault()` + `stopPropagation()` inmediatos para que no abra el Menú Inicio durante el diagnóstico.
- La tecla Meta se registra como presionada y probada (verde) en `KeyboardMatrix`, con la misma detección de pegada (5 s / repetición x30).
- Excepción intacta en `textarea`/`input`: allí no se intercepta para permitir escritura normal. Limpieza estricta al desmontar (`/teclados`).

## [0.5.0] - 2026-09-22

### Añadido — Fase 5: Módulo de Diagnóstico de Ratones
- `useMouseTest` (sin JSX): `mousedown/mouseup/contextmenu/wheel/pointermove` globales. Contadores L(0)/Central(1)/R(2)/M4(3)/M5(4), botones probados permanentes, detector de **doble clic accidental** (<50 ms, alerta roja + log `error`), intervalos último/penúltimo clic, acumulados de rueda UP/DOWN y distancia de movimiento. `preventDefault()` del menú contextual solo dentro de zonas de prueba.
- `ClickPads`: ratón visual de 5 botones con contadores independientes y estado verde permanente al probar.
- `DragHoldTest`: arrastrar bloque de A a B sin soltar; suelta prematura = FAIL rojo (micro-switch). Progreso en vivo y reintentos.
- `DoubleClickTest`: mide intervalo exacto ms entre clics, umbral 50 ms, historial reciente y veredicto PASS/FAIL/pendiente.
- `TrackingCanvas`: canvas de dibujo libre (puntero + táctil) con detección de saltos (>60 px = posible zona muerta), distancia total y limpieza rápida.
- `WheelTest`: contadores UP/DOWN, barra de velocidad y último delta.
- `MousePage`: integra los 5 componentes + `CableStabilityMonitor` USB con layout accesible Dark Mode.

### Mejorado — Intercepción de teclas de sistema en /teclados
- `useKeyboardTest` intercepta con `preventDefault()` Meta, Alt, Tab, F5, F11, F12, Menú, Espacio y flechas **solo mientras vive la página**; se omite en textarea/inputs y se limpia al salir de la ruta. Incluye bloqueo de `contextmenu` fuera de zonas editables.

## [0.4.0] - 2026-09-22

### Añadido — Fase 4: Módulo de Diagnóstico de Teclados
- `data/key-layout.ts`: matriz ANSI/ISO en español (función F1–F12, alfanuméricas Ñ, navegación, numpad y especiales). Cada tecla define `code` (independiente de idioma), `labelEs` y ancho relativo.
- `useKeyboardTest`: captura global `keydown/keyup` por `e.code`. Expone presionadas en tiempo real, probadas permanentes, picos N-Key Rollover actual/máximo, detección de **stuck keys** (sin `keyup` en 5 s o repetición antinatural `e.repeat`) y monitoreo de cable (`devicechange` HID/USB/Media durante la prueba).
- `KeyboardMatrix`: teclado virtual con estados Gris (pendiente) · Azul (presionada) · Verde (probada OK) · Rojo (pegada/fallo). Previene scroll con Espacio/flechas y es operable solo con teclado físico (accesible, `aria-label` por tecla).
- `RolloverStats`: métricas probadas vs pendientes, N-Key actual/máximo, lista de pegadas y estado de cable.
- `KeyboardPage`: integra matriz + métricas + zona de tipeo libre (textarea con contador) + `CableStabilityMonitor` 15 s + botón reiniciar prueba.

## [0.3.0] - 2026-09-22

### Añadido — Fase 3: Módulo de Diademas y Audio
- `useVuMeter`: captura vía `getUserMedia` + `AnalyserNode` con `requestAnimationFrame`. Calcula RMS en tiempo real (0–100%) y expone `isMuted` (entrada <2%). Gestión de permisos, limpieza de tracks y cierre de `AudioContext`.
- `useAudioTest`: tonos estéreo con `OscillatorNode + StereoPannerNode` (440 Hz, 1.2 s). Canales `left (-1)`, `right (+1)` y barrido alternado `L → R`. Fallback seguro si `StereoPannerNode` no existe (reproduce mono y avisa en log).
- `VuMeter`: barra accesible (`role=progressbar`, `aria-valuenow`) con gradiente verde→amarillo→rojo + **Prueba MUTE**: exige <2% durante >1 s con el botón físico y dictamina PASS/FAIL.
- `ToneGenerator`: tarjeta con botones L / R / L→R, estado `playing`, advertencia de volumen y logs por canal.
- `HeadsetPage`: integra `VuMeter` + `ToneGenerator` + `CableStabilityMonitor` + **Sección Snipe-IT** (select `logitech|jabra|plantronics|genericas`, confirmación y `POST /api/baja` con logs exportados).
- `headset/types.ts`: `ToneChannel`, `MuteTestStatus`, `BajaBrand` y respuestas tipadas de `/api/baja`.

### Cambiado — Puertos locales (evitar colisión con otro servicio local)
- Backend proxy `PORT` 5050 → **5055** (`.env`, `.env.example`, `server/config.ts`, `docker-compose`, `Dockerfile`, `nginx`, `StatusBar`, `update.sh`).
- Vite dev 5173 → **5178** (`vite.config.ts`, proxy `/api → localhost:5055`). `HOST_PORT` se mantiene en **8082**.

## [0.2.0] - 2026-09-22

### Añadido — Fase 2: Core + Shell UI + Log Centralizado + USB/HID
- `useDevices`: monitorización de dispositivos audio/video con `enumerateDevices()` + evento `devicechange`. Detecta conexiones/desconexiones en tiempo real y expone conteos por categoría.
- `useHidUsb`: integración WebHID y WebUSB con solicitud de permisos (`requestDevice`), lectura de `getDevices()` y extracción de Vendor ID / Product ID (formato `VID:PID` hex). Incluye listeners `connect`/`disconnect` y degradado elegante si el navegador no lo soporta.
- `DeviceList`: lista interactiva clasificada por categoría (Audio, Entrada/Video, HID, USB) con badges de estado, botón de actualización y solicitud de permisos para desbloquear etiquetas.
- `CableStabilityMonitor`: prueba activa de estabilidad de cable (ventana de 15 s). Mide micro-desconexiones durante el monitoreo y dispara alerta visual roja + log `error` en caso de intermitencia; verde `success` si el cable es estable.
- `LogConsole`: filtros por nivel (INFO, WARN, FAIL, SUCCESS), contadores por nivel, auto-scroll pausable, copiar al portapapeles, limpiar y **exportar log como `.txt`** (descarga Blob).
- `DevicesPage`: vista real del pilar Core que compone `DeviceList` + `CableStabilityMonitor` con navegación limpia entre las 5 rutas del Sidebar.
- Tipos extendidos en `core-devices/types.ts` (`DeviceCategory`, `ClassifiedDevice`, `CableMonitorStatus`).

### Mantenido
- `LogProvider` con timestamps exactos `[HH:mm:ss]`, buffer circular de 500 entradas y `exportText()`; ahora captura todos los eventos de `useDevices` y `CableStabilityMonitor`.
- Dark Mode IT Dashboard, accesibilidad (`role=log`, `aria-live`, focos visibles) y convenciones Clean Code (hooks sin JSX, SRP).

## [0.1.0] - 2026-09-22

### Añadido — Fase 1: Re-scaffold, dependencias y dockerización
- Scaffold React 18 + Vite 5 + TypeScript estricto + Tailwind CSS v3 + lucide-react + Express 4.
- Estructura base `src/app`, `src/shared`, `src/features`, `server/`.
- Backend proxy Snipe-IT (`/api/health`, `/api/config`, `/api/baja`) sirviendo SPA `dist/`.
- Docker multi-stage, `docker-compose.yml` (`8082:5050`), `nginx/default.conf` de referencia, `update.sh` automatizado.
- Shell UI mínimo, `LogProvider`/`LogConsole` base y documentación inicial.
