import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/reporte.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../services/reporte_repository.dart';
import '../theme/app_theme.dart';
import '../utils/fechas.dart';
import '../widgets/common.dart';
import 'nuevo_reporte_screen.dart';
import 'reporte_detalle_screen.dart';

class MisReportesScreen extends StatefulWidget {
  const MisReportesScreen({super.key});

  @override
  State<MisReportesScreen> createState() => _MisReportesScreenState();
}

class _MisReportesScreenState extends State<MisReportesScreen> {
  bool _cargando = true;
  String? _error;
  List<Reporte> _reportes = [];
  String _filtro = 'TODOS';

  final List<Map<String, String>> _filtros = [
    {'valor': 'TODOS', 'label': 'Todos'},
    {'valor': 'PENDIENTE', 'label': 'Pendientes'},
    {'valor': 'EN_PROCESO', 'label': 'En proceso'},
    {'valor': 'COMPLETADO', 'label': 'Completados'},
    {'valor': 'RECHAZADO', 'label': 'Rechazados'},
  ];

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    if (!mounted) return;
    final token = context.read<AuthProvider>().token;
    if (token == null) return;

    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final reportes = await ReporteRepository.misReportes(token);
      if (!mounted) return;
      setState(() => _reportes = reportes);
    } on ApiException catch (error) {
      if (!mounted) return;
      if (error.statusCode == 401) {
        Navigator.of(context).pushReplacementNamed('/login');
        return;
      }
      setState(() => _error = error.message);
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  List<Reporte> get _visibles => _filtro == 'TODOS'
      ? _reportes
      : _reportes.where((r) => r.estado == _filtro).toList();

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: _cargar,
      color: context.palette.accent,
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Mis reportes',
                    style: TextStyle(
                      fontSize: 23,
                      fontWeight: FontWeight.w800,
                      color: context.palette.text,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Solo puedes ver los reportes que tú enviaste.',
                    style: TextStyle(
                      color: context.palette.muted,
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    height: 38,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _filtros.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 8),
                      itemBuilder: (context, indice) {
                        final filtro = _filtros[indice];
                        final activo = filtro['valor'] == _filtro;
                        return Material(
                          color: Colors.transparent,
                          child: ChoiceChip(
                            label: Text(filtro['label']!),
                            selected: activo,
                            showCheckmark: false,
                            selectedColor: AppColors.primary,
                            backgroundColor: context.palette.surface,
                            side: BorderSide(
                              color: activo
                                  ? AppColors.primary
                                  : context.palette.border,
                            ),
                            labelStyle: TextStyle(
                              color: activo
                                  ? Colors.white
                                  : context.palette.muted,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                            onSelected: (_) =>
                                setState(() => _filtro = filtro['valor']!),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_cargando)
            const SliverFillRemaining(
              child: EsqueletoLista(mensaje: 'Cargando tus reportes...'),
            )
          else if (_error != null)
            SliverFillRemaining(
              child: AvisoError(mensaje: _error!, onReintentar: _cargar),
            )
          else if (_visibles.isEmpty)
            SliverFillRemaining(
              child: EstadoVacio(
                titulo: 'Sin reportes',
                descripcion: 'Cuando envíes un reporte aparecerá aquí con su seguimiento.',
                etiquetaAccion: 'Crear mi primer reporte',
                onAccion: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const NuevoReporteScreen()),
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, indice) =>
                      _TarjetaReporte(reporte: _visibles[indice]),
                  childCount: _visibles.length,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _TarjetaReporte extends StatelessWidget {
  final Reporte reporte;

  const _TarjetaReporte({required this.reporte});

  @override
  Widget build(BuildContext context) {
    final fecha = reporte.fechaRegistro != null
        ? formatearFecha(reporte.fechaRegistro!)
        : '—';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => ReporteDetalleScreen(idReporte: reporte.idReporte),
          ),
        ),
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: context.palette.accent.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.lightbulb_outline,
                      size: 19,
                      color: context.palette.accent,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      reporte.categoriaNombre,
                      style: TextStyle(
                        color: context.palette.accent,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  EstadoBadge(estado: reporte.estado),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                reporte.titulo,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: context.palette.text,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Icon(
                    Icons.fingerprint,
                    size: 14,
                    color: context.palette.muted,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    reporte.folio,
                    style: TextStyle(
                      fontSize: 11,
                      color: context.palette.muted,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Icon(
                    Icons.calendar_today_outlined,
                    size: 13,
                    color: context.palette.muted,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    fecha,
                    style: TextStyle(
                      fontSize: 11,
                      color: context.palette.muted,
                    ),
                  ),
                ],
              ),
              if (reporte.fotos.isNotEmpty) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    Icon(
                      Icons.photo_camera_outlined,
                      size: 14,
                      color: context.palette.muted,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '${reporte.fotos.length} evidencia(s)',
                      style: TextStyle(
                        fontSize: 11,
                        color: context.palette.muted,
                      ),
                    ),
                    const Spacer(),
                    Text(
                      'Ver seguimiento',
                      style: TextStyle(
                        fontSize: 11,
                        color: context.palette.accent,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Icon(
                      Icons.chevron_right,
                      size: 16,
                      color: context.palette.accent,
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
