import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/connectivity_provider.dart';
import '../providers/theme_provider.dart';
import '../theme/app_theme.dart';
import 'visitor_home_screen.dart';
import 'gate_scanner_screen.dart';
import 'vendor_booth_screen.dart';
import 'organizer_dashboard_screen.dart';
import 'login_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final connectivity = context.watch<ConnectivityProvider>();
    final role = auth.role ?? 'pengunjung';

    final isVisitor = role == 'pengunjung';
    final isOrganizer = role == 'organizer';
    final isStaff = role == 'staff';
    final isVendor = role == 'vendor';

    // 4-Role Navigation & Main Screens
    Widget mainScreen;
    String navLabel;
    IconData navIcon;

    if (isOrganizer) {
      mainScreen = const OrganizerDashboardScreen();
      navLabel = 'Organizer Stats';
      navIcon = Icons.dashboard_customize_rounded;
    } else if (isStaff) {
      mainScreen = const GateScannerScreen();
      navLabel = 'Gate Scanner';
      navIcon = Icons.qr_code_scanner_rounded;
    } else if (isVendor) {
      mainScreen = const VendorBoothScreen();
      navLabel = 'Vendor POS';
      navIcon = Icons.storefront_rounded;
    } else {
      mainScreen = const VisitorHomeScreen();
      navLabel = 'Beranda User';
      navIcon = Icons.confirmation_number_outlined;
    }

    final screens = [mainScreen, const _ProfileScreen()];

    final navItems = [
      BottomNavigationBarItem(
        icon: Icon(navIcon),
        label: navLabel,
      ),
      const BottomNavigationBarItem(
        icon: Icon(Icons.person_outline_rounded),
        label: 'Profil & Pengaturan',
      ),
    ];

    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        elevation: 0,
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
            const SizedBox(width: 8),
            Text(
              'SynapseTick',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: AppTheme.primary.withOpacity(0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                role.toUpperCase(),
                style: const TextStyle(
                  color: AppTheme.primary,
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
        actions: [
          // Connectivity indicator
          Container(
            margin: const EdgeInsets.only(right: 12),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: connectivity.isOnline
                  ? AppTheme.success.withOpacity(0.15)
                  : AppTheme.error.withOpacity(0.15),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: connectivity.isOnline
                    ? AppTheme.success.withOpacity(0.4)
                    : AppTheme.error.withOpacity(0.4),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 7,
                  height: 7,
                  decoration: BoxDecoration(
                    color: connectivity.isOnline ? AppTheme.success : AppTheme.error,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 5),
                Text(
                  connectivity.isOnline ? 'Online' : 'Offline',
                  style: TextStyle(
                    color: connectivity.isOnline ? AppTheme.success : AppTheme.error,
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: IndexedStack(index: _currentIndex, children: screens),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          border: Border(
            top: BorderSide(
              color: isDark ? AppTheme.borderColor : AppTheme.lightBorder,
            ),
          ),
        ),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (i) => setState(() => _currentIndex = i),
          backgroundColor: isDark ? AppTheme.surfaceVariant : Colors.white,
          selectedItemColor: AppTheme.primary,
          unselectedItemColor: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
          items: navItems,
          type: BottomNavigationBarType.fixed,
        ),
      ),
    );
  }
}

// ── Profile & Settings Screen with Theme Toggle & Single-Tap Logout ──
class _ProfileScreen extends StatelessWidget {
  const _ProfileScreen();

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final themeProvider = context.watch<ThemeProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppTheme.bgPrimary : AppTheme.lightBg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 10),

              // Avatar Card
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
                  children: [
                    Container(
                      width: 76,
                      height: 76,
                      decoration: BoxDecoration(
                        gradient: AppTheme.primaryGradient,
                        borderRadius: BorderRadius.circular(38),
                        boxShadow: AppTheme.glowShadow,
                      ),
                      child: Center(
                        child: Text(
                          (auth.nama ?? 'U').substring(0, 1).toUpperCase(),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 30,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      auth.nama ?? 'User SynapseTick',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      auth.user?['email'] ?? '-',
                      style: TextStyle(
                        fontSize: 13,
                        color: isDark ? AppTheme.textSecondary : AppTheme.lightTextMuted,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
                      decoration: BoxDecoration(
                        color: AppTheme.primary.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppTheme.primary.withOpacity(0.3)),
                      ),
                      child: Text(
                        'ROLE: ${(auth.role ?? 'PENGUNJUNG').toUpperCase()}',
                        style: const TextStyle(
                          color: AppTheme.primary,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Theme Settings Card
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
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'PENGATURAN TEMA & TAMPILAN',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.8,
                        color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                      ),
                    ),
                    const SizedBox(height: 12),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        'Mode Gelap (Dark Theme)',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                        ),
                      ),
                      subtitle: Text(
                        isDark ? 'Tema gelap aktif' : 'Tema terang aktif (Default)',
                        style: TextStyle(
                          fontSize: 12,
                          color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                        ),
                      ),
                      secondary: Icon(
                        isDark ? Icons.dark_mode_rounded : Icons.light_mode_rounded,
                        color: AppTheme.primary,
                      ),
                      value: themeProvider.isDarkMode,
                      onChanged: (val) {
                        themeProvider.toggleTheme(val);
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Payment Flow Information Card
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
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.info_outline_rounded, color: AppTheme.primary, size: 18),
                        const SizedBox(width: 8),
                        Text(
                          'ALUR PEMBAYARAN ANTAR ROLE',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.8,
                            color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const _FlowGuideItem(
                      step: '1',
                      title: 'Beli Tiket Event (Pengunjung)',
                      desc: 'Pengunjung membeli tiket langsung di HP via E-Wallet/Midtrans & dapat QR Dinamis AES-256.',
                    ),
                    const SizedBox(height: 10),
                    const _FlowGuideItem(
                      step: '2',
                      title: 'Check-in Gate (Staff)',
                      desc: 'Staff memindai QR Tiket Pengunjung di pintu masuk event (Support Scan Offline).',
                    ),
                    const SizedBox(height: 10),
                    const _FlowGuideItem(
                      step: '3',
                      title: 'Bayar F&B Booth (Vendor)',
                      desc: 'Vendor memasukkan nominal ➡️ Memindai QR E-Wallet Pengunjung untuk potong saldo instan.',
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 28),

              // Instant Single-Tap Logout Button
              SizedBox(
                width: double.infinity,
                height: 52,
                child: OutlinedButton.icon(
                  onPressed: () {
                    showDialog(
                      context: context,
                      builder: (dCtx) => AlertDialog(
                        title: const Text('Konfirmasi Logout'),
                        content: const Text('Apakah Anda yakin ingin keluar dari akun?'),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(dCtx),
                            child: const Text('Batal'),
                          ),
                          ElevatedButton(
                            onPressed: () async {
                              Navigator.pop(dCtx);
                              await auth.logout();
                              if (context.mounted) {
                                Navigator.of(context, rootNavigator: true).pushAndRemoveUntil(
                                  PageRouteBuilder(
                                    transitionDuration: const Duration(milliseconds: 400),
                                    pageBuilder: (_, __, ___) => const LoginScreen(),
                                    transitionsBuilder: (_, animation, __, child) {
                                      return FadeTransition(opacity: animation, child: child);
                                    },
                                  ),
                                  (route) => false,
                                );
                              }
                            },
                            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.error),
                            child: const Text('Ya, Logout', style: TextStyle(color: Colors.white)),
                          ),
                        ],
                      ),
                    );
                  },
                  icon: const Icon(Icons.logout_rounded, color: AppTheme.error, size: 20),
                  label: const Text(
                    'Keluar Akun (Logout)',
                    style: TextStyle(
                      color: AppTheme.error,
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: AppTheme.error, width: 1.5),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  ),
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }
}

class _FlowGuideItem extends StatelessWidget {
  final String step;
  final String title;
  final String desc;
  const _FlowGuideItem({required this.step, required this.title, required this.desc});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 22,
          height: 22,
          decoration: const BoxDecoration(
            color: AppTheme.primary,
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Text(
              step,
              style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                desc,
                style: TextStyle(
                  fontSize: 11,
                  color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
