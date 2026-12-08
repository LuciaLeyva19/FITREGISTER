import {
  registrar,
  iniciarSesion,
  obtenerPerfil,
  editarPerfil,
  cambiarContrasena,
  desactivarCuenta,
} from "../services/auth.service.js";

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

export async function actualizarPerfil(req, res) {
  const usuario = await editarPerfil(req.usuario.id, req.body);
  res.json({ usuario });
}

export async function actualizarContrasena(req, res) {
  const resultado = await cambiarContrasena(req.usuario.id, req.body);
  res.json(resultado);
}

export async function eliminarCuenta(req, res) {
  const resultado = await desactivarCuenta(req.usuario.id, req.body);
  res.json(resultado);
}
