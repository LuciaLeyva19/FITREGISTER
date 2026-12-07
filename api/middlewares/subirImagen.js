import multer from "multer";
import { ErrorApi } from "../utils/ErrorApi.js";

export const TAMANO_MAXIMO_MB = 3;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

// multer lee el multipart/form-data. La imagen queda en memoria (req.file.buffer), no en disco.
// Uso en una ruta: subirImagen.single("imagen")  → el campo del formulario se llama "imagen"
export const subirImagen = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANO_MAXIMO_MB * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
      return cb(new ErrorApi(400, "Solo se permiten imágenes JPG, PNG o WebP"));
    }
    cb(null, true);
  },
});

// El mimetype lo manda el cliente y se puede falsear. Aquí revisamos los primeros bytes
// del archivo ("firma"), que es lo que realmente dice qué tipo de archivo es.
function esImagenReal(b) {
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp =
    b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP";
  return jpg || png || webp;
}

// Va DESPUÉS de subirImagen.single(...)
export function exigirImagen(req, res, next) {
  if (!req.file) {
    throw new ErrorApi(400, "Envía una imagen en el campo 'imagen'");
  }
  if (!esImagenReal(req.file.buffer)) {
    throw new ErrorApi(400, "El archivo no es una imagen JPG, PNG o WebP válida");
  }
  next();
}