# Casos de prueba de la API

**Incremento 1.** Cubre los criterios CA-04 a CA-08 de `docs/incremento-01/CURRENT_TASK.md`, además de los endpoints de vinculación, ejercicios y rutinas.

## 1. Antes de empezar

1. Sigue la sección **"API REST"** del `README.md` para levantar la API en tu computadora. Usa la cadena de la base del equipo que te pasa el responsable de la API. La base es compartida: usa solo los correos de prueba de abajo, y cuando termines avisa para que se borren esos datos.
2. Abre la documentación interactiva: https://fitregister-emau.onrender.com/api/v1/docs (API desplegada; no necesitas levantar nada. Si la pruebas en tu computadora, es http://localhost:4000/api/v1/docs). La primera petición puede tardar hasta un minuto mientras Render enciende el servidor.
   - Cada endpoint tiene un botón **Test Request** para mandar la petición.
   - Para las rutas que piden token: copia el `token` de la respuesta de registro o login y pégalo en **Authentication → Bearer** (arriba a la derecha).
   - Si prefieres Postman: misma dirección, *Body → raw → JSON* y *Authorization → Bearer Token*.
3. Crea estas 4 cuentas al inicio y anota el token de cada una. Se usan en casi todos los casos.

| Alias | Rol | Correo (ejemplo) | Contraseña |
|---|---|---|---|
| **E1** | entrenador | `e1@prueba.com` | `Segura123` |
| **E2** | entrenador | `e2@prueba.com` | `Segura123` |
| **C1** | cliente | `c1@prueba.com` | `Segura123` |
| **C2** | cliente | `c2@prueba.com` | `Segura123` |

Todas las rutas empiezan con `https://fitregister-emau.onrender.com/api/v1` (o `http://localhost:4000/api/v1` en local).

## 2. Cómo registrar los resultados

- En la columna **Resultado** pon ✅ si el **código HTTP** y el **mensaje** coinciden con lo esperado, o ❌ si no.
- Toma **una captura por caso** donde se vean la petición, el código HTTP y la respuesta. Guárdala como `pruebas/api/evidencias/<ID>.png` (por ejemplo `R-03.png`).
- Si un caso falla, anota en **Observaciones** qué mandaste y qué respondió, y avisa al responsable de la API. Cuando se corrija, se vuelve a probar.

## 3. Casos

### Servidor y base de datos (CA-04)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| P-01 | La API se conecta a la base | `GET /salud` | **200** `{ "estado": "ok", "baseDeDatos": "conectada" }` | | |
| P-02 | Las migraciones crearon las tablas | En la carpeta `api/`, correr `npx prisma studio` (se abre en el navegador) | Aparecen `usuarios`, `entrenadores`, `clientes`, `vinculos`, `ejercicios`, `rutinas` y las demás (16 + `_prisma_migrations`) | | |
| P-03 | La documentación carga | Abrir `/docs` | Se ve la página de Scalar con todas las secciones | | |

### Registro (CA-05 y CA-06)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| R-01 | Crear cuenta de entrenador | `POST /auth/registro` con `{ "nombre": "Ana", "apellidos": "López", "correo": "e1@prueba.com", "contrasena": "Segura123", "rol": "entrenador" }` | **201** con `token` y `usuario` (rol `entrenador`) | | |
| R-02 | Crear cuenta de cliente | Igual que R-01 con `c1@prueba.com` y rol `cliente` | **201** con rol `cliente` | | |
| R-03 | Correo duplicado | Repetir R-01 | **409** "El correo ya está registrado" | | |
| R-04 | Datos inválidos | `{ "correo": "hola", "contrasena": "123" }` | **400** "Datos inválidos" y una lista `errores` con `nombre`, `apellidos`, `correo`, `contrasena` y `rol` | | |
| R-05 | Rol que no existe | Como R-01 pero con `"rol": "admin"` y otro correo | **400**, error en el campo `rol` | | |
| R-06 | La contraseña no viaja en la respuesta | Revisar la respuesta de R-01 | **No** aparece `contrasena` ni `contrasenaHash` | | |
| R-07 | La contraseña se guarda cifrada | En `npx prisma studio` → `Usuario`, campo `contrasenaHash` | Empieza con `$2b$10$...`; **no** se ve `Segura123` | | |
| R-08 | El correo no distingue mayúsculas | Registrar `"correo": "  MAYUS@Prueba.com "` y luego hacer login con `mayus@prueba.com` | Registro **201** y login **200** | | |

