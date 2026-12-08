// Borra cuentas de prueba (solo correos que empiezan con "test_") y todo lo que colgaba de ellas.
// Lo usan las pruebas de la PWA al terminar:
//   npx tsx tests/limpiar-usuarios-prueba.js test_e2e_a@prueba.com test_e2e_b@prueba.com
import "dotenv/config";

const { borrarUsuariosDePrueba, cerrarConexion } = await import("./integracion/ayudantes.js");

const correos = process.argv.slice(2);
await borrarUsuariosDePrueba(correos);
await cerrarConexion();
console.log(`Limpieza: ${correos.filter((c) => c.startsWith("test_")).length} cuentas de prueba revisadas y borradas con sus datos`);
