import "dotenv/config"; // Debe ir primero: los demás módulos usan las variables del .env
import app from "./app.js";

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API de FITREGISTER en http://localhost:${PORT}/api/v1`);
  console.log(`Documentación (Scalar): http://localhost:${PORT}/api/v1/docs`);
});
