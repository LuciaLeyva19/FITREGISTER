import { z } from "zod";
import { DIAS_SEMANA } from "./fechas.js";

// Mensajes de Zod en español (tipos incorrectos, campos faltantes, etc.)
z.config(z.locales.es());

const correo = z
  .string({ error: "El correo es obligatorio" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Correo inválido"));

export const registroSchema = z.object({
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre debe tener máximo 100 caracteres"),
  apellidos: z
    .string({ error: "Los apellidos son obligatorios" })
    .trim()
    .min(2, "Los apellidos deben tener al menos 2 caracteres")
    .max(100, "Los apellidos deben tener máximo 100 caracteres"),
  correo,
  contrasena: z
    .string({ error: "La contraseña es obligatoria" })
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .max(72, "La contraseña debe tener máximo 72 caracteres"), // límite de bcrypt
  rol: z.enum(["entrenador", "cliente"], {
    error: "El rol debe ser 'entrenador' o 'cliente'",
  }),
});

export const loginSchema = z.object({
  correo,
  contrasena: z
    .string({ error: "La contraseña es obligatoria" })
    .min(1, "La contraseña es obligatoria"),
});

// ─────────────── Mi cuenta ───────────────

const contrasenaActual = z
  .string({ error: "Escribe tu contraseña actual" })
  .min(1, "Escribe tu contraseña actual");

// Solo los campos que se manden cambian. Para cambiar el correo se pide la contraseña actual
// (lo revisa el servicio, porque solo hace falta si el correo es distinto al de ahora).
export const editarPerfilSchema = z
  .object({
    nombre: registroSchema.shape.nombre.optional(),
    apellidos: registroSchema.shape.apellidos.optional(),
    correo: correo.optional(),
    contrasenaActual: contrasenaActual.optional(),
  })
  .refine((d) => d.nombre !== undefined || d.apellidos !== undefined || d.correo !== undefined, {
    message: "Manda al menos un dato para actualizar: nombre, apellidos o correo",
  });

export const cambiarContrasenaSchema = z
  .object({
    contrasenaActual,
    contrasenaNueva: registroSchema.shape.contrasena,
  })
  .refine((d) => d.contrasenaNueva !== d.contrasenaActual, {
    message: "La contraseña nueva debe ser distinta a la actual",
    path: ["contrasenaNueva"],
  });

export const eliminarCuentaSchema = z.object({ contrasena: contrasenaActual });

// ─────────────── Dispositivos (push) ───────────────

// Token de Firebase Cloud Messaging del celular
const tokenPush = z
  .string({ error: "El token es obligatorio" })
  .trim()
  .min(20, "El token no es válido")
  .max(512, "El token no es válido")
  .regex(/^[A-Za-z0-9_:.-]+$/, "El token no es válido");

export const dispositivoSchema = z.object({
  token: tokenPush,
  plataforma: z.enum(["android", "ios", "web"], { error: "La plataforma debe ser 'android', 'ios' o 'web'" }),
});

export const eliminarDispositivoSchema = z.object({ token: tokenPush });

// ─────────────── Comunes ───────────────

const idPositivo = (campo) =>
  z
    .number({ error: `${campo} debe ser un número` })
    .int(`${campo} debe ser un número entero`)
    .positive(`${campo} debe ser mayor que 0`);

// Para /:id. Los params llegan como texto, por eso z.coerce
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: "El id debe ser un número" })
    .int("El id debe ser un número entero")
    .positive("El id debe ser mayor que 0"),
});

const fecha = z.iso.date("Fecha inválida, usa el formato AAAA-MM-DD");

// ─────────────── Vinculación ───────────────

export const vincularPorCorreoSchema = z.object({ correo });

export const vincularPorCodigoSchema = z.object({
  codigo: z
    .string({ error: "El código es obligatorio" })
    .trim()
    .toUpperCase()
    .length(8, "El código debe tener 8 caracteres"),
});

// ─────────────── Ejercicios ───────────────

