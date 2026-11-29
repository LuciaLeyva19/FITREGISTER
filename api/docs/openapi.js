// Especificación OpenAPI 3.1 de la API. Scalar la lee desde GET /api/v1/openapi.json
// Al agregar o cambiar un endpoint, actualízalo también aquí.

const usuario = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    nombre: { type: "string", example: "Ana" },
    apellidos: { type: "string", example: "López Pérez" },
    correo: { type: "string", format: "email", example: "ana@correo.com" },
    rol: { type: "string", enum: ["entrenador", "cliente"] },
  },
};

const error = {
  type: "object",
  properties: {
    mensaje: { type: "string" },
    errores: {
      type: "array",
      description: "Solo en errores de validación (400)",
      items: {
        type: "object",
        properties: { campo: { type: "string" }, mensaje: { type: "string" } },
      },
    },
  },
  required: ["mensaje"],
};

// Atajo para documentar una respuesta de error
const respuestaError = (descripcion, ejemplo) => ({
  description: descripcion,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
      example: ejemplo,
    },
  },
});

// Atajo para una respuesta exitosa con esquema y ejemplo opcional
const respuestaOk = (descripcion, schema, example) => ({
  description: descripcion,
  content: { "application/json": { schema, ...(example && { example }) } },
});

const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const conToken = [{ bearerAuth: [] }];
const parametroId = (descripcion) => ({
  name: "id",
  in: "path",
  required: true,
  description: descripcion,
  schema: { type: "integer", minimum: 1 },
});

const error401 = respuestaError("Sin token o token inválido", { mensaje: "Token requerido" });
const error403Rol = respuestaError("Rol sin permiso", {
  mensaje: "No tienes permiso para esta acción",
});
const error400 = respuestaError("Datos inválidos", {
  mensaje: "Datos inválidos",
  errores: [{ campo: "nombre", mensaje: "El nombre es obligatorio" }],
});

const cliente = {
  type: "object",
  description: "El `id` es el del perfil de cliente (se usa como `clienteId` en rutinas).",
  properties: {
    id: { type: "integer", example: 3 },
    nombre: { type: "string", example: "Beto" },
    apellidos: { type: "string", example: "Ruiz Soto" },
    correo: { type: "string", format: "email", example: "beto@correo.com" },
    telefono: { type: ["string", "null"] },
    fotoUrl: { type: ["string", "null"] },
    vinculadoEn: { type: "string", format: "date-time" },
  },
};

const entrenadorVinculado = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    nombre: { type: "string", example: "Ana" },
    apellidos: { type: "string", example: "López Pérez" },
    correo: { type: "string", format: "email" },
    telefono: { type: ["string", "null"] },
    fotoUrl: { type: ["string", "null"] },
    vinculadoEn: { type: "string", format: "date-time" },
  },
};

const ejercicio = {
  type: "object",
  properties: {
    id: { type: "integer", example: 7 },
    nombre: { type: "string", example: "Sentadilla" },
    grupoMuscular: { type: "string", example: "Pierna" },
    instrucciones: { type: ["string", "null"], example: "Espalda recta, baja hasta 90°" },
    imagenUrl: { type: ["string", "null"], format: "uri" },
    tipo: {
      type: "string",
      enum: ["general", "personalizado"],
      description: "general = catálogo común; personalizado = creado por este entrenador",
    },
  },
};

const camposEjercicio = {
  nombre: { type: "string", minLength: 2, maxLength: 100 },
  grupoMuscular: { type: "string", minLength: 2, maxLength: 50 },
  instrucciones: { type: "string", maxLength: 2000 },
  imagenUrl: { type: "string", format: "uri" },
};

const ejercicioDeRutinaEntrada = {
  type: "object",
  required: ["ejercicioId", "series", "repeticiones"],
  properties: {
    ejercicioId: { type: "integer", description: "Ejercicio general o propio, no archivado" },
    series: { type: "integer", minimum: 1, maximum: 20 },
    repeticiones: { type: "integer", minimum: 1, maximum: 100 },
    pesoObjetivoKg: { type: "number", minimum: 0, maximum: 1000 },
    descansoSegundos: { type: "integer", minimum: 0, maximum: 600 },
    indicaciones: { type: "string", maxLength: 500 },
  },
};

