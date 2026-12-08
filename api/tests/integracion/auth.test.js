// Integración: registro, inicio de sesión y permisos (criterios CA-04 a CA-08).
// Supertest llama a app.js directamente, sin levantar el servidor.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { prisma } from "../../utils/prisma.js";
import {
  CONTRASENA,
  datosRegistro,
  correoDePrueba,
  borrarUsuariosDePrueba,
  cerrarConexion,
} from "./ayudantes.js";

const API = "/api/v1";
const creados = [];
let tokenEntrenador;
let tokenCliente;

beforeAll(async () => {
  // Despierta a Neon antes de medir cualquier cosa
  await request(app).get(`${API}/salud`);
});

afterAll(async () => {
  await borrarUsuariosDePrueba(creados);
  await cerrarConexion();
});

describe("Servidor y base de datos (CA-04)", () => {
  it("GET /salud responde 200 con la base conectada", async () => {
    const res = await request(app).get(`${API}/salud`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: "ok", baseDeDatos: "conectada" });
  });

  it("una ruta que no existe responde 404", async () => {
    const res = await request(app).get(`${API}/no-existe`);
    expect(res.status).toBe(404);
    expect(res.body.mensaje).toBe("Ruta no encontrada");
  });
});

describe("Registro (CA-05 y CA-06)", () => {
  it("crea una cuenta de entrenador (201) sin regresar la contraseña", async () => {
    const datos = datosRegistro("entrenador_auth", "entrenador");
    creados.push(datos.correo);

    const res = await request(app).post(`${API}/auth/registro`).send(datos);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ correo: datos.correo, rol: "entrenador" });
    expect(res.body.usuario).not.toHaveProperty("contrasena");
    expect(res.body.usuario).not.toHaveProperty("contrasenaHash");
    tokenEntrenador = res.body.token;
  });

  it("crea una cuenta de cliente (201)", async () => {
    const datos = datosRegistro("cliente_auth", "cliente");
    creados.push(datos.correo);

    const res = await request(app).post(`${API}/auth/registro`).send(datos);

    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe("cliente");
    tokenCliente = res.body.token;
  });

  it("guarda la contraseña cifrada con bcrypt", async () => {
    const usuario = await prisma.usuario.findUnique({
      where: { correo: correoDePrueba("entrenador_auth") },
    });
    expect(usuario.contrasenaHash).toMatch(/^\$2[aby]\$10\$/);
    expect(usuario.contrasenaHash).not.toContain(CONTRASENA);
  });

  it("rechaza un correo duplicado (409)", async () => {
    const res = await request(app)
      .post(`${API}/auth/registro`)
      .send(datosRegistro("entrenador_auth", "entrenador"));
    expect(res.status).toBe(409);
    expect(res.body.mensaje).toBe("El correo ya está registrado");
  });

  it("rechaza datos inválidos (400) con la lista de errores", async () => {
    const res = await request(app)
      .post(`${API}/auth/registro`)
      .send({ correo: "hola", contrasena: "123" });
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
    const campos = res.body.errores.map((e) => e.campo);
    expect(campos).toEqual(
      expect.arrayContaining(["nombre", "apellidos", "correo", "contrasena", "rol"])
    );
  });

  it("rechaza un JSON mal escrito (400)", async () => {
    const res = await request(app)
      .post(`${API}/auth/registro`)
      .set("Content-Type", "application/json")
      .send("{mal");
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("JSON inválido");
  });
});

describe("Inicio de sesión (CA-07)", () => {
  it("con datos correctos regresa 200 y un JWT", async () => {
    const res = await request(app)
      .post(`${API}/auth/login`)
      .send({ correo: correoDePrueba("entrenador_auth"), contrasena: CONTRASENA });
    expect(res.status).toBe(200);
    expect(res.body.token.split(".")).toHaveLength(3); // encabezado.datos.firma
  });

  it("el correo no distingue mayúsculas ni espacios", async () => {
    const res = await request(app)
      .post(`${API}/auth/login`)
      .send({ correo: `  ${correoDePrueba("entrenador_auth").toUpperCase()} `, contrasena: CONTRASENA });
    expect(res.status).toBe(200);
  });

  it("con contraseña incorrecta regresa 401", async () => {
    const res = await request(app)
      .post(`${API}/auth/login`)
      .send({ correo: correoDePrueba("entrenador_auth"), contrasena: "otra12345" });
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe("Correo o contraseña incorrectos");
  });

  it("con un correo que no existe regresa el MISMO mensaje (no revela cuentas)", async () => {
    const res = await request(app)
      .post(`${API}/auth/login`)
      .send({ correo: correoDePrueba("nadie"), contrasena: CONTRASENA });
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe("Correo o contraseña incorrectos");
  });
});

describe("Rutas protegidas (CA-08)", () => {
  it("sin token responde 401", async () => {
    const res = await request(app).get(`${API}/auth/perfil`);
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe("Token requerido");
  });

  it("con un token falso responde 401", async () => {
    const res = await request(app)
      .get(`${API}/auth/perfil`)
      .set("Authorization", "Bearer token.falso.123");
    expect(res.status).toBe(401);
    expect(res.body.mensaje).toBe("Token inválido o expirado");
  });

  it("con token válido regresa el perfil (200)", async () => {
    const res = await request(app)
      .get(`${API}/auth/perfil`)
      .set("Authorization", `Bearer ${tokenEntrenador}`);
    expect(res.status).toBe(200);
    expect(res.body.usuario.correo).toBe(correoDePrueba("entrenador_auth"));
  });

  it("un cliente no puede crear rutinas (403)", async () => {
    const res = await request(app)
      .post(`${API}/rutinas`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({});
    expect(res.status).toBe(403);
    expect(res.body.mensaje).toBe("No tienes permiso para esta acción");
  });

  it("un entrenador no puede enviar solicitudes (403)", async () => {
    const res = await request(app)
      .post(`${API}/solicitudes`)
      .set("Authorization", `Bearer ${tokenEntrenador}`)
      .send({ tipo: "consulta", mensaje: "Hola" });
    expect(res.status).toBe(403);
  });
});
