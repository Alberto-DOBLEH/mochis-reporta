import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  static const primary = Color(0xFF0F766E);
  static const primaryDark = Color(0xFF115E59);
  static const primaryLight = Color(0xFF14B8A6);
  static const primarySoft = Color(0xFFCCFBF1);
  static const amber = Color(0xFFF59E0B);
  static const background = Color(0xFFF8FAFC);
  static const surface = Colors.white;
  static const surfaceAlt = Color(0xFFF1F5F9);
  static const text = Color(0xFF0F172A);
  static const muted = Color(0xFF64748B);
  static const hint = Color(0xFF94A3B8);
  static const border = Color(0xFFE2E8F0);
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

  static const light = AppPalette(
    background: Color(0xFFF8FAFC),
    surface: Colors.white,
    surfaceAlt: Color(0xFFF1F5F9),
    text: Color(0xFF0F172A),
    muted: Color(0xFF64748B),
    hint: Color(0xFF94A3B8),
    border: Color(0xFFE2E8F0),
    primarySoft: Color(0xFFCCFBF1),
    accent: Color(0xFF0F766E),
    onAccentSoft: Color(0xFF115E59),
    successSoft: Color(0xFFF0FDF4),
    dangerSoft: Color(0xFFFEF2F2),
    warningSoft: Color(0xFFFFFBE6),
    warningBorder: Color(0xFFFDE68A),
    successText: Color(0xFF15803D),
    dangerText: Color(0xFFB91C1C),
    infoText: Color(0xFF1D4ED8),
    warningText: Color(0xFF92400E),
    shadow: Color(0x1A0F172A),
  );

  static const dark = AppPalette(
    background: Color(0xFF0B1220),
    surface: Color(0xFF111C2E),
    surfaceAlt: Color(0xFF16243A),
    text: Color(0xFFE2E8F0),
    muted: Color(0xFF94A3B8),
    hint: Color(0xFF64748B),
    border: Color(0xFF24344F),
    primarySoft: Color(0xFF134E4A),
    accent: Color(0xFF5EEAD4),
    onAccentSoft: Color(0xFF99F6E4),
    successSoft: Color(0x1F16A34A),
    dangerSoft: Color(0x1FDC2626),
    warningSoft: Color(0x1FF59E0B),
    warningBorder: Color(0xFFB45309),
    successText: Color(0xFF6EE7B7),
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
      appBarTheme: const AppBarTheme(
        centerTitle: true,
        elevation: 0,
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        titleTextStyle: TextStyle(
          fontSize: 17,
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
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
          borderSide: const BorderSide(color: AppColors.primary, width: 2),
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
