import 'dart:convert';

import '../../core/key_value_store.dart';
import 'ticket_code.dart';

/// Hasil pemeriksaan satu kode, dengan nilai yang sama seperti di server.
class ScanOutcome {
  const ScanOutcome(this.result, {this.holderName, this.type, this.ticketId, this.offline = false});

  final String result;
  final String? holderName;
  final String? type;
  final String? ticketId;
  final bool offline;
}

/// Buku tiket satu event di perangkat: data unduhan, tiket yang sudah masuk,
/// dan pemindaian offline yang belum dikirim ke server.
class GateBook {
  GateBook(this.eventId, this.store);

  final String eventId;
  final KeyValueStore store;

  Map<String, dynamic> _tickets = {};
  Set<String> _used = {};
  List<Map<String, dynamic>> pending = [];
  DateTime? downloadedAt;

  String get _manifestKey => 'manifest_$eventId';
  String get _logKey => 'log_$eventId';

  bool get isDownloaded => downloadedAt != null;
  int get ticketCount => _tickets.length;

  Future<void> load() async {
    final manifest = await store.read(_manifestKey);
    if (manifest != null) _applyManifest(jsonDecode(manifest) as Map<String, dynamic>);
    final log = await store.read(_logKey);
    if (log != null) {
      final json = jsonDecode(log) as Map<String, dynamic>;
      _used = Set<String>.from(json['used'] as List);
      pending = List<Map<String, dynamic>>.from(json['pending'] as List);
    }
  }

  void _applyManifest(Map<String, dynamic> manifest) {
    downloadedAt = DateTime.parse(manifest['downloadedAt'] as String);
    _tickets = {for (final t in manifest['tickets'] as List) (t as Map<String, dynamic>)['id'] as String: t};
  }

  Future<void> saveManifest(Map<String, dynamic> manifest) async {
    _applyManifest(manifest);
    await store.write(_manifestKey, jsonEncode(manifest));
  }

  Future<void> _saveLog() => store.write(_logKey, jsonEncode({'used': _used.toList(), 'pending': pending}));

  /// Catat tiket yang lolos saat online, agar tidak lolos lagi saat sinyal hilang.
  Future<void> markUsed(String ticketId) async {
    if (_used.add(ticketId)) await _saveLog();
  }

  Future<ScanOutcome> check(String code, {DateTime? at}) async {
    final now = at ?? DateTime.now();
    final parsed = TicketCode.parse(code);
    final ticket = parsed == null ? null : _tickets[parsed.ticketId] as Map<String, dynamic>?;
    if (parsed == null || ticket == null || !parsed.isSignedWith(ticket['secret'] as String)) {
      return const ScanOutcome('invalid', offline: true);
    }

    ScanOutcome outcome(String result) => ScanOutcome(
          result,
          holderName: ticket['holderName'] as String,
          type: ticket['type'] as String,
          ticketId: parsed.ticketId,
          offline: true,
        );

    if (!parsed.isFresh(now)) return outcome('expired_code');
    if (ticket['status'] == 'used' || _used.contains(parsed.ticketId)) return outcome('already_used');
    if (ticket['status'] != 'active') return outcome('not_active');

    _used.add(parsed.ticketId);
    pending.add({'code': code, 'scannedAt': now.toUtc().toIso8601String()});
    await _saveLog();
    return outcome('granted');
  }

  /// Hapus pemindaian yang sudah diterima server.
  Future<void> markSynced(int count) async {
    pending = pending.sublist(count);
    await _saveLog();
  }
}
