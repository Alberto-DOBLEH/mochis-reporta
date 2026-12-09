import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'providers/theme_provider.dart';
import 'screens/home_screen.dart';
import 'services/dispositivo_service.dart';
import 'theme/app_theme.dart';
import 'utils/fechas.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Necesario para DateFormat con locale 'es_MX' en todas las pantallas.
  await inicializarFechas();

  // Sin cuentas: la app abre directo en el mapa. El identificador anónimo del
  // teléfono se prepara desde el arranque para el primer reporte.
  final tema = ThemeProvider();
  await Future.wait([tema.inicializar(), DispositivoService.obtenerId()]);

  runApp(ChangeNotifierProvider.value(value: tema, child: const MiApp()));
}

class MiApp extends StatelessWidget {
  const MiApp({super.key});

  @override
  Widget build(BuildContext context) {
    final tema = context.watch<ThemeProvider>();

    return MaterialApp(
      title: 'Mochis Reporta',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: tema.modo,
      home: const HomeScreen(),
    );
  }
}
