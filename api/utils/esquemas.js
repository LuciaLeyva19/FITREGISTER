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
  imagenUrl: z.url("La imagen debe ser una URL válida").optional(),
};

export const crearEjercicioSchema = z.object(camposEjercicio);

export const editarEjercicioSchema = z
  .object(camposEjercicio)
  .partial()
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
  .extend({ clienteId: idPositivo("clienteId") })
  .refine(...fechasEnOrden);

// Al editar no se puede cambiar de cliente; los días se reemplazan completos
export const editarRutinaSchema = camposRutina.refine(...fechasEnOrden);

export const filtroRutinasSchema = z.object({
  clienteId: z.coerce.number().int().positive("clienteId debe ser mayor que 0").optional(),
});

// GET /rutinas/hoy?fecha=AAAA-MM-DD (opcional: para ver otro día; por defecto, hoy)
export const consultaDiaSchema = z.object({ fecha: fecha.optional() });
