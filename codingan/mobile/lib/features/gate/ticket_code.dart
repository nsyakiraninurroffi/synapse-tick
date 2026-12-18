import 'dart:convert';

import 'package:crypto/crypto.dart';

/// Kembaran dari backend/src/lib/codes.js: `ST1.<ticketId>.<window>.<tanda tangan>`.
/// Keduanya harus diubah bersamaan.
class TicketCode {
  const TicketCode(this.ticketId, this.window, this.signature);

  static const windowMs = 30000;

  final String ticketId;
  final int window;
  final String signature;

  static TicketCode? parse(String code) {
    final parts = code.split('.');
    if (parts.length != 4 || parts[0] != 'ST1' || parts[1].isEmpty || parts[3].isEmpty) return null;
    final window = int.tryParse(parts[2]);
    return window == null || window < 0 ? null : TicketCode(parts[1], window, parts[3]);
  }

  bool isSignedWith(String secret) {
    final digest = Hmac(sha256, utf8.encode(secret)).convert(utf8.encode('$ticketId:$window')).toString();
    return digest.substring(0, 24) == signature;
  }

  /// Berlaku untuk jendela 30 detik sekarang, satu sebelum, dan satu sesudahnya.
  bool isFresh(DateTime at) => (at.millisecondsSinceEpoch ~/ windowMs - window).abs() <= 1;
}
