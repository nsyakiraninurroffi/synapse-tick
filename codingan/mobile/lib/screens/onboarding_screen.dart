import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../theme/app_theme.dart';
import 'login_screen.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen>
    with TickerProviderStateMixin {
  final PageController _pageController = PageController();
  int _currentPage = 0;
  late AnimationController _iconAnimCtrl;
  late Animation<double> _iconBounce;

  final List<_OnboardingData> _pages = [
    _OnboardingData(
      icon: Icons.confirmation_number_rounded,
      secondaryIcon: Icons.qr_code_rounded,
      title: 'Beli Tiket Event\nPremium',
      subtitle:
          'Temukan dan beli tiket konser, festival, seminar dan event eksklusif dengan mudah. Pembayaran aman via Midtrans.',
      color: AppTheme.primary,
      gradientColors: [Color(0xFFEEF2FF), Color(0xFFE0E7FF)],
    ),
    _OnboardingData(
      icon: Icons.qr_code_scanner_rounded,
      secondaryIcon: Icons.shield_rounded,
      title: 'Gate Scan\nCerdas & Aman',
      subtitle:
          'QR Code dinamis dengan enkripsi AES-256 yang diperbarui setiap 30 detik. Verifikasi tiket offline dengan SQLite lokal.',
      color: Color(0xFF10B981),
      gradientColors: [Color(0xFFECFDF5), Color(0xFFD1FAE5)],
    ),
    _OnboardingData(
      icon: Icons.account_balance_wallet_rounded,
      secondaryIcon: Icons.storefront_rounded,
      title: 'E-Wallet\nCashless',
      subtitle:
          'Top-up saldo digital dan nikmati transaksi cashless di food court & merchandise booth selama event berlangsung.',
      color: Color(0xFFF59E0B),
      gradientColors: [Color(0xFFFFFBEB), Color(0xFFFEF3C7)],
    ),
  ];

  @override
  void initState() {
    super.initState();
    _iconAnimCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _iconBounce = Tween<double>(begin: 0.8, end: 1.0).animate(
      CurvedAnimation(parent: _iconAnimCtrl, curve: Curves.elasticOut),
    );
    _iconAnimCtrl.forward();
  }

  @override
  void dispose() {
    _pageController.dispose();
    _iconAnimCtrl.dispose();
    super.dispose();
  }

  void _onPageChanged(int page) {
    setState(() => _currentPage = page);
    _iconAnimCtrl.reset();
    _iconAnimCtrl.forward();
  }

  Future<void> _completeOnboarding() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('onboarding_seen', true);
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 500),
        pageBuilder: (_, __, ___) => const LoginScreen(),
        transitionsBuilder: (_, animation, __, child) {
          return FadeTransition(
            opacity: animation,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0.15, 0),
                end: Offset.zero,
              ).animate(CurvedAnimation(parent: animation, curve: Curves.easeOutCubic)),
              child: child,
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final isLastPage = _currentPage == _pages.length - 1;

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFF8FAFC), Color(0xFFFFFFFF)],
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [
              // Skip button
              Padding(
                padding: const EdgeInsets.fromLTRB(8, 8, 16, 0),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    if (!isLastPage)
                      TextButton(
                        onPressed: _completeOnboarding,
                        style: TextButton.styleFrom(
                          foregroundColor: AppTheme.lightTextMuted,
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'Lewati',
                              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                            ),
                            SizedBox(width: 4),
                            Icon(Icons.arrow_forward_ios_rounded, size: 12),
                          ],
                        ),
                      ),
                  ],
                ),
              ),

              // Page content
              Expanded(
                child: PageView.builder(
                  controller: _pageController,
                  onPageChanged: _onPageChanged,
                  itemCount: _pages.length,
                  itemBuilder: (context, index) {
                    return _OnboardingPage(
                      data: _pages[index],
                      iconBounce: _iconBounce,
                      screenSize: size,
                    );
                  },
                ),
              ),

              // Bottom section
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 32),
                child: Column(
                  children: [
                    // Dot indicators
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(_pages.length, (index) {
                        final isActive = index == _currentPage;
                        return AnimatedContainer(
                          duration: const Duration(milliseconds: 300),
                          curve: Curves.easeOutCubic,
                          margin: const EdgeInsets.symmetric(horizontal: 4),
                          width: isActive ? 28 : 8,
                          height: 8,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(4),
                            color: isActive
                                ? _pages[_currentPage].color
                                : _pages[_currentPage].color.withOpacity(0.2),
                          ),
                        );
                      }),
                    ),
                    const SizedBox(height: 32),

                    // Action button
                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: ElevatedButton(
                        onPressed: isLastPage
                            ? _completeOnboarding
                            : () {
                                _pageController.nextPage(
                                  duration: const Duration(milliseconds: 400),
                                  curve: Curves.easeOutCubic,
                                );
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _pages[_currentPage].color,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                          shadowColor: _pages[_currentPage].color.withOpacity(0.3),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              isLastPage ? 'Mulai Sekarang' : 'Lanjut',
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.2,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Icon(
                              isLastPage
                                  ? Icons.rocket_launch_rounded
                                  : Icons.arrow_forward_rounded,
                              size: 20,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Onboarding Page Widget ──
class _OnboardingPage extends StatelessWidget {
  final _OnboardingData data;
  final Animation<double> iconBounce;
  final Size screenSize;

  const _OnboardingPage({
    required this.data,
    required this.iconBounce,
    required this.screenSize,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Spacer(flex: 1),

          // Illustration area
          ScaleTransition(
            scale: iconBounce,
            child: Container(
              width: screenSize.width * 0.55,
              height: screenSize.width * 0.55,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: data.gradientColors,
                ),
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: data.color.withOpacity(0.12),
                    blurRadius: 40,
                    spreadRadius: 10,
                  ),
                ],
              ),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  // Background pattern circles
                  Positioned(
                    top: 20,
                    right: 30,
                    child: Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: data.color.withOpacity(0.08),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: 30,
                    left: 25,
                    child: Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: data.color.withOpacity(0.1),
                      ),
                    ),
                  ),
                  // Main icon
                  Icon(
                    data.icon,
                    size: 72,
                    color: data.color,
                  ),
                  // Secondary icon badge
                  Positioned(
                    bottom: screenSize.width * 0.1,
                    right: screenSize.width * 0.08,
                    child: Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: data.color.withOpacity(0.15),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Icon(
                        data.secondaryIcon,
                        size: 24,
                        color: data.color,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const Spacer(flex: 1),

          // Title
          Text(
            data.title,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w900,
              color: AppTheme.lightTextPrimary,
              height: 1.2,
              letterSpacing: -0.5,
            ),
          ),
          const SizedBox(height: 16),

          // Subtitle
          Text(
            data.subtitle,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 15,
              color: AppTheme.lightTextSecondary,
              height: 1.6,
              letterSpacing: 0.1,
            ),
          ),

          const Spacer(flex: 2),
        ],
      ),
    );
  }
}

// ── Data model ──
class _OnboardingData {
  final IconData icon;
  final IconData secondaryIcon;
  final String title;
  final String subtitle;
  final Color color;
  final List<Color> gradientColors;

  const _OnboardingData({
    required this.icon,
    required this.secondaryIcon,
    required this.title,
    required this.subtitle,
    required this.color,
    required this.gradientColors,
  });
}
