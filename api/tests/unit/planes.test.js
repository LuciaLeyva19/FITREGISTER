import { describe, it, expect } from "vitest";
import { LIMITES_FREE, DIAS_PRUEBA_PRO } from "../../utils/planes.js";

describe("Límites del plan gratuito", () => {
  it("permite 5 clientes, 10 ejercicios personalizados y 30 días de historial", () => {
    expect(LIMITES_FREE).toEqual({
      clientes: 5,
      ejerciciosPersonalizados: 10,
      diasHistorial: 30,
    });
  });

  it("la prueba gratuita de Pro dura 30 días", () => {
    expect(DIAS_PRUEBA_PRO).toBe(30);
  });
});
