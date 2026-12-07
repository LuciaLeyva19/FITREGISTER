import {
  obtenerCodigo,
  regenerarCodigo,
  vincularPorCodigo,
  obtenerMiEntrenador,
} from "../services/vinculos.service.js";

export async function codigo(req, res) {
  const codigo = await obtenerCodigo(req.usuario.id);
  res.json({ codigo });
}

export async function regenerar(req, res) {
  const codigo = await regenerarCodigo(req.usuario.id);
  res.json({ codigo });
}

export async function vincularConCodigo(req, res) {
  const entrenador = await vincularPorCodigo(req.usuario.id, req.body.codigo);
  res.status(201).json({ entrenador });
}

export async function miEntrenador(req, res) {
  const entrenador = await obtenerMiEntrenador(req.usuario.id);
  res.json({ entrenador });
}
