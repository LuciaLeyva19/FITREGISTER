import { describe, it, expect } from "vitest";
import {
  registroSchema,
  loginSchema,
  idParamSchema,
  vincularPorCodigoSchema,
  crearRutinaSchema,
  crearSesionSchema,
  historialSesionesSchema,
  crearSolicitudSchema,
  atenderSolicitudSchema,
  filtroNotificacionesSchema,
  cuestionarioSchema,
} from "../../utils/esquemas.js";

const registroValido = {
  nombre: "Ana",
  apellidos: "López",
  correo: "ana@prueba.com",
  contrasena: "Segura123",
  rol: "entrenador",
};

const rutinaValida = {
  clienteId: 1,
  nombre: "Fuerza básica",
  fechaInicio: "2026-12-07",
  dias: [
    {
      diaSemana: "lunes",
      ejercicios: [{ ejercicioId: 1, series: 3, repeticiones: 10 }],
    },
  ],
};

// Lista de campos con error que regresa Zod
const camposConError = (resultado) => resultado.error.issues.map((i) => i.path.join("."));

describe("registroSchema", () => {
  it("acepta un registro de entrenador y otro de cliente", () => {
    expect(registroSchema.safeParse(registroValido).success).toBe(true);
    expect(registroSchema.safeParse({ ...registroValido, rol: "cliente" }).success).toBe(true);
  });

  it("limpia el correo: quita espacios y lo pasa a minúsculas", () => {
    const r = registroSchema.safeParse({ ...registroValido, correo: "  MAYUS@Prueba.com " });
    expect(r.success).toBe(true);
    expect(r.data.correo).toBe("mayus@prueba.com");
  });

  it("rechaza un rol que no existe", () => {
    const r = registroSchema.safeParse({ ...registroValido, rol: "admin" });
    expect(r.success).toBe(false);
    expect(camposConError(r)).toContain("rol");
  });

  it("rechaza contraseña de menos de 8 caracteres", () => {
    expect(registroSchema.safeParse({ ...registroValido, contrasena: "123" }).success).toBe(false);
  });

  it("marca todos los campos que faltan", () => {
    const r = registroSchema.safeParse({ correo: "hola", contrasena: "123" });
    expect(r.success).toBe(false);
    expect(camposConError(r)).toEqual(
      expect.arrayContaining(["nombre", "apellidos", "correo", "contrasena", "rol"])
    );
  });
});

describe("loginSchema", () => {
  it("acepta correo y contraseña", () => {
    expect(loginSchema.safeParse({ correo: "a@b.com", contrasena: "x" }).success).toBe(true);
  });

  it("rechaza el body vacío", () => {
    const r = loginSchema.safeParse({});
    expect(r.success).toBe(false);
    expect(camposConError(r)).toEqual(expect.arrayContaining(["correo", "contrasena"]));
  });
});

describe("idParamSchema", () => {
  it("convierte el texto de la URL a número", () => {
    expect(idParamSchema.parse({ id: "15" }).id).toBe(15);
  });

  it("rechaza 0, negativos y texto", () => {
    expect(idParamSchema.safeParse({ id: "0" }).success).toBe(false);
    expect(idParamSchema.safeParse({ id: "-3" }).success).toBe(false);
    expect(idParamSchema.safeParse({ id: "abc" }).success).toBe(false);
  });
});

describe("vincularPorCodigoSchema", () => {
  it("acepta 8 caracteres y los pasa a mayúsculas", () => {
    expect(vincularPorCodigoSchema.parse({ codigo: " abcd1234 " }).codigo).toBe("ABCD1234");
  });

  it("rechaza códigos de otra longitud", () => {
    expect(vincularPorCodigoSchema.safeParse({ codigo: "ABC" }).success).toBe(false);
  });
});

describe("crearRutinaSchema", () => {
  it("acepta una rutina mínima válida", () => {
    expect(crearRutinaSchema.safeParse(rutinaValida).success).toBe(true);
  });

  it("acepta un operacionId válido (8 a 100 caracteres, letras, números y _ : . -)", () => {
    const r = crearRutinaSchema.safeParse({ ...rutinaValida, operacionId: "op_2026:12.07-a" });
    expect(r.success).toBe(true);
  });

  it("rechaza un operacionId corto o con caracteres no permitidos", () => {
    expect(crearRutinaSchema.safeParse({ ...rutinaValida, operacionId: "abc" }).success).toBe(false);
    expect(
      crearRutinaSchema.safeParse({ ...rutinaValida, operacionId: "con espacios!" }).success
    ).toBe(false);
    expect(
      crearRutinaSchema.safeParse({ ...rutinaValida, operacionId: "x".repeat(101) }).success
    ).toBe(false);
  });

  it("rechaza que el mismo día de la semana aparezca dos veces", () => {
    const dias = [rutinaValida.dias[0], rutinaValida.dias[0]];
    expect(crearRutinaSchema.safeParse({ ...rutinaValida, dias }).success).toBe(false);
  });

  it("rechaza fecha de fin antes de la de inicio", () => {
    const r = crearRutinaSchema.safeParse({ ...rutinaValida, fechaFin: "2026-12-01" });
    expect(r.success).toBe(false);
    expect(camposConError(r)).toContain("fechaFin");
  });

  it("rechaza un día sin ejercicios y una fecha mal escrita", () => {
    const sinEjercicios = { ...rutinaValida, dias: [{ diaSemana: "lunes", ejercicios: [] }] };
    expect(crearRutinaSchema.safeParse(sinEjercicios).success).toBe(false);
    expect(crearRutinaSchema.safeParse({ ...rutinaValida, fechaInicio: "07/12/2026" }).success).toBe(
      false
    );
  });
});

