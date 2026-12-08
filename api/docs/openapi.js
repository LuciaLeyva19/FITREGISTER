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

// GET /auth/perfil de un cliente: lo de Usuario + su entrenador y lo principal del cuestionario
const perfilCliente = {
  allOf: [
    { $ref: "#/components/schemas/Usuario" },
    {
      type: "object",
      properties: {
        entrenador: { type: ["string", "null"], description: "Nombre y apellidos; null si no tiene entrenador", example: "Carlos Ruiz" },
        cuestionario: {
          oneOf: [
            {
              type: "object",
              properties: {
                objetivo: { type: "string", example: "Ganar masa muscular" },
                experiencia: { type: "string", example: "principiante" },
              },
            },
            { type: "null" },
          ],
        },
      },
    },
  ],
};

const sesionHistorial = {
  type: "object",
  description:
    "Los días de la rutina son sugeridos: si el cliente hace la sesión del lunes el jueves, `dia.diaSemana` = `lunes` " +
    "(qué sesión completó) y `fecha` / `diaRealizado` = el jueves (cuándo la hizo).",
  properties: {
    id: { type: "integer" },
    fecha: { type: "string", format: "date", description: "Fecha real del entrenamiento" },
    diaRealizado: { type: "string", enum: ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"], description: "Día de la semana de `fecha`" },
    estado: { type: "string", enum: ["pendiente", "completada", "incompleta"], description: "Estado de cumplimiento" },
    rutinaDiaId: { type: ["integer", "null"], description: "Igual que `dia.id`" },
    rutina: {
      type: "object",
      properties: {
        id: { type: "integer" },
        nombre: { type: "string" },
        estado: { type: "string", enum: ["activa", "finalizada", "archivada"] },
      },
    },
    dia: {
      description:
        "La sesión (día) que se completó. Es una copia guardada al registrarla: no cambia aunque la rutina se edite o archive. " +
        "`id` queda en null si el entrenador quitó ese día de la rutina. `dia` completo es null solo en sesiones muy viejas sin ese dato.",
      oneOf: [
        {
          type: "object",
          properties: {
            id: { type: ["integer", "null"] },
            diaSemana: { type: "string", enum: ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"] },
            nombre: { type: "string" },
          },
        },
        { type: "null" },
      ],
    },
    semana: { type: "integer", description: "Semana de la rutina en que cae `fecha` (1 = la primera, de lunes a domingo)" },
    cuentaParaCumplimiento: {
      type: "boolean",
      description:
        "true la primera vez que se completa esa sesión (día) en esa semana de la rutina; false si es repetida. " +
        "Para el cumplimiento semanal, cuenta solo las que tienen true.",
    },
    registros: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer" },
          rutinaEjercicioId: { type: ["integer", "null"] },
          numeroSerie: { type: "integer" },
          pesoKg: { type: ["number", "null"] },
          repeticiones: { type: "integer" },
          ejercicio: {
            type: "object",
            properties: { id: { type: "integer" }, nombre: { type: "string" }, grupoMuscular: { type: "string" } },
          },
        },
      },
    },
  },
};

const ejemploSesionHistorial = {
  id: 31,
  fecha: "2026-12-10",
  diaRealizado: "jueves",
  estado: "completada",
  rutinaDiaId: 4,
  rutina: { id: 12, nombre: "Fuerza - Diciembre", estado: "activa" },
  dia: { id: 4, diaSemana: "lunes", nombre: "Pierna" },
  semana: 2,
  cuentaParaCumplimiento: true,
  registros: [
    { id: 101, rutinaEjercicioId: 25, numeroSerie: 1, pesoKg: 50.5, repeticiones: 10, ejercicio: { id: 17, nombre: "Sentadilla", grupoMuscular: "Pierna" } },
    { id: 102, rutinaEjercicioId: 25, numeroSerie: 2, pesoKg: 55, repeticiones: 8, ejercicio: { id: 17, nombre: "Sentadilla", grupoMuscular: "Pierna" } },
  ],
};

const tiposNotificacion = [
  "nuevo_cliente",
  "cuestionario_completado",
  "sesion_completada",
  "solicitud_cambio_ejercicio",
  "solicitud_nueva_rutina",
  "consulta",
  "plan_por_vencer",
  "plan_vencido",
];

const notificacion = {
  type: "object",
  properties: {
    id: { type: "integer", example: 15 },
    tipo: { type: "string", enum: tiposNotificacion },
    titulo: { type: "string", example: "Entrenamiento registrado", description: "Sale del tipo" },
    mensaje: { type: "string", example: "Luis Pérez registró su entrenamiento \"Pierna\" (8 series)" },
    fecha: { type: "string", format: "date-time" },
    leida: { type: "boolean" },
    estadoAtencion: { type: "string", enum: ["pendiente", "atendida", "rechazada"], description: "Solo tiene sentido en solicitudes y consultas" },
    clienteId: { type: ["integer", "null"] },
    cliente: {
      oneOf: [
        { type: "object", properties: { id: { type: "integer" }, nombre: { type: "string" }, apellidos: { type: "string" } } },
        { type: "null" },
      ],
    },
  },
};

const ejemploNotificacion = {
  id: 15,
  tipo: "sesion_completada",
  titulo: "Entrenamiento registrado",
  mensaje: "Luis Pérez registró su entrenamiento \"Pierna\" (8 series)",
  fecha: "2026-12-04T19:20:00.000Z",
  leida: false,
  estadoAtencion: "pendiente",
  clienteId: 3,
  cliente: { id: 3, nombre: "Luis", apellidos: "Pérez" },
};

const limiteUso = (descripcion) => ({
  type: "object",
  description: descripcion,
  properties: {
    usados: { type: "integer" },
    maximo: { type: ["integer", "null"], description: "null = sin límite (Pro)" },
  },
});

const suscripcion = {
  type: "object",
  properties: {
    plan: { type: "string", enum: ["FREE", "PRO"], description: "Plan vigente" },
    estado: { type: "string", enum: ["activa", "vencida"], description: "`vencida` cuando terminó un Pro (ya está en FREE)" },
    fechaInicio: { type: ["string", "null"], format: "date-time", description: "null si nunca ha activado nada" },
    fechaVencimiento: { type: ["string", "null"], format: "date-time", description: "Cuándo vence (o venció) el Pro" },
    diasRestantes: { type: ["integer", "null"], description: "Solo con Pro activo" },
    pruebaUtilizada: { type: "boolean", description: "La prueba gratuita solo se puede usar una vez" },
    puedeActivarPrueba: { type: "boolean", description: "Para mostrar u ocultar el botón de activar Pro" },
    limites: {
      type: "object",
      properties: {
        clientes: limiteUso("Clientes vinculados"),
        ejerciciosPersonalizados: limiteUso("Ejercicios propios no archivados"),
        diasHistorial: { type: ["integer", "null"], description: "30 en FREE; null = completo" },
      },
    },
  },
};

