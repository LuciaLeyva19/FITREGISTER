import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerClienteId } from "./perfiles.service.js";
import { TIPOS_SOLICITUD } from "../utils/esquemas.js";

// Las solicitudes del cliente se guardan en la tabla notificaciones (pregunta 3 para Lucía):
// la misma fila es la notificación que verá el entrenador.
function solicitudPublica(notificacion) {
  return {
    id: notificacion.id,
    tipo: notificacion.tipo,
    mensaje: notificacion.mensaje,
    estadoAtencion: notificacion.estadoAtencion,
    leida: notificacion.leida,
    creadaEn: notificacion.creadaEn,
    entrenador: {
      id: notificacion.entrenador.id,
      nombre: notificacion.entrenador.usuario.nombre,
      apellidos: notificacion.entrenador.usuario.apellidos,
    },
  };
}

const incluirEntrenador = { entrenador: { include: { usuario: true } } };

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
    include: incluirEntrenador,
  });

  return solicitudPublica(solicitud);
}

// Historial de solicitudes del cliente (con cualquier entrenador), de la más reciente a la más vieja
export async function listarSolicitudes(usuarioId) {
  const clienteId = await obtenerClienteId(usuarioId);

  const solicitudes = await prisma.notificacion.findMany({
    where: { clienteId, tipo: { in: TIPOS_SOLICITUD } },
    include: incluirEntrenador,
    orderBy: { creadaEn: "desc" },
  });

  return solicitudes.map(solicitudPublica);
}
