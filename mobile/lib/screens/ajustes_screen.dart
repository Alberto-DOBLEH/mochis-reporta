import 'package:flutter/material.dart';

import '../config/app_config.dart';
import '../theme/app_theme.dart';
import '../widgets/boton_tema.dart';
import '../widgets/common.dart';
import 'reporte_detalle_screen.dart';

/// Ajustes de la app: tema, consulta por folio, privacidad y cobertura.
///
/// Sustituye al antiguo perfil: la app ya no usa cuentas de ciudadano.
class AjustesScreen extends StatefulWidget {
  const AjustesScreen({super.key});

  @override
  State<AjustesScreen> createState() => _AjustesScreenState();
}

class _AjustesScreenState extends State<AjustesScreen> {
  final _formulario = GlobalKey<FormState>();
  final _folio = TextEditingController();

  static final RegExp _formatoFolio = RegExp(
    r'^SP-\d{4}-\d{4,6}$',
    caseSensitive: false,
  );

  @override
  void dispose() {
    _folio.dispose();
    super.dispose();
  }

  void _consultarFolio() {
    if (!(_formulario.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();

    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) =>
            ReporteDetalleScreen(folio: _folio.text.trim().toUpperCase()),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textoSecundario = TextStyle(
      color: context.palette.muted,
      fontSize: 12,
      height: 1.4,
    );

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 110),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Form(
              key: _formulario,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SeccionTitulo(
                    titulo: 'Consultar por folio',
                    icono: Icons.search_rounded,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Revisa el estado de cualquier reporte con su folio, '
                    'aunque lo hayas enviado desde otro teléfono.',
                    style: textoSecundario,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _folio,
                    textCapitalization: TextCapitalization.characters,
                    textInputAction: TextInputAction.search,
                    onFieldSubmitted: (_) => _consultarFolio(),
                    decoration: const InputDecoration(
                      labelText: 'Folio',
                      hintText: 'SP-2026-0001',
                      prefixIcon: Icon(Icons.confirmation_number_outlined),
                    ),
                    validator: (valor) =>
                        _formatoFolio.hasMatch(valor?.trim() ?? '')
                        ? null
                        : 'Escribe un folio como SP-2026-0001',
                  ),
                  const SizedBox(height: 14),
                  ElevatedButton.icon(
                    onPressed: _consultarFolio,
                    icon: const Icon(Icons.search_rounded),
                    label: const Text('Consultar'),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SeccionTitulo(
                  titulo: 'Apariencia',
                  icono: Icons.dark_mode_outlined,
                ),
                const SizedBox(height: 8),
                Text(
                  'Elige cómo se ve la app. Tu preferencia se guarda para la próxima vez.',
                  style: textoSecundario,
                ),
                const SizedBox(height: 12),
                const BotonTema(),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SeccionTitulo(
                  titulo: 'Tu privacidad',
                  icono: Icons.shield_outlined,
                ),
                const SizedBox(height: 12),
                Text(
                  'No necesitas cuenta: no pedimos tu nombre, correo ni teléfono. '
                  'Tus reportes se ligan a este teléfono de forma anónima para '
                  'que puedas seguirlos en “Mis reportes”.',
                  style: textoSecundario,
                ),
                const SizedBox(height: 8),
                Text(
                  'Si desinstalas la app o cambias de teléfono, “Mis reportes” '
                  'empieza vacío. Tus reportes siguen activos y puedes '
                  'consultarlos con su folio.',
                  style: textoSecundario,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const LogoMarca(tamano: 64),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppConfig.appName,
                            style: TextStyle(
                              color: context.palette.text,
                              fontFamily: AppColors.fuenteMarca,
                              fontVariations: const [
                                FontVariation('SOFT', 100),
                                FontVariation('wght', 800),
                              ],
                              fontSize: 20,
                            ),
                          ),
                          Text(AppConfig.ciudad, style: textoSecundario),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  'Atiende únicamente reportes dentro de Los Mochis, Sinaloa.',
                  style: textoSecundario,
                ),
                const SizedBox(height: 10),
                Text(
                  AppConfig.apiBaseUrl,
                  style: TextStyle(
                    color: context.palette.accent,
                    fontSize: 10,
                    fontFamily: 'monospace',
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
