// CP-3 (guardado y recuperación de sesiones sin cruces), CP-6 (registros ajenos) y
// CP-8 (el entrenador modifica una rutina) del plan de pruebas.
// 1 entrenador y 3 clientes, cada uno con su rutina y su sesión.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { hoy, diaDeLaSemana } from "../../utils/fechas.js";
import { datosRegistro, borrarUsuariosDePrueba, cerrarConexion } from "./ayudantes.js";

const API = "/api/v1";
const creados = [];
const ALIAS = ["cp3_cliente_a", "cp3_cliente_b", "cp3_cliente_c"];
let tokenEntrenador;
let ejercicioId;
const clientes = {}; // alias -> { token, clienteId, rutinaId, rutinaDiaId, rutinaEjercicioId, sesionId, peso }

const conToken = (peticion, token) => peticion.set("Authorization", `Bearer ${token}`);

async function registrar(alias, rol) {
  const datos = datosRegistro(alias, rol);
  creados.push(datos.correo);
  const res = await request(app).post(`${API}/auth/registro`).send(datos);
  expect(res.status).toBe(201);
  return res.body.token;
}

beforeAll(async () => {
  tokenEntrenador = await registrar("cp3_entrenador", "entrenador");
  const { body } = await conToken(request(app).get(`${API}/vinculos/codigo`), tokenEntrenador);

  for (const alias of ALIAS) {
    const token = await registrar(alias, "cliente");
    const vinculo = await conToken(request(app).post(`${API}/vinculos`), token).send({ codigo: body.codigo });
    expect(vinculo.status).toBe(201);
    clientes[alias] = { token };
  }

  const lista = await conToken(request(app).get(`${API}/clientes`), tokenEntrenador);
  for (const c of lista.body.clientes) {
    const alias = ALIAS.find((a) => c.apellidos === "Automatizada" && c.nombre === `Prueba ${a}`);
    clientes[alias].clienteId = c.id;
  }

  const ejercicios = await conToken(request(app).get(`${API}/ejercicios`), tokenEntrenador);
  ejercicioId = ejercicios.body.ejercicios.find((e) => e.tipo === "general").id;
});

afterAll(async () => {
  await borrarUsuariosDePrueba(creados);
  await cerrarConexion();
});

describe("CP-3 · guardado y recuperación de sesiones con 3 clientes", () => {
  it("el entrenador asigna una rutina a cada cliente", async () => {
    for (const [i, alias] of ALIAS.entries()) {
      const res = await conToken(request(app).post(`${API}/rutinas`), tokenEntrenador).send({
        clienteId: clientes[alias].clienteId,
        nombre: `Rutina CP-3 ${alias}`,
        fechaInicio: hoy(),
        operacionId: `test-cp3-${alias}-${Date.now()}`,
        dias: [
          {
            diaSemana: diaDeLaSemana(hoy()),
            ejercicios: [{ ejercicioId, series: 2, repeticiones: 10, pesoObjetivoKg: 20 + i * 10 }],
          },
        ],
      });
      expect(res.status).toBe(201);
      const dia = res.body.rutina.dias[0];
      Object.assign(clientes[alias], {
        rutinaId: res.body.rutina.id,
        rutinaDiaId: dia.id,
        rutinaEjercicioId: dia.ejercicios[0].id,
      });
    }
  });

  it("cada cliente registra su sesión con peso y repeticiones por serie", async () => {
    for (const [i, alias] of ALIAS.entries()) {
      const c = clientes[alias];
      c.peso = 40 + i * 5; // A = 40 kg, B = 45 kg, C = 50 kg: así se nota si se cruzan
      const res = await conToken(request(app).post(`${API}/sesiones`), c.token).send({
        rutinaDiaId: c.rutinaDiaId,
        registros: [1, 2].map((numeroSerie) => ({
          rutinaEjercicioId: c.rutinaEjercicioId,
          ejercicioId,
          numeroSerie,
          pesoKg: c.peso,
          repeticiones: 10,
        })),
      });
      expect(res.status).toBe(201);
      c.sesionId = res.body.sesion.id;
    }
  });

  it("cada cliente ve SOLO su sesión, una sola vez y con sus datos", async () => {
    for (const alias of ALIAS) {
      const c = clientes[alias];
      const res = await conToken(request(app).get(`${API}/sesiones`), c.token);
      expect(res.status).toBe(200);
      expect(res.body.sesiones).toHaveLength(1);
      const [sesion] = res.body.sesiones;
      expect(sesion.id).toBe(c.sesionId);
      expect(sesion.rutina.id).toBe(c.rutinaId);
      expect(sesion.registros.map((r) => r.pesoKg)).toEqual([c.peso, c.peso]);
    }
  });

  it("el entrenador ve la sesión de cada uno de sus clientes", async () => {
    for (const alias of ALIAS) {
      const c = clientes[alias];
      const res = await conToken(
        request(app).get(`${API}/clientes/${c.clienteId}/sesiones`),
        tokenEntrenador
      );
      expect(res.status).toBe(200);
      expect(res.body.sesiones.map((s) => s.id)).toEqual([c.sesionId]);
    }
  });
});

describe("CP-6 · un cliente no puede ver registros de otro", () => {
  it("el cliente B no puede abrir la rutina del cliente A (404)", async () => {
    const res = await conToken(
      request(app).get(`${API}/rutinas/${clientes.cp3_cliente_a.rutinaId}`),
      clientes.cp3_cliente_b.token
    );
    expect(res.status).toBe(404);
  });

  it("el cliente B no puede registrar una sesión en el día de rutina del cliente A (404)", async () => {
    const res = await conToken(request(app).post(`${API}/sesiones`), clientes.cp3_cliente_b.token).send({
      rutinaDiaId: clientes.cp3_cliente_a.rutinaDiaId,
      registros: [{ ejercicioId, numeroSerie: 1, pesoKg: 10, repeticiones: 5 }],
    });
    expect(res.status).toBe(404);
  });

  it("un cliente no puede consultar el historial de clientes (ruta del entrenador, 403)", async () => {
    const res = await conToken(
      request(app).get(`${API}/clientes/${clientes.cp3_cliente_a.clienteId}/sesiones`),
      clientes.cp3_cliente_b.token
    );
    expect(res.status).toBe(403);
  });
});

describe("CP-8 · el entrenador modifica una rutina y el cliente ve el cambio", () => {
  it("cambia series y repeticiones; al volver a abrirla se conservan", async () => {
    const c = clientes.cp3_cliente_a;
    const res = await conToken(request(app).put(`${API}/rutinas/${c.rutinaId}`), tokenEntrenador).send({
      nombre: "Rutina CP-3 modificada",
      fechaInicio: hoy(),
      dias: [
        {
          diaSemana: diaDeLaSemana(hoy()),
          ejercicios: [{ ejercicioId, series: 4, repeticiones: 12, pesoObjetivoKg: 25 }],
        },
      ],
    });
    expect(res.status).toBe(200);

    // El cliente consulta su rutina activa (lo que vería la app móvil)
    const activa = await conToken(request(app).get(`${API}/rutinas/activa`), c.token);
    expect(activa.body.rutina.nombre).toBe("Rutina CP-3 modificada");
    expect(activa.body.rutina.dias[0].ejercicios[0]).toMatchObject({ series: 4, repeticiones: 12 });
  });

  it("la sesión ya registrada se conserva en el historial después del cambio", async () => {
    const c = clientes.cp3_cliente_a;
    const res = await conToken(request(app).get(`${API}/sesiones`), c.token);
    expect(res.body.sesiones.map((s) => s.id)).toEqual([c.sesionId]);
  });
});
