// Error con código HTTP. Uso: throw new ErrorApi(409, "El correo ya está registrado")
export class ErrorApi extends Error {
  constructor(status, mensaje, errores) {
    super(mensaje);
    this.name = "ErrorApi";
    this.status = status;
    this.errores = errores;
  }
}
