import { ErrorApi } from "../utils/ErrorApi.js";
import { verificarJWT } from "../utils/jwt.js";

// 401: no sé quién eres
export function verificarToken(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    throw new ErrorApi(401, "Token requerido");
  }

  const token = header.split(" ")[1];

  try {
    const { id, rol } = verificarJWT(token);
    req.usuario = { id, rol };
  } catch {
    throw new ErrorApi(401, "Token inválido o expirado");
  }

  next();
}

// 403: sé quién eres, pero no tienes permiso. Usar siempre después de verificarToken
export function permitirRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      throw new ErrorApi(403, "No tienes permiso para esta acción");
    }
    next();
  };
}
