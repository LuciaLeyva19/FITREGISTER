// Integración: flujo completo entre un entrenador y su cliente.
// registro -> vincular con código -> rutina (idempotente) -> sesión -> solicitud -> respuesta.
// Las pruebas de este archivo van en orden: cada una usa lo que dejó la anterior.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { hoy, diaDeLaSemana } from "../../utils/fechas.js";
import { datosRegistro, borrarUsuariosDePrueba, cerrarConexion } from "./ayudantes.js";

const API = "/api/v1";
const creados = [];
const ctx = {}; // tokens e ids que se van pasando entre pruebas

const comoEntrenador = (peticion) => peticion.set("Authorization", `Bearer ${ctx.tokenEntrenador}`);
const comoCliente = (peticion) => peticion.set("Authorization", `Bearer ${ctx.tokenCliente}`);

beforeAll(async () => {
  for (const [alias, rol] of [
    ["entrenador_flujo", "entrenador"],
    ["cliente_flujo", "cliente"],
    ["cliente_sin_entrenador", "cliente"],
  ]) {
    const datos = datosRegistro(alias, rol);
    creados.push(datos.correo);
    const res = await request(app).post(`${API}/auth/registro`).send(datos);
    expect(res.status).toBe(201);
    ctx[alias] = res.body.token;
  }
  ctx.tokenEntrenador = ctx.entrenador_flujo;
  ctx.tokenCliente = ctx.cliente_flujo;
});

afterAll(async () => {
  await borrarUsuariosDePrueba(creados);
  await cerrarConexion();
});

describe("Vinculación entrenador-cliente", () => {
  it("el entrenador obtiene su código de 8 caracteres", async () => {
    const res = await comoEntrenador(request(app).get(`${API}/vinculos/codigo`));
    expect(res.status).toBe(200);
    expect(res.body.codigo).toMatch(/^[A-Z0-9]{8}$/);
    ctx.codigo = res.body.codigo;
  });

  it("un código inexistente responde 404", async () => {
    const res = await comoCliente(request(app).post(`${API}/vinculos`)).send({ codigo: "ZZZZ0000" });
    expect(res.status).toBe(404);
    expect(res.body.mensaje).toBe("Código de vinculación no válido");
  });

  it("el cliente se vincula con el código (201), aunque lo escriba en minúsculas", async () => {
    const res = await comoCliente(request(app).post(`${API}/vinculos`)).send({
      codigo: ctx.codigo.toLowerCase(),
    });
    expect(res.status).toBe(201);
    expect(res.body.entrenador.nombre).toBe("Prueba entrenador_flujo");
  });

  it("el cliente ya no puede vincularse con otro entrenador mientras tenga uno", async () => {
    const res = await comoCliente(request(app).post(`${API}/vinculos`)).send({ codigo: ctx.codigo });
    expect(res.status).toBe(409);
  });

  it("el cliente aparece en la lista de clientes del entrenador", async () => {
    const res = await comoEntrenador(request(app).get(`${API}/clientes`));
    expect(res.status).toBe(200);
    expect(res.body.clientes).toHaveLength(1);
    ctx.clienteId = res.body.clientes[0].id;
  });
});

describe("Rutinas (con operacionId idempotente)", () => {
  it("el entrenador ve el catálogo de ejercicios generales", async () => {
    const res = await comoEntrenador(request(app).get(`${API}/ejercicios`));
    expect(res.status).toBe(200);
    const generales = res.body.ejercicios.filter((e) => e.tipo === "general");
    expect(generales.length).toBeGreaterThan(0);
    ctx.ejercicioId = generales[0].id;
  });

  it("crea una rutina para hoy (201)", async () => {
    ctx.operacionId = `test-op-${Date.now()}`;
    ctx.rutinaBody = {
      clienteId: ctx.clienteId,
      nombre: "Rutina de prueba automatizada",
      fechaInicio: hoy(),
      operacionId: ctx.operacionId,
      dias: [
        {
          diaSemana: diaDeLaSemana(hoy()),
          ejercicios: [{ ejercicioId: ctx.ejercicioId, series: 3, repeticiones: 10, pesoObjetivoKg: 20 }],
        },
      ],
    };

    const res = await comoEntrenador(request(app).post(`${API}/rutinas`)).send(ctx.rutinaBody);

    expect(res.status).toBe(201);
    expect(res.body.rutina).toMatchObject({ estado: "activa", operacionId: ctx.operacionId });
    expect(res.body.rutina.dias[0].ejercicios[0].ejercicio.id).toBe(ctx.ejercicioId);
    ctx.rutinaId = res.body.rutina.id;
    ctx.rutinaDiaId = res.body.rutina.dias[0].id;
    ctx.rutinaEjercicioId = res.body.rutina.dias[0].ejercicios[0].id;
  });

  it("repetir la petición con el mismo operacionId regresa 200 y la MISMA rutina (no duplica)", async () => {
    const res = await comoEntrenador(request(app).post(`${API}/rutinas`)).send(ctx.rutinaBody);
    expect(res.status).toBe(200);
    expect(res.body.rutina.id).toBe(ctx.rutinaId);

    const lista = await comoEntrenador(request(app).get(`${API}/rutinas?clienteId=${ctx.clienteId}`));
    expect(lista.body.rutinas).toHaveLength(1);
  });

  it("no deja asignar rutinas a un cliente que no es suyo", async () => {
    const res = await comoEntrenador(request(app).post(`${API}/rutinas`)).send({
      ...ctx.rutinaBody,
      clienteId: 999999999,
      operacionId: `test-op-ajeno-${Date.now()}`,
    });
    expect([403, 404]).toContain(res.status);
  });

  it("el cliente ve su rutina activa", async () => {
    const res = await comoCliente(request(app).get(`${API}/rutinas/activa`));
    expect(res.status).toBe(200);
    expect(res.body.rutina.id).toBe(ctx.rutinaId);
  });
});

