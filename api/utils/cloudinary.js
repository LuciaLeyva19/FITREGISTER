import { v2 as cloudinary } from "cloudinary";

// Las credenciales salen del .env. El API_SECRET vive SOLO aquí, en el backend:
// nunca se manda a Angular ni a Ionic.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Todas las fotos de ejercicios van en fitregister/ejercicios/<entrenadorId>/
export const CARPETA_EJERCICIOS = "fitregister/ejercicios";

export { cloudinary };