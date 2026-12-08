// CP-2 del plan de pruebas: reglas de acceso por rol (middleware de autorización, sin base de datos)
import { describe, it, expect, vi } from "vitest";
import { verificarToken, permitirRoles } from "../../middlewares/auth.js";
import { generarToken } from "../../utils/jwt.js";

// Simula la petición que recibe Express
const peticion = (authorization) => ({ headers: authorization ? { authorization } : {} });

// Ejecuta un middleware y regresa el status del error que lanzó (o "next" si dejó pasar)
function ejecutar(middleware, req) {
  const next = vi.fn();
  try {
    middleware(req, {}, next);
  } catch (error) {
    return error.status;
  }
  return next.mock.calls.length === 1 ? "next" : "sin respuesta";
}

describe("CP-2 · verificarToken (¿quién eres?)", () => {
  it("con un token válido deja pasar y guarda el id y el rol", () => {
    const req = peticion(`Bearer ${generarToken({ id: 7, rol: "entrenador" })}`);
    expect(ejecutar(verificarToken, req)).toBe("next");
    expect(req.usuario).toEqual({ id: 7, rol: "entrenador" });
  });

  it("sin sesión (sin token) responde 401", () => {
    expect(ejecutar(verificarToken, peticion())).toBe(401);
  });

  it("con una credencial inválida responde 401", () => {
    expect(ejecutar(verificarToken, peticion("Bearer token.falso.123"))).toBe(401);
    expect(ejecutar(verificarToken, peticion("Basic abc"))).toBe(401);
  });
});

describe("CP-2 · permitirRoles (¿tienes permiso?)", () => {
  const soloEntrenador = permitirRoles("entrenador");

  it("el entrenador accede a una función exclusiva del entrenador", () => {
    expect(ejecutar(soloEntrenador, { usuario: { id: 1, rol: "entrenador" } })).toBe("next");
  });

  it("el cliente es rechazado con 403 en esa misma función", () => {
    expect(ejecutar(soloEntrenador, { usuario: { id: 2, rol: "cliente" } })).toBe(403);
  });

  it("una ruta para ambos roles deja pasar a los dos", () => {
    const ambos = permitirRoles("entrenador", "cliente");
    expect(ejecutar(ambos, { usuario: { id: 1, rol: "entrenador" } })).toBe("next");
    expect(ejecutar(ambos, { usuario: { id: 2, rol: "cliente" } })).toBe("next");
  });
});