const ejemploSuscripcionFree = {
  plan: "FREE",
  estado: "activa",
  fechaInicio: null,
  fechaVencimiento: null,
  diasRestantes: null,
  pruebaUtilizada: false,
  puedeActivarPrueba: true,
  limites: {
    clientes: { usados: 3, maximo: 5 },
    ejerciciosPersonalizados: { usados: 7, maximo: 10 },
    diasHistorial: 30,
  },
};

const tiposSolicitud = ["solicitud_cambio_ejercicio", "solicitud_nueva_rutina", "consulta"];

const solicitud = {
  type: "object",
  properties: {
    id: { type: "integer", example: 8 },
    tipo: { type: "string", enum: tiposSolicitud },
    mensaje: { type: "string", example: "Hola, tengo una duda con la sentadilla" },
    estadoAtencion: { type: "string", enum: ["pendiente", "atendida", "rechazada"] },
    respuesta: {
      type: ["string", "null"],
      description: "Lo que contestó el entrenador al atenderla o rechazarla (null si no contestó o sigue pendiente)",
      example: "Cambié la sentadilla por prensa en tu rutina",
    },
    atendidaEn: { type: ["string", "null"], format: "date-time", description: "Cuándo la atendió o rechazó" },
    leida: { type: "boolean", description: "Si el entrenador ya la vio" },
    creadaEn: { type: "string", format: "date-time" },
    entrenador: {
      type: "object",
      properties: { id: { type: "integer" }, nombre: { type: "string" }, apellidos: { type: "string" } },
    },
    cliente: {
      type: ["object", "null"],
      description: "Quién la envió (null si el cliente borró su cuenta)",
      properties: { id: { type: "integer" }, nombre: { type: "string" }, apellidos: { type: "string" } },
    },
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
  imagenUrl: {
    type: ["string", "null"],
    format: "uri",
    description: "URL que regresó POST /imagenes/ejercicios. Va junto con imagenPublicId. null (en los dos) quita la foto.",
  },
  imagenPublicId: {
    type: ["string", "null"],
    description: "public_id que regresó POST /imagenes/ejercicios. Al cambiar o quitar la foto, la anterior se borra de Cloudinary.",
  },
};

const diasSemana = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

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
  fechaFin: {
    type: "string",
    format: "date",
    description: "Opcional (sin fecha = sin fin). No puede ser antes del inicio ni una fecha que ya pasó",
  },
  dias: {
    type: "array",
    minItems: 1,
    maxItems: 7,
    description:
      "Días de la semana que se entrena; se repiten cada semana entre `fechaInicio` y `fechaFin`. " +
      "Los días que no aparecen son de descanso. Cada día va una sola vez y se guardan de lunes a domingo; " +
      "los ejercicios se guardan en el orden de la lista.",
    items: {
      type: "object",
      required: ["diaSemana", "ejercicios"],
      properties: {
        diaSemana: { type: "string", enum: diasSemana },
        nombre: { type: "string", maxLength: 100, description: "Opcional; por defecto, el nombre del día", example: "Pierna" },
        ejercicios: { type: "array", minItems: 1, maxItems: 30, items: ejercicioDeRutinaEntrada },
      },
    },
  },
};

const ejemploDias = [
  {
    diaSemana: "lunes",
    nombre: "Pierna",
    ejercicios: [
      { ejercicioId: 7, series: 4, repeticiones: 10, pesoObjetivoKg: 60, descansoSegundos: 90 },
      { ejercicioId: 8, series: 3, repeticiones: 12 },
    ],
  },
  {
    diaSemana: "miercoles",
    nombre: "Pecho",
    ejercicios: [{ ejercicioId: 9, series: 4, repeticiones: 8, indicaciones: "Codos a 45°" }],
  },
  {
    diaSemana: "viernes",
    ejercicios: [{ ejercicioId: 7, series: 5, repeticiones: 5, pesoObjetivoKg: 70 }],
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
    operacionId: {
      type: ["string", "null"],
      description: "El que mandó la app al crearla (null si no mandó)",
      example: "3f2b8c1e-7a4d-4e2b-9c11-5d0f6a8b2e47",
    },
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

const rutinaDia = {
  type: "object",
  properties: {
    id: { type: "integer" },
    diaSemana: { type: "string", enum: diasSemana },
    nombre: { type: "string", example: "Pierna" },
    orden: { type: "integer", description: "1 = lunes ... 7 = domingo" },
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
              instrucciones: { type: ["string", "null"] },
              imagenUrl: { type: ["string", "null"] },
            },
          },
        },
      },
    },
  },
};

const rutinaDetalle = {
  allOf: [
    ref("RutinaResumen"),
    {
      type: "object",
      properties: { dias: { type: "array", items: ref("RutinaDia") } },
    },
  ],
};

const rutinaDelDia = {
  type: "object",
  properties: {
    fecha: { type: "string", format: "date", example: "2026-12-07" },
    diaSemana: { type: "string", enum: diasSemana, example: "lunes" },
    estado: {
      type: "string",
      enum: ["entrenamiento", "descanso", "sin_rutina", "antes_de_inicio", "despues_de_fin"],
      description:
        "`entrenamiento`: ese día toca entrenar (ver `dia`). `descanso`: la rutina no tiene ese día. " +
        "`sin_rutina`: no hay rutina activa. `antes_de_inicio` / `despues_de_fin`: la fecha está fuera de las fechas de la rutina.",
    },
    semana: { type: ["integer", "null"], description: "Semana de la rutina (1 = la primera; las semanas van de lunes a domingo)", example: 2 },
    rutina: { oneOf: [ref("RutinaResumen"), { type: "null" }] },
    dia: { oneOf: [ref("RutinaDia"), { type: "null" }] },
  },
};

