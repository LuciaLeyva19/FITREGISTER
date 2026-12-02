import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerClienteId } from "./perfiles.service.js";
import { aTexto, hoy } from "../utils/fechas.js";

// Prisma regresa los Decimal como objeto; aquí se convierten a número
const aNumero = (valor) => (valor == null ? null : Number(valor));

function sesionPublica(sesion) {
  return {
    id: sesion.id,
    rutinaId: sesion.rutinaId,
    rutinaDiaId: sesion.rutinaDiaId,
    fecha: aTexto(sesion.fecha),
    estado: sesion.estado,
    registros: sesion.registros.map((registro) => ({
      id: registro.id,
      rutinaEjercicioId: registro.rutinaEjercicioId,
      ejercicioId: registro.ejercicioId,
      numeroSerie: registro.numeroSerie,
      pesoKg: aNumero(registro.pesoKg),
      repeticiones: registro.repeticiones,
    })),
  };
}

const datosInvalidos = (campo, mensaje) =>
  new ErrorApi(400, "Datos inválidos", [{ campo, mensaje }]);

// Guarda lo que el cliente entrenó: una sesión "completada" con todas sus series
export async function crearSesion(usuarioId, { rutinaDiaId, registros }) {
  const clienteId = await obtenerClienteId(usuarioId);

  // El día debe ser de una rutina de ESTE cliente; si no, 404 (como en el resto de la API)
  const dia = await prisma.rutinaDia.findFirst({
    where: { id: rutinaDiaId, rutina: { clienteId } },
    include: {
      rutina: { select: { id: true, estado: true } },
      ejercicios: { select: { id: true, ejercicioId: true } },
    },
  });
  if (!dia) {
    throw new ErrorApi(404, "Día de rutina no encontrado");
  }
  if (dia.rutina.estado !== "activa") {
    throw new ErrorApi(400, "Esta rutina ya no está activa");
  }

  // Cada serie debe corresponder a un ejercicio de ESE día
  // (rutinaEjercicioId -> ejercicioId de la rutina)
  const asignados = new Map(dia.ejercicios.map((e) => [e.id, e.ejercicioId]));
  const ejerciciosDelDia = new Set(asignados.values());

  registros.forEach((registro, i) => {
    if (registro.rutinaEjercicioId != null) {
      if (!asignados.has(registro.rutinaEjercicioId)) {
        throw datosInvalidos(`registros.${i}.rutinaEjercicioId`, "No pertenece a ese día de la rutina");
      }
      if (asignados.get(registro.rutinaEjercicioId) !== registro.ejercicioId) {
        throw datosInvalidos(`registros.${i}.ejercicioId`, "No corresponde a ese rutinaEjercicioId");
      }
    } else if (!ejerciciosDelDia.has(registro.ejercicioId)) {
      throw datosInvalidos(`registros.${i}.ejercicioId`, "El ejercicio no está en ese día de la rutina");
    }
  });

  // Una sola escritura anidada = una sola transacción: o se guarda la sesión con TODAS sus
  // series, o no se guarda nada. La fecha es la de hoy en la zona horaria del gimnasio
  // (con new Date() en UTC, después de las 5 p. m. en Sonora se guardaría el día siguiente).
  const sesion = await prisma.sesion.create({
    data: {
      clienteId,
      rutinaId: dia.rutina.id,
      rutinaDiaId: dia.id,
      fecha: new Date(`${hoy()}T00:00:00Z`),
      estado: "completada",
      registros: {
        createMany: {
          data: registros.map((registro) => ({
            ejercicioId: registro.ejercicioId,
            rutinaEjercicioId: registro.rutinaEjercicioId ?? null,
            numeroSerie: registro.numeroSerie,
            pesoKg: registro.pesoKg ?? null,
            repeticiones: registro.repeticiones,
          })),
        },
      },
    },
    include: { registros: { orderBy: { id: "asc" } } },
  });

  return sesionPublica(sesion);
}
