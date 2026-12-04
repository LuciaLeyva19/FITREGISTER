import bcrypt from "bcrypt";
import { prisma } from "../utils/prisma.js";
import { generarToken } from "../utils/jwt.js";
import { ErrorApi } from "../utils/ErrorApi.js";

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
