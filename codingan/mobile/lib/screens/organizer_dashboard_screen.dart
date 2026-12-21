import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class OrganizerDashboardScreen extends StatefulWidget {
  const OrganizerDashboardScreen({super.key});

  @override
  State<OrganizerDashboardScreen> createState() => _OrganizerDashboardScreenState();
}

class _OrganizerDashboardScreenState extends State<OrganizerDashboardScreen> {
  final fmt = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

  // Data asli dari backend (sama dengan Dashboard Organizer di web)
  List<Map<String, dynamic>> _myEvents = [];
  double _summaryRevenue = 0;
  int _summarySold = 0;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = ApiClient(context.read<AuthProvider>().token);
      final results = await Future.wait([
        api.get('/analytics/dashboard'),
        api.get('/events/my'),
      ]);
      final data = (results[0]['data'] as Map?) ?? const {};
      final summary = (data['summary'] as Map?) ?? const {};

      final locations = <String, String>{};
      for (final raw in (results[1]['data'] as List? ?? const [])) {
        final e = raw as Map<String, dynamic>;
        locations['${e['id']}'] = '${e['lokasi'] ?? '-'}';
      }

      final events = <Map<String, dynamic>>[];
      for (final raw in (data['eventAnalytics'] as List? ?? const [])) {
        final e = raw as Map<String, dynamic>;
        events.add({
          'id': '${e['id']}',
          'title': '${e['namaEvent']}',
          'date': formatTanggalWib(e['tanggal']),
          'location': locations['${e['id']}'] ?? '-',
          'sold': toInt(e['soldTickets']),
          'quota': toInt(e['totalCapacity']),
          'occupancy': '${e['occupancyRate']}',
          'status': e['isPublished'] == true ? 'PUBLISHED' : 'DRAFT',
        });
      }

      if (!mounted) return;
      setState(() {
        _myEvents = events;
        _summaryRevenue = (num.tryParse('${summary['totalRevenue'] ?? 0}') ?? 0).toDouble();
        _summarySold = toInt(summary['totalTicketsSold']);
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
        _error = 'Gagal memuat data dashboard.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final double totalRevenue = _summaryRevenue;
    final int totalSold = _summarySold;

    return Scaffold(
      backgroundColor: isDark ? AppTheme.bgPrimary : AppTheme.lightBg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header Card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: AppTheme.primaryGradient,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: AppTheme.glowShadow,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.2),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.business_center_rounded, color: AppTheme.onPrimary, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                auth.nama ?? 'Java Festival Production',
                                style: const TextStyle(
                                  color: AppTheme.onPrimary,
                                  fontSize: 18,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              const SizedBox(height: 2),
                              const Text(
                                'EVENT ORGANIZER DASHBOARD',
                                style: TextStyle(
                                  color: AppTheme.onPrimaryMuted,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.25),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Text(
                            'PRO ORGANIZER',
                            style: TextStyle(color: AppTheme.onPrimary, fontSize: 10, fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'TOTAL OMSET PENJUALAN TIKET',
                      style: TextStyle(color: AppTheme.onPrimaryMuted, fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.5),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      fmt.format(totalRevenue),
                      style: const TextStyle(
                        color: AppTheme.onPrimary,
                        fontSize: 28,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Overview Metric Grid
              Row(
                children: [
                  Expanded(
                    child: _MetricCard(
                      label: 'Tiket Terjual',
                      value: '$totalSold Tiket',
                      subtext: 'Dari total 1.200 kuota',
                      icon: Icons.confirmation_number_rounded,
                      color: AppTheme.primary,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _MetricCard(
                      label: 'Kehadiran Gate',
                      value: '88.4 %',
                      subtext: '398 Check-in di pintu',
                      icon: Icons.qr_code_scanner_rounded,
                      color: AppTheme.success,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),

              // Section Title
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'PORTFOLIO EVENT SAYA',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: isDark ? AppTheme.textMuted : AppTheme.lightTextMuted,
                      letterSpacing: 0.8,
                    ),
                  ),
                  TextButton.icon(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Untuk membuat event baru, gunakan Dashboard Web di Laptop/PC.'),
                          backgroundColor: AppTheme.primary,
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                    icon: const Icon(Icons.add_rounded, size: 16),
                    label: const Text('Buat Event'),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Keadaan memuat, galat, dan kosong
              if (_loading) const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: CircularProgressIndicator()),
              ),
              if (!_loading && _error != null) Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: AppTheme.surface,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppTheme.borderColor),
                ),
                child: Column(
                  children: [
                    Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                    const SizedBox(height: 12),
                    ElevatedButton(onPressed: _load, child: const Text('Coba lagi')),
                  ],
                ),
              ),
              if (!_loading && _error == null && _myEvents.isEmpty) const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(
                  child: Text('Belum ada event. Buat event lewat Dashboard Web.', style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                ),
              ),

              // Events List
              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _myEvents.length,
                itemBuilder: (ctx, i) {
                  final ev = _myEvents[i];
                  final double quotaValue = ((ev['quota'] as num?)?.toDouble() ?? 0);
                  final double progress = quotaValue > 0 ? (((ev['sold'] as num?)?.toDouble() ?? 0) / quotaValue).clamp(0.0, 1.0).toDouble() : 0.0;
                  return Container(
                    margin: const EdgeInsets.only(bottom: 14),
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
                                  const SizedBox(height: 4),
                                  Text(
                                    '${ev['date']} • ${ev['location']}',
                                    style: const TextStyle(fontSize: 12, color: AppTheme.lightTextMuted),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: (ev['status'] == 'PUBLISHED' ? AppTheme.success : AppTheme.warning).withOpacity(0.12),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                ev['status'] as String,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  color: ev['status'] == 'PUBLISHED' ? AppTheme.success : AppTheme.warning,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Penjualan: ${ev['sold']} / ${ev['quota']} Tiket',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppTheme.primary),
                            ),
                            Text(
                              '${ev['occupancy']}% terjual',
                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: LinearProgressIndicator(
                            value: progress,
                            minHeight: 6,
                            backgroundColor: Colors.grey.shade200,
                            valueColor: const AlwaysStoppedAnimation(AppTheme.primary),
                          ),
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

class _MetricCard extends StatelessWidget {
  final String label;
  final String value;
  final String subtext;
  final IconData icon;
  final Color color;

  const _MetricCard({
    required this.label,
    required this.value,
    required this.subtext,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppTheme.surface : Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: isDark ? AppTheme.cardShadow : AppTheme.lightCardShadowList,
        border: Border.all(color: isDark ? AppTheme.borderColor : AppTheme.lightBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(height: 12),
          Text(
            label,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.lightTextMuted),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: isDark ? AppTheme.textPrimary : AppTheme.lightTextPrimary,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtext,
            style: const TextStyle(fontSize: 10, color: AppTheme.lightTextMuted),
          ),
        ],
      ),
    );
  }
}
