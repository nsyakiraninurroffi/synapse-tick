import 'dart:convert';
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';

/// Kesalahan API dengan pesan yang bisa langsung ditampilkan ke pengguna.
class ApiException implements Exception {
  final String message;
  final int? statusCode;
  const ApiException(this.message, [this.statusCode]);

  @override
  String toString() => message;
}

/// Klien HTTP ringan untuk backend SynapseTick (data sama dengan versi web).
/// Mencoba alamat server yang tersedia (USB/ADB, Wi-Fi, emulator) sampai ada yang menjawab.
class ApiClient {
  final String? token;
  const ApiClient(this.token);

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<Map<String, dynamic>> get(String path) => _send('GET', path);

  Future<Map<String, dynamic>> post(String path, [Map<String, dynamic>? body]) =>
      _send('POST', path, body: body ?? const {});

  Future<Map<String, dynamic>> _send(String method, String path, {Map<String, dynamic>? body}) async {
    final bases = [
      activeBaseUrl,
      ...candidateBaseUrls.where((u) => u != activeBaseUrl),
    ];

    for (final base in bases) {
      http.Response res;
      try {
        final uri = Uri.parse('$base$path');
        final request = method == 'GET'
            ? http.get(uri, headers: _headers)
            : http.post(uri, headers: _headers, body: json.encode(body ?? const {}));
        res = await request.timeout(const Duration(seconds: 8));
      } catch (_) {
        continue; // alamat ini tidak terjangkau, coba berikutnya
      }

      activeBaseUrl = base;
      Map<String, dynamic> data;
      try {
        final decoded = json.decode(res.body);
        data = decoded is Map<String, dynamic> ? decoded : <String, dynamic>{'data': decoded};
      } catch (_) {
        throw ApiException('Respons server tidak dikenali.', res.statusCode);
      }

      if (res.statusCode >= 200 && res.statusCode < 300) return data;
      if (res.statusCode == 401) {
        throw const ApiException('Sesi berakhir. Silakan login ulang.', 401);
      }
      throw ApiException((data['message'] as String?) ?? 'Permintaan gagal (${res.statusCode}).', res.statusCode);
    }

    throw const ApiException(
      'Tidak dapat terhubung ke server. Pastikan backend menyala dan HP satu jaringan dengan PC.',
    );
  }
}

/// Pembantu konversi angka dari JSON (Prisma mengirim Decimal sebagai string).
int toInt(dynamic v) {
  if (v is num) return v.round();
  return (num.tryParse('${v ?? ''}') ?? 0).round();
}

const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/// Contoh: "Sabtu, 15 Agu 2026 • 19:00 WIB" (tanpa bergantung pada inisialisasi locale).
String formatTanggalWib(dynamic iso) {
  final parsed = DateTime.tryParse('${iso ?? ''}');
  if (parsed == null) return '-';
  final d = parsed.toUtc().add(const Duration(hours: 7));
  String two(int n) => n.toString().padLeft(2, '0');
  return '${_hari[d.weekday - 1]}, ${d.day} ${_bulan[d.month - 1]} ${d.year} • ${two(d.hour)}:${two(d.minute)} WIB';
}
