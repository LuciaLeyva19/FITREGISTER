import { registrar, iniciarSesion, obtenerPerfil } from "../services/auth.service.js";

export async function registro(req, res) {
  const resultado = await registrar(req.body);
  res.status(201).json(resultado);
}

export async function login(req, res) {
  const resultado = await iniciarSesion(req.body);
  res.json(resultado);
}

export async function perfil(req, res) {
  const usuario = await obtenerPerfil(req.usuario.id);
  res.json({ usuario });
}
