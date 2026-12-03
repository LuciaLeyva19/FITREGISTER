import { ErrorApi } from "../utils/ErrorApi.js";

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ mensaje: "Ruta no encontrada" });
}

// Los 4 parámetros son obligatorios para que Express lo reconozca como manejador de errores
export function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorApi) {
    const cuerpo = { mensaje: err.message };
    if (err.errores) cuerpo.errores = err.errores;
    return res.status(err.status).json(cuerpo);
  }

  // Body con JSON mal escrito
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ mensaje: "JSON inválido" });
  }

  // Prisma: se violó una restricción @unique (p. ej. dos registros simultáneos con el mismo correo)
  if (err.code === "P2002") {
    return res.status(409).json({ mensaje: "El registro ya existe" });
  }

  console.error(err);
  res.status(500).json({ mensaje: "Error interno del servidor" });
}
