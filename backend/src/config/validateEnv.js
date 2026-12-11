const { parsearCloudinaryUrl } = require("./cloudinary");
const { listaDeOrigenes } = require("./cors");

const SECRETO_DE_EJEMPLO = "cambia_este_secreto_en_produccion";
const LONGITUD_MINIMA_SECRETO = 32;

const esHttps = (valor) => {
  try {
    return new URL(valor).protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * Valida las variables de entorno al arrancar la API.
 * Si hay algún error, detiene el proceso con un mensaje claro.
 *
 * En producción además exige un JWT_SECRET fuerte y URLs públicas en HTTPS,
 * y avisa si las fotos se guardarían en un disco que el hosting puede borrar.
 */
const validateEnv = () => {
  const errores = [];
  const avisos = [];

  const required = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    errores.push(`Variables de entorno faltantes: ${missing.join(", ")}`);
  }

  if (process.env.CLOUDINARY_URL && !parsearCloudinaryUrl(process.env.CLOUDINARY_URL)) {
    errores.push(
      "CLOUDINARY_URL no tiene el formato cloudinary://<api_key>:<api_secret>@<cloud_name>",
    );
  }

  if (process.env.NODE_ENV === "production") {
    const secreto = process.env.JWT_SECRET || "";
    if (secreto && (secreto === SECRETO_DE_EJEMPLO || secreto.length < LONGITUD_MINIMA_SECRETO)) {
      errores.push(
        `JWT_SECRET debe tener al menos ${LONGITUD_MINIMA_SECRETO} caracteres y no ser el de ejemplo ` +
          "(genera uno con: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\")",
      );
    }

    const origenes = listaDeOrigenes(process.env.FRONTEND_URL);
    if (origenes.length === 0) {
      errores.push("FRONTEND_URL es obligatoria en producción (URL de la web, para CORS)");
    } else if (!origenes.every(esHttps)) {
      errores.push("FRONTEND_URL debe usar https:// en producción");
    }

    if (!process.env.BACKEND_URL) {
      errores.push("BACKEND_URL es obligatoria en producción (URL pública de esta API)");
    } else if (!esHttps(process.env.BACKEND_URL.trim())) {
      errores.push("BACKEND_URL debe usar https:// en producción");
    }

    if (!process.env.CLOUDINARY_URL) {
      avisos.push(
        "CLOUDINARY_URL no está configurada: las fotos se guardarán en el disco del servidor " +
          "y se perderán si el hosting lo reinicia.",
      );
    }
  }

  avisos.forEach((aviso) => console.warn(`⚠️  ${aviso}`));

  if (errores.length > 0) {
    console.error("\n❌ Configuración inválida:");
    errores.forEach((error) => console.error(`   - ${error}`));
    console.error("   Revisa backend/.env.example.\n");
    process.exit(1);
  }
};

module.exports = validateEnv;
