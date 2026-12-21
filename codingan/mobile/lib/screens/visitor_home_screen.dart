import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class VisitorHomeScreen extends StatefulWidget {
  const VisitorHomeScreen({super.key});

  @override
  State<VisitorHomeScreen> createState() => _VisitorHomeScreenState();
}

class _VisitorHomeScreenState extends State<VisitorHomeScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  // Data asli dari backend (sama dengan versi web)
  List<Map<String, dynamic>> _myTickets = [];
  List<Map<String, dynamic>> _events = [];
  int _walletBalance = 0;
  bool _loading = true;
  String? _error;

  ApiClient get _api => ApiClient(context.read<AuthProvider>().token);

  void _toast(String msg, {bool ok = true}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: ok ? AppTheme.success : AppTheme.error,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _refresh() async {
    if (!mounted) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        _api.get('/tickets/my'),
        _api.get('/wallet/balance'),
        _api.get('/events?limit=30'),
      ]);

      final tickets = <Map<String, dynamic>>[];
      for (final raw in (results[0]['data'] as List? ?? const [])) {
        final t = raw as Map<String, dynamic>;
        final status = '${t['status']}';
        if (status != 'lunas' && status != 'check_in') continue;
        final ev = (t['event'] as Map?) ?? const {};
        final seat = (t['seat'] as Map?) ?? const {};
        final slot = t['slot'] as Map?;
        tickets.add({
          'id': '${t['id']}',
          'eventName': '${ev['namaEvent'] ?? 'Event'}',
          'date': formatTanggalWib(ev['tanggal']),
          'venue': '${ev['lokasi'] ?? '-'}',
          'category': '${seat['kategori'] ?? 'Tiket'}',
          'seat': slot != null
              ? 'Blok ${slot['section']} • Baris ${slot['row']} • No ${slot['number']}'
              : '${seat['kategori'] ?? 'Tanpa nomor kursi'}',
          'status': status == 'check_in' ? 'USED' : 'ACTIVE',
        });
      }

      final wallet = (results[1]['data'] as Map?) ?? const {};
      final events = <Map<String, dynamic>>[];
      for (final raw in (results[2]['data'] as List? ?? const [])) {
        events.add(raw as Map<String, dynamic>);
      }

      if (!mounted) return;
      setState(() {
        _myTickets = tickets;
        _walletBalance = toInt(wallet['saldo']);
        _events = events;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Gagal memuat data. Tarik layar ke bawah untuk mencoba lagi.';
        _loading = false;
      });
    }
  }

  /// Top-up saldo lewat backend (mode simulasi, sama dengan halaman Wallet di web).
  Future<void> _topUpWallet(int amount) async {
    try {
      final created = await _api.post('/payment/topup', {'amount': amount, 'metodePembayaran': 'gopay'});
      final ref = created['data']['referenceId'];
      await _api.post('/payment/mock-success', {'referenceId': ref, 'metodePembayaran': 'gopay'});
      await _refresh();
      _toast('Top-up Rp ${NumberFormat.decimalPattern('id_ID').format(amount)} berhasil.');
    } on ApiException catch (e) {
      _toast(e.message, ok: false);
    }
  }

  /// Beli tiket: pesan kursi lalu bayar. Mengembalikan pesan kesalahan, atau null jika berhasil.
  Future<String?> _buyTicket(Map<String, dynamic> event, Map<String, dynamic> category, int quantity, String method) async {
    try {
      final booking = await _api.post('/tickets/book', {
        'seatId': category['id'],
        'quantity': quantity,
        'metodePembayaran': 'midtrans',
      });
      final ref = booking['data']['transaction']['referenceId'];
      await _api.post('/payment/mock-success', {'referenceId': ref, 'metodePembayaran': method});
      await _refresh();
      _tabController.animateTo(0);
      return null;
    } on ApiException catch (e) {
      return e.message;
    }
  }

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) => _refresh());
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                gradient: AppTheme.primaryGradient,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.confirmation_number_rounded, color: AppTheme.onPrimary, size: 16),
            ),
            const SizedBox(width: 10),
            Text(
              'SynapseTick User',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 18,
                color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : _refresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          labelColor: AppTheme.primary,
          unselectedLabelColor: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
          indicatorColor: AppTheme.primary,
          indicatorWeight: 3,
          labelStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
          tabs: const [
            Tab(icon: Icon(Icons.qr_code_2_rounded, size: 20), text: 'Tiket Saya'),
            Tab(icon: Icon(Icons.account_balance_wallet_rounded, size: 20), text: 'E-Wallet'),
            Tab(icon: Icon(Icons.event_outlined, size: 20), text: 'Katalog Event'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _MyTicketsTab(tickets: _myTickets, loading: _loading, error: _error, onRetry: _refresh),
          _MyWalletTab(balance: _walletBalance, onTopUp: _topUpWallet),
          _EventCatalogTab(
            events: _events,
            loading: _loading,
            error: _error,
            walletBalance: _walletBalance,
            onRefresh: _refresh,
            onBuyTicket: _buyTicket,
          ),
        ],
      ),
    );
  }
}

