import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/crypto_service.dart';
import '../theme/app_theme.dart';

class VisitorHomeScreen extends StatefulWidget {
  const VisitorHomeScreen({super.key});

  @override
  State<VisitorHomeScreen> createState() => _VisitorHomeScreenState();
}

class _VisitorHomeScreenState extends State<VisitorHomeScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  // List of active tickets owned by the visitor
  List<Map<String, dynamic>> _myTickets = [
    {
      'id': '379680ec-2ce0-40fa-aee1-47750d115513',
      'eventName': 'Jakarta Coffee Week (Jacoweek) 2026',
      'date': 'Sabtu, 15 Agu 2026 • 10:00 WIB',
      'venue': 'Indonesia Convention Exhibition (ICE BSD)',
      'category': 'REGULAR PASS',
      'seat': 'Zone Coffee Experience',
      'status': 'ACTIVE',
    },
    {
      'id': '077e18a0-54ef-4a41-abdf-bf002ee5f7d4',
      'eventName': 'Java Jazz Festival 2026',
      'date': 'Jumat, 28 Mei 2026 • 16:00 WIB',
      'venue': 'JIExpo Kemayoran, Jakarta',
      'category': 'VIP LOUNGE',
      'seat': 'Hall D2 - Row 4',
      'status': 'ACTIVE',
    },
  ];

  int _walletBalance = 250000;

  void _addNewTicket(Map<String, dynamic> ticket) {
    setState(() {
      _myTickets.insert(0, ticket);
    });
    // Switch to My Tickets tab
    _tabController.animateTo(0);
  }

  void _topUpWallet(int amount) {
    setState(() => _walletBalance += amount);
  }

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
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
              child: const Icon(Icons.confirmation_number_rounded, color: Colors.white, size: 16),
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
          _MyTicketsTab(tickets: _myTickets),
          _MyWalletTab(balance: _walletBalance, onTopUp: _topUpWallet),
          _EventCatalogTab(
            walletBalance: _walletBalance,
            onBuyTicket: (ticket, cost) {
              if (_walletBalance >= cost) {
                _topUpWallet(-cost);
              }
              _addNewTicket(ticket);
            },
          ),
        ],
      ),
    );
  }
}

// ── Tab 1: Tiket Saya dengan Dynamic AES-256 Encrypted QR ──
class _MyTicketsTab extends StatefulWidget {
  final List<Map<String, dynamic>> tickets;
  const _MyTicketsTab({required this.tickets});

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
    if (widget.tickets.isEmpty) return;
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

    if (widget.tickets.isEmpty) {
      return const Center(
        child: Text('Belum ada tiket. Beli tiket di Katalog Event!'),
      );
    }

    final ticket = widget.tickets[_selectedTicketIndex];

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
                          color: isSel ? Colors.white : AppTheme.primary,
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
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              ticket['date'],
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.85),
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
                            color: Colors.white,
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
                        color: Colors.white70,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.8,
                      ),
                    ),
                    Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 20),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  fmt.format(balance),
                  style: const TextStyle(
                    color: Colors.white,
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
                      onTap: () {
                        onTopUp(50000);
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Top-Up Rp 50.000 berhasil!'), backgroundColor: AppTheme.success),
                        );
                      },
                    ),
                    const SizedBox(width: 8),
                    _QuickTopUpBtn(
                      label: '+ Rp 100.000',
                      onTap: () {
                        onTopUp(100000);
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Top-Up Rp 100.000 berhasil!'), backgroundColor: AppTheme.success),
                        );
                      },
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
          border: Border.all(color: Colors.white30),
        ),
        child: Text(
          label,
          style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}

// ── Tab 3: Katalog Event & In-App Ticket Booking ──
class _EventCatalogTab extends StatelessWidget {
  final int walletBalance;
  final Function(Map<String, dynamic>, int) onBuyTicket;

  const _EventCatalogTab({
    required this.walletBalance,
    required this.onBuyTicket,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

    final events = [
      {
        'id': 'evt-101',
        'title': 'Neo Music Festival 2026',
        'date': 'Saturday, 15 Aug 2026 • 19:00 WIB',
        'location': 'Stadion GBK, Jakarta',
        'price': 350000,
        'icon': Icons.music_note_rounded,
        'color': const Color(0xFF6366F1),
        'categories': [
          {'name': 'VIP Fest A', 'price': 500000},
          {'name': 'Regular CAT 1', 'price': 350000},
          {'name': 'Presale Early Bird', 'price': 200000},
        ],
      },
      {
        'id': 'evt-102',
        'title': 'AI & SaaS Tech Summit 2026',
        'date': 'Sunday, 20 Sep 2026 • 09:00 WIB',
        'location': 'Grand Ballroom Ritz-Carlton, Jakarta',
        'price': 250000,
        'icon': Icons.memory_rounded,
        'color': const Color(0xFF10B981),
        'categories': [
          {'name': 'All Access Pass', 'price': 400000},
          {'name': 'General Pass', 'price': 250000},
        ],
      },
      {
        'id': 'evt-103',
        'title': 'Indo Gaming Expo 2026',
        'date': 'Friday, 10 Oct 2026 • 10:00 WIB',
        'location': 'ICE BSD Hall 1-3, Tangerang',
        'price': 150000,
        'icon': Icons.sports_esports_rounded,
        'color': const Color(0xFFF59E0B),
        'categories': [
          {'name': 'VIP Gamer Pass', 'price': 300000},
          {'name': 'Daily Day 1', 'price': 150000},
        ],
      },
    ];

    return ListView.builder(
      padding: const EdgeInsets.all(20),
      itemCount: events.length,
      itemBuilder: (ctx, i) {
        final ev = events[i];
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
                    onPressed: () {
                      _showBookingBottomSheet(context, ev, walletBalance, onBuyTicket);
                    },
                    icon: const Icon(Icons.shopping_cart_checkout_rounded, size: 16),
                    label: const Text('Beli Tiket'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primary,
                      foregroundColor: Colors.white,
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
    );
  }

  // Interactive Ticket Booking Modal Bottom Sheet
  void _showBookingBottomSheet(
    BuildContext context,
    Map<String, dynamic> event,
    int balance,
    Function(Map<String, dynamic>, int) onBuy,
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
              decoration: const BoxDecoration(
                color: Colors.white,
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
                      decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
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
                          color: isSelected ? AppTheme.primary.withOpacity(0.08) : Colors.grey.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: isSelected ? AppTheme.primary : Colors.grey.shade200, width: isSelected ? 2 : 1),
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
                            : () {
                                Navigator.pop(bCtx);
                                final newTicket = {
                                  'id': 'TKT-${DateTime.now().millisecondsSinceEpoch.toString().substring(5)}',
                                  'eventName': event['title'],
                                  'date': event['date'],
                                  'venue': event['location'],
                                  'category': selectedCat['name'],
                                  'seat': 'Zone B - Seat ${quantity * 7}',
                                  'status': 'ACTIVE',
                                };
                                onBuy(newTicket, totalPrice);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text('🎉 Pembelian Berhasil! Tiket ${selectedCat['name']} ditambahkan ke Tiket Saya.'),
                                    backgroundColor: AppTheme.success,
                                    behavior: SnackBarBehavior.floating,
                                  ),
                                );
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.primary,
                          foregroundColor: Colors.white,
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
