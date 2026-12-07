# FITREGISTER
FITREGISTER es un sistema de gestión y seguimiento de entrenamientos que facilita a los entrenadores crear, modificar y asignar rutinas, y permite a sus clientes registrar y consultar su progreso.

El sistema se forma por tres partes que comparten una sola base de datos PostgreSQL:

| Parte | Para quién | Carpeta |
|---|---|---|
| PWA web | Entrenadores | `web-angular/` |
| Aplicación móvil | Clientes | `movil/` |
| API REST | Ambas apps (nunca acceden a la base directamente) | `api/` |

## Estado actual (incremento 2)
Las tres partes ya están conectadas con la API desplegada en Render y la base en Neon.

- **PWA del entrenador:** inicio de sesión y registro, clientes (agregar, ver ficha y cuestionario, desvincular), catálogo de ejercicios con fotos, rutinas semanales, seguimiento del cliente (historial y cumplimiento), notificaciones, plan Pro e instalación como PWA con funcionamiento sin conexión.
- **App móvil del cliente:** registro e inicio de sesión, vinculación con el entrenador por código, cuestionario inicial, rutina de la semana y de hoy, registro de sesiones (pesos y repeticiones por serie), historial, solicitudes al entrenador y perfil.
- **API:** todos los endpoints de la tabla de abajo, documentación en Scalar y monitoreo con Grafana Cloud.
- **Pendiente en las apps:** que la PWA atienda las solicitudes de los clientes (`PATCH /solicitudes/:id`, ya disponible en la API) y las pruebas automatizadas con CI.

## Tecnologías del proyecto
| Componente | Tecnología |
|---|---|
| PWA web | Angular 20 (PWA con service worker) |
| Aplicación móvil | Ionic 9, Angular y Capacitor 8 (Android) |
| API REST | Node.js y Express 5 |
| Base de datos | PostgreSQL (Neon) |
| Acceso a datos | Prisma ORM 7 |
| Autenticación | JWT y bcrypt |
| Validación | Zod |
| Imágenes | Cloudinary |
| Documentación de la API | Scalar (OpenAPI 3.1) |
| Monitoreo | OpenTelemetry y Grafana Cloud |
| Despliegue de la API | Render |
| Control de versiones | Git y GitHub |

## Estructura del proyecto
```text
FITREGISTER/
├── api/            # API REST (Express + Prisma)
│   ├── prisma/     # schema, migraciones y seed de ejercicios
│   ├── docs/       # especificación OpenAPI que muestra Scalar
│   └── monitoreo/  # tablero de Grafana
├── web-angular/    # PWA del entrenador (Angular)
├── movil/          # App del cliente (Ionic + Capacitor)
├── pruebas/        # Casos de prueba
├── docs/           # Documentación del proyecto
└── README.md
```

## Requisitos generales
- Git y Node.js 20.19 o superior (probado con Node 24).
- Visual Studio Code u otro editor.
- Para la app en Android: Android Studio.

```bash
git clone https://github.com/LuciaLeyva19/FITREGISTER.git
cd FITREGISTER
```

## PWA del entrenador (`web-angular/`)
```bash
cd web-angular
npm install
npm start        # ng serve, abre http://localhost:4200
npm run build    # compilación de producción en dist/
```
- Usa la API de Render por defecto. Para trabajar con la API local, cambia `apiUrl` en `src/environments/environment.ts` a `http://localhost:4000/api/v1`.
- El service worker solo funciona en la compilación de producción. Para probar la instalación y el modo sin conexión, sirve la carpeta de `dist/` (por ejemplo con `npx serve`), abre la app con internet una vez y luego activa el modo sin conexión del navegador.
- Más detalle en `web-angular/README_MIGRACION.md`.

## Aplicación móvil del cliente (`movil/`)
```bash
cd movil
npm install
npm start                # vista en el navegador (ng serve)
npm test                 # pruebas unitarias (Vitest) y e2e (Playwright)
```
Para generar la app de Android:
```bash
npm run build
npx cap sync android
npx cap open android     # abre Android Studio para correrla en un emulador o celular
```
- Usa la API de Render (`src/environments/environment*.ts`). Para la API local cambia `apiUrl` a `http://localhost:4000/api/v1`.

## API REST
**Estado: funcional y desplegada en Render.** Cubre autenticación, vinculación, ejercicios (con fotos en Cloudinary), rutinas semanales, sesiones e historial, cuestionario, solicitudes, notificaciones, plan FREE/PRO y monitoreo.

La API usa Node.js, Express 5 y Prisma 7 con PostgreSQL. La PWA y la app móvil se comunican **solo** con la API, nunca directamente con la base de datos.

### Requisitos
- Node.js 20.19 o superior (probado con Node 24).
- La cadena de conexión de la base del equipo (PostgreSQL en Neon). Pídela por privado al responsable de la API; nunca se sube al repositorio.

### Cómo ejecutar la API
Todos los comandos se ejecutan desde la carpeta `api/`.

```bash
cd api
npm install
```

