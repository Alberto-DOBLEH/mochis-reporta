import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

import 'package:monitor_servicios_publicos/providers/theme_provider.dart';
import 'package:monitor_servicios_publicos/screens/home_screen.dart';
import 'package:monitor_servicios_publicos/screens/ajustes_screen.dart';
import 'package:monitor_servicios_publicos/screens/mis_reportes_screen.dart';
import 'package:monitor_servicios_publicos/screens/nuevo_reporte_screen.dart';
import 'package:monitor_servicios_publicos/screens/reporte_detalle_screen.dart';
import 'package:monitor_servicios_publicos/services/dispositivo_service.dart';
import 'package:monitor_servicios_publicos/theme/app_theme.dart';
import 'package:monitor_servicios_publicos/utils/fechas.dart';

void main() {
  setUpAll(() async {
    // Igual que en main.dart: los DateFormat con 'es_MX' necesitan los datos.
    await inicializarFechas();
    DispositivoService.establecerParaPruebas(
      'dispositivo-de-prueba-0000000000000001',
    );
  });

  testWidgets(
    'las pantallas no presentan overflow en móvil, tablet ni escritorio',
    (tester) async {
      final pantallas = <String, Widget>{
        'home': const HomeScreen(),
        'mis_reportes': const MisReportesScreen(),
        'detalle': const ReporteDetalleScreen(idReporte: 19),
        'detalle_folio': const ReporteDetalleScreen(folio: 'SP-2026-0001'),
        'nuevo_reporte': const NuevoReporteScreen(),
        'ajustes': const Scaffold(body: AjustesScreen()),
      };
      const tamanos = [Size(360, 640), Size(390, 844), Size(820, 1180)];
      final temas = {'claro': AppTheme.light, 'oscuro': AppTheme.dark};
      final problemas = <String>[];

      for (final tema in temas.entries) {
        for (final tamano in tamanos) {
          for (final entrada in pantallas.entries) {
            tester.view.physicalSize = tamano;
            tester.view.devicePixelRatio = 1.0;
            addTearDown(() {
              tester.view.resetPhysicalSize();
              tester.view.resetDevicePixelRatio();
            });

            await tester.pumpWidget(
              ChangeNotifierProvider<ThemeProvider>.value(
                value: ThemeProvider(
                  modoInicial: tema.key == 'oscuro'
                      ? ThemeMode.dark
                      : ThemeMode.light,
                ),
                child: MaterialApp(theme: tema.value, home: entrada.value),
              ),
            );

            for (var i = 0; i < 25; i++) {
              await tester.pump(const Duration(milliseconds: 80));
            }

            final excepcion = tester.takeException()?.toString();
            if (excepcion != null &&
                !excepcion.contains('MissingPluginException') &&
                !excepcion.contains('SocketException')) {
              problemas.add(
                '${entrada.key} ${tema.key} ${tamano.width.toInt()}x${tamano.height.toInt()}: $excepcion',
              );
            }
          }
        }
      }

      expect(problemas, isEmpty, reason: problemas.join(' | '));
    },
  );
}