const camposRutinaEntrada = {
  nombre: { type: "string", minLength: 2, maxLength: 100 },
  descripcion: { type: "string", maxLength: 1000 },
  fechaInicio: { type: "string", format: "date", example: "2026-12-01" },
  fechaFin: { type: "string", format: "date", description: "Opcional; no puede ser antes del inicio" },
  dias: {
    type: "array",
    minItems: 1,
    maxItems: 7,
    description: "El orden de la lista define el orden de los días y de sus ejercicios",
    items: {
      type: "object",
      required: ["nombre", "ejercicios"],
      properties: {
        nombre: { type: "string", example: "Día 1 - Pierna" },
        ejercicios: { type: "array", minItems: 1, maxItems: 30, items: ejercicioDeRutinaEntrada },
      },
    },
  },
};

const ejemploDias = [
  {
    nombre: "Día 1 - Pierna",
    ejercicios: [
      { ejercicioId: 7, series: 4, repeticiones: 10, pesoObjetivoKg: 60, descansoSegundos: 90 },
      { ejercicioId: 8, series: 3, repeticiones: 12 },
    ],
  },
  {
    nombre: "Día 2 - Pecho",
    ejercicios: [{ ejercicioId: 9, series: 4, repeticiones: 8, indicaciones: "Codos a 45°" }],
  },
];

const rutinaResumen = {
  type: "object",
  properties: {
    id: { type: "integer", example: 12 },
    nombre: { type: "string", example: "Fuerza - Diciembre" },
    descripcion: { type: ["string", "null"] },
    fechaInicio: { type: "string", format: "date" },
    fechaFin: { type: ["string", "null"], format: "date" },
    estado: { type: "string", enum: ["activa", "finalizada", "archivada"] },
    cliente: {
      type: "object",
      properties: {
        id: { type: "integer" },
        nombre: { type: "string" },
        apellidos: { type: "string" },
      },
    },
  },
};

