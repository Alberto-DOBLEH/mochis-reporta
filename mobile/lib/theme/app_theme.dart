import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  // Paleta del logo (frontend/colors.txt), igual que la web.
  static const onyx = Color(0xFF151313);
  static const onyx2 = Color(0xFF131112);
  static const evergreen = Color(0xFF273629);
  static const porcelain = Color(0xFFF7F8F5);
  static const turfGreen = Color(0xFF126F22);

  // Roles: porcelain ~60 %, onyx ~25 %, evergreen ~10 % (barra superior),
  // turf green ~5 % (acciones y elementos activos).
  static const primary = turfGreen;
  static const primaryDark = Color(0xFF0E5A1B);
  static const primaryLight = Color(0xFF7FCB8A);
  static const primarySoft = Color(0xFFE3EFE3);
  static const amber = Color(0xFFF59E0B);
  static const background = porcelain;
  static const surface = Colors.white;
  static const surfaceAlt = Color(0xFFEEF1EB);
  static const text = onyx;
  static const muted = Color(0xFF5A625A);
  static const hint = Color(0xFF8A938A);
  static const border = Color(0xFFDDE2D8);

  /// Fuente de marca: serif gruesa y redondeada como las letras "MR".
  static const fuenteMarca = 'Fraunces';
  static const danger = Color(0xFFDC2626);
  static const success = Color(0xFF16A34A);
  static const info = Color(0xFF2563EB);
}

/// Colores semánticos que cambian entre el tema claro y el oscuro.
@immutable
class AppPalette extends ThemeExtension<AppPalette> {
  const AppPalette({
    required this.background,
    required this.surface,
    required this.surfaceAlt,
    required this.text,
    required this.muted,
    required this.hint,
    required this.border,
    required this.primarySoft,
    required this.accent,
    required this.onAccentSoft,
    required this.successSoft,
    required this.dangerSoft,
    required this.warningSoft,
    required this.warningBorder,
    required this.successText,
    required this.dangerText,
    required this.infoText,
    required this.warningText,
    required this.shadow,
    required this.marca,
  });

  final Color background;
  final Color surface;
  final Color surfaceAlt;
  final Color text;
  final Color muted;
  final Color hint;
  final Color border;
  final Color primarySoft;
  final Color accent;
  final Color onAccentSoft;
  final Color successSoft;
  final Color dangerSoft;
  final Color warningSoft;
  final Color warningBorder;
  final Color successText;
  final Color dangerText;
  final Color infoText;
  final Color warningText;
  final Color shadow;

  /// Fondo de las zonas de marca (barra superior): evergreen.
  final Color marca;

  static const light = AppPalette(
    background: AppColors.porcelain,
    surface: Colors.white,
    surfaceAlt: Color(0xFFEEF1EB),
    text: AppColors.onyx,
    muted: Color(0xFF5A625A),
    hint: Color(0xFF8A938A),
    border: Color(0xFFDDE2D8),
    primarySoft: Color(0xFFE3EFE3),
    accent: AppColors.turfGreen,
    onAccentSoft: Color(0xFF0E5A1B),
    marca: AppColors.evergreen,
    successSoft: Color(0xFFF0FDF4),
    dangerSoft: Color(0xFFFEF2F2),
    warningSoft: Color(0xFFFFFBE6),
    warningBorder: Color(0xFFFDE68A),
    successText: Color(0xFF15803D),
    dangerText: Color(0xFFB91C1C),
    infoText: Color(0xFF1D4ED8),
    warningText: Color(0xFF92400E),
    shadow: Color(0x1A151313),
  );

  static const dark = AppPalette(
    background: AppColors.onyx2,
    surface: Color(0xFF1B1919),
    surfaceAlt: Color(0xFF222823),
    text: AppColors.porcelain,
    muted: Color(0xFFA6AEA4),
    hint: Color(0xFF6E776D),
    border: Color(0xFF323A32),
    primarySoft: Color(0xFF1E3322),
    accent: Color(0xFF7FCB8A),
    onAccentSoft: Color(0xFFA8DCB0),
    marca: Color(0xFF1C261D),
    successSoft: Color(0x1F16A34A),
    dangerSoft: Color(0x1FDC2626),
    warningSoft: Color(0x1FF59E0B),
    warningBorder: Color(0xFFB45309),
    successText: Color(0xFF9FD3A7),
    dangerText: Color(0xFFFCA5A5),
    infoText: Color(0xFF93C5FD),
    warningText: Color(0xFFFCD34D),
    shadow: Color(0x66000000),
  );

