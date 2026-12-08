// Integración: registro de celulares para notificaciones push (POST/DELETE /dispositivos).
// Sin FIREBASE_SERVICE_ACCOUNT no se envía nada; aquí solo se prueba el guardado de tokens.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { prisma } from "../../utils/prisma.js";
import { CONTRASENA, datosRegistro, borrarUsuariosDePrueba, cerrarConexion } from "./ayudantes.js";

const API = "/api/v1";
const creados = [];
const ctx = {};
const TOKEN = `test_fcm_${Date.now()}:APA91b${"x".repeat(120)}`;

const con = (token, peticion) => peticion.set("Authorization", `Bearer ${token}`);

beforeAll(async () => {
  for (const alias of ["cliente_push_a", "cliente_push_b"]) {
    const datos = datosRegistro(alias, "cliente");
    creados.push(datos.correo);
    const res = await request(app).post(`${API}/auth/registro`).send(datos);
    expect(res.status).toBe(201);
    ctx[alias] = { token: res.body.token, id: res.body.usuario.id };
  }
});

afterAll(async () => {
  await prisma.dispositivo.deleteMany({ where: { token: TOKEN } });
  await borrarUsuariosDePrueba(creados);
  await cerrarConexion();
});

describe("POST /dispositivos", () => {
  it("sin sesión responde 401", async () => {
    const res = await request(app).post(`${API}/dispositivos`).send({ token: TOKEN, plataforma: "android" });
    expect(res.status).toBe(401);
  });

  it("valida el token y la plataforma (400)", async () => {
    const res = await con(ctx.cliente_push_a.token, request(app).post(`${API}/dispositivos`)).send({
      token: "corto",
      plataforma: "windows",
    });
    expect(res.status).toBe(400);
    expect(res.body.errores.map((e) => e.campo).sort()).toEqual(["plataforma", "token"]);
  });

  it("registra el celular (201) sin devolver el token", async () => {
    const res = await con(ctx.cliente_push_a.token, request(app).post(`${API}/dispositivos`)).send({
      token: TOKEN,
      plataforma: "android",
    });
    expect(res.status).toBe(201);
    expect(res.body.dispositivo).toMatchObject({ plataforma: "android" });
    expect(res.body.dispositivo).not.toHaveProperty("token");
  });

  it("registrar el mismo token otra vez responde 200 y no lo duplica", async () => {
    const res = await con(ctx.cliente_push_a.token, request(app).post(`${API}/dispositivos`)).send({
      token: TOKEN,
      plataforma: "android",
    });
    expect(res.status).toBe(200);
    expect(await prisma.dispositivo.count({ where: { token: TOKEN } })).toBe(1);
  });

  it("si otra cuenta inicia sesión en ese celular, el token cambia de dueño", async () => {
    const res = await con(ctx.cliente_push_b.token, request(app).post(`${API}/dispositivos`)).send({
      token: TOKEN,
      plataforma: "android",
    });
    expect(res.status).toBe(200);
    const dispositivo = await prisma.dispositivo.findUnique({ where: { token: TOKEN } });
    expect(dispositivo.usuarioId).toBe(ctx.cliente_push_b.id);
  });
});

describe("DELETE /dispositivos", () => {
  it("no borra el token de otra cuenta", async () => {
    const res = await con(ctx.cliente_push_a.token, request(app).delete(`${API}/dispositivos`)).send({ token: TOKEN });
    expect(res.status).toBe(200);
    expect(res.body.eliminado).toBe(false);
    expect(await prisma.dispositivo.count({ where: { token: TOKEN } })).toBe(1);
  });

  it("al cerrar sesión borra su token (y repetirlo no falla)", async () => {
    const primera = await con(ctx.cliente_push_b.token, request(app).delete(`${API}/dispositivos`)).send({ token: TOKEN });
    expect(primera.body.eliminado).toBe(true);
    const segunda = await con(ctx.cliente_push_b.token, request(app).delete(`${API}/dispositivos`)).send({ token: TOKEN });
    expect(segunda.status).toBe(200);
    expect(segunda.body.eliminado).toBe(false);
  });

  it("eliminar la cuenta borra sus celulares registrados", async () => {
    await con(ctx.cliente_push_a.token, request(app).post(`${API}/dispositivos`)).send({ token: TOKEN, plataforma: "android" });
    const res = await con(ctx.cliente_push_a.token, request(app).delete(`${API}/auth/cuenta`)).send({ contrasena: CONTRASENA });
    expect(res.status).toBe(200);
    expect(await prisma.dispositivo.count({ where: { token: TOKEN } })).toBe(0);
  });
});
