// Utilidades para las pruebas de integración.
// La base de Neon es COMPARTIDA: las pruebas solo crean usuarios con correo "test_..."
// y al terminar borran únicamente lo que ellas crearon.
import { prisma } from "../../utils/prisma.js";

export const CONTRASENA = "Segura123";

// Sufijo único por ejecución para no chocar con otras corridas ni con datos reales
const ejecucion = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

export const correoDePrueba = (alias) => `test_${alias}_${ejecucion}@prueba.com`;

export const datosRegistro = (alias, rol) => ({
  nombre: `Prueba ${alias}`,
  apellidos: "Automatizada",
  correo: correoDePrueba(alias),
  contrasena: CONTRASENA,
  rol,
});

// Borra los usuarios de prueba y todo lo que colgaba de ellos, en orden inverso a las
// llaves foráneas (sesiones -> rutinas -> vínculos -> ejercicios -> usuarios).
export async function borrarUsuariosDePrueba(correos) {
  const seguros = correos.filter((c) => c.startsWith("test_"));
  if (seguros.length === 0) return;

  const usuarios = await prisma.usuario.findMany({
    where: { correo: { in: seguros } },
    include: { entrenador: true, cliente: true },
  });
  const entrenadorIds = usuarios.map((u) => u.entrenador?.id).filter(Boolean);
  const clienteIds = usuarios.map((u) => u.cliente?.id).filter(Boolean);

  const deEstosUsuarios = {
    OR: [{ entrenadorId: { in: entrenadorIds } }, { clienteId: { in: clienteIds } }],
  };

  await prisma.sesion.deleteMany({
    where: { OR: [{ clienteId: { in: clienteIds } }, { rutina: { entrenadorId: { in: entrenadorIds } } }] },
  });
  await prisma.rutina.deleteMany({ where: deEstosUsuarios });
  await prisma.vinculo.deleteMany({ where: deEstosUsuarios });
  await prisma.notificacion.deleteMany({ where: deEstosUsuarios });
  await prisma.plantillaRutina.deleteMany({ where: { entrenadorId: { in: entrenadorIds } } });
  await prisma.ejercicio.deleteMany({ where: { entrenadorId: { in: entrenadorIds } } });
  // El perfil de entrenador/cliente, su suscripción y su cuestionario se borran en cascada
  await prisma.usuario.deleteMany({ where: { id: { in: usuarios.map((u) => u.id) } } });
}

export const cerrarConexion = () => prisma.$disconnect();
