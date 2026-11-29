import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";

// El token trae el id del USUARIO; las tablas de vínculos, rutinas, etc. usan el id del PERFIL
// (entrenadores.id o clientes.id). Estas funciones hacen esa traducción.

export async function obtenerEntrenadorId(usuarioId) {
  const entrenador = await prisma.entrenador.findUnique({
    where: { usuarioId },
    select: { id: true },
  });
  if (!entrenador) {
    throw new ErrorApi(403, "Tu cuenta no tiene perfil de entrenador");
  }
  return entrenador.id;
}

export async function obtenerClienteId(usuarioId) {
  const cliente = await prisma.cliente.findUnique({
    where: { usuarioId },
    select: { id: true },
  });
  if (!cliente) {
    throw new ErrorApi(403, "Tu cuenta no tiene perfil de cliente");
  }
  return cliente.id;
}
