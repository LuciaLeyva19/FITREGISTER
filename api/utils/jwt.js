import jwt from "jsonwebtoken";

// El token solo lleva id y rol: su contenido lo puede leer cualquiera, aunque no modificarlo
export function generarToken(usuario) {
  return jwt.sign({ id: usuario.id, rol: usuario.rol }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRA,
  });
}

// Regresa { id, rol, iat, exp } o lanza un error si el token es inválido o expiró
export function verificarJWT(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
