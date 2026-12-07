import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { LIMITES_FREE } from "../utils/planes.js";

// Plan vigente del entrenador: "FREE" o "PRO".
// Sin suscripción guardada = FREE. Si el PRO ya venció, se pasa a FREE en ese momento
// (así no hace falta un proceso que revise vencimientos cada noche).
export async function obtenerPlan(entrenadorId) {
  const suscripcion = await prisma.suscripcion.findUnique({ where: { entrenadorId } });
  if (!suscripcion) return "FREE";

  const vencio =
    suscripcion.plan === "PRO" &&
    suscripcion.fechaVencimiento &&
    suscripcion.fechaVencimiento < new Date();

  if (vencio) {
    await prisma.suscripcion.update({
      where: { id: suscripcion.id },
      data: { plan: "FREE", estado: "vencida" },
    });
    return "FREE";
  }

  return suscripcion.plan;
}

// db permite usarla dentro de una transacción (tx)
export async function verificarLimiteClientes(entrenadorId, db = prisma) {
  if ((await obtenerPlan(entrenadorId)) === "PRO") return;

  const vinculados = await db.vinculo.count({ where: { entrenadorId, estado: "activo" } });
  if (vinculados >= LIMITES_FREE.clientes) {
    throw new ErrorApi(
      403,
      `El entrenador alcanzó el límite de ${LIMITES_FREE.clientes} clientes del plan gratuito`
    );
  }
}

// Solo cuentan los ejercicios personalizados que no están archivados
export async function verificarLimiteEjercicios(entrenadorId) {
  if ((await obtenerPlan(entrenadorId)) === "PRO") return;

  const propios = await prisma.ejercicio.count({ where: { entrenadorId, archivado: false } });
  if (propios >= LIMITES_FREE.ejerciciosPersonalizados) {
    throw new ErrorApi(
      403,
      `El plan gratuito permite máximo ${LIMITES_FREE.ejerciciosPersonalizados} ejercicios personalizados`
    );
  }
}
