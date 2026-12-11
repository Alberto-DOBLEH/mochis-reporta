/**
 * Opciones TLS para MySQL/MariaDB.
 *
 * DB_SSL=true activa TLS (lo exigen casi todas las bases administradas).
 * Con DB_SSL_CA (el certificado CA en PEM, con saltos de línea reales o "\n")
 * además se verifica el certificado del servidor.
 */
function opcionesSsl(env = process.env) {
  if (env.DB_SSL !== "true") return undefined;
  if (!env.DB_SSL_CA) return { rejectUnauthorized: false };
  return { ca: env.DB_SSL_CA.replace(/\\n/g, "\n"), rejectUnauthorized: true };
}

module.exports = { opcionesSsl };
