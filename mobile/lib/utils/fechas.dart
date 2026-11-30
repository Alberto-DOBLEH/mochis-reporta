import 'package:intl/date_symbol_data_local.dart';
import 'package:intl/intl.dart';

/// Locale que usa toda la app para mostrar fechas.
const String localeFechas = 'es_MX';

bool _datosDeFechaListos = false;

/// Carga en `intl` los símbolos y patrones de [localeFechas].
///
/// Se llama desde `main`, pero cualquier entrypoint (tests, previews, etc.)
/// puede invocarlo antes de formatear fechas.
Future<void> inicializarFechas() async {
  if (_datosDeFechaListos) return;
  await initializeDateFormatting(localeFechas, null);
  _datosDeFechaListos = true;
}

/// Formatea [fecha] con el locale de la app.
///
/// Si nadie llamó antes a [inicializarFechas] (por ejemplo, un test que
/// construye una pantalla directamente), carga los datos aquí para evitar
/// `LocaleDataException: Locale data has not been initialized`.
String formatearFecha(DateTime fecha, {String patron = 'dd MMM yyyy'}) {
  if (!_datosDeFechaListos) {
    // `initializeDateFormatting` llena las tablas de intl de forma sincrónica,
    // por lo que se puede usar inmediatamente después de esta llamada.
    initializeDateFormatting(localeFechas, null);
    _datosDeFechaListos = true;
  }
  return DateFormat(patron, localeFechas).format(fecha);
}