### Inicio de sesión (CA-07)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| L-01 | Login correcto | `POST /auth/login` con `{ "correo": "e1@prueba.com", "contrasena": "Segura123" }` | **200** con `token` y `usuario` | | |
| L-02 | Contraseña incorrecta | Mismo correo, `"contrasena": "otra12345"` | **401** "Correo o contraseña incorrectos" | | |
| L-03 | Correo que no existe | `"correo": "nadie@prueba.com"` | **401** con el **mismo** mensaje que L-02 | | |
| L-04 | Body vacío | `{}` | **400** con errores en `correo` y `contrasena` | | |
| L-05 | JSON mal escrito | En Postman, mandar el body `{mal` | **400** "JSON inválido" | | |

### Permisos (CA-08)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| A-01 | Ruta protegida sin token | `GET /auth/perfil` sin Authentication | **401** "Token requerido" | | |
| A-02 | Token inventado | `GET /auth/perfil` con el Bearer `abc123` | **401** "Token inválido o expirado" | | |
| A-03 | Perfil con token | `GET /auth/perfil` con el token de E1 | **200** con los datos de E1 y sin contraseña | | |
| A-04 | Cliente en una ruta de entrenador | `GET /clientes` con el token de C1 | **403** "No tienes permiso para esta acción" | | |
| A-05 | Entrenador en su ruta | `GET /clientes` con el token de E1 | **200** con `{ "clientes": [...] }` | | |

### Vinculación entrenador–cliente

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| V-01 | El entrenador obtiene su código | `GET /vinculos/codigo` con el token de E1 | **200** `{ "codigo": "XXXXXXXX" }` (8 caracteres). Anótalo | | |
| V-02 | El cliente se vincula con el código | `POST /vinculos` con el token de C1 y `{ "codigo": "<código de V-01>" }` | **201** con los datos de E1 | | |
| V-03 | Vincularse dos veces | Repetir V-02 | **409** "Ya tienes un entrenador vinculado" | | |
| V-04 | Código que no existe | `POST /vinculos` con el token de C2 y `{ "codigo": "AAAAAAAA" }` | **404** "Código de vinculación no válido" | | |
| V-05 | El cliente ve a su entrenador | `GET /vinculos/mi-entrenador` con el token de C1 | **200** con los datos de E1 | | |
| V-06 | El entrenador agrega por correo | `POST /clientes` con el token de E1 y `{ "correo": "c2@prueba.com" }` | **201** con los datos de C2 | | |
| V-07 | Agregar a alguien que no es cliente | `POST /clientes` con el token de E1 y `{ "correo": "e2@prueba.com" }` | **404** "No existe un cliente registrado con ese correo" | | |
| V-08 | Ver clientes de otro entrenador | `GET /clientes/<id de C1>` con el token de **E2** (el id sale de A-05 con E1) | **404** "Cliente no encontrado" | | |

### Ejercicios

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| E-01 | Crear ejercicio | `POST /ejercicios` con el token de E1 y `{ "nombre": "Sentadilla", "grupoMuscular": "Pierna" }` | **201**, `tipo: "personalizado"`. Anota el `id` | | |
| E-02 | Ejercicio inválido | `{ "nombre": "x" }` | **400** con errores en `nombre` y `grupoMuscular` | | |
| E-03 | Ver el catálogo | `GET /ejercicios` con el token de E1 | **200**, aparece Sentadilla | | |
| E-04 | Editar el ejercicio propio | `PUT /ejercicios/<id de E-01>` con `{ "nombre": "Sentadilla libre" }` | **200** con el nombre nuevo | | |
| E-05 | Editar el ejercicio de otro | Igual que E-04, pero con el token de **E2** | **404** "Ejercicio no encontrado" | | |
| E-06 | Un cliente no ve el catálogo | `GET /ejercicios` con el token de C1 | **403** | | |