describe("crearSesionSchema", () => {
  const serie = { ejercicioId: 1, rutinaEjercicioId: 5, numeroSerie: 1, pesoKg: 20, repeticiones: 10 };

  it("acepta series válidas, con peso null (peso corporal)", () => {
    const r = crearSesionSchema.safeParse({
      rutinaDiaId: 1,
      registros: [serie, { ...serie, numeroSerie: 2, pesoKg: null }],
    });
    expect(r.success).toBe(true);
  });

  it("rechaza la misma serie repetida", () => {
    const r = crearSesionSchema.safeParse({ rutinaDiaId: 1, registros: [serie, serie] });
    expect(r.success).toBe(false);
  });

  it("rechaza una sesión sin series", () => {
    expect(crearSesionSchema.safeParse({ rutinaDiaId: 1, registros: [] }).success).toBe(false);
  });

  // CP-1 del plan de pruebas: datos válidos e inválidos de una serie
  const sesionCon = (cambios) => ({
    rutinaDiaId: 1,
    registros: [{ ejercicioId: 1, numeroSerie: 1, pesoKg: 40, repeticiones: 10, ...cambios }],
  });
  const errorEn = (cambios) => {
    const r = crearSesionSchema.safeParse(sesionCon(cambios));
    return r.success ? null : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
  };

  it("CP-1 · acepta 40 kg y 10 repeticiones", () => {
    expect(crearSesionSchema.safeParse(sesionCon({})).success).toBe(true);
  });

  it("CP-1 · rechaza peso negativo con un mensaje claro", () => {
    expect(errorEn({ pesoKg: -5 })).toEqual(["registros.0.pesoKg: El peso no puede ser negativo"]);
  });

  it("CP-1 · rechaza repeticiones en cero", () => {
    expect(errorEn({ repeticiones: 0 })).toEqual(["registros.0.repeticiones: Mínimo 1 repetición"]);
  });

  it("CP-1 · rechaza texto en lugar de números", () => {
    expect(errorEn({ pesoKg: "cuarenta" })).toEqual(["registros.0.pesoKg: pesoKg debe ser un número"]);
    expect(errorEn({ repeticiones: "diez" })).toEqual([
      "registros.0.repeticiones: repeticiones debe ser un número",
    ]);
  });

  it("CP-1 · rechaza campos vacíos (sin repeticiones ni ejercicio)", () => {
    expect(errorEn({ repeticiones: undefined, ejercicioId: undefined })).toHaveLength(2);
  });
});

describe("historialSesionesSchema", () => {
  it("acepta un rango válido y también sin fechas", () => {
    expect(historialSesionesSchema.safeParse({ desde: "2026-11-01", hasta: "2026-11-30" }).success).toBe(
      true
    );
    expect(historialSesionesSchema.safeParse({}).success).toBe(true);
  });

  it("rechaza desde después de hasta", () => {
    const r = historialSesionesSchema.safeParse({ desde: "2026-12-10", hasta: "2026-12-01" });
    expect(r.success).toBe(false);
    expect(camposConError(r)).toContain("hasta");
  });
});

describe("crearSolicitudSchema", () => {
  it("acepta los tres tipos de solicitud", () => {
    for (const tipo of ["solicitud_cambio_ejercicio", "solicitud_nueva_rutina", "consulta"]) {
      expect(crearSolicitudSchema.safeParse({ tipo, mensaje: "Hola coach" }).success).toBe(true);
    }
  });

  it("rechaza un tipo que el cliente no puede crear", () => {
    expect(
      crearSolicitudSchema.safeParse({ tipo: "sesion_completada", mensaje: "Hola" }).success
    ).toBe(false);
  });
});

describe("atenderSolicitudSchema", () => {
  it("acepta atendida o rechazada, con o sin respuesta", () => {
    expect(atenderSolicitudSchema.safeParse({ estado: "atendida", respuesta: "Listo" }).success).toBe(
      true
    );
    expect(atenderSolicitudSchema.safeParse({ estado: "rechazada" }).success).toBe(true);
  });

  it("rechaza el estado pendiente", () => {
    expect(atenderSolicitudSchema.safeParse({ estado: "pendiente" }).success).toBe(false);
  });

  it("rechaza respuesta vacía o de más de 1000 caracteres", () => {
    expect(atenderSolicitudSchema.safeParse({ estado: "atendida", respuesta: "   " }).success).toBe(
      false
    );
    expect(
      atenderSolicitudSchema.safeParse({ estado: "atendida", respuesta: "a".repeat(1001) }).success
    ).toBe(false);
  });
});

describe("filtroNotificacionesSchema", () => {
  it("convierte los textos de la URL a booleano y número", () => {
    expect(filtroNotificacionesSchema.parse({ soloNoLeidas: "true", limite: "20" })).toEqual({
      soloNoLeidas: true,
      limite: 20,
    });
  });

  it("rechaza limite fuera de 1 a 100", () => {
    expect(filtroNotificacionesSchema.safeParse({ limite: "0" }).success).toBe(false);
    expect(filtroNotificacionesSchema.safeParse({ limite: "101" }).success).toBe(false);
  });
});

describe("cuestionarioSchema", () => {
  it("convierte los textos opcionales vacíos en null", () => {
    const r = cuestionarioSchema.parse({
      objetivo: "Bajar de peso",
      experiencia: "Principiante",
      disponibilidad: "3 días",
      lesiones: "   ",
    });
    expect(r.lesiones).toBeNull();
  });

  it("exige objetivo, experiencia y disponibilidad", () => {
    const r = cuestionarioSchema.safeParse({});
    expect(r.success).toBe(false);
    expect(camposConError(r)).toEqual(
      expect.arrayContaining(["objetivo", "experiencia", "disponibilidad"])
    );
  });
});
