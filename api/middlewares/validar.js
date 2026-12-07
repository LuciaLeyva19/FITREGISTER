import { ErrorApi } from "../utils/ErrorApi.js";

// Valida una parte de la petición con un esquema de Zod y la reemplaza por los datos limpios.
// origen: "body" (por defecto), "params" (p. ej. /:id) o "query" (p. ej. ?clienteId=3)
export function validar(esquema, origen = "body") {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req[origen] ?? {});

    if (!resultado.success) {
      const errores = resultado.error.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensaje: issue.message,
      }));
      throw new ErrorApi(400, "Datos inválidos", errores);
    }

    // En Express 5 req.query es de solo lectura, por eso la query limpia va en req.consulta
    if (origen === "query") {
      req.consulta = resultado.data;
    } else {
      req[origen] = resultado.data;
    }
    next();
  };
}
