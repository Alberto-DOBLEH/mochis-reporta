const crypto = require("crypto");

/**
 * Cliente mínimo de Cloudinary (API REST con subida firmada), para guardar
 * las evidencias fuera del disco del servidor en producción.
 *
 * Se activa con CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
 * (el valor que muestra el panel de Cloudinary como "API environment variable").
 */
const API = "https://api.cloudinary.com/v1_1";
const TIEMPO_MAXIMO_MS = 20000;

const parsearCloudinaryUrl = (valor) => {
  const coincidencia = /^cloudinary:\/\/([^:@\s]+):([^@\s]+)@([^/?#\s]+)$/.exec(
    String(valor || "").trim(),
  );
  if (!coincidencia) return null;

  const [, apiKey, apiSecret, cloudName] = coincidencia;
  return { apiKey, apiSecret, cloudName };
};

/** Configuración activa, o null si Cloudinary no está configurado. */
const configCloudinary = () => parsearCloudinaryUrl(process.env.CLOUDINARY_URL);

/** Firma de Cloudinary: parámetros ordenados "k=v&k=v" + api_secret, en SHA-1. */
const firmar = (parametros, apiSecret) => {
  const cadena = Object.keys(parametros)
    .sort()
    .map((clave) => `${clave}=${parametros[clave]}`)
    .join("&");
  return crypto.createHash("sha1").update(cadena + apiSecret).digest("hex");
};

const llamar = async (config, accion, parametros, archivo) => {
  const firmados = { ...parametros, timestamp: Math.floor(Date.now() / 1000) };
  const formulario = new FormData();

  if (archivo) {
    formulario.append("file", new Blob([archivo.buffer], { type: archivo.mimetype }), "evidencia");
  }
  Object.entries(firmados).forEach(([clave, valor]) => formulario.append(clave, String(valor)));
  formulario.append("api_key", config.apiKey);
  formulario.append("signature", firmar(firmados, config.apiSecret));

  const respuesta = await fetch(`${API}/${config.cloudName}/image/${accion}`, {
    method: "POST",
    body: formulario,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  });
  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = new Error(
      `Cloudinary (${accion}) respondió ${respuesta.status}: ${datos?.error?.message || "sin detalle"}`,
    );
    error.statusCode = 502;
    throw error;
  }

  return datos;
};

const subirImagen = async (config, archivo, carpeta) => {
  const datos = await llamar(config, "upload", { folder: carpeta }, archivo);
  return { url: datos.secure_url, public_id: datos.public_id };
};

const eliminarImagen = (config, publicId) => llamar(config, "destroy", { public_id: publicId });

module.exports = {
  parsearCloudinaryUrl,
  configCloudinary,
  firmar,
  subirImagen,
  eliminarImagen,
};
