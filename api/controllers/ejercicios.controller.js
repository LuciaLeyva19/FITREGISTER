import {
  listarEjercicios,
  crearEjercicio,
  editarEjercicio,
  archivarEjercicio,
} from "../services/ejercicios.service.js";

export async function listar(req, res) {
  const ejercicios = await listarEjercicios(req.usuario.id);
  res.json({ ejercicios });
}

export async function crear(req, res) {
  const ejercicio = await crearEjercicio(req.usuario.id, req.body);
  res.status(201).json({ ejercicio });
}

export async function editar(req, res) {
  const ejercicio = await editarEjercicio(req.usuario.id, req.params.id, req.body);
  res.json({ ejercicio });
}

export async function archivar(req, res) {
  await archivarEjercicio(req.usuario.id, req.params.id);
  res.json({ mensaje: "Ejercicio archivado" });
}