const camposCuestionario = {
  objetivo: { type: "string", minLength: 2, maxLength: 200, example: "Ganar masa muscular" },
  experiencia: { type: "string", minLength: 2, maxLength: 50, example: "principiante" },
  disponibilidad: { type: "string", minLength: 2, maxLength: 200, example: "Lunes, Miércoles y Viernes por la tarde" },
  equipo: { type: ["string", "null"], maxLength: 200, example: "Mancuernas y banco" },
  lesiones: { type: ["string", "null"], maxLength: 500, example: "Ninguna" },
  limitaciones: { type: ["string", "null"], maxLength: 500, example: "Dolor en la rodilla derecha" },
  observaciones: { type: ["string", "null"], maxLength: 500, example: "Quiero enfocarme en tren superior" },
};

const cuestionarioSalida = {
  type: "object",
  properties: { ...camposCuestionario, actualizadoEn: { type: "string", format: "date-time" } },
};

const ejemploCuestionario = {
  objetivo: "Ganar masa muscular",
  experiencia: "principiante",
  disponibilidad: "Lunes, Miércoles y Viernes por la tarde",
  equipo: "Mancuernas y banco",
  lesiones: "Ninguna",
  limitaciones: "Dolor en la rodilla derecha",
  observaciones: "Quiero enfocarme en tren superior",
  actualizadoEn: "2026-12-07T16:30:00.000Z",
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
      name: "Mi cuenta",
      description: "Datos de la cuenta del usuario autenticado (entrenador o cliente): editar, cambiar contraseña y eliminarla.",
    },
    {
      name: "Notificaciones push",
      description:
        "La app móvil registra el token de Firebase (FCM) del celular para recibir notificaciones push. " +
        "El cliente recibe una push cuando su entrenador le asigna o edita la rutina activa (`rutina_asignada`, `rutina_actualizada`), " +
        "atiende o rechaza una solicitud (`solicitud_respondida`), o lo desvincula o cierra su cuenta (`entrenador_desvinculado`). " +
        "El tipo llega en `data.tipo`, junto con `rutinaId` o `solicitudId` cuando aplica (todos los valores de `data` son texto).",
    },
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
      name: "Imágenes",
      description:
        "Subida de fotos a Cloudinary. Flujo: 1) subir la foto aquí, 2) mandar `imagenUrl` + `imagenPublicId` " +
        "en POST o PUT /ejercicios. Solo JPG, PNG o WebP, máximo 3 MB.",
    },
    {
      name: "Rutinas",
      description:
        "Así el entrenador asigna ejercicios a un cliente: una rutina semanal con días (lunes a domingo), " +
        "y en cada día ejercicios con series, repeticiones y peso objetivo. Los días se repiten cada semana " +
        "entre `fechaInicio` y `fechaFin`; al pasar la `fechaFin` la rutina queda `finalizada`. " +
        "Un cliente tiene una sola rutina activa.",
    },
    {
      name: "Sesiones",
      description:
        "Registro de lo que el cliente entrenó. Flujo: 1) `GET /rutinas/hoy` para saber qué toca, " +
        "2) al terminar, `POST /sesiones` con las series que hizo.",
    },
    {
      name: "Cuestionario",
      description: "Cuestionario inicial del cliente (objetivo, experiencia, disponibilidad, lesiones...). Lo llena y consulta el cliente; el entrenador lo ve en `GET /clientes/{id}`.",
    },
    {
      name: "Solicitudes",
      description:
        "Consultas y solicitudes que el cliente le manda a su entrenador (cambio de ejercicio, nueva rutina o duda). " +
        "El entrenador las revisa y las pasa de `pendiente` a `atendida` o `rechazada`, con una respuesta opcional que ve el cliente.",
    },
    {
      name: "Notificaciones",
      description:
        "Campanita del entrenador en la PWA (sin push). Se generan solas cuando un cliente se vincula con el código " +
        "(`nuevo_cliente`), llena o actualiza su cuestionario (`cuestionario_completado`), registra un entrenamiento " +
        "(`sesion_completada`) o manda una solicitud o consulta.",
    },
    {
      name: "Suscripciones",
      description:
        "Plan del entrenador. FREE: 5 clientes, 10 ejercicios personalizados y 30 días de historial. " +
        "PRO: sin límites. La prueba de Pro dura 30 días, es gratis y se puede usar una sola vez; al vencer vuelve a FREE sin borrar datos.",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Usuario: usuario,
      PerfilCliente: perfilCliente,
      Solicitud: solicitud,
      SesionHistorial: sesionHistorial,
      Suscripcion: suscripcion,
      Notificacion: notificacion,
      Error: error,
      Cliente: cliente,
      EntrenadorVinculado: entrenadorVinculado,
      Ejercicio: ejercicio,
      RutinaResumen: rutinaResumen,
      RutinaDetalle: rutinaDetalle,
      RutinaDia: rutinaDia,
      RutinaDelDia: rutinaDelDia,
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
        description:
          "Para un **cliente** también trae `entrenador` (nombre y apellidos del entrenador vinculado, o `null`) " +
          "y `cuestionario` (`{ objetivo, experiencia }`, o `null` si no lo ha llenado). El de entrenador no cambia.",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Perfil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    usuario: { oneOf: [{ $ref: "#/components/schemas/PerfilCliente" }, { $ref: "#/components/schemas/Usuario" }] },
                  },
                },
                example: {
                  usuario: {
                    id: 26,
                    nombre: "Luis",
                    apellidos: "Pérez",
                    correo: "luis@correo.com",
                    rol: "cliente",
                    entrenador: "Carlos Ruiz",
                    cuestionario: { objetivo: "Ganar masa muscular", experiencia: "principiante" },
                  },
                },
              },
            },
          },
          401: respuestaError("Sin token, token inválido o cuenta desactivada", { mensaje: "Cuenta desactivada" }),
          404: respuestaError("El usuario ya no existe", { mensaje: "Usuario no encontrado" }),
        },
      },
      patch: {
        tags: ["Mi cuenta"],
        summary: "Editar nombre, apellidos o correo",
        description:
          "Solo cambian los campos que se manden (al menos uno). Para cambiar el **correo** hay que mandar " +
          "`contrasenaActual`. Responde el perfil actualizado, igual que `GET /auth/perfil`. El token no cambia.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nombre: { type: "string", minLength: 2, maxLength: 100 },
                  apellidos: { type: "string", minLength: 2, maxLength: 100 },
                  correo: { type: "string", format: "email" },
                  contrasenaActual: { type: "string", description: "Obligatoria solo si cambia el correo" },
                },
              },
              examples: {
                nombre: { summary: "Cambiar nombre", value: { nombre: "Carlos", apellidos: "Ruiz López" } },
                correo: { summary: "Cambiar correo", value: { correo: "carlos.nuevo@correo.com", contrasenaActual: "Segura123" } },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Perfil actualizado",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    usuario: { oneOf: [{ $ref: "#/components/schemas/PerfilCliente" }, { $ref: "#/components/schemas/Usuario" }] },
                  },
                },
              },
            },
          },
          400: respuestaError("Datos inválidos, falta la contraseña o es incorrecta", {
            mensaje: "La contraseña es incorrecta",
            errores: [{ campo: "contrasenaActual", mensaje: "La contraseña es incorrecta" }],
          }),
          401: respuestaError("Sin token o cuenta desactivada", { mensaje: "Cuenta desactivada" }),
          409: respuestaError("El correo ya lo usa otra cuenta", { mensaje: "El correo ya está registrado" }),
        },
      },
    },

    "/auth/contrasena": {
      patch: {
        tags: ["Mi cuenta"],
        summary: "Cambiar contraseña",
        description: "Pide la contraseña actual. La nueva sigue las reglas del registro (8 a 72 caracteres) y debe ser distinta.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["contrasenaActual", "contrasenaNueva"],
                properties: {
                  contrasenaActual: { type: "string" },
                  contrasenaNueva: { type: "string", minLength: 8, maxLength: 72 },
                },
              },
              example: { contrasenaActual: "Segura123", contrasenaNueva: "OtraSegura456" },
            },
          },
        },
        responses: {
          200: {
            description: "Contraseña cambiada",
            content: { "application/json": { example: { mensaje: "Contraseña actualizada" } } },
          },
          400: respuestaError("Datos inválidos o contraseña actual incorrecta", {
            mensaje: "La contraseña es incorrecta",
            errores: [{ campo: "contrasenaActual", mensaje: "La contraseña es incorrecta" }],
          }),
          401: respuestaError("Sin token o cuenta desactivada", { mensaje: "Cuenta desactivada" }),
        },
      },
    },

    "/auth/cuenta": {
      delete: {
        tags: ["Mi cuenta"],
        summary: "Eliminar (desactivar) la cuenta",
        description:
          "Pide la contraseña como confirmación. La cuenta se **desactiva**, no se borra: ya no puede iniciar sesión " +
          "(403) y su token deja de servir (401 \"Cuenta desactivada\"). El correo sigue ocupado.\n\n" +
          "**Entrenador:** sus clientes quedan desvinculados (pueden unirse a otro entrenador), sus rutinas activas pasan a " +
          "`finalizada`, sus solicitudes pendientes se rechazan con la respuesta \"Tu entrenador cerró su cuenta\" y su código " +
          "de vinculación deja de funcionar.\n\n" +
          "**Cliente:** se desvincula de su entrenador y su rutina activa pasa a `finalizada`.\n\n" +
          "En ambos casos **el historial de entrenamientos se conserva**: el cliente lo sigue viendo en `GET /sesiones`.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["contrasena"], properties: { contrasena: { type: "string" } } },
              example: { contrasena: "Segura123" },
            },
          },
        },
        responses: {
          200: {
            description: "Cuenta desactivada",
            content: {
              "application/json": {
                examples: {
                  entrenador: {
                    summary: "Entrenador",
                    value: { mensaje: "Cuenta eliminada", resumen: { clientesDesvinculados: 3, rutinasFinalizadas: 2, solicitudesRechazadas: 1 } },
                  },
                  cliente: {
                    summary: "Cliente",
                    value: { mensaje: "Cuenta eliminada", resumen: { entrenadorDesvinculado: true, rutinasFinalizadas: 1 } },
                  },
                },
              },
            },
          },
          400: respuestaError("Falta la contraseña o es incorrecta", {
            mensaje: "La contraseña es incorrecta",
            errores: [{ campo: "contrasena", mensaje: "La contraseña es incorrecta" }],
          }),
          401: respuestaError("Sin token o cuenta ya desactivada", { mensaje: "Cuenta desactivada" }),
        },
      },
    },

    // ─────────────── Notificaciones push ───────────────

    "/dispositivos": {
      post: {
        tags: ["Notificaciones push"],
        summary: "Registrar el celular para recibir push",
        description:
          "Se llama al iniciar sesión y cada vez que Firebase entregue un token nuevo. Si el token ya estaba con otra cuenta " +
          "(otra persona inició sesión en ese celular), pasa a la cuenta actual. Responde 201 si es nuevo y 200 si ya existía.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token", "plataforma"],
                properties: {
                  token: { type: "string", minLength: 20, maxLength: 512, description: "Token FCM del celular" },
                  plataforma: { type: "string", enum: ["android", "ios", "web"] },
                },
              },
              example: { token: "eXaMpLe:APA91bH...", plataforma: "android" },
            },
          },
        },
        responses: {
          201: {
            description: "Celular registrado",
            content: { "application/json": { example: { dispositivo: { id: 4, plataforma: "android", registradoEn: "2026-12-08T18:00:00.000Z" } } } },
          },
          200: { description: "El token ya estaba registrado (se actualizó su dueño o plataforma)" },
          400: error400,
          401: respuestaError("Sin token o cuenta desactivada", { mensaje: "Token requerido" }),
        },
      },
      delete: {
        tags: ["Notificaciones push"],
        summary: "Quitar el celular (al cerrar sesión)",
        description: "Solo borra el token si es de la cuenta. Si no existe responde 200 con `eliminado: false`.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token"],
                properties: {
                  token: { type: "string", minLength: 20, maxLength: 512, description: "Token FCM del celular" },
                },
              },
              example: { token: "eXaMpLe:APA91bH..." },
            },
          },
        },
        responses: {
          200: {
            description: "Listo",
            content: { "application/json": { example: { mensaje: "Dispositivo eliminado", eliminado: true } } },
          },
          400: error400,
          401: respuestaError("Sin token", { mensaje: "Token requerido" }),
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

    "/clientes/{id}/sesiones": {
      get: {
        tags: ["Clientes"],
        summary: "Historial de entrenamientos de un cliente vinculado (entrenador)",
        description:
          "Para el módulo de Seguimiento. Sesiones del cliente en las rutinas que asignó este entrenador, de la más reciente " +
          "a la más vieja, con sus series (ejercicio, peso y repeticiones). Se conservan aunque la rutina se edite, finalice " +
          "o archive. **Plan FREE:** solo los últimos 30 días (`historialDesde`); si `desde` es anterior, se recorta. " +
          "**PRO:** historial completo (`historialDesde: null`). Los datos viejos no se borran.\n\n" +
          "**Cumplimiento semanal:** agrupa por `rutina.id` + `semana` y cuenta las sesiones con `cuentaParaCumplimiento: true` " +
          "(una misma sesión repetida en la semana va en false), contra el número de días de la rutina.",
        security: conToken,
        parameters: [
          parametroId("Id del cliente"),
          { name: "desde", in: "query", required: false, description: "AAAA-MM-DD (inclusivo)", schema: { type: "string", format: "date" } },
          { name: "hasta", in: "query", required: false, description: "AAAA-MM-DD (inclusivo)", schema: { type: "string", format: "date" } },
        ],
        responses: {
          200: respuestaOk(
            "Historial",
            {
              type: "object",
              properties: {
                plan: { type: "string", enum: ["FREE", "PRO"] },
                historialDesde: { type: ["string", "null"], format: "date", description: "Fecha más vieja visible con el plan actual; null en PRO" },
                sesiones: { type: "array", items: ref("SesionHistorial") },
              },
            },
            { plan: "FREE", historialDesde: "2026-11-04", sesiones: [ejemploSesionHistorial] }
          ),
          400: error400,
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no está vinculado contigo", { mensaje: "Cliente no encontrado" }),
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

    // ─────────────── Imágenes ───────────────

    "/imagenes/ejercicios": {
      post: {
        tags: ["Imágenes"],
        summary: "Subir la foto de un ejercicio a Cloudinary (entrenador)",
        description:
          "Recibe la imagen como `multipart/form-data` (campo `imagen`), la sube a Cloudinary y regresa su URL pública. " +
          "No modifica ningún ejercicio: después hay que mandar `imagenUrl` e `imagenPublicId` en POST o PUT /ejercicios. " +
          "La imagen se reduce a máximo 1000 px. Al cambiar o quitar la foto de un ejercicio, la anterior se borra de Cloudinary.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["imagen"],
                properties: {
                  imagen: { type: "string", format: "binary", description: "JPG, PNG o WebP, máximo 3 MB" },
                },
              },
            },
          },
        },
        responses: {
          201: respuestaOk(
            "Imagen subida",
            {
              type: "object",
              properties: {
                imagenUrl: { type: "string", format: "uri" },
                imagenPublicId: { type: "string" },
              },
            },
            {
              imagenUrl: "https://res.cloudinary.com/demo/image/upload/v1/fitregister/ejercicios/1/abc123.jpg",
              imagenPublicId: "fitregister/ejercicios/1/abc123",
            }
          ),
          400: respuestaError("Sin archivo, campo equivocado o formato no permitido", {
            mensaje: "Solo se permiten imágenes JPG, PNG o WebP",
          }),
          401: error401,
          403: error403Rol,
          413: respuestaError("La imagen pesa más del límite", { mensaje: "La imagen no debe pasar de 3 MB" }),
          502: respuestaError("Cloudinary no respondió", { mensaje: "No se pudo subir la imagen, intenta de nuevo" }),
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
          "(su historial se conserva) y la nueva queda `activa`.\n\n" +
          "**Reintentos sin duplicar (`operacionId`):** la app genera un identificador único por rutina " +
          "(p. ej. `crypto.randomUUID()`), lo guarda junto a la rutina pendiente y lo manda igual en cada " +
          "reintento. Si ya existe una rutina tuya con ese `operacionId` no se crea otra: se responde " +
          "**200** con la rutina guardada (aunque después se haya finalizado o archivado). Si es nueva, " +
          "**201**. Dos envíos simultáneos con el mismo `operacionId` también terminan en una sola rutina. " +
          "Es opcional; sin él cada envío crea una rutina.\n\n" +
          "Si la base tarda demasiado se responde **503** y no se guarda nada: se puede reintentar con el mismo `operacionId`.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["clienteId", "nombre", "fechaInicio", "dias"],
                properties: {
                  clienteId: { type: "integer", minimum: 1 },
                  operacionId: {
                    type: "string",
                    minLength: 8,
                    maxLength: 100,
                    pattern: "^[A-Za-z0-9_:.-]+$",
                    description: "Opcional. Identificador de la operación para reintentos seguros (UUID recomendado)",
                  },
                  ...camposRutinaEntrada,
                },
              },
              example: {
                clienteId: 3,
                operacionId: "3f2b8c1e-7a4d-4e2b-9c11-5d0f6a8b2e47",
                nombre: "Fuerza - Diciembre",
                fechaInicio: "2026-12-01",
                fechaFin: "2026-12-31",
                dias: ejemploDias,
              },
            },
          },
        },
        responses: {
          200: respuestaOk(
            "Ya existía una rutina con ese operacionId (reintento): se regresa sin duplicar",
            { type: "object", properties: { rutina: ref("RutinaDetalle") } }
          ),
          201: respuestaOk("Rutina asignada", { type: "object", properties: { rutina: ref("RutinaDetalle") } }),
          400: respuestaError("Datos inválidos o ejercicios no disponibles", { mensaje: "Ejercicios no disponibles: 9" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("El cliente no está vinculado contigo", { mensaje: "Cliente no encontrado" }),
          409: respuestaError("El operacionId ya se usó para la rutina de otro cliente", {
            mensaje: "Ese operacionId ya se usó para la rutina de otro cliente",
          }),
          503: respuestaError("La base tardó en responder; no se guardó nada", {
            mensaje: "La base de datos tardó en responder; no se guardó nada, intenta de nuevo",
          }),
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

    "/rutinas/hoy": {
      get: {
        tags: ["Rutinas"],
        summary: "Qué me toca entrenar hoy (cliente)",
        description:
          "Busca el día de la semana de la fecha en la rutina activa. Sin `fecha` usa el día de hoy " +
          "(zona horaria de Sonora). Con `fecha` se puede ver otro día, por ejemplo para armar la vista de la semana.",
        security: conToken,
        parameters: [
          { name: "fecha", in: "query", required: false, description: "AAAA-MM-DD", schema: { type: "string", format: "date" } },
        ],
        responses: {
          200: {
            description: "Lo que toca ese día",
            content: {
              "application/json": {
                schema: ref("RutinaDelDia"),
                examples: {
                  entrenamiento: {
                    summary: "Toca entrenar",
                    value: {
                      fecha: "2026-12-07",
                      diaSemana: "lunes",
                      estado: "entrenamiento",
                      semana: 2,
                      rutina: { id: 12, nombre: "Fuerza - Diciembre", descripcion: null, fechaInicio: "2026-12-01", fechaFin: "2026-12-31", estado: "activa", cliente: { id: 3, nombre: "Luis", apellidos: "Pérez" } },
                      dia: { id: 40, diaSemana: "lunes", nombre: "Pierna", orden: 1, ejercicios: [] },
                    },
                  },
                  descanso: {
                    summary: "Día de descanso",
                    value: { fecha: "2026-12-08", diaSemana: "martes", estado: "descanso", semana: 2, rutina: { id: 12, nombre: "Fuerza - Diciembre" }, dia: null },
                  },
                  sinRutina: {
                    summary: "Sin rutina activa",
                    value: { fecha: "2026-12-08", diaSemana: "martes", estado: "sin_rutina", semana: null, rutina: null, dia: null },
                  },
                },
              },
            },
          },
          400: error400,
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

        // ─────────────── Sesiones ───────────────

    "/sesiones": {
      post: {
        tags: ["Sesiones"],
        summary: "Registrar una sesión de entrenamiento (cliente)",
        description:
          "Guarda la sesión (`completada`, con la fecha de hoy en la zona horaria de Sonora) y todas sus series en una sola " +
          "transacción. Los ids salen de `GET /rutinas/hoy`: `rutinaDiaId` = `dia.id`, `rutinaEjercicioId` = `dia.ejercicios[].id` " +
          "y `ejercicioId` = `dia.ejercicios[].ejercicio.id`. Cada serie debe ser de un ejercicio de ese día, y el día de una rutina " +
          "activa del propio cliente.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["rutinaDiaId", "registros"],
                properties: {
                  rutinaDiaId: { type: "integer", minimum: 1, example: 4 },
                  registros: {
                    type: "array",
                    minItems: 1,
                    maxItems: 300,
                    items: {
                      type: "object",
                      required: ["ejercicioId", "numeroSerie", "repeticiones"],
                      properties: {
                        rutinaEjercicioId: { type: ["integer", "null"], minimum: 1, example: 25, description: "Opcional; si se manda debe ser del día y corresponder a `ejercicioId`" },
                        ejercicioId: { type: "integer", minimum: 1, example: 17 },
                        numeroSerie: { type: "integer", minimum: 1, maximum: 20, example: 1 },
                        pesoKg: { type: ["number", "null"], minimum: 0, maximum: 1000, example: 50.5, description: "Opcional" },
                        repeticiones: { type: "integer", minimum: 1, maximum: 500, example: 10 },
                      },
                    },
                  },
                },
              },
              example: {
                rutinaDiaId: 4,
                registros: [
                  { rutinaEjercicioId: 25, ejercicioId: 17, numeroSerie: 1, pesoKg: 50.5, repeticiones: 10 },
                  { rutinaEjercicioId: 25, ejercicioId: 17, numeroSerie: 2, pesoKg: 55, repeticiones: 8 },
                ],
              },
            },
          },
        },
        responses: {
          201: respuestaOk(
            "Sesión guardada",
            {
              type: "object",
              properties: {
                sesion: {
                  type: "object",
                  properties: {
                    id: { type: "integer" },
                    rutinaId: { type: "integer" },
                    rutinaDiaId: { type: "integer" },
                    fecha: { type: "string", format: "date" },
                    estado: { type: "string", enum: ["pendiente", "completada", "incompleta"] },
                    registros: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "integer" },
                          rutinaEjercicioId: { type: ["integer", "null"] },
                          ejercicioId: { type: "integer" },
                          numeroSerie: { type: "integer" },
                          pesoKg: { type: ["number", "null"] },
                          repeticiones: { type: "integer" },
                        },
                      },
                    },
                  },
                },
              },
            },
            {
              sesion: {
                id: 31,
                rutinaId: 12,
                rutinaDiaId: 4,
                fecha: "2026-12-07",
                estado: "completada",
                registros: [
                  { id: 101, rutinaEjercicioId: 25, ejercicioId: 17, numeroSerie: 1, pesoKg: 50.5, repeticiones: 10 },
                  { id: 102, rutinaEjercicioId: 25, ejercicioId: 17, numeroSerie: 2, pesoKg: 55, repeticiones: 8 },
                ],
              },
            }
          ),
          400: respuestaError("Datos inválidos, series que no son de ese día o rutina que ya no está activa", {
            mensaje: "Datos inválidos",
            errores: [{ campo: "registros.0.ejercicioId", mensaje: "El ejercicio no está en ese día de la rutina" }],
          }),
          401: error401,
          403: error403Rol,
          404: respuestaError("El día no existe o no es de una rutina del cliente", { mensaje: "Día de rutina no encontrado" }),
        },
      },
      get: {
        tags: ["Sesiones"],
        summary: "Mi historial de entrenamientos (cliente)",
        description:
          "Sesiones que guardó el cliente, de la más reciente a la más vieja, con sus series y el nombre de cada ejercicio. " +
          "`desde` y `hasta` son opcionales e inclusivos. Ver el esquema `SesionHistorial` para `dia`, `diaRealizado` y `cuentaParaCumplimiento`.",
        security: conToken,
        parameters: [
          { name: "desde", in: "query", required: false, description: "AAAA-MM-DD", schema: { type: "string", format: "date" } },
          { name: "hasta", in: "query", required: false, description: "AAAA-MM-DD", schema: { type: "string", format: "date" } },
        ],
        responses: {
          200: respuestaOk(
            "Historial",
            {
              type: "object",
              properties: { sesiones: { type: "array", items: ref("SesionHistorial") } },
            },
            { sesiones: [ejemploSesionHistorial] }
          ),
          400: error400,
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/sesiones/semana-actual": {
      get: {
        tags: ["Sesiones"],
        summary: "Calendario de la semana: qué días están completados o pendientes (cliente)",
        description:
          "Los 7 días (lunes a domingo) de la semana actual, o de la semana de `fecha`, con la rutina activa. " +
          "Las sesiones pendientes no se guardan en la base: se calculan. Un día de entrenamiento está `completada` si " +
          "el cliente ya registró esa sesión en la semana, **aunque haya sido otro día** (la del lunes hecha el martes " +
          "marca el lunes como completado; `sesion.fecha` dice cuándo la hizo); si no, `pendiente`.\n\n" +
          "`tipo`: `entrenamiento`, `descanso` (la rutina no tiene ese día), `fuera_de_rutina` (antes de `fechaInicio` " +
          "o después de `fechaFin`) o `sin_rutina` (no tiene rutina activa; entonces `rutina` es null).",
        security: conToken,
        parameters: [
          { name: "fecha", in: "query", required: false, description: "AAAA-MM-DD de cualquier día de la semana a ver", schema: { type: "string", format: "date" } },
        ],
        responses: {
          200: respuestaOk(
            "Semana",
            {
              type: "object",
              properties: {
                desde: { type: "string", format: "date", description: "Lunes" },
                hasta: { type: "string", format: "date", description: "Domingo" },
                hoy: { type: "string", format: "date" },
                rutina: {
                  oneOf: [
                    {
                      type: "object",
                      properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        fechaInicio: { type: "string", format: "date" },
                        fechaFin: { type: ["string", "null"], format: "date" },
                      },
                    },
                    { type: "null" },
                  ],
                },
                semana: { type: ["integer", "null"], description: "Semana de la rutina (1 = la primera)" },
                dias: {
                  type: "array",
                  description: "Siempre 7, de lunes a domingo",
                  items: {
                    type: "object",
                    properties: {
                      fecha: { type: "string", format: "date" },
                      diaSemana: { type: "string", enum: diasSemana },
                      tipo: { type: "string", enum: ["entrenamiento", "descanso", "fuera_de_rutina", "sin_rutina"] },
                      estado: { type: ["string", "null"], enum: ["completada", "pendiente", null], description: "Solo en días de entrenamiento" },
                      rutinaDiaId: { type: ["integer", "null"], description: "El que se manda en POST /sesiones" },
                      nombre: { type: ["string", "null"] },
                      sesion: {
                        oneOf: [
                          { type: "object", properties: { id: { type: "integer" }, fecha: { type: "string", format: "date", description: "Cuándo la hizo de verdad" } } },
                          { type: "null" },
                        ],
                      },
                    },
                  },
                },
              },
            },
            {
              desde: "2026-11-30",
              hasta: "2026-12-06",
              hoy: "2026-12-04",
              rutina: { id: 12, nombre: "Pierna y glúteo", fechaInicio: "2026-11-02", fechaFin: null },
              semana: 5,
              dias: [
                { fecha: "2026-11-30", diaSemana: "lunes", tipo: "entrenamiento", estado: "completada", rutinaDiaId: 4, nombre: "Pierna", sesion: { id: 31, fecha: "2026-12-01" } },
                { fecha: "2026-12-01", diaSemana: "martes", tipo: "descanso", estado: null, rutinaDiaId: null, nombre: null, sesion: null },
                { fecha: "2026-12-02", diaSemana: "miercoles", tipo: "entrenamiento", estado: "pendiente", rutinaDiaId: 5, nombre: "Glúteo", sesion: null },
                { fecha: "2026-12-03", diaSemana: "jueves", tipo: "descanso", estado: null, rutinaDiaId: null, nombre: null, sesion: null },
                { fecha: "2026-12-04", diaSemana: "viernes", tipo: "entrenamiento", estado: "pendiente", rutinaDiaId: 6, nombre: "Viernes", sesion: null },
                { fecha: "2026-12-05", diaSemana: "sabado", tipo: "descanso", estado: null, rutinaDiaId: null, nombre: null, sesion: null },
                { fecha: "2026-12-06", diaSemana: "domingo", tipo: "descanso", estado: null, rutinaDiaId: null, nombre: null, sesion: null },
              ],
            }
          ),
          400: error400,
          401: error401,
          403: error403Rol,
        },
      },
    },

    // ─────────────── Notificaciones ───────────────

    "/notificaciones": {
      get: {
        tags: ["Notificaciones"],
        summary: "Mis notificaciones (entrenador)",
        description: "De la más reciente a la más vieja (máximo `limite`, 50 por defecto). `noLeidas` es el número para la campanita.",
        security: conToken,
        parameters: [
          { name: "soloNoLeidas", in: "query", required: false, schema: { type: "string", enum: ["true", "false"] } },
          { name: "limite", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 100, default: 50 } },
        ],
        responses: {
          200: respuestaOk(
            "Lista",
            {
              type: "object",
              properties: {
                noLeidas: { type: "integer", description: "Total sin leer (sin importar el límite)" },
                notificaciones: { type: "array", items: ref("Notificacion") },
              },
            },
            { noLeidas: 1, notificaciones: [ejemploNotificacion] }
          ),
          400: error400,
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/notificaciones/{id}/leer": {
      patch: {
        tags: ["Notificaciones"],
        summary: "Marcar una notificación como leída (entrenador)",
        security: conToken,
        parameters: [parametroId("Id de la notificación")],
        responses: {
          200: respuestaOk("Leída", { type: "object", properties: { notificacion: ref("Notificacion") } }, { notificacion: { ...ejemploNotificacion, leida: true } }),
          400: error400,
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o es de otro entrenador", { mensaje: "Notificación no encontrada" }),
        },
      },
    },

    "/notificaciones/leer-todas": {
      patch: {
        tags: ["Notificaciones"],
        summary: "Marcar todas como leídas (entrenador)",
        security: conToken,
        responses: {
          200: respuestaOk(
            "Listo",
            { type: "object", properties: { mensaje: { type: "string" }, actualizadas: { type: "integer" } } },
            { mensaje: "Notificaciones marcadas como leídas", actualizadas: 4 }
          ),
          401: error401,
          403: error403Rol,
        },
      },
    },

    // ─────────────── Suscripciones ───────────────

    "/suscripciones/actual": {
      get: {
        tags: ["Suscripciones"],
        summary: "Mi plan actual (entrenador)",
        description: "Plan vigente, estado, vencimiento y uso de los límites. Si el Pro ya venció, aquí se pasa a FREE.",
        security: conToken,
        responses: {
          200: respuestaOk("Plan", { type: "object", properties: { suscripcion: ref("Suscripcion") } }, { suscripcion: ejemploSuscripcionFree }),
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/suscripciones/activar-pro": {
      post: {
        tags: ["Suscripciones"],
        summary: "Activar la prueba gratuita de Pro (entrenador)",
        description: "30 días de Pro sin cobro. Solo una vez por entrenador. No lleva body.",
        security: conToken,
        responses: {
          200: respuestaOk(
            "Prueba activada",
            { type: "object", properties: { mensaje: { type: "string" }, suscripcion: ref("Suscripcion") } },
            {
              mensaje: "Prueba de Pro activada",
              suscripcion: {
                plan: "PRO",
                estado: "activa",
                fechaInicio: "2026-12-04T18:00:00.000Z",
                fechaVencimiento: "2027-01-03T18:00:00.000Z",
                diasRestantes: 30,
                pruebaUtilizada: true,
                puedeActivarPrueba: false,
                limites: {
                  clientes: { usados: 3, maximo: null },
                  ejerciciosPersonalizados: { usados: 7, maximo: null },
                  diasHistorial: null,
                },
              },
            }
          ),
          401: error401,
          403: error403Rol,
          409: respuestaError("Ya tiene Pro activo o ya usó la prueba", { mensaje: "Ya usaste tu prueba gratuita de Pro" }),
        },
      },
    },

    // ─────────────── Solicitudes ───────────────

    "/solicitudes": {
      post: {
        tags: ["Solicitudes"],
        summary: "Enviar una consulta o solicitud a mi entrenador (cliente)",
        description:
          "Se guarda como notificación del entrenador vinculado, con `estadoAtencion: pendiente`. " +
          "Necesita tener un entrenador vinculado.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tipo", "mensaje"],
                properties: {
                  tipo: { type: "string", enum: tiposSolicitud },
                  mensaje: { type: "string", minLength: 2, maxLength: 1000 },
                },
              },
              example: { tipo: "consulta", mensaje: "Hola, tengo una duda con la sentadilla" },
            },
          },
        },
        responses: {
          201: respuestaOk("Solicitud enviada", { type: "object", properties: { solicitud: ref("Solicitud") } }),
          400: respuestaError("Datos inválidos o sin entrenador vinculado", {
            mensaje: "Necesitas un entrenador vinculado para enviar solicitudes",
          }),
          401: error401,
          403: error403Rol,
        },
      },
      get: {
        tags: ["Solicitudes"],
        summary: "Listar solicitudes (cliente: las mías; entrenador: las de mis clientes)",
        description:
          "**Cliente:** las que envió, con su `estadoAtencion` y la `respuesta` del entrenador. " +
          "**Entrenador:** las que le enviaron sus clientes; acepta los filtros `estado` y `clienteId` (el cliente los ignora). " +
          "Primero las pendientes y luego de la más reciente a la más vieja.",
        security: conToken,
        parameters: [
          { name: "estado", in: "query", required: false, schema: { type: "string", enum: ["pendiente", "atendida", "rechazada"] }, description: "Solo entrenador" },
          { name: "clienteId", in: "query", required: false, schema: { type: "integer", minimum: 1 }, description: "Solo entrenador" },
        ],
        responses: {
          200: respuestaOk("Lista", { type: "object", properties: { solicitudes: { type: "array", items: ref("Solicitud") } } }),
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/solicitudes/{id}": {
      patch: {
        tags: ["Solicitudes"],
        summary: "Atender o rechazar una solicitud (entrenador)",
        description:
          "Cambia una solicitud **pendiente** a `atendida` o `rechazada`, guarda la `respuesta` (opcional) y la fecha, " +
          "y la marca como leída. Solo se responde una vez: si ya estaba atendida o rechazada responde **409**. " +
          "Solicitudes de clientes de otro entrenador (o notificaciones que no son solicitudes) → **404**.",
        security: conToken,
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["estado"],
                properties: {
                  estado: { type: "string", enum: ["atendida", "rechazada"] },
                  respuesta: { type: "string", minLength: 1, maxLength: 1000 },
                },
              },
              example: { estado: "atendida", respuesta: "Cambié la sentadilla por prensa en tu rutina" },
            },
          },
        },
        responses: {
          200: respuestaOk("Solicitud actualizada", { type: "object", properties: { solicitud: ref("Solicitud") } }),
          400: respuestaError("Datos inválidos", { mensaje: "Datos inválidos" }),
          401: error401,
          403: error403Rol,
          404: respuestaError("No existe o no es de tus clientes", { mensaje: "Solicitud no encontrada" }),
          409: respuestaError("Ya fue respondida", { mensaje: "La solicitud ya fue atendida" }),
        },
      },
    },

    // ─────────────── Cuestionario ───────────────

    "/cuestionarios": {
      post: {
        tags: ["Cuestionario"],
        summary: "Llenar o actualizar mi cuestionario (cliente)",
        description:
          "Crea el cuestionario del cliente o, si ya tenía uno, lo actualiza (es uno por cliente). **201** la primera vez, **200** al actualizar. " +
          "`objetivo`, `experiencia` y `disponibilidad` son obligatorios. Los opcionales que no se manden se conservan; " +
          "mandar `null` o texto vacío los borra.",
        security: conToken,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["objetivo", "experiencia", "disponibilidad"], properties: camposCuestionario },
              example: {
                objetivo: "Ganar masa muscular",
                experiencia: "principiante",
                disponibilidad: "Lunes, Miércoles y Viernes por la tarde",
                equipo: "Mancuernas y banco",
                lesiones: "Ninguna",
                limitaciones: "Dolor en la rodilla derecha",
                observaciones: "Quiero enfocarme en tren superior",
              },
            },
          },
        },
        responses: {
          200: respuestaOk("Cuestionario actualizado", { type: "object", properties: { cuestionario: cuestionarioSalida } }, { cuestionario: ejemploCuestionario }),
          201: respuestaOk("Cuestionario creado", { type: "object", properties: { cuestionario: cuestionarioSalida } }, { cuestionario: ejemploCuestionario }),
          400: error400,
          401: error401,
          403: error403Rol,
        },
      },
    },

    "/cuestionarios/mi-cuestionario": {
      get: {
        tags: ["Cuestionario"],
        summary: "Ver mi cuestionario (cliente)",
        description: "Regresa `{ cuestionario }`, o `{ cuestionario: null }` si todavía no lo ha llenado (así la app sabe si mostrar el formulario).",
        security: conToken,
        responses: {
          200: respuestaOk(
            "Mi cuestionario (o null si aún no lo llena)",
            { type: "object", properties: { cuestionario: { oneOf: [cuestionarioSalida, { type: "null" }] } } },
            { cuestionario: ejemploCuestionario }
          ),
          401: error401,
          403: error403Rol,
        },
      },
    },
  },
};
