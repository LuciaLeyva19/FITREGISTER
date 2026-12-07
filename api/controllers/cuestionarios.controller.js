import { guardarCuestionario, obtenerMiCuestionario } from "../services/cuestionarios.service.js";

// 201 la primera vez que lo llena, 200 cuando lo actualiza
export async function guardar(req, res) {
  const { cuestionario, creado } = await guardarCuestionario(req.usuario.id, req.body);
  res.status(creado ? 201 : 200).json({ cuestionario });
}

export async function miCuestionario(req, res) {
  const cuestionario = await obtenerMiCuestionario(req.usuario.id);
  res.json({ cuestionario });
}