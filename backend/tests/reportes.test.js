const {
  hacerRequest,
  hacerFormData,
  assert,
  assertEqual,
  seccion,
  login,
} = require("./helpers");
const { sectorDe } = require("../src/controllers/reportesController");
const { LOS_MOCHIS } = require("../src/constants/geo");

// Dispositivos de prueba: datos_prueba.sql asigna los reportes impares al 1 y
// los pares al 2 (guardados como SHA-256 de estos identificadores).
const DISPOSITIVO_1 = "dispositivo-demo-0000000000000001";
const DISPOSITIVO_2 = "dispositivo-demo-0000000000000002";
const DISPOSITIVO_NUEVO = `dispositivo-nuevo-${Date.now()}-0000000000`;

// PNG de 1x1 píxel usado como evidencia falsa en las pruebas.
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

const nuevoFormData = ({
  titulo = "Prueba visual de evidencia",
  categoria = 1,
  latitud = 25.792,
  longitud = -108.988,
  fotos = [],
} = {}) => {
  const formData = new FormData();
  formData.append("titulo", titulo);
  formData.append("descripcion", "Reporte creado durante la suite de pruebas.");
  formData.append("id_categoria", String(categoria));
  formData.append("latitud", String(latitud));
  formData.append("longitud", String(longitud));
  formData.append("direccion_referencia", "Calle de prueba, Col. Centro");
  fotos.forEach((nombre, indice) => {
    formData.append(
      "fotos",
      new Blob([Buffer.from(PNG_BASE64, "base64")], { type: "image/png" }),
      `${nombre}-${indice}.png`,
    );
  });
  return formData;
};

