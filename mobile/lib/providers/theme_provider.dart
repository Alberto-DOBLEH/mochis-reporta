import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Preferencia de tema persistida entre sesiones.
class ThemeProvider extends ChangeNotifier {
  ThemeProvider({ThemeMode modoInicial = ThemeMode.light}) : _modo = modoInicial;

  static const String _clave = 'tema_app';
  static const FlutterSecureStorage _storage = FlutterSecureStorage();

  ThemeMode _modo;

  ThemeMode get modo => _modo;
  bool get oscuro => _modo == ThemeMode.dark;

  /// Lee el tema guardado. Si falla, conserva el tema claro por defecto.
  Future<void> inicializar() async {
    try {
      final guardado = await _storage.read(key: _clave);
      if (guardado == 'oscuro') {
        _modo = ThemeMode.dark;
      } else if (guardado == 'claro') {
        _modo = ThemeMode.light;
      }
    } catch (_) {
      // Almacenamiento no disponible: se usa el tema claro.
    }
  }

  Future<void> alternar() async {
    _modo = oscuro ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();

    try {
      await _storage.write(key: _clave, value: oscuro ? 'oscuro' : 'claro');
    } catch (_) {
      // La preferencia funciona durante la sesión aunque no se pueda guardar.
    }
  }
}
