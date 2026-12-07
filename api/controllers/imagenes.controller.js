import { obtenerEntrenadorId } from "../services/perfiles.service.js";
import { subirImagenEjercicio } from "../services/imagenes.service.js";

export async function subirEjercicio(req, res) {
  const entrenadorId = await obtenerEntrenadorId(req.usuario.id);
  const { imagenUrl, imagenPublicId } = await subirImagenEjercicio(req.file.buffer, entrenadorId);
  res.status(201).json({ imagenUrl, imagenPublicId });
}