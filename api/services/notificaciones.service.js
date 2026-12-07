import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerEntrenadorId } from "./perfiles.service.js";

// El título no se guarda en la base: sale del tipo (así se puede cambiar sin migrar datos)
const TITULOS = {
  nuevo_cliente: "Nuevo cliente vinculado",
  cuestionario_completado: "Cuestionario del cliente",
  sesion_completada: "Entrenamiento registrado",
  solicitud_cambio_ejercicio: "Solicitud de cambio de ejercicio",
  solicitud_nueva_rutina: "Solicitud de nueva rutina",
  consulta: "Nueva consulta",
  plan_por_vencer: "Tu plan Pro está por vencer",
  plan_vencido: "Tu plan Pro venció",
};

function notificacionPublica(n) {
  return {
    id: n.id,
    tipo: n.tipo,
    titulo: TITULOS[n.tipo] ?? "Notificación",
    mensaje: n.mensaje,
    fecha: n.creadaEn,
    leida: n.leida,
    // Solo tiene sentido en solicitudes y consultas (pendiente / atendida / rechazada)
    estadoAtencion: n.estadoAtencion,
    clienteId: n.clienteId,
    cliente: n.cliente
      ? { id: n.cliente.id, nombre: n.cliente.usuario.nombre, apellidos: n.cliente.usuario.apellidos }
      : null,
  };
}

const incluirCliente = { cliente: { include: { usuario: { select: { nombre: true, apellidos: true } } } } };

const nombreCompleto = (usuario) => `${usuario.nombre} ${usuario.apellidos}`;

// ─────────────── Generación automática ───────────────

// Crea una notificación para el entrenador. Nunca lanza error: si falla, solo se registra,
// porque una notificación no debe tumbar la acción del cliente (vincularse, guardar su sesión...).
export async function notificar({ entrenadorId, clienteId = null, tipo, mensaje }) {
  try {
    await prisma.notificacion.create({ data: { entrenadorId, clienteId, tipo, mensaje } });
  } catch (error) {
    console.error("No se pudo crear la notificación:", error);
  }
}

// Nombre del cliente para armar el mensaje ("Luis Pérez completó su cuestionario")
export async function nombreDelCliente(clienteId) {
  const cliente = await prisma.cliente.findUnique({
    where: { id: clienteId },
    include: { usuario: { select: { nombre: true, apellidos: true } } },
  });
  return cliente ? nombreCompleto(cliente.usuario) : "Un cliente";
}

// ─────────────── Entrenador (campanita de la PWA) ───────────────

// Las notificaciones del entrenador, de la más reciente a la más vieja, y cuántas no ha leído
export async function listarNotificaciones(usuarioId, { soloNoLeidas = false, limite = 50 } = {}) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  const [notificaciones, noLeidas] = await Promise.all([
    prisma.notificacion.findMany({
      where: { entrenadorId, ...(soloNoLeidas ? { leida: false } : {}) },
      include: incluirCliente,
      orderBy: [{ creadaEn: "desc" }, { id: "desc" }],
      take: limite,
    }),
    prisma.notificacion.count({ where: { entrenadorId, leida: false } }),
  ]);

  return { noLeidas, notificaciones: notificaciones.map(notificacionPublica) };
}

export async function marcarLeida(usuarioId, id) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  // Solo las suyas; si es de otro entrenador, 404 (no se revela que existe)
  const { count } = await prisma.notificacion.updateMany({
    where: { id, entrenadorId },
    data: { leida: true },
  });
  if (count === 0) {
    throw new ErrorApi(404, "Notificación no encontrada");
  }

  const notificacion = await prisma.notificacion.findUnique({ where: { id }, include: incluirCliente });
  return notificacionPublica(notificacion);
}

export async function marcarTodasLeidas(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  const { count } = await prisma.notificacion.updateMany({
    where: { entrenadorId, leida: false },
    data: { leida: true },
  });
  return count;
}
