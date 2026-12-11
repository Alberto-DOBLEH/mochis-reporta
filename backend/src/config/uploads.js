const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { configCloudinary, subirImagen, eliminarImagen } = require("./cloudinary");

/**
 * Almacenamiento de evidencias.
 *
 * Con CLOUDINARY_URL configurada las fotos se suben a Cloudinary (producción);
 * sin ella se guardan en disco local (desarrollo y pruebas). En ambos casos se
 * devuelve `{ url, public_id }` por cada archivo.
 */
const CARPETA_CLOUDINARY = (process.env.CLOUDINARY_FOLDER || "mochis-reporta/reportes").trim();
const MAX_IMAGENES = 3;
const MAX_TAMANO_IMAGEN = 5 * 1024 * 1024; // 5 MB

// UPLOADS_DIR permite moverlo (p. ej. a un volumen en producción o a una
// carpeta temporal durante las pruebas).
const DIRECTORIO_UPLOADS = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, "..", "..", "uploads", "reportes");
const URL_PUBLICA = "/uploads/reportes";

const MIME_A_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!MIME_A_EXT[file.mimetype]) {
    const error = new Error(
      "Formato de imagen no permitido. Usa JPEG, PNG o WebP.",
    );
    error.statusCode = 400;
    return cb(error);
  }

  return cb(null, true);
};

const subirImagenes = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_TAMANO_IMAGEN,
    files: MAX_IMAGENES,
  },
}).array("fotos", MAX_IMAGENES);

const guardarEnCloudinary = async (config, archivos) => {
  const resultados = await Promise.allSettled(
    archivos.map((archivo) => subirImagen(config, archivo, CARPETA_CLOUDINARY)),
  );
  const subidas = resultados.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const fallo = resultados.find((r) => r.status === "rejected");

  if (fallo) {
    // No dejar fotos huérfanas si solo una parte se subió.
    await eliminarEvidencias(subidas);
    throw fallo.reason;
  }

  return subidas;
};

const guardarEvidencias = async (archivos = []) => {
  if (archivos.length === 0) return [];

  const cloudinary = configCloudinary();
  if (cloudinary) return guardarEnCloudinary(cloudinary, archivos);

  await fs.mkdir(DIRECTORIO_UPLOADS, { recursive: true });

  const evidencias = [];

  for (const archivo of archivos) {
    const extension = MIME_A_EXT[archivo.mimetype] || ".jpg";
    const nombre = `${crypto.randomUUID()}${extension}`;
    const rutaCompleta = path.join(DIRECTORIO_UPLOADS, nombre);

    await fs.writeFile(rutaCompleta, archivo.buffer);

    evidencias.push({
      url: `${URL_PUBLICA}/${nombre}`,
      public_id: null,
    });
  }

  return evidencias;
};

const eliminarEvidencias = async (evidencias = []) => {
  const cloudinary = configCloudinary();

  await Promise.all(
    evidencias.map(async (evidencia) => {
      if (evidencia?.public_id && cloudinary) {
        try {
          await eliminarImagen(cloudinary, evidencia.public_id);
        } catch (error) {
          console.error("[EVIDENCIAS] No se pudo eliminar de Cloudinary:", error.message);
        }
        return;
      }

      if (!evidencia?.url?.startsWith(URL_PUBLICA)) return;

      const nombre = path.basename(evidencia.url);
      const ruta = path.join(DIRECTORIO_UPLOADS, nombre);

      try {
        await fs.unlink(ruta);
      } catch {
        // Si el archivo no existe, no hay nada que limpiar.
      }
    }),
  );
};

/** Devuelve una URL absoluta para que Flutter y el admin puedan mostrarla. */
const urlAbsoluta = (req, url) => {
  if (!url) return null;

  if (/^https?:\/\//i.test(url)) return url;

  const base = (process.env.BACKEND_URL || `${req.protocol}://${req.get("host")}`)
    .trim()
    .replace(/\/$/, "");

  return `${base}${url}`;
};

module.exports = {
  MAX_IMAGENES,
  MAX_TAMANO_IMAGEN,
  DIRECTORIO_UPLOADS,
  URL_PUBLICA,
  subirImagenes,
  guardarEvidencias,
  eliminarEvidencias,
  urlAbsoluta,
};
