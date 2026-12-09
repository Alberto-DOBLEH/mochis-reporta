import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Identidad anónima del teléfono.
///
/// La app no usa cuentas: la primera vez que se abre genera un identificador
/// aleatorio de 192 bits y lo guarda en el almacenamiento seguro. Se envía en
/// el encabezado `X-Dispositivo` para que la API sepa qué reportes son
/// "míos". El servidor solo guarda su hash SHA-256.
///
/// Si se desinstala la app, el identificador se pierde y con él la lista de
/// "Mis reportes" (los reportes siguen consultables por folio).
class DispositivoService {
  DispositivoService._();

  static const FlutterSecureStorage _storage = FlutterSecureStorage();
  static const String _clave = 'id_dispositivo';
  static final RegExp _formato = RegExp(r'^[A-Za-z0-9_-]{32,128}$');

  static String? _cache;
  static Future<String>? _pendiente;

  /// Devuelve el identificador, generándolo la primera vez.
  static Future<String> obtenerId() {
    final cache = _cache;
    if (cache != null) return Future.value(cache);
    return _pendiente ??= _cargar();
  }

  static Future<String> _cargar() async {
    try {
      final guardado = await _storage.read(key: _clave);
      if (guardado != null && _formato.hasMatch(guardado)) {
        return _cache = guardado;
      }

      final nuevo = _generar();
      await _storage.write(key: _clave, value: nuevo);
      return _cache = nuevo;
    } catch (_) {
      // Sin almacenamiento seguro (p. ej. en pruebas) se usa uno en memoria:
      // la app funciona, pero "Mis reportes" no sobrevive a reinicios.
      return _cache ??= _generar();
    } finally {
      _pendiente = null;
    }
  }

  static String _generar() {
    final aleatorio = Random.secure();
    return List.generate(
      24,
      (_) => aleatorio.nextInt(256).toRadixString(16).padLeft(2, '0'),
    ).join();
  }

  @visibleForTesting
  static void establecerParaPruebas(String id) => _cache = id;
}
