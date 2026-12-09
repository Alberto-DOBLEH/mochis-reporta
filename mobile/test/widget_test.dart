import 'package:flutter_test/flutter_test.dart';
import 'package:monitor_servicios_publicos/main.dart';
import 'package:monitor_servicios_publicos/providers/theme_provider.dart';
import 'package:monitor_servicios_publicos/services/dispositivo_service.dart';
import 'package:monitor_servicios_publicos/utils/fechas.dart';
import 'package:provider/provider.dart';

void main() {
  setUpAll(() async {
    await inicializarFechas();
    DispositivoService.establecerParaPruebas(
      'dispositivo-de-prueba-0000000000000001',
    );
  });

  testWidgets('La app abre directo en el mapa, sin pantalla de login', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: ThemeProvider(),
        child: const MiApp(),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Mochis Reporta'), findsOneWidget);
    expect(find.text('Mapa'), findsOneWidget);
    expect(find.text('Mis reportes'), findsOneWidget);
    expect(find.text('Ajustes'), findsOneWidget);
    expect(find.text('Iniciar sesión'), findsNothing);
  });
}
