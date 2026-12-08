import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerClienteId, obtenerEntrenadorId } from "./perfiles.service.js";
import { TIPOS_SOLICITUD } from "../utils/esquemas.js";
import { notificarClientes, recortar } from "../utils/push.js";

// Las solicitudes del cliente se guardan en la tabla notificaciones (pregunta 3 para Lucía):
// la misma fila es la notificación que verá el entrenador.
function solicitudPublica(notificacion) {
  return {
    id: notificacion.id,
    tipo: notificacion.tipo,
    mensaje: notificacion.mensaje,
    estadoAtencion: notificacion.estadoAtencion,
    respuesta: notificacion.respuesta,
    atendidaEn: notificacion.atendidaEn,
    leida: notificacion.leida,
    creadaEn: notificacion.creadaEn,
    entrenador: {
      id: notificacion.entrenador.id,
      nombre: notificacion.entrenador.usuario.nombre,
      apellidos: notificacion.entrenador.usuario.apellidos,
    },
    // null si el cliente borró su cuenta
    cliente: notificacion.cliente
      ? {
          id: notificacion.cliente.id,
          nombre: notificacion.cliente.usuario.nombre,
          apellidos: notificacion.cliente.usuario.apellidos,
        }
      : null,
  };
}

const incluirPersonas = {
  entrenador: { include: { usuario: true } },
  cliente: { include: { usuario: true } },
};

// ─────────────── Cliente ───────────────

// El cliente manda una consulta o solicitud a su entrenador vinculado
export async function crearSolicitud(usuarioId, { tipo, mensaje }) {
  const clienteId = await obtenerClienteId(usuarioId);

  const vinculo = await prisma.vinculo.findFirst({
    where: { clienteId, estado: "activo" },
    select: { entrenadorId: true },
  });
  if (!vinculo) {
    throw new ErrorApi(400, "Necesitas un entrenador vinculado para enviar solicitudes");
  }

  const solicitud = await prisma.notificacion.create({
    data: {
      entrenadorId: vinculo.entrenadorId,
      clienteId,
      tipo,
      mensaje,
      estadoAtencion: "pendiente",
    },
    include: incluirPersonas,
  });

  return solicitudPublica(solicitud);
}

// ─────────────── Ambos roles ───────────────

// Cliente: su historial de solicitudes (con cualquier entrenador).
// Entrenador: las que le enviaron sus clientes, con filtros por estado y cliente.
// Primero las pendientes, luego de la más reciente a la más vieja.
export async function listarSolicitudes(usuario, { estado, clienteId } = {}) {
  const where = { tipo: { in: TIPOS_SOLICITUD } };

  if (usuario.rol === "cliente") {
    where.clienteId = await obtenerClienteId(usuario.id);
  } else {
    where.entrenadorId = await obtenerEntrenadorId(usuario.id);
    if (estado) where.estadoAtencion = estado;
    if (clienteId) where.clienteId = clienteId;
  }

  const solicitudes = await prisma.notificacion.findMany({
    where,
    include: incluirPersonas,
    orderBy: [{ estadoAtencion: "asc" }, { creadaEn: "desc" }], // el enum empieza en "pendiente"
  });

  return solicitudes.map(solicitudPublica);
}

// ─────────────── Entrenador ───────────────

// Atiende o rechaza una solicitud pendiente. Solo se responde una vez: así el cliente
// no ve cambiar la respuesta después. También la marca como leída en la campana.
export async function atenderSolicitud(usuarioId, id, { estado, respuesta }) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  const solicitud = await prisma.notificacion.findFirst({
    where: { id, entrenadorId, tipo: { in: TIPOS_SOLICITUD } },
  });
  if (!solicitud) {
    throw new ErrorApi(404, "Solicitud no encontrada");
  }

  // updateMany con estadoAtencion "pendiente": si dos peticiones llegan juntas, solo una la cambia
  const { count } = await prisma.notificacion.updateMany({
    where: { id, estadoAtencion: "pendiente" },
    data: { estadoAtencion: estado, respuesta: respuesta ?? null, atendidaEn: new Date(), leida: true },
  });
  if (count === 0) {
    throw new ErrorApi(409, `La solicitud ya fue ${solicitud.estadoAtencion}`);
  }

  const actualizada = await prisma.notificacion.findUnique({ where: { id }, include: incluirPersonas });

  notificarClientes([actualizada.clienteId], {
    titulo: estado === "atendida" ? "Tu entrenador respondió tu solicitud" : "Tu entrenador rechazó tu solicitud",
    cuerpo: recortar(respuesta ?? `Sobre: "${actualizada.mensaje}"`),
    datos: { tipo: "solicitud_respondida", solicitudId: id, estado },
  });
  return solicitudPublica(actualizada);
}