  @override
  AppPalette copyWith({
    Color? background,
    Color? surface,
    Color? surfaceAlt,
    Color? text,
    Color? muted,
    Color? hint,
    Color? border,
    Color? primarySoft,
    Color? accent,
    Color? onAccentSoft,
    Color? successSoft,
    Color? dangerSoft,
    Color? warningSoft,
    Color? warningBorder,
    Color? successText,
    Color? dangerText,
    Color? infoText,
    Color? warningText,
    Color? shadow,
    Color? marca,
  }) {
    return AppPalette(
      background: background ?? this.background,
      surface: surface ?? this.surface,
      surfaceAlt: surfaceAlt ?? this.surfaceAlt,
      text: text ?? this.text,
      muted: muted ?? this.muted,
      hint: hint ?? this.hint,
      border: border ?? this.border,
      primarySoft: primarySoft ?? this.primarySoft,
      accent: accent ?? this.accent,
      onAccentSoft: onAccentSoft ?? this.onAccentSoft,
      successSoft: successSoft ?? this.successSoft,
      dangerSoft: dangerSoft ?? this.dangerSoft,
      warningSoft: warningSoft ?? this.warningSoft,
      warningBorder: warningBorder ?? this.warningBorder,
      successText: successText ?? this.successText,
      dangerText: dangerText ?? this.dangerText,
      infoText: infoText ?? this.infoText,
      warningText: warningText ?? this.warningText,
      shadow: shadow ?? this.shadow,
      marca: marca ?? this.marca,
    );
  }

  @override
  AppPalette lerp(ThemeExtension<AppPalette>? other, double t) {
    if (other is! AppPalette) return this;
    return AppPalette(
      background: Color.lerp(background, other.background, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surfaceAlt: Color.lerp(surfaceAlt, other.surfaceAlt, t)!,
      text: Color.lerp(text, other.text, t)!,
      muted: Color.lerp(muted, other.muted, t)!,
      hint: Color.lerp(hint, other.hint, t)!,
      border: Color.lerp(border, other.border, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      accent: Color.lerp(accent, other.accent, t)!,
      onAccentSoft: Color.lerp(onAccentSoft, other.onAccentSoft, t)!,
      successSoft: Color.lerp(successSoft, other.successSoft, t)!,
      dangerSoft: Color.lerp(dangerSoft, other.dangerSoft, t)!,
      warningSoft: Color.lerp(warningSoft, other.warningSoft, t)!,
      warningBorder: Color.lerp(warningBorder, other.warningBorder, t)!,
      successText: Color.lerp(successText, other.successText, t)!,
      dangerText: Color.lerp(dangerText, other.dangerText, t)!,
      infoText: Color.lerp(infoText, other.infoText, t)!,
      warningText: Color.lerp(warningText, other.warningText, t)!,
      shadow: Color.lerp(shadow, other.shadow, t)!,
      marca: Color.lerp(marca, other.marca, t)!,
    );
  }
}

extension AppPaletteContext on BuildContext {
  AppPalette get palette =>
      Theme.of(this).extension<AppPalette>() ?? AppPalette.light;
}

class AppTheme {
  AppTheme._();

  static ThemeData get light => _tema(AppPalette.light, Brightness.light);
  static ThemeData get dark => _tema(AppPalette.dark, Brightness.dark);

  static ThemeData _tema(AppPalette p, Brightness brightness) {
    final scheme = ColorScheme.fromSeed(
      seedColor: AppColors.primary,
      brightness: brightness,
      primary: AppColors.primary,
      secondary: AppColors.amber,
      surface: p.surface,
      error: AppColors.danger,
    ).copyWith(
      onSurface: p.text,
      onSurfaceVariant: p.muted,
      surfaceContainerHighest: p.surfaceAlt,
      outlineVariant: p.border,
      primaryContainer: p.primarySoft,
      onPrimaryContainer: p.onAccentSoft,
      tertiary: p.accent,
    );

    final base = ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: p.background,
      fontFamily: 'Roboto',
      visualDensity: VisualDensity.adaptivePlatformDensity,
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
        },
      ),
    );

    return base.copyWith(
      extensions: [p],
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.primaryDark,
        contentTextStyle: const TextStyle(color: Colors.white, fontSize: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        elevation: 4,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: p.accent),
      textTheme: base.textTheme
          .apply(bodyColor: p.text, displayColor: p.text)
          .copyWith(
            bodySmall: TextStyle(color: p.muted, fontSize: 12),
            titleMedium: TextStyle(
              color: p.text,
              fontSize: 15,
              fontWeight: FontWeight.w700,
            ),
          ),
      appBarTheme: AppBarTheme(
        centerTitle: true,
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: p.marca,
        foregroundColor: AppColors.porcelain,
        titleTextStyle: const TextStyle(
          fontFamily: AppColors.fuenteMarca,
          fontVariations: [FontVariation('SOFT', 100), FontVariation('wght', 800)],
          fontSize: 20,
          color: AppColors.porcelain,
        ),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: p.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: p.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: p.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: p.accent, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
        labelStyle: TextStyle(color: p.muted, fontSize: 13),
        hintStyle: TextStyle(color: p.hint, fontSize: 13),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: p.accent,
          minimumSize: const Size.fromHeight(50),
          side: BorderSide(color: p.accent),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: p.accent),
      ),
      cardTheme: CardThemeData(
        color: p.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: p.border),
        ),
      ),
      chipTheme: base.chipTheme.copyWith(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: p.surface,
        selectedItemColor: p.accent,
        unselectedItemColor: p.muted,
        type: BottomNavigationBarType.fixed,
        elevation: 8,
        selectedLabelStyle: const TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
        ),
        unselectedLabelStyle: const TextStyle(fontSize: 11),
      ),
      dividerTheme: DividerThemeData(color: p.border),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: p.accent,
        selectionColor: p.accent.withValues(alpha: 0.3),
        selectionHandleColor: p.accent,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: p.surface,
        titleTextStyle: TextStyle(
          color: p.text,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
