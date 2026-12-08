// Integración: "Mi cuenta" (editar perfil, cambiar contraseña y eliminar la cuenta).
// Las pruebas van en orden: cada una usa lo que dejó la anterior.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { hoy, diaDeLaSemana } from "../../utils/fechas.js";
import { CONTRASENA, datosRegistro, correoDePrueba, borrarUsuariosDePrueba, cerrarConexion } from "./ayudantes.js";

const API = "/api/v1";
const creados = [];
const ctx = {};
const NUEVA = "OtraSegura456";

const con = (token, peticion) => peticion.set("Authorization", `Bearer ${token}`);

beforeAll(async () => {
  for (const [alias, rol] of [
    ["entrenador_cuenta", "entrenador"],
    ["cliente_cuenta", "cliente"],
  ]) {
    const datos = datosRegistro(alias, rol);
    creados.push(datos.correo);
    const res = await request(app).post(`${API}/auth/registro`).send(datos);
    expect(res.status).toBe(201);
    ctx[alias] = { token: res.body.token, correo: datos.correo };
  }
  ctx.entrenador = ctx.entrenador_cuenta.token;
  ctx.cliente = ctx.cliente_cuenta.token;

  // Cliente vinculado, con rutina activa y una solicitud pendiente
  const vinculo = await con(ctx.entrenador, request(app).post(`${API}/clientes`)).send({
    correo: ctx.cliente_cuenta.correo,
  });
  expect(vinculo.status).toBe(201);
  const clientes = await con(ctx.entrenador, request(app).get(`${API}/clientes`));
  const clienteId = clientes.body.clientes[0].id;

  const ejercicios = await con(ctx.entrenador, request(app).get(`${API}/ejercicios`));
  const ejercicioId = ejercicios.body.ejercicios.find((e) => e.tipo === "general").id;
  const rutina = await con(ctx.entrenador, request(app).post(`${API}/rutinas`)).send({
    clienteId,
    nombre: "Rutina de prueba cuenta",
    fechaInicio: hoy(),
    dias: [{ diaSemana: diaDeLaSemana(hoy()), ejercicios: [{ ejercicioId, series: 3, repeticiones: 10 }] }],
  });
  expect(rutina.status).toBe(201);

  const solicitud = await con(ctx.cliente, request(app).post(`${API}/solicitudes`)).send({
    tipo: "consulta",
    mensaje: "¿Puedo cambiar el día de pierna?",
  });
  expect(solicitud.status).toBe(201);
});

afterAll(async () => {
  await borrarUsuariosDePrueba(creados);
  await cerrarConexion();
});

