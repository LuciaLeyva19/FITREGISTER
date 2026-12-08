import bcrypt from "bcrypt";
import { prisma } from "../utils/prisma.js";
import { generarToken } from "../utils/jwt.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { TIPOS_SOLICITUD } from "../utils/esquemas.js";
import { notificarClientes } from "../utils/push.js";

// Lo único que sale de la API sobre un usuario. Nunca incluye contrasenaHash
function usuarioPublico(usuario) {
  const { id, nombre, apellidos, correo, rol } = usuario;
  return { id, nombre, apellidos, correo, rol };
}

export async function registrar({ nombre, apellidos, correo, contrasena, rol }) {
  const existente = await prisma.usuario.findUnique({ where: { correo } });
  if (existente) {
    throw new ErrorApi(409, "El correo ya está registrado");
  }

  const contrasenaHash = await bcrypt.hash(contrasena, 10);

  // Escritura anidada: el usuario y su perfil se crean juntos o no se crea ninguno
  const usuario = await prisma.usuario.create({
    data: {
      nombre,
      apellidos,
      correo,
      contrasenaHash,
      rol,
      ...(rol === "entrenador"
        ? { entrenador: { create: {} } }
        : { cliente: { create: {} } }),
    },
  });

  return { token: generarToken(usuario), usuario: usuarioPublico(usuario) };
}

export async function iniciarSesion({ correo, contrasena }) {
  const usuario = await prisma.usuario.findUnique({ where: { correo } });

  // Mismo mensaje en ambos casos para no revelar qué correos existen
  const valida = usuario && (await bcrypt.compare(contrasena, usuario.contrasenaHash));
  if (!valida) {
    throw new ErrorApi(401, "Correo o contraseña incorrectos");
  }

  if (!usuario.activo) {
    throw new ErrorApi(403, "Cuenta desactivada");
  }

  return { token: generarToken(usuario), usuario: usuarioPublico(usuario) };
}

// Para un cliente, el perfil también trae el nombre de su entrenador vinculado y lo principal
// de su cuestionario (la app móvil lo muestra en la pantalla de perfil). Ambos pueden ser null.
export async function obtenerPerfil(id) {
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    include: {
      cliente: {
        include: {
          cuestionario: { select: { objetivo: true, experiencia: true } },
          vinculos: {
            where: { estado: "activo" },
            take: 1,
            include: { entrenador: { include: { usuario: true } } },
          },
        },
      },
    },
  });
  if (!usuario) {
    throw new ErrorApi(404, "Usuario no encontrado");
  }
  if (!usuario.activo) {
    throw new ErrorApi(401, "Cuenta desactivada");
  }

  if (usuario.rol !== "cliente" || !usuario.cliente) {
    return usuarioPublico(usuario);
  }

  const entrenador = usuario.cliente.vinculos[0]?.entrenador.usuario;
  return {
    ...usuarioPublico(usuario),
    entrenador: entrenador ? `${entrenador.nombre} ${entrenador.apellidos}` : null,
    cuestionario: usuario.cliente.cuestionario ?? null,
  };
}

// ─────────────── Mi cuenta (ambos roles) ───────────────

// El token sigue siendo válido aunque la cuenta se desactive, así que se revisa en cada acción
export async function buscarUsuarioActivo(id) {
  const usuario = await prisma.usuario.findUnique({ where: { id } });
  if (!usuario) {
    throw new ErrorApi(404, "Usuario no encontrado");
  }
  if (!usuario.activo) {
    throw new ErrorApi(401, "Cuenta desactivada");
  }
  return usuario;
}

// 400 y no 401: el usuario sí tiene sesión; un 401 haría que el front lo saque de la app
async function exigirContrasena(usuario, contrasena, campo) {
  const valida = await bcrypt.compare(contrasena, usuario.contrasenaHash);
  if (!valida) {
    throw new ErrorApi(400, "La contraseña es incorrecta", [{ campo, mensaje: "La contraseña es incorrecta" }]);
  }
}

export async function editarPerfil(usuarioId, { nombre, apellidos, correo, contrasenaActual }) {
  const usuario = await buscarUsuarioActivo(usuarioId);

  const cambiaCorreo = correo !== undefined && correo !== usuario.correo;
  if (cambiaCorreo) {
    if (!contrasenaActual) {
      throw new ErrorApi(400, "Para cambiar el correo escribe tu contraseña actual", [
        { campo: "contrasenaActual", mensaje: "Para cambiar el correo escribe tu contraseña actual" },
      ]);
    }
    await exigirContrasena(usuario, contrasenaActual, "contrasenaActual");

    const ocupado = await prisma.usuario.findUnique({ where: { correo }, select: { id: true } });
    if (ocupado) {
      throw new ErrorApi(409, "El correo ya está registrado");
    }
  }

  // Si dos cuentas piden el mismo correo a la vez, el índice único da P2002 → 409 en errores.js
  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { nombre, apellidos, ...(cambiaCorreo ? { correo } : {}) },
  });

  return obtenerPerfil(usuarioId);
}

