import "dotenv/config"; // Debe ir primero: los demás módulos usan las variables del .env
import app from "./app.js";

const PORT = process.env.PORT || 4000;

// En Render se usa la URL pública (Render pone RENDER_EXTERNAL_URL solo); en local, localhost
const URL_BASE = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

app.listen(PORT, () => {
  console.log(`API de FITREGISTER en ${URL_BASE}/api/v1`);
  console.log(`Documentación (Scalar): ${URL_BASE}/api/v1/docs`);
});
