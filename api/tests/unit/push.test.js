// utils/push.js con Firebase y Prisma simulados: no manda nada real ni toca la base.
import { describe, it, expect, vi, beforeEach } from "vitest";

const enviar = vi.fn();
const buscar = vi.fn();
const borrar = vi.fn();

vi.mock("firebase-admin/app", () => ({ initializeApp: vi.fn(() => ({})), cert: vi.fn((c) => c) }));
vi.mock("firebase-admin/messaging", () => ({ getMessaging: () => ({ sendEachForMulticast: enviar }) }));
vi.mock("../../utils/prisma.js", () => ({
  prisma: { dispositivo: { findMany: buscar, deleteMany: borrar } },
}));

const cuenta = Buffer.from(JSON.stringify({ project_id: "demo", client_email: "x@demo", private_key: "k" })).toString("base64");

async function cargar(conCredencial = true) {
  vi.resetModules();
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", conCredencial ? cuenta : "");
  return import("../../utils/push.js");
}

const esperar = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  vi.clearAllMocks();
  buscar.mockResolvedValue([{ token: "bueno" }, { token: "viejo" }]);
  enviar.mockResolvedValue({
    successCount: 1,
    failureCount: 1,
    responses: [{ success: true }, { success: false, error: { code: "messaging/registration-token-not-registered" } }],
  });
});

describe("notificarClientes", () => {
  it("sin FIREBASE_SERVICE_ACCOUNT no hace nada", async () => {
    const { notificarClientes } = await cargar(false);
    notificarClientes([1], { titulo: "t", cuerpo: "c" });
    await esperar();
    expect(buscar).not.toHaveBeenCalled();
  });

  it("manda la push a los celulares de los clientes con los datos como texto", async () => {
    const { notificarClientes } = await cargar();
    notificarClientes([7], { titulo: "Nueva rutina", cuerpo: "Hola", datos: { tipo: "rutina_asignada", rutinaId: 3 } });
    await esperar();

    expect(buscar).toHaveBeenCalledWith({ where: { usuario: { cliente: { id: { in: [7] } } } }, select: { token: true } });
    expect(enviar).toHaveBeenCalledWith(
      expect.objectContaining({
        tokens: ["bueno", "viejo"],
        notification: { title: "Nueva rutina", body: "Hola" },
        data: { tipo: "rutina_asignada", rutinaId: "3" },
      })
    );
  });

  it("borra los tokens que Firebase ya no reconoce", async () => {
    const { notificarClientes } = await cargar();
    notificarClientes([7], { titulo: "t", cuerpo: "c" });
    await vi.waitFor(() => expect(borrar).toHaveBeenCalledWith({ where: { token: { in: ["viejo"] } } }));
  });

  it("si Firebase falla no lanza error", async () => {
    enviar.mockRejectedValue(new Error("sin red"));
    const { notificarClientes } = await cargar();
    expect(() => notificarClientes([7], { titulo: "t", cuerpo: "c" })).not.toThrow();
    await esperar();
  });

  it("sin clientes no consulta nada", async () => {
    const { notificarClientes } = await cargar();
    notificarClientes([null], { titulo: "t", cuerpo: "c" });
    await esperar();
    expect(buscar).not.toHaveBeenCalled();
  });
});

describe("recortar", () => {
  it("deja igual un texto corto y recorta uno largo", async () => {
    const { recortar } = await cargar(false);
    expect(recortar("hola")).toBe("hola");
    expect(recortar("a".repeat(200))).toHaveLength(150);
  });
});
