import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

/// Alamat bawaan. Ganti saat build dengan --dart-define=API_URL=..., atau dari layar masuk.
/// 10.0.2.2 adalah alamat laptop bila dilihat dari emulator Android.
const defaultApiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3001/api');

class ApiException implements Exception {
  const ApiException(this.message, this.status);

  final String message;

  /// 0 berarti server tidak terjangkau.
  final int status;

  bool get isOffline => status == 0;

  @override
  String toString() => message;
}

class Api {
  Api({this.baseUrl = defaultApiUrl, http.Client? client}) : _client = client ?? http.Client();

  String baseUrl;
  String? token;
  final http.Client _client;

  /// Dipanggil saat server menolak token yang tersimpan.
  void Function()? onUnauthorized;

  Future<dynamic> get(String path) => _send('GET', path);
  Future<dynamic> post(String path, Map<String, Object?> body) => _send('POST', path, body);
  Future<dynamic> patch(String path, Map<String, Object?> body) => _send('PATCH', path, body);

  Future<dynamic> _send(String method, String path, [Map<String, Object?>? body]) async {
    final request = http.Request(method, Uri.parse('$baseUrl$path'));
    request.headers['Content-Type'] = 'application/json';
    if (token != null) request.headers['Authorization'] = 'Bearer $token';
    if (body != null) request.body = jsonEncode(body);

    http.Response response;
    try {
      response = await http.Response.fromStream(await _client.send(request)).timeout(const Duration(seconds: 8));
    } catch (_) {
      throw const ApiException('Server tidak bisa dihubungi.', 0);
    }

    Map<String, dynamic> json;
    try {
      json = jsonDecode(response.body) as Map<String, dynamic>;
    } catch (_) {
      throw ApiException('Jawaban server tidak dikenali.', response.statusCode);
    }
    if (response.statusCode >= 400) {
      if (response.statusCode == 401 && token != null) onUnauthorized?.call();
      final error = json['error'] as Map<String, dynamic>?;
      throw ApiException(error?['message'] as String? ?? 'Permintaan gagal.', response.statusCode);
    }
    return json['data'];
  }
}
