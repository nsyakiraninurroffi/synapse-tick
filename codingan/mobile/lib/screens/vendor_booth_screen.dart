import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:provider/provider.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../providers/connectivity_provider.dart';
import '../constants/api_constants.dart';
import '../theme/app_theme.dart';

class VendorBoothScreen extends StatefulWidget {
  const VendorBoothScreen({super.key});

  @override
  State<VendorBoothScreen> createState() => _VendorBoothScreenState();
}

class _VendorBoothScreenState extends State<VendorBoothScreen> {
  final _nominalCtrl = TextEditingController();
  final _keteranganCtrl = TextEditingController();
  final MobileScannerController _scanCtrl = MobileScannerController(
    detectionSpeed: DetectionSpeed.normal,
    facing: CameraFacing.back,
  );

  bool _isScanning = false;
  bool _isProcessing = false;
  String? _scannedWalletId;
  Map<String, dynamic>? _lastTransaction;
  String? _error;
  double _totalRevenue = 0;
  List<Map<String, dynamic>> _recentTransactions = [];
  bool _loadingTrx = false;

  final List<double> _quickAmounts = [15000, 25000, 50000, 100000];

  @override
  void initState() {
    super.initState();
    _loadTransactions();
  }

  @override
  void dispose() {
    _nominalCtrl.dispose();
    _keteranganCtrl.dispose();
    _scanCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadTransactions() async {
    final auth = context.read<AuthProvider>();
    setState(() => _loadingTrx = true);
    try {
      final res = await http.get(
        Uri.parse(ApiEndpoints.vendorTransactions),
        headers: auth.authHeaders,
      );
      final data = json.decode(res.body) as Map<String, dynamic>;
      if (data['success'] == true) {
        final d = data['data'] as Map<String, dynamic>;
        setState(() {
          _totalRevenue = double.tryParse(d['totalRevenue']?.toString() ?? '0') ?? 0;
          _recentTransactions = (d['transactions'] as List).cast<Map<String, dynamic>>();
        });
      }
    } catch (_) {}
    if (mounted) setState(() => _loadingTrx = false);
  }

  void _startScan() {
    setState(() {
      _isScanning = true;
      _scannedWalletId = null;
      _lastTransaction = null;
      _error = null;
    });
    _scanCtrl.start();
  }

  void _onQRDetected(BarcodeCapture capture) {
    if (_scannedWalletId != null) return;
    final raw = capture.barcodes.firstOrNull?.rawValue;
    if (raw == null || raw.isEmpty) return;

    _scanCtrl.stop();
    setState(() {
      _scannedWalletId = raw;
      _isScanning = false;
    });
  }

  void _showManualWalletDialog() {
    final ctrl = TextEditingController(text: _scannedWalletId ?? 'syakiraninurroff@gmail.com');
    showDialog(
      context: context,
      builder: (dCtx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.person_search_rounded, color: AppTheme.primary),
            SizedBox(width: 8),
            Text('Input Wallet ID / Email', style: TextStyle(fontSize: 16)),
          ],
        ),
        content: TextField(
          controller: ctrl,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(
            labelText: 'Email / Wallet ID Penonton',
            hintText: 'nama@email.com',
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dCtx), child: const Text('Batal')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dCtx);
              if (ctrl.text.isNotEmpty) {
                setState(() => _scannedWalletId = ctrl.text.trim());
              }
            },
            child: const Text('Gunakan'),
          ),
        ],
      ),
    );
  }

  Future<void> _processPayment() async {
    final nominal = double.tryParse(_nominalCtrl.text.trim());
    if (_scannedWalletId == null) {
      setState(() => _error = 'Scan QR Wallet atau input email penonton terlebih dahulu.');
      return;
    }
    if (nominal == null || nominal < 1000) {
      setState(() => _error = 'Nominal minimal Rp 1.000.');
      return;
    }

    final connectivity = context.read<ConnectivityProvider>();
    if (!connectivity.isOnline) {
      setState(() => _error = 'Vendor booth membutuhkan koneksi internet untuk memproses pembayaran.');
      return;
    }

    setState(() {
      _isProcessing = true;
      _error = null;
    });
    final auth = context.read<AuthProvider>();

    try {
      final res = await http.post(
        Uri.parse(ApiEndpoints.vendorPay),
        headers: auth.authHeaders,
        body: json.encode({
          'walletIdentifier': _scannedWalletId,
          'nominal': nominal,
          'keterangan': _keteranganCtrl.text.trim().isEmpty ? 'Pembelian di booth F&B' : _keteranganCtrl.text.trim(),
        }),
      );

      final data = json.decode(res.body) as Map<String, dynamic>;
      if (data['success'] == true) {
        setState(() {
          _lastTransaction = data['data'] as Map<String, dynamic>;
          _nominalCtrl.clear();
          _keteranganCtrl.clear();
          _scannedWalletId = null;
        });
        await _loadTransactions();
      } else {
        setState(() => _error = data['message'] as String? ?? 'Pembayaran gagal.');
      }
    } catch (e) {
      setState(() => _error = 'Koneksi gagal: $e');
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  void _reset() {
    setState(() {
      _scannedWalletId = null;
      _lastTransaction = null;
      _error = null;
      _nominalCtrl.clear();
      _keteranganCtrl.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final connectivity = context.watch<ConnectivityProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

    return Scaffold(
      backgroundColor: isDark ? AppTheme.bgPrimary : AppTheme.lightBg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Vendor Revenue Summary Card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: AppTheme.primaryGradient,
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: AppTheme.glowShadow,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'TOTAL PENDAPATAN BOOTH HARI INI',
                            style: TextStyle(
                              color: AppTheme.onPrimaryMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.8,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            fmt.format(_totalRevenue),
                            style: const TextStyle(
                              color: AppTheme.onPrimary,
                              fontSize: 26,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: _loadingTrx
                          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(color: AppTheme.onPrimary, strokeWidth: 2))
                          : const Icon(Icons.refresh_rounded, color: AppTheme.onPrimary),
                      onPressed: _loadingTrx ? null : _loadTransactions,
                    ),
                  ],
                ),
              ),
              if (!connectivity.isOnline) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppTheme.warning.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.warning.withValues(alpha: 0.3)),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.wifi_off_rounded, color: AppTheme.warning, size: 18),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Mode Offline — Transaksi booth membutuhkan koneksi internet.',
                          style: TextStyle(color: AppTheme.warning, fontSize: 12, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 20),

              // Success Transaction Banner
              if (_lastTransaction != null) ...[
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: AppTheme.success.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: AppTheme.success.withValues(alpha: 0.4)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.check_circle_rounded, color: AppTheme.success, size: 22),
                          SizedBox(width: 8),
                          Text(
                            'Transaksi Berhasil!',
                            style: TextStyle(color: AppTheme.success, fontWeight: FontWeight.w800, fontSize: 15),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Nominal: ${fmt.format(_lastTransaction!['nominal'] ?? 0)}',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                      ),
                      if (_lastTransaction!['keterangan'] != null)
                        Text(
                          'Keterangan: ${_lastTransaction!['keterangan']}',
                          style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                        ),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: _reset,
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: const Text('Transaksi Baru'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppTheme.success,
                          side: const BorderSide(color: AppTheme.success),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // Scanner view if scanning
              if (_isScanning)
                Container(
                  height: 280,
                  decoration: BoxDecoration(
                    color: Colors.black,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  clipBehavior: Clip.hardEdge,
                  child: Stack(
                    children: [
                      MobileScanner(
                        controller: _scanCtrl,
                        onDetect: _onQRDetected,
                      ),
                      Positioned(
                        top: 12,
                        right: 12,
                        child: IconButton(
                          icon: const Icon(Icons.close_rounded, color: Colors.white),
                          onPressed: () => setState(() => _isScanning = false),
                        ),
                      ),
                      Positioned(
                        bottom: 12,
                        left: 0,
                        right: 0,
                        child: const Text(
                          'Arahkan kamera ke QR E-Wallet Penonton',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.white, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                )
              else ...[
                // Payment Form Card
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: isDark ? AppTheme.surface : Colors.white,
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: isDark ? AppTheme.cardShadow : AppTheme.lightCardShadowList,
                    border: Border.all(
                      color: isDark ? AppTheme.borderColor : AppTheme.lightBorder,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Kasir Transaksi F&B / Merch',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.qr_code_scanner_rounded, color: AppTheme.primary),
                            onPressed: _startScan,
                            tooltip: 'Scan QR Wallet',
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),

                      // Scanned Wallet Info or Scan Button
                      if (_scannedWalletId != null)
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppTheme.success.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppTheme.success.withOpacity(0.3)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.check_circle_rounded, color: AppTheme.success, size: 20),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'Terhubung: $_scannedWalletId',
                                  style: const TextStyle(color: AppTheme.success, fontSize: 12, fontWeight: FontWeight.w700),
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.close_rounded, size: 16, color: AppTheme.success),
                                onPressed: () => setState(() => _scannedWalletId = null),
                              ),
                            ],
                          ),
                        )
                      else
                        Row(
                          children: [
                            Expanded(
                              child: ElevatedButton.icon(
                                onPressed: _startScan,
                                icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
                                label: const Text('Scan QR Wallet Penonton'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppTheme.primary,
                                  foregroundColor: AppTheme.onPrimary,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            IconButton(
                              onPressed: _showManualWalletDialog,
                              icon: const Icon(Icons.keyboard_outlined, color: AppTheme.primary),
                              tooltip: 'Input Email/Wallet Manual',
                            ),
                          ],
                        ),
                      const SizedBox(height: 16),

                      // Nominal Field
                      TextFormField(
                        controller: _nominalCtrl,
                        keyboardType: TextInputType.number,
                        style: TextStyle(
                          color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                        decoration: const InputDecoration(
                          labelText: 'Nominal Transaksi (Rp)',
                          hintText: '25.000',
                          prefixIcon: Icon(Icons.attach_money_rounded, size: 20),
                        ),
                      ),
                      const SizedBox(height: 12),

                      // Quick Amount Chips
                      Wrap(
                        spacing: 8,
                        children: _quickAmounts.map((amt) {
                          return ChoiceChip(
                            label: Text('Rp ${fmt.format(amt).replaceAll('Rp ', '')}'),
                            selected: _nominalCtrl.text == amt.toInt().toString(),
                            onSelected: (_) {
                              setState(() => _nominalCtrl.text = amt.toInt().toString());
                            },
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 14),

                      // Description Field
                      TextFormField(
                        controller: _keteranganCtrl,
                        style: TextStyle(
                          color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                          fontSize: 14,
                        ),
                        decoration: const InputDecoration(
                          labelText: 'Keterangan (Opsional)',
                          hintText: 'Paket Burger + Es Teh',
                          prefixIcon: Icon(Icons.restaurant_menu_rounded, size: 18),
                        ),
                      ),
                      const SizedBox(height: 20),

                      // Error message
                      if (_error != null)
                        Container(
                          margin: const EdgeInsets.only(bottom: 14),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppTheme.error.withOpacity(0.08),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: AppTheme.error.withOpacity(0.2)),
                          ),
                          child: Text(_error!, style: const TextStyle(color: AppTheme.error, fontSize: 12)),
                        ),

                      // Submit Payment Button
                      SizedBox(
                        height: 52,
                        child: ElevatedButton(
                          onPressed: _isProcessing ? null : _processPayment,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.primary,
                            foregroundColor: AppTheme.onPrimary,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          child: _isProcessing
                              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: AppTheme.onPrimary, strokeWidth: 2))
                              : const Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.point_of_sale_rounded, size: 20),
                                    SizedBox(width: 8),
                                    Text('Proses Potong Saldo E-Wallet', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                                  ],
                                ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 24),

              // Recent Transactions Section
              Text(
                'RIWAYAT TRANSAKSI BOOTH',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                  letterSpacing: 0.8,
                ),
              ),
              const SizedBox(height: 12),

              if (_recentTransactions.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: isDark ? AppTheme.surface : Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: isDark ? AppTheme.borderColor : AppTheme.lightBorder),
                  ),
                  child: const Center(
                    child: Text('Belum ada transaksi hari ini.', style: TextStyle(fontSize: 13, color: AppTheme.lightTextMuted)),
                  ),
                )
              else
                ListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _recentTransactions.length,
                  itemBuilder: (ctx, i) {
                    final trx = _recentTransactions[i];
                    final nominal = double.tryParse(trx['nominal']?.toString() ?? '0') ?? 0;
                    return Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: isDark ? AppTheme.surface : Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: isDark ? AppTheme.borderColor : AppTheme.lightBorder),
                      ),
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: AppTheme.success.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(Icons.check_circle_outline_rounded, color: AppTheme.success, size: 20),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  trx['keterangan'] ?? 'Pembelian di booth',
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  trx['userEmail'] ?? 'Penonton',
                                  style: const TextStyle(fontSize: 11, color: AppTheme.lightTextMuted),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            fmt.format(nominal),
                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: AppTheme.success),
                          ),
                        ],
                      ),
                    );
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }
}
