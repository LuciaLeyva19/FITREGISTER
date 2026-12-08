import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { obtenerEntrenadorId } from "./perfiles.service.js";
import { crearVinculo } from "./vinculos.service.js";
import { notificarClientes } from "../utils/push.js";

function clientePublico(cliente, vinculo) {
  const { nombre, apellidos, correo, telefono, fotoUrl } = cliente.usuario;
  return {
    id: cliente.id,
    nombre,
    apellidos,
    correo,
    telefono,
    fotoUrl,
    vinculadoEn: vinculo.vinculadoEn,
  };
}

// Regla: un entrenador solo accede a sus clientes con vínculo ACTIVO.
// Responde 404 (y no 403) para no revelar si el cliente existe con otro entrenador.
export async function verificarClienteVinculado(entrenadorId, clienteId) {
  const vinculo = await prisma.vinculo.findFirst({
    where: { entrenadorId, clienteId, estado: "activo" },
    include: { cliente: { include: { usuario: true, cuestionario: true } } },
  });
  if (!vinculo) {
    throw new ErrorApi(404, "Cliente no encontrado");
  }
  return vinculo;
}

export async function listarClientes(usuarioId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  const vinculos = await prisma.vinculo.findMany({
    where: { entrenadorId, estado: "activo" },
    include: { cliente: { include: { usuario: true } } },
    orderBy: { vinculadoEn: "desc" },
  });

  return vinculos.map((vinculo) => clientePublico(vinculo.cliente, vinculo));
}

// El entrenador agrega a un cliente que ya tiene cuenta, usando su correo
export async function vincularPorCorreo(usuarioId, correo) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  const usuario = await prisma.usuario.findUnique({
    where: { correo },
    include: { cliente: true },
  });
  if (!usuario || !usuario.cliente || !usuario.activo) {
    throw new ErrorApi(404, "No existe un cliente registrado con ese correo");
  }

  const vinculo = await crearVinculo(
    entrenadorId,
    usuario.cliente.id,
    "El cliente ya tiene otro entrenador vinculado"
  );
  return clientePublico({ ...usuario.cliente, usuario }, vinculo);
}

export async function obtenerCliente(usuarioId, clienteId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  const { cliente, ...vinculo } = await verificarClienteVinculado(entrenadorId, clienteId);

  const c = cliente.cuestionario;
  return {
    ...clientePublico(cliente, vinculo),
    fechaNacimiento: cliente.fechaNacimiento?.toISOString().slice(0, 10) ?? null,
    sexo: cliente.sexo,
    estaturaCm: cliente.estaturaCm,
    pesoKg: cliente.pesoKg == null ? null : Number(cliente.pesoKg),
    cuestionario: c
      ? {
          objetivo: c.objetivo,
          experiencia: c.experiencia,
          disponibilidad: c.disponibilidad,
          equipo: c.equipo,
          lesiones: c.lesiones,
          limitaciones: c.limitaciones,
          observaciones: c.observaciones,
        }
      : null,
  };
}

// Desvincular no borra nada: el vínculo queda como "desvinculado" y la rutina activa
// de este entrenador con ese cliente pasa a "finalizada" (el historial se conserva)
export async function desvincularCliente(usuarioId, clienteId) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  const vinculo = await verificarClienteVinculado(entrenadorId, clienteId);

  await prisma.$transaction([
    prisma.vinculo.update({
      where: { id: vinculo.id },
      data: { estado: "desvinculado", desvinculadoEn: new Date() },
    }),
    prisma.rutina.updateMany({
      where: { entrenadorId, clienteId, estado: "activa" },
      data: { estado: "finalizada" },
    }),
  ]);

  notificarClientes([clienteId], {
    titulo: "Ya no estás vinculado con tu entrenador",
    cuerpo: "Si quieres seguir entrenando, pide el código de vinculación a tu nuevo entrenador.",
    datos: { tipo: "entrenador_desvinculado" },
  });
}
