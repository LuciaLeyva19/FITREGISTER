import { baseDeDatosConectada } from "../services/salud.service.js";

export async function salud(req, res) {
  if (await baseDeDatosConectada()) {
    return res.json({ estado: "ok", baseDeDatos: "conectada" });
  }
  res.status(503).json({ estado: "error", baseDeDatos: "desconectada" });
}
