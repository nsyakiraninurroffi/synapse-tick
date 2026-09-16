import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';

class AuthProvider extends ChangeNotifier {
  final _storage = const FlutterSecureStorage();
  
  Map<String, dynamic>? _user;
  String? _token;
  bool _isLoading = true;

  Map<String, dynamic>? get user => _user;
  String? get token => _token;
  bool get isAuthenticated => _token != null && _user != null;
  bool get isLoading => _isLoading;
  String? get role => _user?['role'] as String?;
  String? get nama => _user?['nama'] as String?;

  AuthProvider() {
    _loadFromStorage();
  }

  Future<void> _loadFromStorage() async {
    try {
      final token = await _storage.read(key: 'token');
      final userStr = await _storage.read(key: 'user');
      if (token != null && userStr != null) {
        _token = token;
        _user = json.decode(userStr) as Map<String, dynamic>;
      }
    } catch (_) {
      await _storage.deleteAll();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Tries candidate Base URLs until a backend connection responds
  Future<http.Response> _postWithFallback(String path, Map<String, dynamic> body) async {
    final List<String> urlsToTry = [
      activeBaseUrl,
      ...candidateBaseUrls.where((u) => u != activeBaseUrl),
    ];

    for (final base in urlsToTry) {
      try {
        final fullUrl = '$base$path';
        final response = await http.post(
          Uri.parse(fullUrl),
          headers: {'Content-Type': 'application/json'},
          body: json.encode(body),
        ).timeout(const Duration(seconds: 3));

        if (response.statusCode < 500) {
          // Connection succeeded! Cache activeBaseUrl for future requests
          activeBaseUrl = base;
          return response;
        }
      } catch (_) {
        // Try next candidate base URL
      }
    }
    throw Exception('No reachable backend server found.');
  }

  Future<String?> login(String email, String password) async {
    _isLoading = true;
    notifyListeners();
    try {
      final response = await _postWithFallback(
        '/auth/login',
        {'email': email, 'password': password},
      );

      final data = json.decode(response.body) as Map<String, dynamic>;

      if (response.statusCode == 200 && data['success'] == true) {
        final userData = data['data'] as Map<String, dynamic>;
        _token = userData['token'] as String;
        _user = userData['user'] as Map<String, dynamic>;

        await _storage.write(key: 'token', value: _token);
        await _storage.write(key: 'user', value: json.encode(_user));
        _isLoading = false;
        notifyListeners();
        return null; // null = success
      } else {
        _isLoading = false;
        notifyListeners();
        return data['message'] as String? ?? 'Login gagal. Periksa email dan password Anda.';
      }
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      return 'Tidak dapat terhubung ke server. Pastikan HP & PC terhubung di Wi-Fi yang sama atau kabel USB.';
    }
  }

  Future<String?> register(String nama, String email, String password) async {
    _isLoading = true;
    notifyListeners();
    try {
      final response = await _postWithFallback(
        '/auth/register',
        {
          'nama': nama,
          'email': email,
          'password': password,
          'role': 'pengunjung',
        },
      );

      final data = json.decode(response.body) as Map<String, dynamic>;

      if ((response.statusCode == 200 || response.statusCode == 201) && data['success'] == true) {
        // Auto-login after register
        final userData = data['data'] as Map<String, dynamic>;
        _token = userData['token'] as String;
        _user = userData['user'] as Map<String, dynamic>;

        await _storage.write(key: 'token', value: _token);
        await _storage.write(key: 'user', value: json.encode(_user));
        _isLoading = false;
        notifyListeners();
        return null; // null = success
      } else {
        _isLoading = false;
        notifyListeners();
        return data['message'] as String? ?? 'Registrasi gagal.';
      }
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet/Wi-Fi.';
    }
  }

  Future<String?> socialLogin({
    required String provider,
    required String email,
    required String nama,
  }) async {
    _isLoading = true;
    notifyListeners();
    try {
      final response = await _postWithFallback(
        '/auth/social-login',
        {
          'provider': provider,
          'email': email,
          'nama': nama,
        },
      );

      final data = json.decode(response.body) as Map<String, dynamic>;

      if (response.statusCode == 200 && data['success'] == true) {
        final userData = data['data'] as Map<String, dynamic>;
        _token = userData['token'] as String;
        _user = userData['user'] as Map<String, dynamic>;

        await _storage.write(key: 'token', value: _token);
        await _storage.write(key: 'user', value: json.encode(_user));
        _isLoading = false;
        notifyListeners();
        return null; // null = success
      } else {
        _isLoading = false;
        notifyListeners();
        return data['message'] as String? ?? 'Google Sign-In gagal.';
      }
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      return 'Tidak dapat terhubung ke server untuk Google Login.';
    }
  }

  Future<void> logout() async {
    await _storage.deleteAll();
    _token = null;
    _user = null;
    notifyListeners();
  }

  Map<String, String> get authHeaders => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $_token',
  };
}