`npm install` también genera el cliente de Prisma (`prisma generate`).

Después crea tu archivo `.env` a partir de la plantilla:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env
# Mac / Linux
cp .env.example .env
```

Llena las variables del `.env`:

| Variable | Qué poner |
|---|---|
| `PORT` | `4000` (el 3000 lo usa la PWA con `npx serve`) |
| `DATABASE_URL` | La cadena de conexión que te pasa el responsable de la API |
| `JWT_SECRET` | Una clave aleatoria. Genérala con `node -p "require('crypto').randomBytes(48).toString('hex')"` |
| `JWT_EXPIRA` | Duración del token, por ejemplo `8h` |
| `CORS_ORIGINS` | Orígenes permitidos, separados por comas (ya vienen en la plantilla: PWA, Ionic `8100`, Angular `4200` y Capacitor) |
| `ZONA_HORARIA` | `America/Hermosillo`. Se usa para saber qué día es "hoy" en las rutinas |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Credenciales de Cloudinary para las fotos. Te las pasa el responsable de la API por privado |

⚠️ El archivo `.env` nunca se sube a GitHub.

Levanta el servidor:

```bash
npm run dev
```

La base es compartida, así que **las migraciones solo las maneja el responsable de la API**: no corras `prisma migrate` por tu cuenta. Si necesitas un cambio en las tablas o que se carguen o borren datos, pídeselo a él. El catálogo general de ejercicios (30, visibles para todos los entrenadores) ya está cargado; se recarga con `npm run seed` sin duplicar.

`npm run dev` usa `tsx watch`, que reinicia el servidor cada vez que guardas un archivo. Si cambias el `.env` o el schema, reinícialo a mano.

### Comprobar que funciona
**API desplegada (Render):** https://fitregister-emau.onrender.com/api/v1. La PWA y la app móvil deben usar esta dirección; no hace falta levantar la API en tu computadora para usarla.

| | Desplegada | Local (`npm run dev`) |
|---|---|---|
| Estado | https://fitregister-emau.onrender.com/api/v1/salud | http://localhost:4000/api/v1/salud |
| Documentación (Scalar) | https://fitregister-emau.onrender.com/api/v1/docs | http://localhost:4000/api/v1/docs |

`/salud` debe responder `{ "estado": "ok", "baseDeDatos": "conectada" }`. En Scalar se pueden probar todos los endpoints desde el navegador.

El plan gratuito de Render apaga el servidor cuando no se usa: la **primera** petición después de un rato puede tardar hasta un minuto en responder.

### Monitoreo (Grafana Cloud)
La API envía métricas, registros y trazas con OpenTelemetry a Grafana Cloud: peticiones por segundo, errores 5xx, latencia p50/p95/p99, endpoints más usados y más lentos, consultas a PostgreSQL, memoria y event loop.

- Se activa solo si están `OTEL_EXPORTER_OTLP_ENDPOINT` y `OTEL_EXPORTER_OTLP_HEADERS` en el `.env` (o en el panel de Render). Sin ellas la API funciona igual, sin monitoreo.
- El tablero está en `api/monitoreo/dashboard-grafana.json` (en Grafana: **Dashboards → New → Import**). Tiene la variable `entorno` para separar `local` de `produccion`.
- Los registros son JSON (pino) e incluyen el `trace_id`, así que desde un error se puede saltar a su traza.

### Endpoints
Todas las rutas empiezan con `/api/v1`. Las rutas protegidas necesitan el encabezado `Authorization: Bearer <token>`.

| Método y ruta | Quién | Para qué |
|---|---|---|
| `GET /salud` | Público | Estado del servidor y de la base de datos |
| `POST /auth/registro` | Público | Crear cuenta: `{ nombre, apellidos, correo, contrasena, rol }` |
| `POST /auth/login` | Público | Iniciar sesión: `{ correo, contrasena }` |
| `GET /auth/perfil` | Con token | Datos del usuario autenticado (el cliente también recibe su entrenador y su objetivo/experiencia) |
| `GET /vinculos/codigo` | Entrenador | Ver su código de vinculación |
| `POST /vinculos/codigo` | Entrenador | Generar un código nuevo |
| `POST /vinculos` | Cliente | Vincularse con un entrenador: `{ codigo }` |
| `GET /vinculos/mi-entrenador` | Cliente | Ver su entrenador |
| `GET /clientes` | Entrenador | Lista de clientes vinculados |
| `POST /clientes` | Entrenador | Agregar un cliente por su correo: `{ correo }` |
| `GET /clientes/:id` | Entrenador | Detalle de un cliente vinculado |
| `GET /clientes/:id/sesiones` | Entrenador | Historial de entrenamientos del cliente (`?desde=&hasta=`; plan gratuito: últimos 30 días) |
| `DELETE /clientes/:id` | Entrenador | Desvincular un cliente (no borra su historial) |
| `GET /ejercicios` | Entrenador | Catálogo de ejercicios |
| `POST /ejercicios` | Entrenador | Crear un ejercicio: `{ nombre, grupoMuscular, instrucciones?, imagenUrl? }` |
| `PUT /ejercicios/:id` | Entrenador | Editar un ejercicio propio |
| `DELETE /ejercicios/:id` | Entrenador | Archivar un ejercicio propio |
| `GET /rutinas` | Entrenador | Rutinas creadas (filtro opcional `?clienteId=`) |
| `POST /rutinas` | Entrenador | Asignar una rutina semanal (días de lunes a domingo, con sus ejercicios) a un cliente |
| `GET /rutinas/:id` | Entrenador o cliente | Detalle de una rutina propia |
| `PUT /rutinas/:id` | Entrenador | Editar una rutina |
| `DELETE /rutinas/:id` | Entrenador | Archivar una rutina |
| `GET /rutinas/activa` | Cliente | Su rutina actual con los ejercicios de toda la semana |
| `GET /rutinas/hoy` | Cliente | Qué le toca hoy: entrenamiento o descanso (otra fecha con `?fecha=AAAA-MM-DD`) |
| `POST /imagenes/ejercicios` | Entrenador | Subir la foto de un ejercicio (`multipart/form-data`, campo `imagen`, máx. 3 MB) |
| `POST /sesiones` | Cliente | Registrar lo que entrenó: `{ rutinaDiaId, registros: [{ ejercicioId, numeroSerie, pesoKg?, repeticiones }] }` |
| `GET /sesiones` | Cliente | Su historial de entrenamientos con las series (filtros opcionales `?desde=&hasta=`) |
| `GET /sesiones/semana-actual` | Cliente | Calendario de la semana: cada día con su estado (completada, pendiente o descanso) |
| `POST /cuestionarios` | Cliente | Llenar o actualizar su cuestionario inicial |
| `GET /cuestionarios/mi-cuestionario` | Cliente | Ver su cuestionario |
| `GET /notificaciones` | Entrenador | Sus notificaciones y cuántas no ha leído (`?soloNoLeidas=true&limite=20`) |
| `PATCH /notificaciones/:id/leer` | Entrenador | Marcar una notificación como leída |
| `PATCH /notificaciones/leer-todas` | Entrenador | Marcar todas como leídas |
| `GET /suscripciones/actual` | Entrenador | Su plan (FREE o PRO), vencimiento y uso de los límites |
| `POST /suscripciones/activar-pro` | Entrenador | Activar la prueba gratuita de Pro (30 días, una sola vez, sin cobro) |
| `POST /solicitudes` | Cliente | Enviar una consulta o solicitud a su entrenador: `{ tipo, mensaje }` |
| `GET /solicitudes` | Ambos | Cliente: sus solicitudes con estado y respuesta. Entrenador: las de sus clientes (`?estado=pendiente&clienteId=`) |
| `PATCH /solicitudes/:id` | Entrenador | Atender o rechazar una solicitud pendiente: `{ estado: "atendida" | "rechazada", respuesta? }` |

El detalle de cada endpoint (body, respuestas y ejemplos) está en `/api/v1/docs`.

### Formato de las respuestas
- Registro y login: `{ token, usuario: { id, nombre, apellidos, correo, rol } }`.
- Errores: `{ mensaje }`. En los errores de validación (400) también se incluye `errores: [{ campo, mensaje }]`.
- Códigos: 400 datos inválidos, 401 sin token o credenciales incorrectas, 403 sin permiso o límite del plan, 404 no encontrado, 409 duplicado, 500 error interno.
- El plan gratuito permite hasta 5 clientes vinculados y 10 ejercicios personalizados.
- Rutinas semanales: cada día lleva `diaSemana` (`lunes` … `domingo`) y se repite cada semana entre `fechaInicio` y `fechaFin`. Los días que no aparecen son de descanso. Al pasar la `fechaFin`, la rutina queda `finalizada`.

## Control de versiones
- `main`: versión estable (lo que se entrega).
- `develop`: integración de avances.
- `feature/api`, `feature/pwa`, `feature/movil`: desarrollo de cada parte.

Los cambios se hacen con commits descriptivos y se integran mediante pull requests hacia `develop` y de ahí a `main`.

## Documentación
- `docs/PROJECT_CONTEXT.md`: información general del sistema, funcionalidades, arquitectura y tecnologías.
- `docs/incremento-01/`: alcance, criterios de aceptación y plan del primer incremento.
- `pruebas/api/CASOS_PRUEBA_API.md`: casos de prueba de la API.
- `/api/v1/docs` (Scalar): referencia de todos los endpoints.

## Equipo
Proyecto integrador de la Universidad Tecnológica del Sur de Sonora.

| Integrante | Responsabilidad |
|---|---|
| Omar Alejandro Campos Acosta | API REST, base de datos y monitoreo |
| Lucia Gabriela Leyva Alvarez | PWA del entrenador |
| Jose Luis Acuña Rivera | Aplicación móvil del cliente |
| Stephany Valenzuela Rodriguez | Pruebas y despliegue |
