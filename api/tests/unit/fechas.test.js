import { describe, it, expect, vi, afterEach } from "vitest";
import {
  restarDias,
  lunesDeLaSemana,
  semanaDeRutina,
  diaDeLaSemana,
  numeroDia,
  nombreDia,
  aTexto,
  hoy,
} from "../../utils/fechas.js";

describe("restarDias", () => {
  it("resta días dentro del mismo mes y entre meses", () => {
    expect(restarDias("2026-12-03", 29)).toBe("2026-11-04");
  });

  it("respeta febrero (2026 no es bisiesto)", () => {
    expect(restarDias("2026-03-01", 1)).toBe("2026-02-28");
  });

  it("cambia de año", () => {
    expect(restarDias("2026-01-01", 1)).toBe("2025-12-31");
  });

  it("con 0 días regresa la misma fecha", () => {
    expect(restarDias("2026-12-03", 0)).toBe("2026-12-03");
  });
});

describe("diaDeLaSemana, numeroDia y nombreDia", () => {
  it("identifica el día de la semana de una fecha", () => {
    expect(diaDeLaSemana("2026-12-07")).toBe("lunes");
    expect(diaDeLaSemana("2026-12-03")).toBe("jueves");
    expect(diaDeLaSemana("2026-12-06")).toBe("domingo");
  });

  it("numera de lunes (1) a domingo (7)", () => {
    expect(numeroDia("lunes")).toBe(1);
    expect(numeroDia("domingo")).toBe(7);
  });

  it("da el nombre con mayúscula y acento", () => {
    expect(nombreDia("miercoles")).toBe("Miércoles");
    expect(nombreDia("sabado")).toBe("Sábado");
  });
});

describe("lunesDeLaSemana (las semanas van de lunes a domingo)", () => {
  it("un lunes es su propio lunes", () => {
    expect(lunesDeLaSemana("2026-12-07")).toBe("2026-12-07");
  });

  it("un jueves regresa al lunes anterior", () => {
    expect(lunesDeLaSemana("2026-12-03")).toBe("2026-11-30");
  });

  it("un domingo pertenece a la semana que empezó el lunes anterior", () => {
    expect(lunesDeLaSemana("2026-12-06")).toBe("2026-11-30");
  });
});

describe("semanaDeRutina", () => {
  // La rutina empieza un jueves; la fecha de inicio llega de Prisma como Date
  const inicio = new Date("2026-12-03T00:00:00Z");

  it("la semana en que empieza es la 1, aunque empiece a media semana", () => {
    expect(semanaDeRutina(inicio, "2026-12-03")).toBe(1);
    expect(semanaDeRutina(inicio, "2026-12-06")).toBe(1);
  });

  it("el lunes siguiente ya es la semana 2", () => {
    expect(semanaDeRutina(inicio, "2026-12-07")).toBe(2);
  });

  it("cuenta semanas completas hacia adelante", () => {
    expect(semanaDeRutina(inicio, "2026-12-21")).toBe(4);
  });
});

describe("aTexto", () => {
  it("convierte un Date a AAAA-MM-DD", () => {
    expect(aTexto(new Date("2026-12-03T00:00:00Z"))).toBe("2026-12-03");
  });

  it("regresa null si no hay fecha", () => {
    expect(aTexto(null)).toBeNull();
  });
});

describe("hoy (zona horaria America/Hermosillo, UTC-7)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("a las 5:00 UTC del 7 de diciembre en Sonora todavía es 6 de diciembre", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T05:00:00Z"));
    expect(hoy()).toBe("2026-12-06");
  });

  it("a las 12:00 UTC ya es el mismo día en Sonora", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    expect(hoy()).toBe("2026-12-07");
  });
});
