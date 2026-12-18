import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/format.dart';
import '../../core/session.dart';
import '../../core/theme.dart';
import '../../widgets/code_input.dart';

/// Kasir booth: pilih menu, lalu pindai QR bayar atau masukkan nomor gelang.
/// Pembayaran selalu butuh internet, karena saldo hanya boleh dipotong oleh server.
class BoothScreen extends StatefulWidget {
  const BoothScreen({super.key, required this.session});

  final Session session;

  @override
  State<BoothScreen> createState() => _BoothScreenState();
}

class _BoothScreenState extends State<BoothScreen> {
  final _wristband = TextEditingController();
  final _cart = <String, int>{};
  Map<String, dynamic>? _booth;
  Map<String, dynamic>? _today;
  String? _message;
  bool _success = false;
  bool _busy = true;
  bool _paying = false;

  Api get _api => widget.session.api;

  List<Map<String, dynamic>> get _items => (_booth?['items'] as List? ?? []).cast<Map<String, dynamic>>();

  int get _total => _items.fold(0, (sum, item) => sum + (item['price'] as int) * (_cart[item['id']] ?? 0));

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _wristband.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final booths = await _api.get('/vendor/booths') as List;
      _booth = booths.isEmpty ? null : booths.first as Map<String, dynamic>;
      if (_booth != null) await _loadSales();
    } on ApiException catch (e) {
      _message = e.message;
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _loadSales() async {
    final sales = await _api.get('/vendor/booths/${_booth!['id']}/sales') as Map<String, dynamic>;
    _today = sales['today'] as Map<String, dynamic>;
  }

  void _add(String itemId, int step) {
    setState(() {
      final next = (_cart[itemId] ?? 0) + step;
      next > 0 ? _cart[itemId] = next.clamp(1, 50) : _cart.remove(itemId);
      _message = null;
      _paying = false;
    });
  }

  Future<void> _charge(Map<String, Object?> identity) async {
    setState(() {
      _busy = true;
      _message = null;
    });
    try {
      final receipt = await _api.post('/vendor/booths/${_booth!['id']}/charge', {
        ...identity,
        'items': [for (final entry in _cart.entries) {'itemId': entry.key, 'quantity': entry.value}],
      }) as Map<String, dynamic>;
      _success = true;
      _message = '${rupiah(receipt['total'] as int)} diterima dari ${receipt['buyer']}. Sisa saldo ${rupiah(receipt['balanceAfter'] as int)}.';
      _cart.clear();
      _wristband.clear();
      _paying = false;
      await _loadSales();
    } on ApiException catch (e) {
      _success = false;
      // Bila koneksi putus di tengah jalan, server mungkin sudah memotong saldo.
      _message = e.isOffline ? 'Koneksi terputus. Cek riwayat penjualan sebelum menagih ulang.' : e.message;
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_booth == null) {
      return Center(
        child: _busy
            ? const CircularProgressIndicator()
            : Padding(padding: const EdgeInsets.all(24), child: Text(_message ?? 'Belum ada booth untuk akun ini.', textAlign: TextAlign.center)),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(_booth!['name'] as String, style: Theme.of(context).textTheme.headlineSmall),
        if (_today != null)
          Text('24 jam terakhir: ${rupiah(_today!['total'] as int)} dari ${_today!['count']} transaksi', style: const TextStyle(color: Palette.muted)),
        const SizedBox(height: 8),
        for (final item in _items.where((i) => i['available'] == true))
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(item['name'] as String),
            subtitle: Text(rupiah(item['price'] as int)),
            onTap: () => _add(item['id'] as String, 1),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_cart.containsKey(item['id'])) ...[
                  IconButton(icon: const Icon(Icons.remove_circle_outline), tooltip: 'Kurangi', onPressed: () => _add(item['id'] as String, -1)),
                  Text('${_cart[item['id']]}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                ],
                IconButton(icon: const Icon(Icons.add_circle), color: Palette.cobalt, tooltip: 'Tambah', onPressed: () => _add(item['id'] as String, 1)),
              ],
            ),
          ),
        const Divider(),
        Text(rupiah(_total), style: const TextStyle(fontSize: 36, fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        if (_message != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(_message!, style: TextStyle(color: _success ? Palette.leafText : Palette.brickText, fontWeight: FontWeight.w700)),
          ),
        if (!_paying)
          FilledButton(onPressed: _total == 0 || _busy ? null : () => setState(() => _paying = true), child: const Text('Tagih pembeli'))
        else ...[
          CodeInput(label: 'Kode bayar pembeli', enabled: !_busy, onCode: (code) => _charge({'payCode': code})),
          const SizedBox(height: 10),
          TextField(
            controller: _wristband,
            textCapitalization: TextCapitalization.characters,
            decoration: InputDecoration(
              labelText: 'Atau nomor gelang',
              suffixIcon: IconButton(
                icon: const Icon(Icons.check),
                tooltip: 'Tagih gelang',
                onPressed: _busy ? null : () => _charge({'wristbandUid': _wristband.text.trim()}),
              ),
            ),
          ),
          TextButton(onPressed: () => setState(() => _paying = false), child: const Text('Batal')),
        ],
      ],
    );
  }
}
