import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerEntrenadorId } from "./perfiles.service.js";
import { obtenerPlan } from "./planes.service.js";
import { LIMITES_FREE, DIAS_PRUEBA_PRO } from "../utils/planes.js";

const UN_DIA = 24 * 60 * 60 * 1000;

// Lo que ve la pantalla de planes: el plan vigente, su vencimiento y cuánto lleva usado de
// los límites del plan gratuito. Sin fila en suscripciones = FREE (nunca ha activado nada).
async function suscripcionPublica(entrenadorId) {
  // obtenerPlan también pasa a FREE/vencida un PRO cuya fecha ya pasó
  const plan = await obtenerPlan(entrenadorId);
  const [suscripcion, clientes, ejercicios] = await Promise.all([
    prisma.suscripcion.findUnique({ where: { entrenadorId } }),
    prisma.vinculo.count({ where: { entrenadorId, estado: "activo" } }),
    prisma.ejercicio.count({ where: { entrenadorId, archivado: false } }),
  ]);

  const esPro = plan === "PRO";
  const vence = esPro ? suscripcion?.fechaVencimiento ?? null : null;

  return {
    plan,
    estado: suscripcion?.estado ?? "activa",
    fechaInicio: suscripcion?.fechaInicio ?? null,
    fechaVencimiento: suscripcion?.fechaVencimiento ?? null,
    diasRestantes: vence ? Math.max(0, Math.ceil((vence - Date.now()) / UN_DIA)) : null,
    pruebaUtilizada: suscripcion?.pruebaUtilizada ?? false,
    puedeActivarPrueba: !esPro && !(suscripcion?.pruebaUtilizada ?? false),
    limites: {
      clientes: { usados: clientes, maximo: esPro ? null : LIMITES_FREE.clientes },
      ejerciciosPersonalizados: { usados: ejercicios, maximo: esPro ? null : LIMITES_FREE.ejerciciosPersonalizados },
      diasHistorial: esPro ? null : LIMITES_FREE.diasHistorial,
    },
  };
}

export async function obtenerSuscripcion(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  return suscripcionPublica(entrenadorId);
}

// Activa la prueba gratuita de Pro (30 días, sin cobro). Solo una vez por entrenador:
// pruebaUtilizada nunca vuelve a false. Al vencer, obtenerPlan lo regresa a FREE sin borrar datos.
export async function activarPruebaPro(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  const plan = await obtenerPlan(entrenadorId);
  if (plan === "PRO") {
    throw new ErrorApi(409, "Ya tienes el plan Pro activo");
  }

  const ahora = new Date();
  const datosPro = {
    plan: "PRO",
    estado: "activa",
    fechaInicio: ahora,
    fechaVencimiento: new Date(ahora.getTime() + DIAS_PRUEBA_PRO * UN_DIA),
    pruebaUtilizada: true,
  };

  const existente = await prisma.suscripcion.findUnique({ where: { entrenadorId } });
  if (existente) {
    // El filtro pruebaUtilizada: false hace la revisión y el cambio en un solo paso,
    // así dos clics al mismo tiempo no activan la prueba dos veces
    const { count } = await prisma.suscripcion.updateMany({
      where: { entrenadorId, pruebaUtilizada: false },
      data: datosPro,
    });
    if (count === 0) {
      throw new ErrorApi(409, "Ya usaste tu prueba gratuita de Pro");
    }
  } else {
    // entrenadorId es único: si otra petición la creó primero, Prisma lanza P2002 → 409
    await prisma.suscripcion.create({ data: { entrenadorId, ...datosPro } });
  }

  return suscripcionPublica(entrenadorId);
}
