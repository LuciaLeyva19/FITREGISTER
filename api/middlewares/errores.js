import { ErrorApi } from "../utils/ErrorApi.js";
import { TAMANO_MAXIMO_MB } from "./subirImagen.js";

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

  // Errores de multer al subir archivos
  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ mensaje: `La imagen no debe pasar de ${TAMANO_MAXIMO_MB} MB` });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({ mensaje: "Envía la imagen en el campo 'imagen'" });
    }
    return res.status(400).json({ mensaje: "Archivo inválido" });
  }

  // Prisma: se violó una restricción @unique (p. ej. dos registros simultáneos con el mismo correo)
  if (err.code === "P2002") {
    return res.status(409).json({ mensaje: "El registro ya existe" });
  }

  // Prisma: la base tardó demasiado en abrir o terminar una transacción (no se guardó nada)
  if (err.code === "P2028") {
    console.error(`[${req.method} ${req.originalUrl}] Transacción expirada:`, err.message);
    return res
      .status(503)
      .json({ mensaje: "La base de datos tardó en responder; no se guardó nada, intenta de nuevo" });
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({ mensaje: "Error interno del servidor" });
}