const rutinaDetalle = {
  allOf: [
    ref("RutinaResumen"),
    {
      type: "object",
      properties: {
        dias: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer" },
              nombre: { type: "string" },
              orden: { type: "integer" },
              ejercicios: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    orden: { type: "integer" },
                    series: { type: "integer" },
                    repeticiones: { type: "integer" },
                    pesoObjetivoKg: { type: ["number", "null"] },
                    descansoSegundos: { type: ["integer", "null"] },
                    indicaciones: { type: ["string", "null"] },
                    ejercicio: {
                      type: "object",
                      properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        grupoMuscular: { type: "string" },
                        imagenUrl: { type: ["string", "null"] },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  ],
};

export const especificacion = {
  openapi: "3.1.0",
  info: {
    title: "FITREGISTER API",
    version: "0.1.0",
    description:
      "API REST compartida por la PWA de entrenadores y la app móvil de clientes.\n\n" +
      "**Cómo probar rutas protegidas:** registra o inicia sesión, copia el `token` de la respuesta " +
      "y pégalo en **Authentication → Bearer** (arriba a la derecha).",
  },
  servers: [{ url: "/api/v1", description: "Este servidor" }],
  tags: [
    { name: "Salud", description: "Estado del servidor" },
    { name: "Autenticación", description: "Registro, inicio de sesión y perfil" },
    {
      name: "Vinculación",
      description:
        "Código del entrenador y vinculación del cliente con ese código. " +
        "Un cliente tiene un solo entrenador activo; un entrenador FREE, máximo 5 clientes.",
    },
    {
      name: "Clientes",
      description: "Clientes vinculados al entrenador. También puede agregarlos por correo.",
    },
    {
      name: "Ejercicios",
      description:
        "Catálogo del entrenador: ejercicios generales + personalizados (FREE: máximo 10 activos).",
    },
    {
      name: "Rutinas",
      description:
        "Así el entrenador asigna ejercicios a un cliente: una rutina con días, y en cada día " +
        "ejercicios con series, repeticiones y peso objetivo. Un cliente tiene una sola rutina activa.",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Usuario: usuario,
      Error: error,
      Cliente: cliente,
      EntrenadorVinculado: entrenadorVinculado,
      Ejercicio: ejercicio,
      RutinaResumen: rutinaResumen,
      RutinaDetalle: rutinaDetalle,
      RespuestaAuth: {
        type: "object",
        properties: {
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          usuario: { $ref: "#/components/schemas/Usuario" },
        },
      },
    },
  },
  paths: {
    "/salud": {
      get: {
        tags: ["Salud"],
        summary: "Estado del servidor y de la base de datos",
        security: [], // pública
        responses: {
          200: {
            description: "Todo funciona",
            content: {
              "application/json": { example: { estado: "ok", baseDeDatos: "conectada" } },
            },
          },
          503: {
            description: "La base de datos no responde",
            content: {
              "application/json": { example: { estado: "error", baseDeDatos: "desconectada" } },
            },
          },
        },
      },
    },

    "/auth/registro": {
      post: {
        tags: ["Autenticación"],
        summary: "Crear una cuenta de entrenador o cliente",
        security: [], // pública
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nombre", "apellidos", "correo", "contrasena", "rol"],
                properties: {
                  nombre: { type: "string", minLength: 2, maxLength: 100 },
                  apellidos: { type: "string", minLength: 2, maxLength: 100 },
                  correo: { type: "string", format: "email" },
                  contrasena: { type: "string", minLength: 8, maxLength: 72 },
                  rol: { type: "string", enum: ["entrenador", "cliente"] },
                },
              },
              example: {
                nombre: "Ana",
                apellidos: "López Pérez",
                correo: "ana@correo.com",
                contrasena: "Segura123",
                rol: "entrenador",
              },
            },
          },
        },
        responses: {
          201: {
            description: "Cuenta creada",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/RespuestaAuth" } },
            },
          },
          400: respuestaError("Datos inválidos", {
            mensaje: "Datos inválidos",
            errores: [{ campo: "correo", mensaje: "Correo inválido" }],
          }),
          409: respuestaError("Correo duplicado", { mensaje: "El correo ya está registrado" }),
        },
      },
    },

    "/auth/login": {
      post: {
        tags: ["Autenticación"],
        summary: "Iniciar sesión",
        security: [], // pública
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["correo", "contrasena"],
                properties: {
                  correo: { type: "string", format: "email" },
                  contrasena: { type: "string" },
                },
              },
              example: { correo: "ana@correo.com", contrasena: "Segura123" },
            },
          },
        },
        responses: {
          200: {
            description: "Sesión iniciada",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/RespuestaAuth" } },
            },
          },
          400: respuestaError("Datos inválidos", { mensaje: "Datos inválidos" }),
          401: respuestaError("Credenciales incorrectas", {
            mensaje: "Correo o contraseña incorrectos",
          }),
          403: respuestaError("Cuenta desactivada", { mensaje: "Cuenta desactivada" }),
        },
      },
    },

    "/auth/perfil": {
      get: {
        tags: ["Autenticación"],
        summary: "Perfil del usuario autenticado",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Perfil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { usuario: { $ref: "#/components/schemas/Usuario" } },
                },
              },
            },
          },
          401: respuestaError("Sin token o token inválido", { mensaje: "Token requerido" }),
          404: respuestaError("El usuario ya no existe", { mensaje: "Usuario no encontrado" }),
        },
      },
    },

    // ─────────────── Vinculación ───────────────

    "/vinculos/codigo": {
      get: {
        tags: ["Vinculación"],
        summary: "Ver mi código de vinculación (entrenador)",
        description: "Si el entrenador todavía no tiene código, se genera en ese momento.",
        security: conToken,
        responses: {
          200: respuestaOk("Código", { type: "object", properties: { codigo: { type: "string" } } }, { codigo: "PJDZUTCE" }),
          401: error401,
          403: error403Rol,
        },
      },
      post: {
        tags: ["Vinculación"],
        summary: "Generar un código nuevo (entrenador)",
        description: "El código anterior deja de servir. Los clientes ya vinculados no se ven afectados.",
        security: conToken,
        responses: {
          200: respuestaOk("Código nuevo", { type: "object", properties: { codigo: { type: "string" } } }, { codigo: "K7M2XQ9A" }),
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/vinculos": {
      post: {
        tags: ["Vinculación"],
        summary: "Vincularme con un entrenador usando su código (cliente)",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["codigo"],
                properties: {
                  codigo: { type: "string", minLength: 8, maxLength: 8, description: "No distingue mayúsculas" },
                },
              },
              example: { codigo: "PJDZUTCE" },
            },
          },
        },
        responses: {
          201: respuestaOk("Vinculado", { type: "object", properties: { entrenador: ref("EntrenadorVinculado") } }),
          400: error400,
          401: error401,
          403: respuestaError("No es cliente, o el entrenador llegó al límite de su plan", {
            mensaje: "El entrenador alcanzó el límite de 5 clientes del plan gratuito",
          }),
          404: respuestaError("Código incorrecto", { mensaje: "Código de vinculación no válido" }),
          409: respuestaError("Ya tiene entrenador", { mensaje: "Ya tienes un entrenador vinculado" }),
        },
      },
    },

    "/vinculos/mi-entrenador": {
      get: {
        tags: ["Vinculación"],
        summary: "Ver mi entrenador (cliente)",
        security: conToken,
        responses: {
          200: respuestaOk(
            "Entrenador actual, o null si no tiene",
            { type: "object", properties: { entrenador: { oneOf: [ref("EntrenadorVinculado"), { type: "null" }] } } }
          ),
          401: error401,
          403: error403Rol,
        },
      },
    },

    // ─────────────── Clientes ───────────────

    "/clientes": {
      get: {
        tags: ["Clientes"],
        summary: "Mis clientes vinculados (entrenador)",
        security: conToken,
        responses: {
          200: respuestaOk("Lista", { type: "object", properties: { clientes: { type: "array", items: ref("Cliente") } } }),
          401: error401,
          403: error403Rol,
        },
      },
      post: {
        tags: ["Clientes"],
        summary: "Agregar un cliente por su correo (entrenador)",
        description: "El cliente ya debe tener cuenta con rol `cliente` y no tener otro entrenador activo.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["correo"], properties: { correo: { type: "string", format: "email" } } },
              example: { correo: "beto@correo.com" },
            },
          },
        },
        responses: {
          201: respuestaOk("Vinculado", { type: "object", properties: { cliente: ref("Cliente") } }),
          400: error400,
          401: error401,
          403: respuestaError("No es entrenador, o llegó al límite de su plan", {
            mensaje: "El entrenador alcanzó el límite de 5 clientes del plan gratuito",
          }),
          404: respuestaError("No hay cliente con ese correo", {
            mensaje: "No existe un cliente registrado con ese correo",
          }),
          409: respuestaError("Ya está vinculado", { mensaje: "El cliente ya tiene otro entrenador vinculado" }),
        },
      },
    },

    "/clientes/{id}": {
      get: {
        tags: ["Clientes"],
        summary: "Detalle de un cliente vinculado, con su cuestionario (entrenador)",
        security: conToken,
        parameters: [parametroId("Id del cliente")],
        responses: {
          200: respuestaOk("Cliente", {
            type: "object",
            properties: {
              cliente: {
                allOf: [
                  ref("Cliente"),
                  {
                    type: "object",
                    properties: {
                      fechaNacimiento: { type: ["string", "null"], format: "date" },
                      sexo: { type: ["string", "null"] },
                      estaturaCm: { type: ["integer", "null"] },
                      pesoKg: { type: ["number", "null"] },
                      cuestionario: { type: ["object", "null"], description: "null si aún no lo responde" },
                    },
                  },
                ],
              },
            },
          }),
          400: error400,
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no está vinculado contigo", { mensaje: "Cliente no encontrado" }),
        },
      },
      delete: {
        tags: ["Clientes"],
        summary: "Desvincular un cliente (entrenador)",
        description:
          "No borra nada: el vínculo queda como `desvinculado` y su rutina activa pasa a `finalizada`. " +
          "El historial se conserva.",
        security: conToken,
        parameters: [parametroId("Id del cliente")],
        responses: {
          200: respuestaOk("Listo", { type: "object" }, { mensaje: "Cliente desvinculado" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no está vinculado contigo", { mensaje: "Cliente no encontrado" }),
        },
      },
    },

    // ─────────────── Ejercicios ───────────────

    "/ejercicios": {
      get: {
        tags: ["Ejercicios"],
        summary: "Catálogo: generales + mis personalizados (entrenador)",
        security: conToken,
        responses: {
          200: respuestaOk("Lista", { type: "object", properties: { ejercicios: { type: "array", items: ref("Ejercicio") } } }),
          401: error401,
          403: error403Rol,
        },
      },
      post: {
        tags: ["Ejercicios"],
        summary: "Crear un ejercicio personalizado (entrenador)",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["nombre", "grupoMuscular"], properties: camposEjercicio },
              example: { nombre: "Sentadilla", grupoMuscular: "Pierna", instrucciones: "Espalda recta, baja hasta 90°" },
            },
          },
        },
        responses: {
          201: respuestaOk("Creado", { type: "object", properties: { ejercicio: ref("Ejercicio") } }),
          400: error400,
          401: error401,
          403: respuestaError("No es entrenador, o llegó al límite de su plan", {
            mensaje: "El plan gratuito permite máximo 10 ejercicios personalizados",
          }),
        },
      },
    },

    "/ejercicios/{id}": {
      put: {
        tags: ["Ejercicios"],
        summary: "Editar un ejercicio personalizado (entrenador)",
        description: "Manda solo los campos que cambian. Los ejercicios generales no se pueden editar.",
        security: conToken,
        parameters: [parametroId("Id del ejercicio")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", minProperties: 1, properties: camposEjercicio },
              example: { nombre: "Sentadilla búlgara" },
            },
          },
        },
        responses: {
          200: respuestaOk("Editado", { type: "object", properties: { ejercicio: ref("Ejercicio") } }),
          400: error400,
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no es tuyo", { mensaje: "Ejercicio no encontrado" }),
        },
      },
      delete: {
        tags: ["Ejercicios"],
        summary: "Archivar un ejercicio personalizado (entrenador)",
        description:
          "No se borra: deja de aparecer en el catálogo, pero las rutinas e historiales que ya lo usan lo conservan. " +
          "Los archivados no cuentan para el límite del plan.",
        security: conToken,
        parameters: [parametroId("Id del ejercicio")],
        responses: {
          200: respuestaOk("Listo", { type: "object" }, { mensaje: "Ejercicio archivado" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no es tuyo", { mensaje: "Ejercicio no encontrado" }),
        },
      },
    },

    // ─────────────── Rutinas ───────────────

    "/rutinas": {
      get: {
        tags: ["Rutinas"],
        summary: "Mis rutinas creadas (entrenador)",
        description: "No incluye las archivadas.",
        security: conToken,
        parameters: [
          { name: "clienteId", in: "query", required: false, description: "Filtrar por cliente", schema: { type: "integer", minimum: 1 } },
        ],
        responses: {
          200: respuestaOk("Lista", { type: "object", properties: { rutinas: { type: "array", items: ref("RutinaResumen") } } }),
          400: error400,
          401: error401,
          403: error403Rol,
        },
      },
      post: {
        tags: ["Rutinas"],
        summary: "Asignar una rutina (con sus ejercicios) a un cliente (entrenador)",
        description:
          "El cliente debe estar vinculado. Si ya tenía una rutina activa, esa pasa a `finalizada` " +
          "(su historial se conserva) y la nueva queda `activa`.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["clienteId", "nombre", "fechaInicio", "dias"],
                properties: { clienteId: { type: "integer", minimum: 1 }, ...camposRutinaEntrada },
              },
              example: {
                clienteId: 3,
                nombre: "Fuerza - Diciembre",
                fechaInicio: "2026-12-01",
                fechaFin: "2026-12-31",
                dias: ejemploDias,
              },
            },
          },
        },
        responses: {
          201: respuestaOk("Rutina asignada", { type: "object", properties: { rutina: ref("RutinaDetalle") } }),
          400: respuestaError("Datos inválidos o ejercicios no disponibles", { mensaje: "Ejercicios no disponibles: 9" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("El cliente no está vinculado contigo", { mensaje: "Cliente no encontrado" }),
        },
      },
    },

    "/rutinas/activa": {
      get: {
        tags: ["Rutinas"],
        summary: "Mi rutina actual con sus ejercicios (cliente)",
        security: conToken,
        responses: {
          200: respuestaOk(
            "Rutina vigente, o null si todavía no tiene",
            { type: "object", properties: { rutina: { oneOf: [ref("RutinaDetalle"), { type: "null" }] } } }
          ),
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/rutinas/{id}": {
      get: {
        tags: ["Rutinas"],
        summary: "Detalle de una rutina (entrenador que la creó o cliente al que pertenece)",
        security: conToken,
        parameters: [parametroId("Id de la rutina")],
        responses: {
          200: respuestaOk("Rutina", { type: "object", properties: { rutina: ref("RutinaDetalle") } }),
          400: error400,
          401: error401,
          404: respuestaError("No existe, no es tuya o está archivada", { mensaje: "Rutina no encontrada" }),
        },
      },
      put: {
        tags: ["Rutinas"],
        summary: "Editar una rutina (entrenador)",
        description:
          "Reemplaza los datos y **todos** los días y ejercicios. El cliente no se puede cambiar. " +
          "Las sesiones ya registradas se conservan.",
        security: conToken,
        parameters: [parametroId("Id de la rutina")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["nombre", "fechaInicio", "dias"], properties: camposRutinaEntrada },
              example: { nombre: "Fuerza - Diciembre v2", fechaInicio: "2026-12-01", dias: ejemploDias },
            },
          },
        },
        responses: {
          200: respuestaOk("Rutina editada", { type: "object", properties: { rutina: ref("RutinaDetalle") } }),
          400: error400,
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe, no es tuya o el cliente ya no está vinculado", { mensaje: "Rutina no encontrada" }),
        },
      },
      delete: {
        tags: ["Rutinas"],
        summary: "Eliminar (archivar) una rutina (entrenador)",
        description: "No se borra de la base: queda `archivada` para conservar el historial.",
        security: conToken,
        parameters: [parametroId("Id de la rutina")],
        responses: {
          200: respuestaOk("Listo", { type: "object" }, { mensaje: "Rutina archivada" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no es tuya", { mensaje: "Rutina no encontrada" }),
        },
      },
    },
  },
};
