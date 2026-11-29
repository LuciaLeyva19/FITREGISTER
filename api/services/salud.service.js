import { prisma } from "../utils/prisma.js";

// true si PostgreSQL responde, false si no
export async function baseDeDatosConectada() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Sin conexión con la base de datos:", error.message);
    return false;
  }
}
