import 'dart:ui' show FontFeature;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

const red = Color(0xFFDC2626);
const tabular = TextStyle(fontFeatures: [FontFeature.tabularFigures()]);
Color gold(BuildContext c) => Theme.of(c).brightness == Brightness.dark
    ? const Color(0xFFF59E0B) : const Color(0xFFB45309);

ThemeData appTheme(bool dark) {
  final bg = Color(dark ? 0xFF050505 : 0xFFF8FAFC);
  final base = ThemeData(
    brightness: dark ? Brightness.dark : Brightness.light,
    scaffoldBackgroundColor: bg,
    colorScheme: ColorScheme.fromSeed(
      seedColor: red,
      brightness: dark ? Brightness.dark : Brightness.light,
    ).copyWith(
      primary: red,
      onPrimary: Colors.white,
      surface: Color(dark ? 0xFF111111 : 0xFFFFFFFF),
      onSurface: dark ? Colors.white : const Color(0xFF111111),
      onSurfaceVariant: Color(dark ? 0xFF9CA3AF : 0xFF4B5563),
      outlineVariant: Color(dark ? 0xFF262626 : 0xFFE2E8F0),
    ),
    appBarTheme: AppBarTheme(backgroundColor: bg, scrolledUnderElevation: 0),
  );
  return base.copyWith(textTheme: GoogleFonts.soraTextTheme(base.textTheme));
}
