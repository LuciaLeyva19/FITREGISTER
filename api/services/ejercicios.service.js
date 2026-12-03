import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerEntrenadorId } from "./perfiles.service.js";
import { verificarLimiteEjercicios } from "./planes.service.js";

function ejercicioPublico(ejercicio) {
  const { id, nombre, grupoMuscular, instrucciones, imagenUrl, entrenadorId } = ejercicio;
  return {
    id,
    nombre,
    grupoMuscular,
    instrucciones,
    imagenUrl,
    tipo: entrenadorId ? "personalizado" : "general",
  };
}

// Solo los ejercicios personalizados del propio entrenador se pueden editar o archivar
async function obtenerEjercicioPropio(entrenadorId, id) {
  const ejercicio = await prisma.ejercicio.findFirst({
    where: { id, entrenadorId, archivado: false },
  });
  if (!ejercicio) {
    throw new ErrorApi(404, "Ejercicio no encontrado");
  }
  return ejercicio;
}

// Catálogo visible para el entrenador: los generales + sus personalizados (sin archivados)
export async function listarEjercicios(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  const ejercicios = await prisma.ejercicio.findMany({
    where: { archivado: false, OR: [{ entrenadorId: null }, { entrenadorId }] },
    orderBy: [{ grupoMuscular: "asc" }, { nombre: "asc" }],
  });

  return ejercicios.map(ejercicioPublico);
}

export async function crearEjercicio(usuarioId, datos) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await verificarLimiteEjercicios(entrenadorId);

  const ejercicio = await prisma.ejercicio.create({ data: { ...datos, entrenadorId } });
  return ejercicioPublico(ejercicio);
}

export async function editarEjercicio(usuarioId, id, datos) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await obtenerEjercicioPropio(entrenadorId, id);

  const ejercicio = await prisma.ejercicio.update({ where: { id }, data: datos });
  return ejercicioPublico(ejercicio);
}

// No se borra: las rutinas y los registros que ya lo usan lo siguen necesitando
export async function archivarEjercicio(usuarioId, id) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await obtenerEjercicioPropio(entrenadorId, id);

  await prisma.ejercicio.update({ where: { id }, data: { archivado: true } });
}
