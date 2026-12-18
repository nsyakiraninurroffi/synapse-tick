import 'package:flutter/material.dart';

/// Warna sama dengan versi web (tema malam).
abstract final class Palette {
  static const night = Color(0xFF07090F);
  static const surface = Color(0xFF0E121C);
  static const ink = Color(0xFFEEF1F7);
  static const muted = Color(0xFF98A2B8);
  static const line = Color(0xFF262D3D);
  static const wash = Color(0xFF121722);
  static const cobalt = Color(0xFF7AA2FF);
  static const marigold = Color(0xFFFFC933);

  /// Isi latar dengan teks putih (hasil pindai gerbang).
  static const leaf = Color(0xFF0B7A50);
  static const brick = Color(0xFFB9341F);

  /// Versi terang untuk teks di atas latar gelap.
  static const leafText = Color(0xFF3DDC97);
  static const brickText = Color(0xFFFF7A66);
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(seedColor: Palette.cobalt, brightness: Brightness.dark).copyWith(
    primary: Palette.marigold,
    onPrimary: Colors.black,
    onSurface: Palette.ink,
    surface: Palette.surface,
    error: Palette.brickText,
  );
  final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(10));
  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: scheme,
    scaffoldBackgroundColor: Palette.night,
    appBarTheme: const AppBarTheme(backgroundColor: Palette.surface, foregroundColor: Palette.ink, surfaceTintColor: Palette.surface),
    inputDecorationTheme: InputDecorationTheme(border: OutlineInputBorder(borderRadius: BorderRadius.circular(10))),
    filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(minimumSize: const Size(0, 52), shape: shape)),
    outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48), shape: shape)),
  );
}
