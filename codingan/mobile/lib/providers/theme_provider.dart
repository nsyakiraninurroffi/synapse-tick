import 'package:flutter/material.dart';

/// Aplikasi hanya memakai mode malam agar sama dengan web SynapseTick.
class ThemeProvider extends ChangeNotifier {
  ThemeMode get themeMode => ThemeMode.dark;
  bool get isDarkMode => true;
}
