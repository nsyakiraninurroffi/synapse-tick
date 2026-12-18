import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'api.dart';
import 'key_value_store.dart';

class User {
  const User({required this.id, required this.name, required this.role});

  factory User.fromJson(Map<String, dynamic> json) =>
      User(id: json['id'] as String, name: json['name'] as String, role: json['role'] as String);

  final String id;
  final String name;
  final String role;

  Map<String, String> toJson() => {'id': id, 'name': name, 'role': role};

  bool get canScan => role == 'staff' || role == 'organizer';
  bool get canSell => role == 'vendor';
}

/// Sesi login. Tersimpan di perangkat agar gerbang tetap bisa dibuka tanpa internet.
class Session extends ChangeNotifier {
  Session(this.api, this.store) {
    api.onUnauthorized = signOut;
  }

  final Api api;
  final KeyValueStore store;
  User? user;
  bool ready = false;

  Future<void> restore() async {
    try {
      api.baseUrl = await store.read('api_url') ?? api.baseUrl;
      api.token = await store.read('token');
      final cached = await store.read('user');
      if (api.token != null && cached != null) {
        user = User.fromJson(jsonDecode(cached) as Map<String, dynamic>);
      }
    } finally {
      ready = true;
      notifyListeners();
    }
  }

  Future<void> signIn(String serverUrl, String email, String password) async {
    api.baseUrl = serverUrl.trim().replaceAll(RegExp(r'/+$'), '');
    api.token = null;
    final data = await api.post('/auth/login', {'email': email.trim(), 'password': password}) as Map<String, dynamic>;
    final next = User.fromJson(data['user'] as Map<String, dynamic>);
    if (!next.canScan && !next.canSell) {
      throw const ApiException('Aplikasi ini khusus petugas gerbang, organizer, dan vendor.', 403);
    }
    api.token = data['token'] as String;
    user = next;
    await store.write('api_url', api.baseUrl);
    await store.write('token', api.token!);
    await store.write('user', jsonEncode(next.toJson()));
    notifyListeners();
  }

  Future<void> signOut() async {
    api.token = null;
    user = null;
    await store.delete('token');
    await store.delete('user');
    notifyListeners();
  }
}
