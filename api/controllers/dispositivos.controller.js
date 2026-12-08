import { registrarDispositivo, eliminarDispositivo } from "../services/dispositivos.service.js";

export async function registrar(req, res) {
  const { dispositivo, creado } = await registrarDispositivo(req.usuario.id, req.body);
  res.status(creado ? 201 : 200).json({ dispositivo });
}

export async function eliminar(req, res) {
  const resultado = await eliminarDispositivo(req.usuario.id, req.body);
  res.json(resultado);
}
