import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../models/reporte.dart';
import '../services/api_service.dart';
import '../services/reporte_repository.dart';
import '../theme/app_theme.dart';
import '../utils/fechas.dart';
import '../widgets/common.dart';
import '../widgets/mapa_reportes.dart';

/// Detalle y seguimiento de un reporte.
///
/// Con [idReporte] muestra un reporte propio (de "Mis reportes"); con [folio]
/// usa la consulta pública por folio.
class ReporteDetalleScreen extends StatefulWidget {
  final int? idReporte;
  final String? folio;

  const ReporteDetalleScreen({super.key, this.idReporte, this.folio})
    : assert(idReporte != null || folio != null);

  @override
  State<ReporteDetalleScreen> createState() => _ReporteDetalleScreenState();
}

class _ReporteDetalleScreenState extends State<ReporteDetalleScreen> {
  bool _cargando = true;
  String? _error;
  Reporte? _reporte;
  List<HistorialEvento> _historial = [];

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    if (!mounted) return;

    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final datos = widget.idReporte != null
          ? await ReporteRepository.detalle(widget.idReporte!)
          : await ReporteRepository.porFolio(widget.folio!);
      if (!mounted) return;
      setState(() {
        _reporte = datos['reporte'] as Reporte;
        _historial = datos['historial'] as List<HistorialEvento>;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final reporte = _reporte;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Detalle del reporte'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _cargar,
            tooltip: 'Actualizar detalle',
          ),
        ],
      ),
      body: _cargando
          ? const EsqueletoDetalle(mensaje: 'Cargando detalle...')
          : _error != null
          ? AvisoError(mensaje: _error!, onReintentar: _cargar)
          : reporte == null
          ? const AvisoError(mensaje: 'No se encontró el reporte')
          : RefreshIndicator(
              onRefresh: _cargar,
              color: context.palette.accent,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 20, 16, 40),
                children: [
                  Row(
                    children: [
                      EstadoBadge(estado: reporte.estado),
                      const SizedBox(width: 8),
                      Text(
                        reporte.folio,
                        style: TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 12,
                          color: context.palette.muted,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    reporte.titulo,
                    style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      color: context.palette.text,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Icon(
                        Icons.category_outlined,
                        size: 15,
                        color: context.palette.muted,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        reporte.categoriaNombre,
                        style: TextStyle(
                          color: context.palette.muted,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Icon(
                        Icons.flag_outlined,
                        size: 15,
                        color: context.palette.muted,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        'Prioridad ${reporte.prioridadLabel.toLowerCase()}',
                        style: TextStyle(
                          color: context.palette.muted,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  if (reporte.descripcion != null) ...[
                    const SeccionTitulo(
                      titulo: 'Descripción',
                      icono: Icons.description_outlined,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      reporte.descripcion!,
                      style: TextStyle(
                        fontSize: 14,
                        color: context.palette.text,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 22),
                  ],
                  const SeccionTitulo(
                    titulo: 'Ubicación',
                    icono: Icons.place_outlined,
                  ),
                  const SizedBox(height: 10),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      height: 200,
                      child: MapaReportes(
                        reportes: [reporte],
                        seleccionado: reporte,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    reporte.direccionReferencia ??
                        'Sin referencia de dirección',
                    style: TextStyle(
                      fontSize: 13,
                      color: context.palette.muted,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${reporte.latitud.toStringAsFixed(6)}, '
                    '${reporte.longitud.toStringAsFixed(6)}',
                    style: TextStyle(
                      fontSize: 11,
                      fontFamily: 'monospace',
                      color: context.palette.accent,
                    ),
                  ),
                  const SizedBox(height: 22),
                  if (reporte.motivoRechazo != null) ...[
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: context.palette.dangerSoft,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: context.palette.dangerText.withValues(
                            alpha: 0.35,
                          ),
                        ),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(
                            Icons.report_gmailerrorred_outlined,
                            color: context.palette.dangerText,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Motivo del rechazo',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w700,
                                    color: context.palette.dangerText,
                                    fontSize: 13,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  reporte.motivoRechazo!,
                                  style: TextStyle(
                                    color: context.palette.dangerText,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),
                  ],
                  if (reporte.fotos.isNotEmpty) ...[
                    SeccionTitulo(
                      titulo: 'Evidencias (${reporte.fotos.length})',
                      icono: Icons.photo_library_outlined,
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 110,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: reporte.fotos.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (context, indice) {
                          final url = reporte.fotos[indice];
                          return ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: CachedNetworkImage(
                              imageUrl: url,
                              width: 110,
                              height: 110,
                              fit: BoxFit.cover,
                              placeholder: (_, _) => Container(
                                color: context.palette.surfaceAlt,
                                child: Center(
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: context.palette.accent,
                                  ),
                                ),
                              ),
                              errorWidget: (_, _, _) => Container(
                                color: context.palette.surfaceAlt,
                                child: const Icon(Icons.broken_image),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 22),
                  ],
                  const SeccionTitulo(
                    titulo: 'Seguimiento',
                    icono: Icons.timeline,
                  ),
                  const SizedBox(height: 14),
                  if (_historial.isEmpty)
                    const EstadoVacio(
                      titulo: 'Aún no hay movimientos',
                      descripcion: 'Cuando el administrador actualice el estado aparecerá aquí.',
                      icono: Icons.timeline,
                      compacto: true,
                    )
                  else
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: _historial.reversed.map(_paso).toList(),
                    ),
                  const SizedBox(height: 20),
                  Text(
                    _textoRegistro(reporte),
                    style: TextStyle(
                      fontSize: 11,
                      color: context.palette.muted,
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  String _textoRegistro(Reporte reporte) {
    final fecha = reporte.fechaRegistro;
    if (fecha == null) return 'Registrado el —';
    return 'Registrado el ${formatearFecha(fecha, patron: 'dd MMM yyyy • HH:mm')}';
  }

  Widget _paso(HistorialEvento evento) {
    final fecha = evento.fechaCambio != null
        ? formatearFecha(evento.fechaCambio!, patron: 'dd MMM yyyy • HH:mm')
        : '';

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 24,
            child: Column(
              children: [
                Container(
                  width: 14,
                  height: 14,
                  decoration: BoxDecoration(
                    color: context.palette.accent,
                    shape: BoxShape.circle,
                  ),
                ),
                Expanded(
                  child: Container(width: 2, color: context.palette.border),
                ),
              ],
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 0, 0, 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    evento.estadoLabel,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: context.palette.text,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    fecha,
                    style: TextStyle(
                      fontSize: 11,
                      color: context.palette.muted,
                    ),
                  ),
                  if (evento.comentario != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      evento.comentario!,
                      style: TextStyle(
                        fontSize: 12,
                        color: context.palette.muted,
                        height: 1.4,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