const camposEjercicio = {
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre debe tener máximo 100 caracteres"),
  grupoMuscular: z
    .string({ error: "El grupo muscular es obligatorio" })
    .trim()
    .min(2, "El grupo muscular debe tener al menos 2 caracteres")
    .max(50, "El grupo muscular debe tener máximo 50 caracteres"),
  instrucciones: z
    .string()
    .trim()
    .max(2000, "Las instrucciones deben tener máximo 2000 caracteres")
    .optional(),
    // Solo se aceptan URLs de NUESTRO Cloudinary (las que regresa POST /imagenes/ejercicios).
  // null = quitar la foto. Se lee process.env dentro de la función para no depender del orden de imports.
  imagenUrl: z
    .url("La imagen debe ser una URL válida")
    .refine(
      (url) => url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`),
      "La imagen debe subirse primero con POST /imagenes/ejercicios"
    )
    .nullable()
    .optional(),
  imagenPublicId: z.string().trim().min(1).max(255).nullable().optional(),
};

// imagenUrl e imagenPublicId siempre van juntos: los dos con valor, los dos null (quitar foto) o ninguno
const imagenCompleta = [
  (datos) =>
    (datos.imagenUrl === undefined) === (datos.imagenPublicId === undefined) &&
    (datos.imagenUrl === null) === (datos.imagenPublicId === null),
  {
    message: "imagenUrl e imagenPublicId se mandan juntos (o los dos en null para quitar la foto)",
    path: ["imagenUrl"],
  },
];

export const crearEjercicioSchema = z.object(camposEjercicio).refine(...imagenCompleta);

export const editarEjercicioSchema = z
  .object(camposEjercicio)
  .partial()
  .refine(...imagenCompleta)
  .refine((datos) => Object.keys(datos).length > 0, "Envía al menos un campo para editar");
  
// ─────────────── Rutinas ───────────────

const ejercicioDeRutina = z.object({
  ejercicioId: idPositivo("ejercicioId"),
  series: z.number().int().min(1, "Mínimo 1 serie").max(20, "Máximo 20 series"),
  repeticiones: z
    .number()
    .int()
    .min(1, "Mínimo 1 repetición")
    .max(100, "Máximo 100 repeticiones"),
  pesoObjetivoKg: z.number().min(0, "El peso no puede ser negativo").max(1000).optional(),
  descansoSegundos: z.number().int().min(0).max(600, "Máximo 600 segundos").optional(),
  indicaciones: z.string().trim().max(500).optional(),
});

const diaSemana = z.enum(DIAS_SEMANA, {
  error: `diaSemana debe ser uno de: ${DIAS_SEMANA.join(", ")}`,
});

const diaDeRutina = z.object({
  diaSemana,
  // Opcional; si no se manda se usa el nombre del día ("Lunes")
  nombre: z.string().trim().min(1, "El nombre del día no puede ir vacío").max(100).optional(),
  ejercicios: z
    .array(ejercicioDeRutina, { error: "ejercicios debe ser una lista" })
    .min(1, "Cada día necesita al menos un ejercicio")
    .max(30, "Máximo 30 ejercicios por día"),
});

const camposRutina = z.object({
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre debe tener máximo 100 caracteres"),
  descripcion: z.string().trim().max(1000).optional(),
  fechaInicio: fecha,
  fechaFin: fecha.optional(),
  dias: z
    .array(diaDeRutina, { error: "dias debe ser una lista" })
    .min(1, "La rutina necesita al menos un día")
    .max(7, "Máximo 7 días")
    .refine(
      (dias) => new Set(dias.map((d) => d.diaSemana)).size === dias.length,
      "Cada día de la semana solo puede aparecer una vez"
    ),
});

const fechasEnOrden = [
  (datos) => !datos.fechaFin || datos.fechaFin >= datos.fechaInicio,
  { message: "La fecha de fin no puede ser antes de la de inicio", path: ["fechaFin"] },
];

export const crearRutinaSchema = camposRutina
  .extend({
    clienteId: idPositivo("clienteId"),
    // Opcional. La app lo genera una vez por rutina (p. ej. un UUID) y lo repite en cada
    // reintento: si ya se creó una rutina con él, se regresa esa en lugar de crear otra.
    operacionId: z
      .string({ error: "operacionId debe ser texto" })
      .trim()
      .min(8, "operacionId debe tener al menos 8 caracteres")
      .max(100, "operacionId debe tener máximo 100 caracteres")
      .regex(/^[A-Za-z0-9_:.-]+$/, "operacionId solo admite letras, números y _ : . -")
      .optional(),
  })
  .refine(...fechasEnOrden);

// Al editar no se puede cambiar de cliente; los días se reemplazan completos
export const editarRutinaSchema = camposRutina.refine(...fechasEnOrden);

export const filtroRutinasSchema = z.object({
  clienteId: z.coerce.number().int().positive("clienteId debe ser mayor que 0").optional(),
});

// GET /rutinas/hoy?fecha=AAAA-MM-DD (opcional: para ver otro día; por defecto, hoy)
export const consultaDiaSchema = z.object({ fecha: fecha.optional() });

// ─────────────── Sesiones ───────────────

const registroDeSerie = z.object({
  // Si la app lo manda, debe ser el ejercicio asignado en la rutina; si no, queda en null
  rutinaEjercicioId: idPositivo("rutinaEjercicioId").nullable().optional(),
  ejercicioId: idPositivo("ejercicioId"),
  numeroSerie: z
    .number({ error: "numeroSerie debe ser un número" })
    .int("numeroSerie debe ser un número entero")
    .min(1, "La serie mínima es 1")
    .max(20, "Máximo 20 series por ejercicio"),
  // Opcional (y puede ir null: ejercicios con el peso corporal), pero si viene debe ser un número
  pesoKg: z
    .number({ error: "pesoKg debe ser un número" })
    .min(0, "El peso no puede ser negativo")
    .max(1000, "Máximo 1000 kg")
    .nullable()
    .optional(),
  repeticiones: z
    .number({ error: "repeticiones debe ser un número" })
    .int("repeticiones debe ser un número entero")
    .min(1, "Mínimo 1 repetición")
    .max(500, "Máximo 500 repeticiones"),
});

// Una misma serie no puede venir dos veces (mismo ejercicio asignado y mismo numeroSerie)
const sinSeriesRepetidas = [
  ({ registros }) => {
    const vistas = new Set();
    for (const r of registros) {
      const clave = `${r.rutinaEjercicioId ?? `ejercicio-${r.ejercicioId}`}-${r.numeroSerie}`;
      if (vistas.has(clave)) return false;
      vistas.add(clave);
    }
    return true;
  },
  { message: "Hay una serie repetida (mismo ejercicio y mismo numeroSerie)", path: ["registros"] },
];

export const crearSesionSchema = z
  .object({
    rutinaDiaId: idPositivo("rutinaDiaId"),
    registros: z
      .array(registroDeSerie, { error: "registros debe ser una lista" })
      .min(1, "Registra al menos una serie")
      .max(300, "Máximo 300 series por sesión"),
  })
  .refine(...sinSeriesRepetidas);

// GET /sesiones?desde=&hasta= (historial del cliente; ambas fechas opcionales e inclusivas)
export const historialSesionesSchema = z
  .object({ desde: fecha.optional(), hasta: fecha.optional() })
  .refine((d) => !d.desde || !d.hasta || d.desde <= d.hasta, {
    message: "desde no puede ser después de hasta",
    path: ["hasta"],
  });

// ─────────────── Solicitudes ───────────────

// Los tipos de Notificacion que puede crear un cliente
export const TIPOS_SOLICITUD = ["solicitud_cambio_ejercicio", "solicitud_nueva_rutina", "consulta"];

export const crearSolicitudSchema = z.object({
  tipo: z.enum(TIPOS_SOLICITUD, {
    error: `El tipo debe ser uno de: ${TIPOS_SOLICITUD.join(", ")}`,
  }),
  mensaje: z
    .string({ error: "El mensaje es obligatorio" })
    .trim()
    .min(2, "El mensaje debe tener al menos 2 caracteres")
    .max(1000, "El mensaje debe tener máximo 1000 caracteres"),
});

const ESTADOS_ATENCION = ["pendiente", "atendida", "rechazada"];

// GET /solicitudes?estado=pendiente&clienteId=3 (los filtros solo aplican al entrenador)
export const filtroSolicitudesSchema = z.object({
  estado: z
    .enum(ESTADOS_ATENCION, { error: `estado debe ser uno de: ${ESTADOS_ATENCION.join(", ")}` })
    .optional(),
  clienteId: z.coerce.number().int().positive("clienteId debe ser mayor que 0").optional(),
});

// PATCH /solicitudes/:id — el entrenador la atiende o la rechaza (con respuesta opcional)
export const atenderSolicitudSchema = z.object({
  estado: z.enum(["atendida", "rechazada"], {
    error: "estado debe ser 'atendida' o 'rechazada'",
  }),
  respuesta: z
    .string({ error: "respuesta debe ser texto" })
    .trim()
    .min(1, "La respuesta no puede ir vacía")
    .max(1000, "La respuesta debe tener máximo 1000 caracteres")
    .optional(),
});

// ─────────────── Notificaciones ───────────────

// GET /notificaciones?soloNoLeidas=true&limite=20 (los query params llegan como texto)
export const filtroNotificacionesSchema = z.object({
  soloNoLeidas: z
    .enum(["true", "false"], { error: "soloNoLeidas debe ser true o false" })
    .transform((valor) => valor === "true")
    .optional(),
  limite: z.coerce
    .number({ error: "limite debe ser un número" })
    .int("limite debe ser un número entero")
    .min(1, "limite mínimo 1")
    .max(100, "limite máximo 100")
    .optional(),
});

// ─────────────── Cuestionario ───────────────

// Texto opcional: se recorta, y un texto vacío o null borra el dato (queda en null)
const textoOpcional = (max) =>
  z
    .string({ error: "Debe ser texto" })
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((valor) => valor || null)
    .nullable()
    .optional();

export const cuestionarioSchema = z.object({
  objetivo: z
    .string({ error: "El objetivo es obligatorio" })
    .trim()
    .min(2, "El objetivo es obligatorio")
    .max(200, "Máximo 200 caracteres"),
  experiencia: z
    .string({ error: "La experiencia es obligatoria" })
    .trim()
    .min(2, "La experiencia es obligatoria")
    .max(50, "Máximo 50 caracteres"),
  disponibilidad: z
    .string({ error: "La disponibilidad es obligatoria" })
    .trim()
    .min(2, "La disponibilidad es obligatoria")
    .max(200, "Máximo 200 caracteres"),
  equipo: textoOpcional(200),
  lesiones: textoOpcional(500),
  limitaciones: textoOpcional(500),
  observaciones: textoOpcional(500),
});