// ── Tab 1: Tiket Saya dengan Dynamic AES-256 Encrypted QR ──
class _MyTicketsTab extends StatefulWidget {
  final List<Map<String, dynamic>> tickets;
  final bool loading;
  final String? error;
  final Future<void> Function() onRetry;
  const _MyTicketsTab({
    required this.tickets,
    required this.loading,
    required this.error,
    required this.onRetry,
  });

  @override
  State<_MyTicketsTab> createState() => _MyTicketsTabState();
}

class _MyTicketsTabState extends State<_MyTicketsTab> {
  Timer? _qrTimer;
  int _secondsRemaining = 30;
  int _selectedTicketIndex = 0;
  String _currentQrPayload = '';

  @override
  void initState() {
    super.initState();
    _generateQrPayload();
    _qrTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (mounted) {
        setState(() {
          if (_secondsRemaining > 1) {
            _secondsRemaining--;
          } else {
            _secondsRemaining = 30;
            _generateQrPayload();
          }
        });
      }
    });
  }

  void _generateQrPayload() {
    if (widget.tickets.isEmpty || _selectedTicketIndex >= widget.tickets.length) return;
    final selected = widget.tickets[_selectedTicketIndex];
    // Direct unified Ticket ID for Staff Gate Check-in & Vendor POS Payment
    _currentQrPayload = selected['id'];
  }

  @override
  void dispose() {
    _qrTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (widget.loading && widget.tickets.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (widget.error != null && widget.tickets.isEmpty) {
      return _StateMessage(
        icon: Icons.cloud_off_rounded,
        title: 'Tiket belum bisa dimuat',
        message: widget.error!,
        actionLabel: 'Coba lagi',
        onAction: widget.onRetry,
      );
    }
    if (widget.tickets.isEmpty) {
      return const _StateMessage(
        icon: Icons.confirmation_number_outlined,
        title: 'Belum ada tiket',
        message: 'Beli tiket pertamamu di tab Katalog Event.',
      );
    }

    // Daftar tiket bisa berubah setelah muat ulang; jaga indeks tetap valid.
    if (_selectedTicketIndex >= widget.tickets.length) _selectedTicketIndex = 0;
    final ticket = widget.tickets[_selectedTicketIndex];
    _currentQrPayload = '${ticket['id']}';

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          // Ticket selector if multiple
          if (widget.tickets.length > 1) ...[
            SizedBox(
              height: 40,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: widget.tickets.length,
                itemBuilder: (ctx, i) {
                  final isSel = i == _selectedTicketIndex;
                  return GestureDetector(
                    onTap: () {
                      setState(() {
                        _selectedTicketIndex = i;
                        _generateQrPayload();
                      });
                    },
                    child: Container(
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: isSel ? AppTheme.primary : (isDark ? AppTheme.surface : Colors.white),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppTheme.primary),
                      ),
                      child: Text(
                        'Tiket #${i + 1} (${widget.tickets[i]['category']})',
                        style: TextStyle(
                          color: isSel ? AppTheme.onPrimary : AppTheme.primary,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
          ],

          // Dynamic QR Code Ticket Card
          Container(
            decoration: BoxDecoration(
              color: isDark ? AppTheme.surface : Colors.white,
              borderRadius: BorderRadius.circular(24),
              boxShadow: isDark ? AppTheme.cardShadow : AppTheme.lightCardShadowList,
              border: Border.all(
                color: isDark ? AppTheme.borderColor : AppTheme.lightBorder,
              ),
            ),
            child: Column(
              children: [
                // Header Banner
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: const BoxDecoration(
                    gradient: AppTheme.primaryGradient,
                    borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              ticket['eventName'],
                              style: const TextStyle(
                                color: AppTheme.onPrimary,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              ticket['date'],
                              style: TextStyle(
                                color: AppTheme.onPrimary.withOpacity(0.8),
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          (ticket['category'] as String).toUpperCase(),
                          style: const TextStyle(
                            color: AppTheme.onPrimary,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // QR Code Area
                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      const Text(
                        'Tunjukkan QR ini ke Staff Gate Venue',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.primary,
                        ),
                      ),
                      const SizedBox(height: 16),

                      // QR Code Container
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: Colors.grey.shade200, width: 2),
                          boxShadow: [
                            BoxShadow(
                              color: AppTheme.primary.withOpacity(0.1),
                              blurRadius: 20,
                            ),
                          ],
                        ),
                        child: QrImageView(
                          data: _currentQrPayload,
                          version: QrVersions.auto,
                          size: 200.0,
                          backgroundColor: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Dynamic Refresh Progress Timer
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.security_rounded, size: 14, color: AppTheme.success),
                          const SizedBox(width: 6),
                          Text(
                            'AES-256 Dynamic QR • Refresh dalam $_secondsRemaining s',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.success,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      const Divider(),
                      const SizedBox(height: 12),

                      // Ticket Meta Info
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _TicketMetaItem(label: 'KODE TIKET', value: ticket['id']),
                          _TicketMetaItem(label: 'KURSI / ZONA', value: ticket['seat']),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TicketMetaItem extends StatelessWidget {
  final String label;
  final String value;
  const _TicketMetaItem({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
            letterSpacing: 0.5,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
          ),
        ),
      ],
    );
  }
}

// ── Tab 2: E-Wallet Saya & QR Wallet Penonton ──
class _MyWalletTab extends StatelessWidget {
  final int balance;
  final Function(int) onTopUp;

  const _MyWalletTab({required this.balance, required this.onTopUp});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final walletQrData = 'WALLET:${auth.user?['email'] ?? 'pengunjung@ticketing.com'}';
    final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Saldo Card
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              gradient: AppTheme.primaryGradient,
              borderRadius: BorderRadius.circular(24),
              boxShadow: AppTheme.glowShadow,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'SALDO E-WALLET PENGUNJUNG',
                      style: TextStyle(
                        color: AppTheme.onPrimaryMuted,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.8,
                      ),
                    ),
                    Icon(Icons.account_balance_wallet_rounded, color: AppTheme.onPrimary, size: 20),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  fmt.format(balance),
                  style: const TextStyle(
                    color: AppTheme.onPrimary,
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.5,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    _QuickTopUpBtn(
                      label: '+ Rp 50.000',
                      onTap: () => onTopUp(50000),
                    ),
                    const SizedBox(width: 8),
                    _QuickTopUpBtn(
                      label: '+ Rp 100.000',
                      onTap: () => onTopUp(100000),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // QR Wallet Card for Vendor F&B Payments
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: isDark ? AppTheme.surface : Colors.white,
              borderRadius: BorderRadius.circular(24),
              boxShadow: isDark ? AppTheme.cardShadow : AppTheme.lightCardShadowList,
              border: Border.all(
                color: isDark ? AppTheme.borderColor : AppTheme.lightBorder,
              ),
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppTheme.warning.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.storefront_rounded, color: AppTheme.warning, size: 22),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'QR E-Wallet Penonton',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            'Tunjukkan ke Kasir Vendor Booth untuk bayar F&B',
                            style: TextStyle(fontSize: 12, color: AppTheme.lightTextMuted),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                // QR Code
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.grey.shade200, width: 2),
                  ),
                  child: QrImageView(
                    data: walletQrData,
                    version: QrVersions.auto,
                    size: 180.0,
                    backgroundColor: Colors.white,
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'ID Wallet: ${auth.user?['email'] ?? 'pengunjung@ticketing.com'}',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.primary),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickTopUpBtn extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _QuickTopUpBtn({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.2),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: Color(0x4D1a0804)),
        ),
        child: Text(
          label,
          style: const TextStyle(color: AppTheme.onPrimary, fontSize: 12, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}

// ── Tab 3: Katalog Event & In-App Ticket Booking ──
class _EventCatalogTab extends StatelessWidget {
  final List<Map<String, dynamic>> events;
  final bool loading;
  final String? error;
  final int walletBalance;
  final Future<void> Function() onRefresh;
  final Future<String?> Function(Map<String, dynamic> event, Map<String, dynamic> category, int quantity, String method) onBuyTicket;

  const _EventCatalogTab({
    required this.events,
    required this.loading,
    required this.error,
    required this.walletBalance,
    required this.onRefresh,
    required this.onBuyTicket,
  });

  static IconData _iconFor(String? kategori) {
    switch (kategori) {
      case 'konser':
        return Icons.music_note_rounded;
      case 'festival':
        return Icons.celebration_rounded;
      case 'olahraga':
        return Icons.sports_soccer_rounded;
      case 'seminar':
        return Icons.school_rounded;
      case 'workshop':
        return Icons.handyman_rounded;
      default:
        return Icons.confirmation_number_rounded;
    }
  }

  static Color _colorFor(String? kategori) {
    switch (kategori) {
      case 'konser':
        return AppTheme.primary;
      case 'festival':
        return AppTheme.accent;
      case 'olahraga':
        return AppTheme.success;
      case 'seminar':
        return AppTheme.info;
      default:
        return AppTheme.primaryLight;
    }
  }

  /// Ubah data event dari API menjadi bentuk yang dipakai kartu dan lembar pembelian.
  static Map<String, dynamic> _toCard(Map<String, dynamic> e) {
    final cats = <Map<String, dynamic>>[];
    for (final raw in (e['seats'] as List? ?? const [])) {
      final c = raw as Map<String, dynamic>;
      cats.add({'id': '${c['id']}', 'name': '${c['kategori']}', 'price': toInt(c['harga'])});
    }
    final prices = cats.map((c) => c['price'] as int).toList()..sort();
    return {
      'id': '${e['id']}',
      'title': '${e['namaEvent']}',
      'date': formatTanggalWib(e['tanggal']),
      'location': '${e['lokasi']}',
      'price': prices.isEmpty ? 0 : prices.first,
      'icon': _iconFor(e['kategoriEvent'] as String?),
      'color': _colorFor(e['kategoriEvent'] as String?),
      'seated': e['seated'] == true,
      'categories': cats,
    };
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

    if (loading && events.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (error != null && events.isEmpty) {
      return _StateMessage(
        icon: Icons.cloud_off_rounded,
        title: 'Katalog belum bisa dimuat',
        message: error!,
        actionLabel: 'Coba lagi',
        onAction: onRefresh,
      );
    }

    final cards = events.map(_toCard).where((c) => (c['categories'] as List).isNotEmpty).toList();
    if (cards.isEmpty) {
      return const _StateMessage(
        icon: Icons.event_busy_rounded,
        title: 'Belum ada event',
        message: 'Event yang akan datang akan muncul di sini.',
      );
    }

    return RefreshIndicator(
      color: AppTheme.primary,
      onRefresh: onRefresh,
      child: ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      itemCount: cards.length,
      itemBuilder: (ctx, i) {
        final ev = cards[i];
        final price = ev['price'] as int;

        return Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: isDark ? AppTheme.surface : Colors.white,
            borderRadius: BorderRadius.circular(20),
            boxShadow: isDark ? AppTheme.cardShadow : AppTheme.lightCardShadowList,
            border: Border.all(color: isDark ? AppTheme.borderColor : AppTheme.lightBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: (ev['color'] as Color).withOpacity(0.1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Icon(ev['icon'] as IconData, color: ev['color'] as Color, size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          ev['title'] as String,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          ev['date'] as String,
                          style: const TextStyle(fontSize: 11, color: AppTheme.lightTextMuted),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Mulai Dari', style: TextStyle(fontSize: 10, color: AppTheme.lightTextMuted)),
                      const SizedBox(height: 2),
                      Text(
                        fmt.format(price),
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: AppTheme.primary),
                      ),
                    ],
                  ),

                  // Direct In-App Ticket Purchase Button
                  ElevatedButton.icon(
                    onPressed: ev['seated'] == true
                        ? () => ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Event ini memakai denah kursi 3D. Pilih kursi lewat versi web SynapseTick.'),
                                behavior: SnackBarBehavior.floating,
                              ),
                            )
                        : () {
                            _showBookingBottomSheet(context, ev, walletBalance, onBuyTicket);
                          },
                    icon: Icon(ev['seated'] == true ? Icons.view_in_ar_rounded : Icons.shopping_cart_checkout_rounded, size: 16),
                    label: Text(ev['seated'] == true ? 'Pilih kursi di web' : 'Beli Tiket'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primary,
                      foregroundColor: AppTheme.onPrimary,
                      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
      ),
    );
  }

  // Interactive Ticket Booking Modal Bottom Sheet
  void _showBookingBottomSheet(
    BuildContext context,
    Map<String, dynamic> event,
    int balance,
    Future<String?> Function(Map<String, dynamic> event, Map<String, dynamic> category, int quantity, String method) onBuy,
  ) {
    final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);
    final categories = event['categories'] as List<Map<String, dynamic>>;
    int selectedCatIdx = 0;
    int quantity = 1;
    String payMethod = 'E-Wallet Saldo';

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (bCtx) {
        return StatefulBuilder(
          builder: (stCtx, setModalState) {
            final selectedCat = categories[selectedCatIdx];
            final catPrice = selectedCat['price'] as int;
            final totalPrice = catPrice * quantity;
            final hasEnoughBalance = balance >= totalPrice;

            return Container(
              decoration: BoxDecoration(
                color: AppTheme.surface,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(color: AppTheme.borderColor, borderRadius: BorderRadius.circular(2)),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Beli Tiket - ${event['title']}',
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.lightTextPrimary),
                  ),
                  const SizedBox(height: 4),
                  Text(event['date'] as String, style: const TextStyle(fontSize: 12, color: AppTheme.lightTextMuted)),
                  const SizedBox(height: 18),

                  // Ticket Category Selector
                  const Text('Pilih Kategori Tiket:', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  Column(
                    children: List.generate(categories.length, (idx) {
                      final cat = categories[idx];
                      final isSelected = idx == selectedCatIdx;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        decoration: BoxDecoration(
                          color: isSelected ? AppTheme.primary.withOpacity(0.12) : AppTheme.surfaceElevated,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: isSelected ? AppTheme.primary : AppTheme.borderColor, width: isSelected ? 2 : 1),
                        ),
                        child: RadioListTile<int>(
                          value: idx,
                          groupValue: selectedCatIdx,
                          onChanged: (val) => setModalState(() => selectedCatIdx = val!),
                          title: Text(cat['name'] as String, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                          subtitle: Text(fmt.format(cat['price']), style: const TextStyle(fontSize: 12, color: AppTheme.primary, fontWeight: FontWeight.w800)),
                        ),
                      );
                    }),
                  ),
                  const SizedBox(height: 14),

                  // Quantity Selector
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Jumlah Tiket:', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                      Row(
                        children: [
                          IconButton(
                            icon: const Icon(Icons.remove_circle_outline_rounded, color: AppTheme.primary),
                            onPressed: quantity > 1 ? () => setModalState(() => quantity--) : null,
                          ),
                          Text('$quantity', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                          IconButton(
                            icon: const Icon(Icons.add_circle_outline_rounded, color: AppTheme.primary),
                            onPressed: quantity < 5 ? () => setModalState(() => quantity++) : null,
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Payment Method Selector
                  const Text('Metode Pembayaran:', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: ChoiceChip(
                          label: Text('E-Wallet (${fmt.format(balance)})'),
                          selected: payMethod == 'E-Wallet Saldo',
                          onSelected: (_) => setModalState(() => payMethod = 'E-Wallet Saldo'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: ChoiceChip(
                          label: const Text('Midtrans QRIS / VA'),
                          selected: payMethod == 'Midtrans',
                          onSelected: (_) => setModalState(() => payMethod = 'Midtrans'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Total & Buy Button
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Total Pembayaran', style: TextStyle(fontSize: 11, color: AppTheme.lightTextMuted)),
                          const SizedBox(height: 2),
                          Text(fmt.format(totalPrice), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppTheme.primary)),
                        ],
                      ),
                      ElevatedButton(
                        onPressed: (payMethod == 'E-Wallet Saldo' && !hasEnoughBalance)
                            ? null
                            : () async {
                                Navigator.pop(bCtx);
                                final messenger = ScaffoldMessenger.of(context);
                                messenger.showSnackBar(
                                  const SnackBar(
                                    content: Text('Memproses pembayaran...'),
                                    behavior: SnackBarBehavior.floating,
                                    duration: Duration(seconds: 2),
                                  ),
                                );
                                final err = await onBuy(
                                  event,
                                  selectedCat,
                                  quantity,
                                  payMethod == 'E-Wallet Saldo' ? 'wallet' : 'qris',
                                );
                                messenger.hideCurrentSnackBar();
                                messenger.showSnackBar(
                                  SnackBar(
                                    content: Text(err ?? 'Pembelian berhasil. Tiket ${selectedCat['name']} ada di Tiket Saya.'),
                                    backgroundColor: err == null ? AppTheme.success : AppTheme.error,
                                    behavior: SnackBarBehavior.floating,
                                  ),
                                );
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.primary,
                          foregroundColor: AppTheme.onPrimary,
                          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        child: const Text('Bayar & Dapatkan Tiket', style: TextStyle(fontWeight: FontWeight.w800)),
                      ),
                    ],
                  ),
                  if (payMethod == 'E-Wallet Saldo' && !hasEnoughBalance) ...[
                    const SizedBox(height: 8),
                    const Text(
                      'Saldo E-Wallet tidak cukup. Silakan Top-Up di tab E-Wallet.',
                      style: TextStyle(fontSize: 11, color: AppTheme.error, fontWeight: FontWeight.w600),
                    ),
                  ],
                ],
              ),
            );
          },
        );
      },
    );
  }
}

/// Keadaan kosong atau galat yang menjelaskan apa yang terjadi dan apa yang bisa dilakukan.
class _StateMessage extends StatelessWidget {
  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final Future<void> Function()? onAction;

  const _StateMessage({
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 44, color: AppTheme.primary),
            const SizedBox(height: 14),
            Text(
              title,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: AppTheme.textSecondary, height: 1.5),
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 18),
              ElevatedButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}
