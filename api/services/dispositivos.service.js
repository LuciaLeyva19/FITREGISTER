import { prisma } from "../utils/prisma.js";
import { buscarUsuarioActivo } from "./auth.service.js";

// La app móvil registra el token de Firebase del celular al iniciar sesión (o cuando cambia).
// Si el token ya existía con otra cuenta (otro usuario inició sesión en ese celular), cambia de
// dueño: así nadie recibe las notificaciones de otra cuenta.
export async function registrarDispositivo(usuarioId, { token, plataforma }) {
  await buscarUsuarioActivo(usuarioId);

  const existente = await prisma.dispositivo.findUnique({ where: { token }, select: { id: true } });
  const dispositivo = await prisma.dispositivo.upsert({
    where: { token },
    update: { usuarioId, plataforma },
    create: { usuarioId, token, plataforma },
  });

  return {
    dispositivo: { id: dispositivo.id, plataforma: dispositivo.plataforma, registradoEn: dispositivo.actualizadoEn },
    creado: !existente,
  };
}

// Al cerrar sesión. Solo borra el token si es del usuario; si no existe no pasa nada (idempotente).
export async function eliminarDispositivo(usuarioId, { token }) {
  const { count } = await prisma.dispositivo.deleteMany({ where: { token, usuarioId } });
  return { mensaje: "Dispositivo eliminado", eliminado: count > 0 };
}
