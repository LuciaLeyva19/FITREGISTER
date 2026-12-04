import {
  listarClientes,
  vincularPorCorreo,
  obtenerCliente,
  desvincularCliente,
} from "../services/clientes.service.js";
import { listarSesionesDeCliente } from "../services/sesiones.service.js";

export async function listar(req, res) {
  const clientes = await listarClientes(req.usuario.id);
  res.json({ clientes });
}

export async function vincular(req, res) {
  const cliente = await vincularPorCorreo(req.usuario.id, req.body.correo);
  res.status(201).json({ cliente });
}

export async function detalle(req, res) {
  const cliente = await obtenerCliente(req.usuario.id, req.params.id);
  res.json({ cliente });
}

export async function sesiones(req, res) {
  const resultado = await listarSesionesDeCliente(req.usuario.id, req.params.id, req.consulta);
  res.json(resultado);
}

export async function desvincular(req, res) {
  await desvincularCliente(req.usuario.id, req.params.id);
  res.json({ mensaje: "Cliente desvinculado" });
}
