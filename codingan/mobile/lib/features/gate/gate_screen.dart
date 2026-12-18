import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/api.dart';
import '../../core/format.dart';
import '../../core/session.dart';
import '../../core/theme.dart';
import '../../widgets/code_input.dart';
import 'gate_book.dart';

const _verdicts = <String, (String, Color, IconData)>{
  'granted': ('Silakan masuk', Palette.leaf, Icons.check_circle),
  'already_used': ('Sudah dipakai', Palette.marigold, Icons.history),
  'expired_code': ('QR lama atau screenshot', Palette.brick, Icons.timer_off),
  'wrong_event': ('Tiket event lain', Palette.brick, Icons.event_busy),
  'not_active': ('Tiket tidak aktif', Palette.brick, Icons.block),
  'invalid': ('Kode tidak dikenal', Palette.brick, Icons.help),
};

/// Pemindai gerbang. Selalu mencoba server dulu; bila tidak terjangkau,
/// memakai data unduhan dan menyimpan hasilnya untuk dikirim nanti.
class GateScreen extends StatefulWidget {
  const GateScreen({super.key, required this.session});

  final Session session;

  @override
  State<GateScreen> createState() => _GateScreenState();
}

class _GateScreenState extends State<GateScreen> {
  List<Map<String, dynamic>> _events = [];
  GateBook? _book;
  ScanOutcome? _outcome;
  String? _notice;
  bool _busy = true;

  Api get _api => widget.session.api;

  @override
  void initState() {
    super.initState();
    _loadEvents();
  }

  Future<void> _loadEvents() async {
    final store = widget.session.store;
    final cacheKey = 'gate_events_${widget.session.user!.id}';
    try {
      final data = await _api.get('/gate/events') as List;
      await store.write(cacheKey, jsonEncode(data));
      _events = data.cast<Map<String, dynamic>>();
    } on ApiException catch (e) {
      final cached = e.isOffline ? await store.read(cacheKey) : null;
      if (cached != null) _events = (jsonDecode(cached) as List).cast<Map<String, dynamic>>();
      _notice = cached == null ? e.message : 'Offline. Memakai daftar event yang tersimpan.';
    }
    if (_events.isNotEmpty) await _select(_events.first['id'] as String);
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _select(String eventId) async {
    final book = GateBook(eventId, widget.session.store);
    await book.load();
    if (!mounted) return;
    setState(() {
      _book = book;
      _outcome = null;
    });
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _notice = null;
    });
    try {
      await action();
    } on ApiException catch (e) {
      _notice = e.message;
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _scan(String code) => _run(() async {
        final book = _book!;
        ScanOutcome outcome;
        try {
          final data = await _api.post('/gate/scan', {'eventId': book.eventId, 'code': code}) as Map<String, dynamic>;
          final ticket = data['ticket'] as Map<String, dynamic>?;
          outcome = ScanOutcome(data['result'] as String, holderName: ticket?['holderName'] as String?, type: ticket?['type'] as String?);
          if (outcome.result == 'granted' && ticket != null) await book.markUsed(ticket['id'] as String);
        } on ApiException catch (e) {
          if (!e.isOffline) rethrow;
          if (!book.isDownloaded) throw const ApiException('Offline dan data tiket belum diunduh.', 0);
          outcome = await book.check(code);
        }
        _outcome = outcome;
        outcome.result == 'granted' ? HapticFeedback.mediumImpact() : HapticFeedback.vibrate();
      });

  /// Kirim pemindaian offline. Server memberi tahu bila ada tiket yang ternyata sudah masuk di gerbang lain.
  Future<void> _sync() async {
    final book = _book!;
    if (book.pending.isEmpty) return;
    final batch = book.pending.take(500).toList();
    final data = await _api.post('/gate/sync', {'eventId': book.eventId, 'scans': batch}) as Map<String, dynamic>;
    final conflicts = (data['results'] as List).where((r) => (r as Map<String, dynamic>)['result'] != 'granted').length;
    await book.markSynced(batch.length);
    _notice = conflicts == 0
        ? '${batch.length} pemindaian terkirim.'
        : '${batch.length} terkirim, $conflicts ditolak server (kemungkinan sudah masuk lewat gerbang lain).';
  }

  Future<void> _download() => _run(() async {
        await _sync();
        final book = _book!;
        final manifest = await _api.get('/gate/events/${book.eventId}/manifest') as Map<String, dynamic>;
        await book.saveManifest(manifest);
        _notice = '${book.ticketCount} tiket siap diperiksa tanpa internet.';
      });

  @override
  Widget build(BuildContext context) {
    final book = _book;
    if (book == null) {
      return Center(
        child: _busy
            ? const CircularProgressIndicator()
            : Padding(padding: const EdgeInsets.all(24), child: Text(_notice ?? 'Belum ada tugas gerbang untuk akun ini.', textAlign: TextAlign.center)),
      );
    }
    final outcome = _outcome;
    final verdict = outcome == null ? null : _verdicts[outcome.result] ?? _verdicts['invalid']!;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        DropdownButtonFormField<String>(
          initialValue: book.eventId,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Event'),
          items: [for (final e in _events) DropdownMenuItem(value: e['id'] as String, child: Text(e['title'] as String, overflow: TextOverflow.ellipsis))],
          onChanged: _busy ? null : (id) => _select(id!),
        ),
        const SizedBox(height: 12),
        if (verdict != null) ...[
          Semantics(
            liveRegion: true,
            child: Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(color: verdict.$2, borderRadius: BorderRadius.circular(14)),
              child: DefaultTextStyle.merge(
                style: TextStyle(color: verdict.$2 == Palette.marigold ? Colors.black : Colors.white),
                textAlign: TextAlign.center,
                child: Column(
                  children: [
                    Icon(verdict.$3, size: 40, color: verdict.$2 == Palette.marigold ? Colors.black : Colors.white),
                    Text(verdict.$1, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                    if (outcome!.holderName != null) Text('${outcome.holderName}, ${outcome.type}', style: const TextStyle(fontSize: 18)),
                    if (outcome.offline) const Text('Diperiksa offline'),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        CodeInput(label: 'Kode tiket', enabled: !_busy, onCode: _scan),
        const SizedBox(height: 12),
        if (_notice != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(_notice!)),
        Text(
          book.isDownloaded ? '${book.ticketCount} tiket tersimpan, diunduh pukul ${clock(book.downloadedAt!)}.' : 'Data offline belum diunduh.',
          style: const TextStyle(color: Palette.muted),
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(onPressed: _busy ? null : _download, icon: const Icon(Icons.download), label: const Text('Unduh data offline')),
        const SizedBox(height: 8),
        FilledButton.icon(
          onPressed: _busy || book.pending.isEmpty ? null : () => _run(_sync),
          icon: const Icon(Icons.sync),
          label: Text('Kirim ${book.pending.length} pemindaian offline'),
        ),
      ],
    );
  }
}