describe("Registro de sesiones", () => {
  it("el cliente registra su entrenamiento de hoy (201)", async () => {
    const res = await comoCliente(request(app).post(`${API}/sesiones`)).send({
      rutinaDiaId: ctx.rutinaDiaId,
      registros: [1, 2, 3].map((numeroSerie) => ({
        rutinaEjercicioId: ctx.rutinaEjercicioId,
        ejercicioId: ctx.ejercicioId,
        numeroSerie,
        pesoKg: 20,
        repeticiones: 10,
      })),
    });
    expect(res.status).toBe(201);
    expect(res.body.sesion).toMatchObject({ estado: "completada", fecha: hoy() });
    expect(res.body.sesion.registros).toHaveLength(3);
  });

  it("rechaza una serie de un ejercicio que no está en ese día (400)", async () => {
    const res = await comoCliente(request(app).post(`${API}/sesiones`)).send({
      rutinaDiaId: ctx.rutinaDiaId,
      registros: [{ ejercicioId: 999999999, numeroSerie: 1, repeticiones: 10 }],
    });
    expect(res.status).toBe(400);
  });

  it("la sesión aparece en el historial del cliente", async () => {
    const res = await comoCliente(request(app).get(`${API}/sesiones`));
    expect(res.status).toBe(200);
    expect(res.body.sesiones.length).toBeGreaterThanOrEqual(1);
    expect(res.body.sesiones[0].rutina.id).toBe(ctx.rutinaId);
  });

  it("el entrenador recibe la notificación de sesión completada", async () => {
    const res = await comoEntrenador(request(app).get(`${API}/notificaciones`));
    expect(res.status).toBe(200);
    const tipos = res.body.notificaciones.map((n) => n.tipo);
    expect(tipos).toEqual(expect.arrayContaining(["sesion_completada", "nuevo_cliente"]));
  });
});

describe("Solicitudes del cliente al entrenador", () => {
  it("un cliente sin entrenador no puede enviar solicitudes (400)", async () => {
    const res = await request(app)
      .post(`${API}/solicitudes`)
      .set("Authorization", `Bearer ${ctx.cliente_sin_entrenador}`)
      .send({ tipo: "consulta", mensaje: "Hola" });
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Necesitas un entrenador vinculado para enviar solicitudes");
  });

  it("el cliente envía una consulta (201, pendiente)", async () => {
    const res = await comoCliente(request(app).post(`${API}/solicitudes`)).send({
      tipo: "solicitud_cambio_ejercicio",
      mensaje: "¿Puedo cambiar sentadilla por prensa?",
    });
    expect(res.status).toBe(201);
    expect(res.body.solicitud.estadoAtencion).toBe("pendiente");
    ctx.solicitudId = res.body.solicitud.id;
  });

  it("el entrenador la ve en sus pendientes", async () => {
    const res = await comoEntrenador(request(app).get(`${API}/solicitudes?estado=pendiente`));
    expect(res.status).toBe(200);
    expect(res.body.solicitudes.map((s) => s.id)).toContain(ctx.solicitudId);
  });

  it("el entrenador la atiende con una respuesta (PATCH 200)", async () => {
    const res = await comoEntrenador(request(app).patch(`${API}/solicitudes/${ctx.solicitudId}`)).send({
      estado: "atendida",
      respuesta: "Sí, haz prensa 3x12",
    });
    expect(res.status).toBe(200);
    expect(res.body.solicitud.estadoAtencion).toBe("atendida");
    expect(res.body.solicitud.atendidaEn).not.toBeNull();
  });

  it("no se puede atender dos veces (409)", async () => {
    const res = await comoEntrenador(request(app).patch(`${API}/solicitudes/${ctx.solicitudId}`)).send({
      estado: "rechazada",
    });
    expect(res.status).toBe(409);
  });

  it("el cliente ve la respuesta de su entrenador", async () => {
    const res = await comoCliente(request(app).get(`${API}/solicitudes`));
    expect(res.status).toBe(200);
    const solicitud = res.body.solicitudes.find((s) => s.id === ctx.solicitudId);
    expect(solicitud).toMatchObject({ estadoAtencion: "atendida", respuesta: "Sí, haz prensa 3x12" });
  });
});
