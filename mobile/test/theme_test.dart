import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:monitor_servicios_publicos/providers/theme_provider.dart';
import 'package:monitor_servicios_publicos/theme/app_theme.dart';

void main() {
  test('el tema oscuro usa la paleta oscura', () {
    expect(AppTheme.dark.brightness, Brightness.dark);

    final oscuro = AppTheme.dark.extension<AppPalette>();
    expect(oscuro, isNotNull);
    expect(oscuro!.background, const Color(0xFF131112));
    expect(oscuro.surface, const Color(0xFF1B1919));
    expect(oscuro.text, const Color(0xFFF7F8F5));
    expect(oscuro.accent, const Color(0xFF7FCB8A));

    final claro = AppTheme.light.extension<AppPalette>();
    expect(claro, isNotNull);
    expect(claro!.surface, Colors.white);
  });

  test('ThemeProvider alterna el tema y notifica a los listeners', () async {
    final tema = ThemeProvider();
    var notificaciones = 0;
    tema.addListener(() => notificaciones++);

    expect(tema.oscuro, isFalse);

    await tema.alternar();
    expect(tema.oscuro, isTrue);
    expect(notificaciones, 1);

    await tema.alternar();
    expect(tema.oscuro, isFalse);
    expect(notificaciones, 2);
  });
}
