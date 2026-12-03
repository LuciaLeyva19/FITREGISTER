import { cloudinary, CARPETA_EJERCICIOS } from "../utils/cloudinary.js";
import { ErrorApi } from "../utils/ErrorApi.js";

// Cada entrenador tiene su propia carpeta; sirve para comprobar de quién es una imagen
export function carpetaDelEntrenador(entrenadorId) {
  return `${CARPETA_EJERCICIOS}/${entrenadorId}`;
}

// Sube el buffer a Cloudinary. upload_stream usa callback, por eso se envuelve en una Promise.
export function subirImagenEjercicio(buffer, entrenadorId) {
  return new Promise((resolve, reject) => {
    const flujo = cloudinary.uploader.upload_stream(
      {
        folder: carpetaDelEntrenador(entrenadorId),
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp"], // Cloudinary también rechaza otros formatos
        // Se reduce a máximo 1000 px y se comprime ANTES de guardar (ahorra cuota)
        transformation: [{ width: 1000, height: 1000, crop: "limit", quality: "auto" }],
      },
      (err, resultado) => {
        if (err || !resultado) {
          console.error("Cloudinary no pudo subir la imagen:", err);
          return reject(new ErrorApi(502, "No se pudo subir la imagen, intenta de nuevo"));
        }
        resolve({ imagenUrl: resultado.secure_url, imagenPublicId: resultado.public_id });
      }
    );
    flujo.end(buffer);
  });
}

// Borra una imagen de Cloudinary. Si falla, solo se registra: no debe tumbar la petición
// (el ejercicio ya se guardó bien; lo peor que pasa es que quede una imagen huérfana).
export async function borrarImagen(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (err) {
    console.error("No se pudo borrar la imagen anterior en Cloudinary:", publicId, err);
  }
}