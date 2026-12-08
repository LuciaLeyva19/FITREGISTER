import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    // Carga api/.env (DATABASE_URL, JWT_SECRET...) antes de cada archivo de pruebas.
    // En GitHub Actions las variables llegan como secretos y no hace falta el .env.
    setupFiles: ["dotenv/config"],
    // Sin los registros de pino en la salida de las pruebas
    env: { LOG_LEVEL: process.env.LOG_LEVEL || "silent" },
    // Neon puede tardar en "despertar": damos margen a cada prueba y a beforeAll/afterAll
    testTimeout: 30000,
    hookTimeout: 60000,
    // Las de integración escriben en la base compartida: un archivo a la vez
    fileParallelism: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "./coverage",
      include: ["utils/**", "middlewares/**", "services/**", "controllers/**", "routes/**"],
      exclude: ["utils/cloudinary.js", "utils/logger.js"],
    },
  },
});