Crea un segundo ejercicio con E1 (por ejemplo "Press banca", grupo "Pecho") para usarlo en las rutinas.

### Rutinas (el entrenador asigna ejercicios al cliente)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| RU-01 | Asignar una rutina | `POST /rutinas` con el token de E1 y el body del ejemplo de `/docs`, cambiando `clienteId` por el id de C1 y los `ejercicioId` por los tuyos | **201** con la rutina, sus días y sus ejercicios en orden | | |
| RU-02 | El cliente ve su rutina | `GET /rutinas/activa` con el token de C1 | **200** con la misma rutina, días y ejercicios | | |
| RU-03 | Cliente sin rutina | `GET /rutinas/activa` con el token de C2 | **200** `{ "rutina": null }` | | |
| RU-04 | Ejercicio que no existe | Como RU-01 pero con `"ejercicioId": 99999` | **400** "Ejercicios no disponibles: 99999" | | |
| RU-05 | Un cliente intenta crear rutina | `POST /rutinas` con el token de C1 | **403** | | |
| RU-06 | Otro entrenador ve la rutina | `GET /rutinas/<id de RU-01>` con el token de E2 | **404** "Rutina no encontrada" | | |
| RU-07 | Nueva rutina reemplaza a la anterior | Repetir RU-01 con otro nombre; luego `GET /rutinas?clienteId=<id de C1>` con E1 | La nueva queda `activa` y la anterior `finalizada` | | |
| RU-09 | Días de la semana | Crear la rutina con `dias` en desorden (`viernes`, `lunes`, `miercoles`) | **201**; los días regresan en orden lunes, miércoles, viernes | | |
| RU-10 | Día repetido | Mandar dos días con `"diaSemana": "lunes"` | **400** "Cada día de la semana solo puede aparecer una vez" | | |
| RU-11 | Qué toca un día de entrenamiento | `GET /rutinas/hoy?fecha=<un lunes dentro de las fechas>` con C1 | **200** `estado: "entrenamiento"` con el `dia` y sus ejercicios | | |
| RU-12 | Día de descanso | `GET /rutinas/hoy?fecha=<un martes>` con C1 (si la rutina no tiene martes) | **200** `estado: "descanso"`, `dia: null` | | |
| RU-13 | Fecha fuera de la rutina | `GET /rutinas/hoy?fecha=<un día antes de fechaInicio>` | **200** `estado: "antes_de_inicio"` | | |
| RU-14 | Fecha de fin pasada | Crear una rutina con `"fechaFin"` de ayer | **400** "La fecha de fin ya pasó" | | |
| RU-08 | Desvincular | `DELETE /clientes/<id de C1>` con E1; luego `GET /rutinas/activa` con C1 | **200** "Cliente desvinculado"; después `{ "rutina": null }` | | |

### Límites del plan gratuito (opcionales, requieren más cuentas)

| ID | Qué probar | Cómo | Esperado | Resultado | Observaciones |
|---|---|---|---|---|---|
| F-01 | Máximo 5 clientes | Vincular 5 clientes a un entrenador e intentar un 6.º | **403** "...límite de 5 clientes del plan gratuito" | | |
| F-02 | Máximo 10 ejercicios | Crear 10 ejercicios con un entrenador e intentar el 11.º | **403** "...máximo 10 ejercicios personalizados" | | |

## 4. Resumen por criterio

| Criterio | Casos |
|---|---|
| CA-04 | P-01, P-02 |
| CA-05 | R-01, R-02 |
| CA-06 | R-03, R-04, R-05, R-06, R-07 |
| CA-07 | L-01, L-02, L-03 |
| CA-08 | A-01, A-02, A-04, V-08, E-05, RU-05, RU-06 |