export async function cambiarContrasena(usuarioId, { contrasenaActual, contrasenaNueva }) {
  const usuario = await buscarUsuarioActivo(usuarioId);
  await exigirContrasena(usuario, contrasenaActual, "contrasenaActual");

  const contrasenaHash = await bcrypt.hash(contrasenaNueva, 10);
  await prisma.usuario.update({ where: { id: usuarioId }, data: { contrasenaHash } });

  return { mensaje: "Contraseña actualizada" };
}

// "Eliminar cuenta" = desactivarla (regla del proyecto: los usuarios no se borran).
// No se borra ningún dato: el historial de sesiones se conserva para el cliente.
// Entrenador: sus clientes quedan desvinculados (pueden unirse a otro entrenador), sus rutinas
//   activas pasan a finalizada, sus solicitudes pendientes se rechazan con aviso y su código
//   de vinculación deja de servir.
// Cliente: se desvincula de su entrenador y su rutina activa pasa a finalizada.
// El correo sigue ocupado: no se puede registrar otra cuenta con él.
export async function desactivarCuenta(usuarioId, { contrasena }) {
  const usuario = await buscarUsuarioActivo(usuarioId);
  await exigirContrasena(usuario, contrasena, "contrasena");

  const ahora = new Date();

  const resultado = await prisma.$transaction(
    async (tx) => {
      const perfil =
        usuario.rol === "entrenador"
          ? await tx.entrenador.findUnique({ where: { usuarioId }, select: { id: true } })
          : await tx.cliente.findUnique({ where: { usuarioId }, select: { id: true } });
      const dePerfil = usuario.rol === "entrenador" ? { entrenadorId: perfil?.id } : { clienteId: perfil?.id };

      // Para avisarles por push a los clientes de un entrenador que cierra su cuenta
      const clientesAvisar =
        perfil && usuario.rol === "entrenador"
          ? (
              await tx.vinculo.findMany({
                where: { entrenadorId: perfil.id, estado: "activo" },
                select: { clienteId: true },
              })
            ).map((v) => v.clienteId)
          : [];

      let vinculosCerrados = 0;
      let rutinasFinalizadas = 0;
      let solicitudesRechazadas = 0;

      if (perfil) {
        ({ count: vinculosCerrados } = await tx.vinculo.updateMany({
          where: { ...dePerfil, estado: "activo" },
          data: { estado: "desvinculado", desvinculadoEn: ahora },
        }));
        ({ count: rutinasFinalizadas } = await tx.rutina.updateMany({
          where: { ...dePerfil, estado: "activa" },
          data: { estado: "finalizada" },
        }));

        if (usuario.rol === "entrenador") {
          ({ count: solicitudesRechazadas } = await tx.notificacion.updateMany({
            where: { entrenadorId: perfil.id, tipo: { in: TIPOS_SOLICITUD }, estadoAtencion: "pendiente" },
            data: {
              estadoAtencion: "rechazada",
              respuesta: "Tu entrenador cerró su cuenta",
              atendidaEn: ahora,
              leida: true,
            },
          }));
          await tx.entrenador.update({ where: { id: perfil.id }, data: { codigoVinculacion: null } });
        }
      }

      // Sin sesión ya no debe recibir push en sus celulares
      await tx.dispositivo.deleteMany({ where: { usuarioId } });
      await tx.usuario.update({ where: { id: usuarioId }, data: { activo: false } });

      const resumen =
        usuario.rol === "entrenador"
          ? { clientesDesvinculados: vinculosCerrados, rutinasFinalizadas, solicitudesRechazadas }
          : { entrenadorDesvinculado: vinculosCerrados > 0, rutinasFinalizadas };
      return { resumen, clientesAvisar };
    },
    { maxWait: 10000, timeout: 20000 }
  );

  notificarClientes(resultado.clientesAvisar, {
    titulo: "Tu entrenador cerró su cuenta",
    cuerpo: "Ya no tienes entrenador vinculado. Tu historial de entrenamientos se conserva.",
    datos: { tipo: "entrenador_desvinculado" },
  });
  return { mensaje: "Cuenta eliminada", resumen: resultado.resumen };
}
