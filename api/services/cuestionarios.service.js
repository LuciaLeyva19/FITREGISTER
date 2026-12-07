import { prisma } from "../utils/prisma.js";
import { obtenerClienteId } from "./perfiles.service.js";
import { notificar, nombreDelCliente } from "./notificaciones.service.js";

function cuestionarioPublico(c) {
  return {
    objetivo: c.objetivo,
    experiencia: c.experiencia,
    disponibilidad: c.disponibilidad,
    equipo: c.equipo,
    lesiones: c.lesiones,
    limitaciones: c.limitaciones,
    observaciones: c.observaciones,
    actualizadoEn: c.actualizadoEn,
  };
}

// Crea el cuestionario del cliente o, si ya tenía uno, lo actualiza (relación 1 a 1).
// Los campos opcionales que no se manden se quedan como estaban; mandar null los borra.
export async function guardarCuestionario(usuarioId, datos) {
  const clienteId = await obtenerClienteId(usuarioId);

  const existente = await prisma.cuestionario.findUnique({ where: { clienteId }, select: { id: true } });

  const cuestionario = await prisma.cuestionario.upsert({
    where: { clienteId },
    update: { ...datos },
    create: { clienteId, ...datos },
  });

  // Avisa al entrenador vinculado (si tiene)
  const vinculo = await prisma.vinculo.findFirst({
    where: { clienteId, estado: "activo" },
    select: { entrenadorId: true },
  });
  if (vinculo) {
    const nombre = await nombreDelCliente(clienteId);
    await notificar({
      entrenadorId: vinculo.entrenadorId,
      clienteId,
      tipo: "cuestionario_completado",
      mensaje: existente ? `${nombre} actualizó su cuestionario` : `${nombre} completó su cuestionario inicial`,
    });
  }

  return { cuestionario: cuestionarioPublico(cuestionario), creado: !existente };
}

// El cuestionario del cliente, o null si todavía no lo llena
export async function obtenerMiCuestionario(usuarioId) {
  const clienteId = await obtenerClienteId(usuarioId);
  const cuestionario = await prisma.cuestionario.findUnique({ where: { clienteId } });
  return cuestionario ? cuestionarioPublico(cuestionario) : null;
}