async function testReportes() {
  let tokenAdmin = null;
  let idReporteJson = null;
  let idReporteFotos = null;
  let idReporteRechazo = null;
  let urlFoto = null;

  // ──────────────────────────────────────────────────────────────────────────
  seccion("PREPARACIÓN — Sesión de administrador");

  {
    const { status, cuerpo } = await login("admin@servicios.test", "Admin123!");
    assertEqual(status, 200, "Login de admin para pruebas de reportes");
    tokenAdmin = cuerpo.token;
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("CATEGORÍAS DE SERVICIOS PÚBLICOS");

  {
    const { status, cuerpo } = await hacerRequest("/categorias");
    assertEqual(status, 200, "GET /api/categorias responde 200");
    assertEqual(cuerpo.total, 9, "Hay 9 categorías activas");
    assert(
      cuerpo.categorias.some(
        (c) => c.nombre === "Alumbrado público" && c.color,
      ),
      "El catálogo incluye nombre y color de cada servicio",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("ALTA DE REPORTES — Validación y GPS");

  {
    const { status } = await hacerRequest("/reportes", {
      method: "POST",
      body: JSON.stringify({
        titulo: "Reporte sin dispositivo",
        id_categoria: 1,
        latitud: 25.79,
        longitud: -108.98,
      }),
    });
    assertEqual(status, 400, "Crear reporte sin X-Dispositivo retorna 400");
  }

  {
    const { status } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": "corto" },
      body: JSON.stringify({
        titulo: "Dispositivo con formato inválido",
        id_categoria: 1,
        latitud: 25.79,
        longitud: -108.98,
      }),
    });
    assertEqual(status, 400, "Un identificador de dispositivo inválido retorna 400");
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({
        titulo: "Reporte fuera de Los Mochis",
        id_categoria: 1,
        latitud: 19.4326,
        longitud: -99.1332,
      }),
    });
    assertEqual(status, 400, "Coordenadas fuera de Los Mochis retornan 400");
    assert(
      String(cuerpo.error).includes("Los Mochis"),
      "El error indica que está fuera del área de cobertura",
    );
  }

  {
    const { status } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({
        titulo: "Categoría inexistente",
        id_categoria: 999,
        latitud: 25.79,
        longitud: -108.98,
      }),
    });
    assertEqual(status, 400, "Categoría inexistente retorna 400");
  }

  {
    const { status } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({
        titulo: "abc",
        id_categoria: 1,
        latitud: 25.79,
        longitud: -108.98,
      }),
    });
    assertEqual(status, 400, "Título demasiado corto retorna 400");
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({
        titulo: "Fuga de agua en la esquina",
        descripcion: "Sale agua de la tubería desde esta mañana.",
        id_categoria: 4,
        latitud: 25.7915,
        longitud: -108.9875,
        direccion_referencia: "Calle Prueba 12",
        id_usuario: 1,
        rol: "ADMIN",
      }),
    });
    assertEqual(status, 201, "Reporte válido sin fotos retorna 201");
    assertEqual(cuerpo.reporte?.estado, "PENDIENTE", "Nace en estado PENDIENTE");
    assert(
      /^SP-\d{4}-\d{4}$/.test(cuerpo.reporte?.folio || ""),
      "El folio tiene formato SP-AAAA-NNNN",
    );
    idReporteJson = cuerpo.reporte?.id_reporte;
  }

  {
    const { status, cuerpo } = await hacerFormData(
      "/reportes",
      nuevoFormData({ titulo: "Reporte con tres evidencias", fotos: ["a", "b", "c"] }),
      { headers: { "X-Dispositivo": DISPOSITIVO_1 } },
    );
    assertEqual(status, 201, "Reporte multipart con 3 fotos retorna 201");
    idReporteFotos = cuerpo.reporte?.id_reporte;
  }

  {
    const { status } = await hacerFormData(
      "/reportes",
      nuevoFormData({ titulo: "Demasiadas evidencias", fotos: ["a", "b", "c", "d"] }),
      { headers: { "X-Dispositivo": DISPOSITIVO_1 } },
    );
    assertEqual(status, 400, "Más de 3 imágenes retorna 400");
  }

  {
    const formData = nuevoFormData({ titulo: "Formato inválido" });
    formData.append(
      "fotos",
      new Blob([" texto "], { type: "text/plain" }),
      "no-imagen.txt",
    );
    const { status } = await hacerFormData("/reportes", formData, {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 400, "Archivo que no es imagen retorna 400");
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes", {
      method: "POST",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({
        titulo: "Reporte que será rechazado",
        id_categoria: 9,
        latitud: 25.7935,
        longitud: -108.9865,
      }),
    });
    assertEqual(status, 201, "Tercer reporte de prueba creado");
    idReporteRechazo = cuerpo.reporte?.id_reporte;
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("DETALLE Y EVIDENCIAS FOTOGRÁFICAS");

  {
    const { status, cuerpo } = await hacerRequest(`/reportes/${idReporteFotos}`, {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 200, "Detalle del reporte con fotos responde 200");
    assertEqual(cuerpo.reporte?.fotos?.length, 3, "Se guardaron 3 evidencias");
    assert(
      cuerpo.reporte.fotos.every((f) =>
        f.url.startsWith("http://localhost:3100/uploads/reportes/"),
      ),
      "Las URLs de fotos son absolutas y accesibles",
    );
    assert(
      cuerpo.historial?.length === 1 &&
        cuerpo.historial[0].estado_nuevo === "PENDIENTE",
      "El alta registra el estado inicial en el historial",
    );
    urlFoto = cuerpo.reporte.fotos[0].url;
  }

  if (urlFoto) {
    const respuesta = await fetch(urlFoto);
    assertEqual(respuesta.status, 200, "La evidencia se descarga por HTTP");
    assert(
      (respuesta.headers.get("content-type") || "").includes("image/png"),
      "La evidencia se sirve con MIME de imagen",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("MAPA PÚBLICO — Puntos exactos");

  {
    const { status, cuerpo } = await hacerRequest("/reportes");
    assertEqual(status, 200, "GET /api/reportes responde 200 sin token");
    assert(
      cuerpo.total >= 17,
      "El mapa incluye los reportes activos semilla y los nuevos",
    );
    assert(
      cuerpo.reportes.every(
        (r) =>
          !("origen" in r) &&
          !("id_dispositivo" in r) &&
          r.latitud >= LOS_MOCHIS.bounds.latMin &&
          r.latitud <= LOS_MOCHIS.bounds.latMax &&
          r.longitud >= LOS_MOCHIS.bounds.lngMin &&
          r.longitud <= LOS_MOCHIS.bounds.lngMax,
      ),
      "Los puntos son exactos, están en Los Mochis y no exponen datos internos",
    );
    assert(
      cuerpo.reportes.every((r) => r.categoria?.nombre && r.estado),
      "Cada punto incluye categoría y estado",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest(
      "/reportes?categoria_id=1&estado=PENDIENTE",
    );
    assertEqual(status, 200, "Filtros combinados del mapa responden 200");
    assert(
      cuerpo.reportes.every(
        (r) => r.id_categoria === 1 && r.estado === "PENDIENTE",
      ),
      "Los filtros por categoría y estado se aplican",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("MIS REPORTES — Aislamiento por dispositivo");

  {
    const { status, cuerpo } = await hacerRequest("/reportes/mis-reportes", {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 200, "Dispositivo 1 consulta mis-reportes");
    assertEqual(cuerpo.total, 11, "Dispositivo 1 ve sus 11 reportes");
    assert(
      [idReporteJson, idReporteFotos, idReporteRechazo].every((id) =>
        cuerpo.reportes.some((r) => r.id_reporte === id),
      ),
      "Los reportes creados quedaron asociados al dispositivo, no al body",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes/mis-reportes", {
      headers: { "X-Dispositivo": DISPOSITIVO_2 },
    });
    assertEqual(status, 200, "Dispositivo 2 consulta mis-reportes");
    assertEqual(cuerpo.total, 8, "Dispositivo 2 ve únicamente sus 8 reportes");
    assert(
      !cuerpo.reportes.some((r) => r.id_reporte === idReporteJson),
      "Dispositivo 2 no ve el reporte del dispositivo 1",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes/mis-reportes", {
      headers: { "X-Dispositivo": DISPOSITIVO_NUEVO },
    });
    assertEqual(status, 200, "Un dispositivo nuevo consulta mis-reportes");
    assertEqual(cuerpo.total, 0, "Un dispositivo nuevo no tiene reportes");
  }

  {
    const { status } = await hacerRequest("/reportes/mis-reportes");
    assertEqual(status, 400, "mis-reportes sin X-Dispositivo retorna 400");
  }

  {
    const { status } = await hacerRequest(`/reportes/${idReporteJson}`, {
      headers: { "X-Dispositivo": DISPOSITIVO_2 },
    });
    assertEqual(status, 403, "Otro dispositivo no puede ver el detalle");
  }

  {
    const { status, cuerpo } = await hacerRequest(`/reportes/${idReporteJson}`, {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 200, "El dispositivo que lo creó sí puede ver el detalle");
    assert(
      !("origen" in (cuerpo.reporte || {})) &&
        !("id_dispositivo" in (cuerpo.reporte || {})),
      "El detalle de ciudadano no expone datos internos",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest(`/reportes/${idReporteJson}`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "El admin puede ver cualquier reporte");
    assertEqual(
      cuerpo.reporte?.origen,
      "Ciudadano (app)",
      "El detalle de admin indica que el reporte vino de la app",
    );
    assert(
      !("id_dispositivo" in (cuerpo.reporte || {})),
      "Ni el admin recibe el identificador del dispositivo",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("CICLO DE VIDA — Transiciones e historial");

  {
    const { status } = await hacerRequest(`/reportes/${idReporteJson}/estado`, {
      method: "PATCH",
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
      body: JSON.stringify({ estado: "EN_PROCESO" }),
    });
    assertEqual(status, 401, "Sin sesión de admin no se pueden cambiar estados");
  }

  {
    const { status } = await hacerRequest(`/reportes/${idReporteJson}/estado`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ estado: "COMPLETADO" }),
    });
    assertEqual(status, 400, "PENDIENTE → COMPLETADO no es permitido");
  }

  {
    const { status, cuerpo } = await hacerRequest(
      `/reportes/${idReporteJson}/estado`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({
          estado: "EN_PROCESO",
          comentario: "Validado y asignado al equipo de agua potable.",
        }),
      },
    );
    assertEqual(status, 200, "PENDIENTE → EN_PROCESO retorna 200");
    assertEqual(cuerpo.reporte?.estado, "EN_PROCESO", "El reporte cambia de estado");
    assertEqual(cuerpo.historial?.length, 2, "El historial crece a 2 eventos");
  }

  {
    const { status } = await hacerRequest(`/reportes/${idReporteJson}/estado`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ estado: "EN_PROCESO" }),
    });
    assertEqual(status, 400, "Repetir el mismo estado retorna 400");
  }

  {
    const { status, cuerpo } = await hacerRequest(
      `/reportes/${idReporteJson}/estado`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({
          estado: "COMPLETADO",
          comentario: "Fuga reparada y verificada.",
        }),
      },
    );
    assertEqual(status, 200, "EN_PROCESO → COMPLETADO retorna 200");
    assert(cuerpo.reporte?.fecha_cierre, "COMPLETADO registra fecha de cierre");
    assertEqual(cuerpo.historial?.length, 3, "El historial crece a 3 eventos");
  }

  {
    const { status } = await hacerRequest(`/reportes/${idReporteJson}/estado`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ estado: "PENDIENTE" }),
    });
    assertEqual(status, 400, "COMPLETADO → PENDIENTE no es permitido");
  }

  {
    const { status, cuerpo } = await hacerRequest(
      `/reportes/${idReporteJson}/historial`,
      {
        headers: { "X-Dispositivo": DISPOSITIVO_1 },
      },
    );
    assertEqual(status, 200, "El dispositivo dueño consulta el historial");
    assertEqual(cuerpo.total, 3, "El historial tiene 3 eventos");
    assert(
      cuerpo.historial.some((h) => h.estado_nuevo === "COMPLETADO"),
      "El timeline incluye la completación",
    );
    assertEqual(
      cuerpo.historial[0].usuario_nombre,
      "Ciudadano (app)",
      "El alta aparece como hecha por el ciudadano",
    );
    assert(
      cuerpo.historial
        .slice(1)
        .every((h) => h.usuario_nombre === "Administración municipal" && !("id_usuario" in h)),
      "El ciudadano no ve los nombres del personal municipal",
    );
  }

  {
    const { status } = await hacerRequest(`/reportes/${idReporteRechazo}/estado`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ estado: "RECHAZADO" }),
    });
    assertEqual(status, 400, "Rechazar sin motivo retorna 400");
  }

  {
    const motivo = "Reporte duplicado del folio SP-2026-0001.";
    const { status, cuerpo } = await hacerRequest(
      `/reportes/${idReporteRechazo}/estado`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ estado: "RECHAZADO", comentario: motivo }),
      },
    );
    assertEqual(status, 200, "Rechazar con motivo retorna 200");
    assertEqual(cuerpo.reporte?.motivo_rechazo, motivo, "Se guarda el motivo");
    assert(cuerpo.reporte?.fecha_cierre, "RECHAZADO registra fecha de cierre");
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("CONSULTA POR FOLIO — Sin cuenta ni dispositivo");

  {
    const { status, cuerpo } = await hacerRequest("/reportes/folio/sp-2026-0002");
    assertEqual(status, 200, "Consultar un folio existente responde 200 sin encabezados");
    assertEqual(cuerpo.reporte?.folio, "SP-2026-0002", "El folio no distingue mayúsculas");
    assert(
      !("origen" in (cuerpo.reporte || {})) &&
        !("id_admin_asignado" in (cuerpo.reporte || {})) &&
        Array.isArray(cuerpo.historial) &&
        cuerpo.historial.every((h) => !("id_usuario" in h)),
      "La consulta por folio no expone datos internos",
    );
  }

  {
    const { status } = await hacerRequest("/reportes/folio/SP-1999-9999");
    assertEqual(status, 404, "Un folio inexistente responde 404");
  }

  {
    const { status } = await hacerRequest("/reportes/folio/hola");
    assertEqual(status, 400, "Un folio con formato inválido responde 400");
  }

  {
    const { cuerpo: lista } = await hacerRequest("/reportes/mis-reportes", {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    const folios = (lista.reportes || []).map((r) => r.folio);
    assertEqual(new Set(folios).size, folios.length, "Los folios no se repiten");
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("PANEL ADMINISTRATIVO — Listado y métricas");

  {
    const { status } = await hacerRequest("/reportes/admin/todos", {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 401, "Sin sesión de admin no hay listado administrativo");
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes/admin/todos", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "Admin consulta el listado completo");
    assertEqual(cuerpo.total, 19, "El listado incluye los 19 reportes");
    assert(
      cuerpo.reportes.every((r) => r.origen === "Ciudadano (app)"),
      "El listado admin indica el origen de cada reporte",
    );
    assert(
      cuerpo.reportes.some((r) => r.fotos?.length === 3),
      "El listado admin incluye las evidencias",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest(
      "/reportes/admin/todos?estado=PENDIENTE&categoria_id=1",
      { headers: { Authorization: `Bearer ${tokenAdmin}` } },
    );
    assertEqual(status, 200, "Filtros administrativos responden 200");
    assert(
      cuerpo.reportes.every(
        (r) => r.estado === "PENDIENTE" && r.id_categoria === 1,
      ),
      "Los filtros administrativos se aplican",
    );
  }

  {
    const { status } = await hacerRequest("/reportes/admin/exportar", {
      headers: { "X-Dispositivo": DISPOSITIVO_1 },
    });
    assertEqual(status, 401, "Sin sesión de admin no se exporta el CSV");
  }

  {
    const { status, cuerpo, headers } = await hacerRequest(
      "/reportes/admin/exportar",
      { headers: { Authorization: `Bearer ${tokenAdmin}` } },
    );
    const texto = String(cuerpo || "");
    const lineas = texto.split("\r\n");

    assertEqual(status, 200, "Admin exporta el CSV");
    assert(
      String(headers.get("content-type") || "").includes("text/csv"),
      "La respuesta usa content-type text/csv",
    );
    assert(
      String(headers.get("content-disposition") || "").includes("attachment"),
      "La respuesta fuerza la descarga",
    );
    assert(
      texto.startsWith("Folio") &&
        String(headers.get("content-type") || "").includes("utf-8"),
      "El CSV usa UTF-8 y empieza por la cabecera",
    );
    assert(texto.includes("SP-2026-0001"), "El CSV contiene los folios");
    assert(
      !texto.includes("GMT") && /\d{2}\/\d{2}\/\d{4}/.test(texto),
      "Las fechas del CSV usan formato local legible",
    );
    assertEqual(lineas.length, 20, "El CSV incluye 19 reportes más la cabecera");
  }

  {
    const { status, cuerpo } = await hacerRequest(
      "/reportes/admin/exportar?estado=PENDIENTE",
      { headers: { Authorization: `Bearer ${tokenAdmin}` } },
    );
    const lineas = String(cuerpo || "").split("\r\n");

    assertEqual(status, 200, "El CSV acepta filtros");
    assert(
      lineas.length > 1 && lineas.length < 20,
      "El filtro reduce las filas exportadas",
    );
    assert(
      lineas.slice(1).every((linea) => linea.includes("PENDIENTE")),
      "Todas las filas exportadas respetan el filtro",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest("/reportes/estadisticas", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "Admin consulta estadísticas");
    assertEqual(cuerpo.total, 19, "El total de estadísticas coincide");
    assert(
      Array.isArray(cuerpo.por_estado) && Array.isArray(cuerpo.por_categoria),
      "Se devuelven métricas por estado y categoría",
    );
    assert(
      Array.isArray(cuerpo.por_sector) && cuerpo.por_sector.length > 0,
      "Se calculan sectores de Los Mochis",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("SECTORES DE LOS MOCHIS");

  {
    const { center } = LOS_MOCHIS;
    assertEqual(sectorDe(center.lat, center.lng), "Centro", "El centro es Centro");
    assertEqual(sectorDe(center.lat + 0.05, center.lng), "Norte", "Norte");
    assertEqual(sectorDe(center.lat - 0.05, center.lng), "Sur", "Sur");
    assertEqual(sectorDe(center.lat, center.lng + 0.05), "Oriente", "Oriente");
    assertEqual(sectorDe(center.lat, center.lng - 0.05), "Poniente", "Poniente");
  }
}

module.exports = testReportes;
