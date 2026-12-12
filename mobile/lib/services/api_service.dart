import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../config/app_config.dart';
import 'dispositivo_service.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

/// Cliente HTTP de la app. Todas las peticiones llevan el encabezado
/// `X-Dispositivo`; las rutas públicas simplemente lo ignoran.
class ApiService {
  ApiService._();

  static final http.Client _cliente = http.Client();

  static Future<Map<String, String>> _headers() async => {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Dispositivo': await DispositivoService.obtenerId(),
  };

  static Future<dynamic> get(String ruta) => _ejecutar(
    () async =>
        _cliente.get(Uri.parse(AppConfig.url(ruta)), headers: await _headers()),
  );

  /// Alta de reporte con evidencias fotográficas.
  static Future<dynamic> postMultipart(
    String ruta,
    Map<String, String> campos,
    List<String> rutasFotos,
  ) async {
    try {
      final peticion = http.MultipartRequest(
        'POST',
        Uri.parse(AppConfig.url(ruta)),
      );

      peticion.fields.addAll(campos);
      peticion.headers['Accept'] = 'application/json';
      peticion.headers['X-Dispositivo'] = await DispositivoService.obtenerId();

      for (final ruta in rutasFotos) {
        if (ruta.isEmpty || !File(ruta).existsSync()) continue;
        peticion.files.add(
          await http.MultipartFile.fromPath(
            'fotos',
            ruta,
            contentType: _tipoDeImagen(ruta),
          ),
        );
      }

      final respuesta = await peticion.send();
      return _procesar(await http.Response.fromStream(respuesta));
    } on ApiException {
      rethrow;
    } on SocketException {
      throw const ApiException(
        'No se pudo conectar con el servidor. Revisa tu conexión y la URL de la API.',
      );
    } catch (error) {
      throw ApiException('No se pudo enviar el reporte: $error');
    }
  }

  /// Tipo MIME de la foto según su extensión. Sin él, `http` la manda como
  /// application/octet-stream.
  static MediaType _tipoDeImagen(String ruta) {
    final extension = ruta.split('.').last.toLowerCase();
    return switch (extension) {
      'png' => MediaType('image', 'png'),
      'webp' => MediaType('image', 'webp'),
      _ => MediaType('image', 'jpeg'),
    };
  }

  static Future<dynamic> _ejecutar(
    Future<http.Response> Function() accion,
  ) async {
    try {
      final respuesta = await accion();
      return _procesar(respuesta);
    } on ApiException {
      rethrow;
    } on SocketException {
      throw const ApiException(
        'No se pudo conectar con el servidor. Revisa tu conexión y la URL de la API.',
      );
    } catch (error) {
      throw ApiException('Error de comunicación: $error');
    }
  }

  static dynamic _procesar(http.Response respuesta) {
    dynamic datos;

    if (respuesta.body.isNotEmpty) {
      try {
        datos = jsonDecode(respuesta.body);
      } catch (_) {
        if (respuesta.statusCode >= 200 && respuesta.statusCode < 300) {
          return <String, dynamic>{};
        }
        throw ApiException(
          'El servidor devolvió una respuesta inválida.',
          statusCode: respuesta.statusCode,
        );
      }
    }

    if (respuesta.statusCode >= 200 && respuesta.statusCode < 300) {
      return datos ?? <String, dynamic>{};
    }

    final mensaje = datos is Map
        ? (datos['error'] ??
              datos['mensaje'] ??
              'No se pudo completar la solicitud')
        : 'No se pudo completar la solicitud (${respuesta.statusCode})';

    throw ApiException(mensaje.toString(), statusCode: respuesta.statusCode);
  }
}
