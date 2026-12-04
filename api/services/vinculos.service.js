import { randomInt } from "node:crypto";
import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerEntrenadorId, obtenerClienteId } from "./perfiles.service.js";
import { verificarLimiteClientes } from "./planes.service.js";
import { notificar, nombreDelCliente } from "./notificaciones.service.js";

// Sin 0/O ni 1/I/L para que el código no se confunda al dictarlo o escribirlo
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LARGO_CODIGO = 8;

function generarCodigo() {
  let codigo = "";
  for (let i = 0; i < LARGO_CODIGO; i++) {
    codigo += ALFABETO[randomInt(ALFABETO.length)];
  }
  return codigo;
}

function entrenadorPublico(entrenador, vinculo) {
  const { nombre, apellidos, correo, telefono, fotoUrl } = entrenador.usuario;
  return {
    id: entrenador.id,
    nombre,
    apellidos,
    correo,
    telefono,
    fotoUrl,
    vinculadoEn: vinculo?.vinculadoEn ?? null,
  };
}

// Crea el vínculo validando las reglas: un solo entrenador activo por cliente y límite del plan.
// Lo usan las dos formas de vincular: el entrenador por correo y el cliente por código.
export async function crearVinculo(entrenadorId, clienteId, mensajeSiYaTiene) {
  return prisma.$transaction(async (tx) => {
    const activo = await tx.vinculo.findFirst({ where: { clienteId, estado: "activo" } });
    if (activo) {
      throw new ErrorApi(
        409,
        activo.entrenadorId === entrenadorId
          ? "El cliente ya está vinculado con este entrenador"
          : mensajeSiYaTiene
      );
    }

    await verificarLimiteClientes(entrenadorId, tx);

    return tx.vinculo.create({ data: { entrenadorId, clienteId } });
  });
}

// ─────────────── Entrenador ───────────────

// Regresa el código del entrenador; si todavía no tiene, lo genera
export async function obtenerCodigo(usuarioId) {
  const entrenador = await prisma.entrenador.findUnique({ where: { usuarioId } });
  if (!entrenador) {
    throw new ErrorApi(403, "Tu cuenta no tiene perfil de entrenador");
  }
  return entrenador.codigoVinculacion ?? regenerarCodigo(usuarioId);
}

// Genera un código nuevo (el anterior deja de servir; los vínculos existentes no cambian)
export async function regenerarCodigo(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  // El código es @unique; si por azar ya existe, se intenta con otro
  for (let intento = 0; intento < 5; intento++) {
    try {
      const entrenador = await prisma.entrenador.update({
        where: { id: entrenadorId },
        data: { codigoVinculacion: generarCodigo() },
      });
      return entrenador.codigoVinculacion;
    } catch (error) {
      if (error.code !== "P2002") throw error;
    }
  }
  throw new Error("No se pudo generar un código de vinculación único");
}

// ─────────────── Cliente ───────────────

export async function vincularPorCodigo(usuarioId, codigo) {
  const clienteId = await obtenerClienteId(usuarioId);

  const entrenador = await prisma.entrenador.findUnique({
    where: { codigoVinculacion: codigo },
    include: { usuario: true },
  });
  if (!entrenador || !entrenador.usuario.activo) {
    throw new ErrorApi(404, "Código de vinculación no válido");
  }

  const vinculo = await crearVinculo(
    entrenador.id,
    clienteId,
    "Ya tienes un entrenador vinculado"
  );

  // Solo cuando el cliente se vincula solo (por código). Si el entrenador lo agrega por
  // correo no se le avisa: lo acaba de hacer él.
  await notificar({
    entrenadorId: entrenador.id,
    clienteId,
    tipo: "nuevo_cliente",
    mensaje: `${await nombreDelCliente(clienteId)} se vinculó contigo con tu código`,
  });

  return entrenadorPublico(entrenador, vinculo);
}

export async function obtenerMiEntrenador(usuarioId) {
  const clienteId = await obtenerClienteId(usuarioId);

  const vinculo = await prisma.vinculo.findFirst({
    where: { clienteId, estado: "activo" },
    include: { entrenador: { include: { usuario: true } } },
  });

  return vinculo ? entrenadorPublico(vinculo.entrenador, vinculo) : null;
}
