import '../models/categoria.dart';
import '../models/reporte.dart';
import '../services/api_service.dart';

class ReporteRepository {
  const ReporteRepository._();

  static Future<List<Categoria>> categorias() async {
    final datos = await ApiService.get('/api/categorias');
    final lista = datos['categorias'] is List
        ? datos['categorias'] as List
        : <dynamic>[];

    return lista
        .whereType<Map>()
        .map((item) => Categoria.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  static Future<Map<String, dynamic>> crear({
    required int categoriaId,
    required String titulo,
    required String descripcion,
    required String direccion,
    required double latitud,
    required double longitud,
    required List<String> fotos,
  }) async {
    final datos = await ApiService.postMultipart('/api/reportes', {
      'id_categoria': categoriaId.toString(),
      'titulo': titulo,
      'descripcion': descripcion,
      'direccion_referencia': direccion,
      'latitud': latitud.toStringAsFixed(7),
      'longitud': longitud.toStringAsFixed(7),
    }, fotos);

    return Map<String, dynamic>.from(datos as Map);
  }

  /// Reportes creados desde este teléfono.
  static Future<List<Reporte>> misReportes() async {
    final datos = await ApiService.get('/api/reportes/mis-reportes');
    final lista = datos['reportes'] is List
        ? datos['reportes'] as List
        : <dynamic>[];

    return lista
        .whereType<Map>()
        .map((item) => Reporte.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  /// Detalle de un reporte propio.
  static Future<Map<String, dynamic>> detalle(int id) async =>
      _detalle(await ApiService.get('/api/reportes/$id'));

  /// Consulta pública por folio (no requiere que el reporte sea propio).
  static Future<Map<String, dynamic>> porFolio(String folio) async => _detalle(
    await ApiService.get(
      '/api/reportes/folio/${Uri.encodeComponent(folio.trim().toUpperCase())}',
    ),
  );

  static Map<String, dynamic> _detalle(dynamic datos) {
    final mapa = Map<String, dynamic>.from(datos as Map);

    final historial = <HistorialEvento>[];
    if (mapa['historial'] is List) {
      for (final evento in mapa['historial'] as List) {
        if (evento is Map) {
          historial.add(
            HistorialEvento.fromJson(Map<String, dynamic>.from(evento)),
          );
        }
      }
    }

    return {
      'reporte': Reporte.fromJson(
        Map<String, dynamic>.from(mapa['reporte'] ?? mapa),
      ),
      'historial': historial,
    };
  }
}
