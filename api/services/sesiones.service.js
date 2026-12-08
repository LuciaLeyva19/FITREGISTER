import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerClienteId, obtenerEntrenadorId } from "./perfiles.service.js";
import { verificarClienteVinculado } from "./clientes.service.js";
import { obtenerPlan } from "./planes.service.js";
import { buscarRutinaActiva } from "./rutinas.service.js";
import { notificar, nombreDelCliente } from "./notificaciones.service.js";
import { LIMITES_FREE } from "../utils/planes.js";
import {
  aTexto,
  diaDeLaSemana,
  hoy,
  lunesDeLaSemana,
  restarDias,
  semanaDeRutina,
} from "../utils/fechas.js";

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

// Para el historial (cliente y entrenador). Los días de la rutina son sugeridos: si el cliente
// hace la sesión del lunes el jueves, `dia` dice qué sesión completó (lunes) y `fecha` /
// `diaRealizado` cuándo la hizo de verdad (jueves).
function sesionHistorial(sesion, cuentaParaCumplimiento) {
  const fecha = aTexto(sesion.fecha);
  return {
    id: sesion.id,
    fecha,
    diaRealizado: diaDeLaSemana(fecha),
    estado: sesion.estado,
    rutinaDiaId: sesion.rutinaDiaId, // igual que dia.id; atajo que pidió la app móvil
    rutina: { id: sesion.rutina.id, nombre: sesion.rutina.nombre, estado: sesion.rutina.estado },
    // Copia guardada al registrar la sesión: no se pierde aunque la rutina se edite o archive.
    // `id` puede ser null si el entrenador quitó ese día de la rutina después.
    dia: sesion.diaSemana
      ? { id: sesion.rutinaDiaId, diaSemana: sesion.diaSemana, nombre: sesion.diaNombre }
      : null,
    semana: semanaDeRutina(sesion.rutina.fechaInicio, fecha),
    cuentaParaCumplimiento,
    registros: sesion.registros.map((registro) => ({
      id: registro.id,
      rutinaEjercicioId: registro.rutinaEjercicioId,
      numeroSerie: registro.numeroSerie,
      pesoKg: aNumero(registro.pesoKg),
      repeticiones: registro.repeticiones,
      ejercicio: {
        id: registro.ejercicio.id,
        nombre: registro.ejercicio.nombre,
        grupoMuscular: registro.ejercicio.grupoMuscular,
      },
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
      rutina: { select: { id: true, estado: true, entrenadorId: true } },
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
      diaSemana: dia.diaSemana,
      diaNombre: dia.nombre,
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

  // Avisa al entrenador que asignó la rutina
  await notificar({
    entrenadorId: dia.rutina.entrenadorId,
    clienteId,
    tipo: "sesion_completada",
    mensaje: `${await nombreDelCliente(clienteId)} registró su entrenamiento "${dia.nombre}" (${registros.length} ${registros.length === 1 ? "serie" : "series"})`,
  });

  return sesionPublica(sesion);
}

const aDate = (texto) => new Date(`${texto}T00:00:00Z`);

// Lógica común del historial. `filtro` limita las sesiones (cliente y, para el entrenador, sus
// rutinas). `limite` es la fecha más vieja que se puede ver (plan FREE) o null.
//
// cuentaParaCumplimiento: en una misma semana de la rutina, cada sesión (día) cuenta una sola
// vez; si el cliente repite la del lunes, la segunda va en false. Para decidirlo bien aunque
// `desde` caiga a media semana, se leen también los días anteriores de esa semana (solo para
// calcular; no se devuelven).
async function historial(filtro, { desde, hasta } = {}, limite = null) {
  const inicio = [desde, limite].filter(Boolean).sort().at(-1); // la fecha más reciente de las dos
  if (inicio && hasta && hasta < inicio) {
    return [];
  }

  const fecha = {};
  if (inicio) fecha.gte = aDate(lunesDeLaSemana(inicio));
  if (hasta) fecha.lte = aDate(hasta);

  const sesiones = await prisma.sesion.findMany({
    where: { ...filtro, ...(inicio || hasta ? { fecha } : {}) },
    include: {
      rutina: { select: { id: true, nombre: true, estado: true, fechaInicio: true } },
      registros: {
        orderBy: [{ rutinaEjercicioId: "asc" }, { numeroSerie: "asc" }],
        include: { ejercicio: { select: { id: true, nombre: true, grupoMuscular: true } } },
      },
    },
    orderBy: [{ fecha: "asc" }, { id: "asc" }],
  });

  const contadas = new Set();
  const resultado = [];
  for (const sesion of sesiones) {
    const fechaTexto = aTexto(sesion.fecha);
    const clave = `${sesion.rutinaId}-${semanaDeRutina(sesion.rutina.fechaInicio, fechaTexto)}-${sesion.diaSemana}`;
    const cuenta = sesion.estado === "completada" && sesion.diaSemana != null && !contadas.has(clave);
    if (cuenta) contadas.add(clave);

    if (!inicio || fechaTexto >= inicio) {
      resultado.push(sesionHistorial(sesion, cuenta));
    }
  }

  return resultado.reverse(); // de la más reciente a la más vieja
}

// Calendario de la semana (lunes a domingo) del cliente, con su rutina activa.
// Las sesiones "pendientes" no se guardan en la base: se calculan aquí. Un día de entrenamiento
// está "completada" si el cliente ya registró ESA sesión en la semana, aunque haya sido otro
// día (la del lunes hecha el martes cuenta para el lunes); si no, "pendiente".
//   tipo: "entrenamiento" | "descanso" | "fuera_de_rutina" (antes del inicio o después del fin)
//         | "sin_rutina" (no tiene rutina activa)
export async function obtenerSemana(usuarioId, fecha = hoy()) {
  const clienteId = await obtenerClienteId(usuarioId);
  const rutina = await buscarRutinaActiva(clienteId);

  const desde = lunesDeLaSemana(fecha);
  const hasta = restarDias(desde, -6);
  const fechas = Array.from({ length: 7 }, (_, i) => restarDias(desde, -i));

  if (!rutina) {
    return {
      desde, hasta, hoy: hoy(), rutina: null, semana: null,
      dias: fechas.map((f) => ({ fecha: f, diaSemana: diaDeLaSemana(f), tipo: "sin_rutina", estado: null, rutinaDiaId: null, nombre: null, sesion: null })),
    };
  }

  const sesiones = await prisma.sesion.findMany({
    where: { clienteId, rutinaId: rutina.id, estado: "completada", fecha: { gte: aDate(desde), lte: aDate(hasta) } },
    orderBy: [{ fecha: "asc" }, { id: "asc" }],
  });
  // La primera sesión completada de cada día de la rutina en esta semana
  const completadas = new Map();
  for (const sesion of sesiones) {
    if (sesion.diaSemana && !completadas.has(sesion.diaSemana)) completadas.set(sesion.diaSemana, sesion);
  }

  const inicio = aTexto(rutina.fechaInicio);
  const fin = aTexto(rutina.fechaFin);

  const dias = fechas.map((f) => {
    const diaSemana = diaDeLaSemana(f);
    const dia = rutina.dias.find((d) => d.diaSemana === diaSemana);
    const base = { fecha: f, diaSemana, rutinaDiaId: dia?.id ?? null, nombre: dia?.nombre ?? null };

    if (f < inicio || (fin && f > fin)) {
      return { ...base, tipo: "fuera_de_rutina", estado: null, sesion: null };
    }
    if (!dia) {
      return { ...base, tipo: "descanso", estado: null, sesion: null };
    }
    const sesion = completadas.get(diaSemana);
    return {
      ...base,
      tipo: "entrenamiento",
      estado: sesion ? "completada" : "pendiente",
      sesion: sesion ? { id: sesion.id, fecha: aTexto(sesion.fecha) } : null,
    };
  });

  return {
    desde,
    hasta,
    hoy: hoy(),
    rutina: { id: rutina.id, nombre: rutina.nombre, fechaInicio: inicio, fechaFin: fin },
    semana: semanaDeRutina(rutina.fechaInicio, desde),
    dias,
  };
}

// Historial del propio cliente (app móvil)
export async function listarSesiones(usuarioId, filtros) {
  const clienteId = await obtenerClienteId(usuarioId);
  return historial({ clienteId }, filtros);
}

// Historial de un cliente vinculado, para el entrenador (Seguimiento de la PWA).
// Solo ve las sesiones de las rutinas que él asignó, y con plan FREE solo los últimos 30 días
// (los datos más viejos no se borran: vuelven a verse con PRO).
export async function listarSesionesDeCliente(usuarioId, clienteId, filtros) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await verificarClienteVinculado(entrenadorId, clienteId);

  const plan = await obtenerPlan(entrenadorId);
  const historialDesde = plan === "PRO" ? null : restarDias(hoy(), LIMITES_FREE.diasHistorial - 1);

  const sesiones = await historial({ clienteId, rutina: { entrenadorId } }, filtros, historialDesde);
  return { plan, historialDesde, sesiones };
}