describe("PATCH /auth/perfil", () => {
  it("sin datos para cambiar responde 400", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({});
    expect(res.status).toBe(400);
  });

  it("cambia nombre y apellidos sin pedir contraseña", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({
      nombre: "  Carlos ",
      apellidos: "Ruiz",
    });
    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ nombre: "Carlos", apellidos: "Ruiz", rol: "entrenador" });
    expect(res.body.usuario).not.toHaveProperty("contrasenaHash");
  });

  it("cambiar el correo sin la contraseña actual responde 400", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({
      correo: correoDePrueba("entrenador_cuenta_nuevo"),
    });
    expect(res.status).toBe(400);
    expect(res.body.errores[0].campo).toBe("contrasenaActual");
  });

  it("con la contraseña equivocada responde 400 (no 401: la sesión sigue)", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({
      correo: correoDePrueba("entrenador_cuenta_nuevo"),
      contrasenaActual: "incorrecta",
    });
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("La contraseña es incorrecta");
  });

  it("un correo que ya usa otra cuenta responde 409", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({
      correo: ctx.cliente_cuenta.correo,
      contrasenaActual: CONTRASENA,
    });
    expect(res.status).toBe(409);
  });

  it("cambia el correo con la contraseña y ya puede entrar con el nuevo", async () => {
    const nuevo = correoDePrueba("entrenador_cuenta_nuevo");
    creados.push(nuevo);
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/perfil`)).send({
      correo: nuevo.toUpperCase(),
      contrasenaActual: CONTRASENA,
    });
    expect(res.status).toBe(200);
    expect(res.body.usuario.correo).toBe(nuevo);
    ctx.correoEntrenador = nuevo;

    const login = await request(app).post(`${API}/auth/login`).send({ correo: nuevo, contrasena: CONTRASENA });
    expect(login.status).toBe(200);
  });
});

describe("PATCH /auth/contrasena", () => {
  it("con la contraseña actual equivocada responde 400", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/contrasena`)).send({
      contrasenaActual: "incorrecta",
      contrasenaNueva: NUEVA,
    });
    expect(res.status).toBe(400);
  });

  it("la nueva igual a la actual responde 400", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/contrasena`)).send({
      contrasenaActual: CONTRASENA,
      contrasenaNueva: CONTRASENA,
    });
    expect(res.status).toBe(400);
    expect(res.body.errores[0].campo).toBe("contrasenaNueva");
  });

  it("la cambia: la anterior ya no sirve y la nueva sí", async () => {
    const res = await con(ctx.entrenador, request(app).patch(`${API}/auth/contrasena`)).send({
      contrasenaActual: CONTRASENA,
      contrasenaNueva: NUEVA,
    });
    expect(res.status).toBe(200);

    const vieja = await request(app).post(`${API}/auth/login`).send({ correo: ctx.correoEntrenador, contrasena: CONTRASENA });
    expect(vieja.status).toBe(401);
    const nueva = await request(app).post(`${API}/auth/login`).send({ correo: ctx.correoEntrenador, contrasena: NUEVA });
    expect(nueva.status).toBe(200);
  });
});

describe("DELETE /auth/cuenta (entrenador)", () => {
  it("con la contraseña equivocada no hace nada (400)", async () => {
    const res = await con(ctx.entrenador, request(app).delete(`${API}/auth/cuenta`)).send({ contrasena: CONTRASENA });
    expect(res.status).toBe(400);
    const perfil = await con(ctx.entrenador, request(app).get(`${API}/auth/perfil`));
    expect(perfil.status).toBe(200);
  });

  it("desactiva la cuenta y cierra vínculos, rutinas y solicitudes", async () => {
    const res = await con(ctx.entrenador, request(app).delete(`${API}/auth/cuenta`)).send({ contrasena: NUEVA });
    expect(res.status).toBe(200);
    expect(res.body.resumen).toEqual({ clientesDesvinculados: 1, rutinasFinalizadas: 1, solicitudesRechazadas: 1 });
  });

  it("su token deja de servir (401) y ya no puede iniciar sesión (403)", async () => {
    const perfil = await con(ctx.entrenador, request(app).get(`${API}/auth/perfil`));
    expect(perfil.status).toBe(401);
    const clientes = await con(ctx.entrenador, request(app).get(`${API}/clientes`));
    expect(clientes.status).toBe(401);
    const login = await request(app).post(`${API}/auth/login`).send({ correo: ctx.correoEntrenador, contrasena: NUEVA });
    expect(login.status).toBe(403);
  });

  it("el cliente queda sin entrenador ni rutina, con la solicitud rechazada", async () => {
    const entrenador = await con(ctx.cliente, request(app).get(`${API}/vinculos/mi-entrenador`));
    expect(entrenador.body.entrenador).toBeNull();
    const rutina = await con(ctx.cliente, request(app).get(`${API}/rutinas/activa`));
    expect(rutina.body.rutina).toBeNull();
    const solicitudes = await con(ctx.cliente, request(app).get(`${API}/solicitudes`));
    expect(solicitudes.body.solicitudes[0]).toMatchObject({
      estadoAtencion: "rechazada",
      respuesta: "Tu entrenador cerró su cuenta",
    });
    const historial = await con(ctx.cliente, request(app).get(`${API}/sesiones`));
    expect(historial.status).toBe(200);
  });
});

describe("DELETE /auth/cuenta (cliente)", () => {
  it("el cliente también puede eliminar su cuenta y pierde el acceso", async () => {
    const res = await con(ctx.cliente, request(app).delete(`${API}/auth/cuenta`)).send({ contrasena: CONTRASENA });
    expect(res.status).toBe(200);
    expect(res.body.resumen).toEqual({ entrenadorDesvinculado: false, rutinasFinalizadas: 0 });

    const sesiones = await con(ctx.cliente, request(app).get(`${API}/sesiones`));
    expect(sesiones.status).toBe(401);
    expect(sesiones.body.mensaje).toBe("Cuenta desactivada");
  });
});
