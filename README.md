
# FITREGISTER
FITREGISTER es un sistema de gestión y seguimiento de entrenamientos que busca facilitar el trabajo de los entrenadores al momento de crear, modificar y asignar rutinas, además de permitir que sus clientes registren y consulten su progreso.
El sistema estará formado por una aplicación web progresiva (PWA) para entrenadores y una aplicación móvil para clientes. Ambas se comunicarán mediante una API REST y compartirán una base de datos PostgreSQL.
## Tecnologías del proyecto
| Componente | Tecnología |
|---|---|
| PWA web | HTML, CSS y JavaScript |
| Aplicación móvil | Ionic, Angular y Capacitor |
| API REST | Node.js y Express 5 |
| Base de datos | PostgreSQL (Neon) |
| Acceso a datos | Prisma ORM 7 |
| Autenticación | JWT y bcrypt |
| Validación | Zod |
| Documentación de la API | Scalar (OpenAPI 3.1) |
| Control de versiones | Git y GitHub |
## Estructura del proyecto

```text
FITREGISTER/
├── api/             # API REST
├── docs/            # Documentación
├── movil/           # Aplicación Ionic
├── pruebas/         # Pruebas del sistema
├── web/             # Módulos de la PWA
├── index.html       # Página principal
├── manifest.webmanifest
├── sw.js
├── README.md
└── .gitignore
```
## Estado actual
FITREGISTER se encuentra en desarrollo.
Actualmente se cuenta con un prototipo de la PWA del entrenador que utiliza datos simulados y almacenamiento local.
La API REST ya está conectada con PostgreSQL y cuenta con registro, inicio de sesión, vinculación de clientes, catálogo de ejercicios y rutinas.
La aplicación móvil y la conexión de la PWA con la API están pendientes.
## Requisitos para ejecutar la PWA
- Git para clonar el repositorio.
- Visual Studio Code u otro editor.
- Un navegador actualizado, como Google Chrome.
- Un servidor local para ejecutar la aplicación.
## Cómo ejecutar la PWA
### 1. Clonar el repositorio

```bash
git clone https://github.com/LuciaLeyva19/FITREGISTER.git
cd FITREGISTER
```

### 2. Abrir el proyecto
Abrir la carpeta FITREGISTER en Visual Studio Code.
### 3. Iniciar el servidor local
Puedes utilizar la extensión Live Server de Visual Studio Code.
1. Instalar la extensión Live Server.
2. Abrir el archivo `index.html` ubicado en la raíz.
3. Hacer clic en **Go Live**.
4. Abrir la dirección local que proporciona Live Server.
También puedes ejecutar la PWA con Node.js:
```bash
npx serve .
```
### 4. Probar la PWA
Una vez abierta la aplicación, se pueden revisar los módulos:
- Inicio
- Clientes
- Rutinas
- Ejercicios
- Seguimiento
- Notificaciones
Actualmente estos módulos trabajan con información simulada.
## Funcionamiento sin internet
La PWA utiliza un service worker para almacenar recursos de la interfaz en caché.
También utiliza almacenamiento local e IndexedDB para guardar información de demostración y representar cambios pendientes de sincronización.
La sincronización actual es simulada. La conexión real con PostgreSQL se implementará posteriormente mediante la API.
Para comprobar la carga sin conexión, primero se debe abrir la aplicación con internet y permitir que los recursos se almacenen en caché.
Después se puede utilizar el modo sin conexión del navegador para comprobar qué recursos siguen disponibles.
## API REST
**Estado: en desarrollo.** Ya funcionan la autenticación, la vinculación entrenador-cliente, el catálogo de ejercicios y las rutinas.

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
| `FIREBASE_SERVICE_ACCOUNT` | Opcional. Cuenta de servicio de Firebase en base64 para mandar notificaciones push. Sin ella la API funciona igual, sin push |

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

### Endpoints
Todas las rutas empiezan con `/api/v1`. Las rutas protegidas necesitan el encabezado `Authorization: Bearer <token>`.

| Método y ruta | Quién | Para qué |
|---|---|---|
| `GET /salud` | Público | Estado del servidor y de la base de datos |
| `POST /auth/registro` | Público | Crear cuenta: `{ nombre, apellidos, correo, contrasena, rol }` |
| `POST /auth/login` | Público | Iniciar sesión: `{ correo, contrasena }` |
| `GET /auth/perfil` | Con token | Datos del usuario autenticado (el cliente también recibe su entrenador y su objetivo/experiencia) |
| `PATCH /auth/perfil` | Con token | Editar nombre, apellidos o correo (el correo pide `contrasenaActual`) |
| `PATCH /auth/contrasena` | Con token | Cambiar contraseña: `{ contrasenaActual, contrasenaNueva }` |
| `DELETE /auth/cuenta` | Con token | Eliminar la cuenta con `{ contrasena }`: se desactiva, se cierran vínculos y rutinas activas, y el historial se conserva |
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
| `POST /dispositivos` | Con token | Registrar el celular para notificaciones push: `{ token, plataforma: "android" }` |
| `DELETE /dispositivos` | Con token | Quitar el celular al cerrar sesión: `{ token }` |

El detalle de cada endpoint (body, respuestas y ejemplos) está en `/api/v1/docs`.

### Formato de las respuestas
- Registro y login: `{ token, usuario: { id, nombre, apellidos, correo, rol } }`.
- Errores: `{ mensaje }`. En los errores de validación (400) también se incluye `errores: [{ campo, mensaje }]`.
- Códigos: 400 datos inválidos, 401 sin token o credenciales incorrectas, 403 sin permiso o límite del plan, 404 no encontrado, 409 duplicado, 500 error interno.
- El plan gratuito permite hasta 5 clientes vinculados y 10 ejercicios personalizados.
- Rutinas semanales: cada día lleva `diaSemana` (`lunes` … `domingo`) y se repite cada semana entre `fechaInicio` y `fechaFin`. Los días que no aparecen son de descanso. Al pasar la `fechaFin`, la rutina queda `finalizada`.
## Aplicación móvil
**Estado: pendiente de implementación.**
Se desarrollará con Ionic, Angular y Capacitor para Android.
Permitirá a los clientes consultar rutinas, registrar pesos y repeticiones, marcar entrenamientos cumplidos y revisar su historial.
Las instrucciones para ejecutarla se agregarán cuando exista el proyecto Ionic.
## Control de versiones
El proyecto utiliza Git y GitHub.
Las ramas previstas son:
- `main`: versión estable.
- `develop`: integración de avances.
- `feature/*`: desarrollo de funcionalidades.
Los cambios se registrarán mediante commits descriptivos y se integrarán mediante Pull Requests.
## Documentación
La documentación de FITREGISTER se encuentra en la carpeta `docs/`.
- `docs/PROJECT_CONTEXT.md`: contiene la información general del sistema, sus funcionalidades, arquitectura y tecnologías.
- `docs/incremento-01/CURRENT_TASK.md`: describe las funcionalidades y criterios de aceptación del primer incremento.
- `docs/incremento-01/IMPLEMENTATION_PLAN.md`: explica las actividades, responsables y pruebas para desarrollar el primer incremento.
Cada nuevo incremento tendrá su propia carpeta para conservar la documentación y los avances de cada etapa.

## Equipo
Proyecto integrador de la Universidad Tecnológica del Sur de Sonora.

El desarrollo se encuentra dividido entre PWA web, aplicación móvil, API y base de datos, y pruebas.
