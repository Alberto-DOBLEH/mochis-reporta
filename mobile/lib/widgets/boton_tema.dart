import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/theme_provider.dart';

/// Botón reutilizable para alternar entre tema claro y oscuro.
class BotonTema extends StatelessWidget {
  final bool compacto;

  const BotonTema({super.key, this.compacto = false});

  @override
  Widget build(BuildContext context) {
    final tema = context.watch<ThemeProvider>();
    final oscuro = tema.oscuro;
    final etiqueta = oscuro ? 'Activar modo claro' : 'Activar modo oscuro';
    final icono = oscuro
        ? Icons.light_mode_outlined
        : Icons.dark_mode_outlined;

    if (compacto) {
      return IconButton(
        onPressed: tema.alternar,
        icon: Icon(icono),
        tooltip: etiqueta,
      );
    }

    return OutlinedButton.icon(
      onPressed: tema.alternar,
      icon: Icon(icono, size: 18),
      label: Text(oscuro ? 'Modo claro' : 'Modo oscuro'),
    );
  }
}
