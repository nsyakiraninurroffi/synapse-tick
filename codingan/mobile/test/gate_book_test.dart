import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:synapsetick_staff/core/key_value_store.dart';
import 'package:synapsetick_staff/features/gate/gate_book.dart';

class MemoryStore implements KeyValueStore {
  final values = <String, String>{};

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async => values[key] = value;

  @override
  Future<void> delete(String key) async => values.remove(key);
}

String codeFor(String id, String secret, DateTime at) {
  final window = at.millisecondsSinceEpoch ~/ 30000;
  final signature = Hmac(sha256, utf8.encode(secret)).convert(utf8.encode('$id:$window')).toString().substring(0, 24);
  return 'ST1.$id.$window.$signature';
}

void main() {
  final now = DateTime.utc(2026, 12, 18, 12);
  final manifest = {
    'downloadedAt': now.toIso8601String(),
    'tickets': [
      {'id': 't1', 'secret': 'rahasia', 'holderName': 'Rani', 'type': 'VIP', 'status': 'active'},
    ],
  };

  Future<GateBook> openBook(MemoryStore store) async {
    final book = GateBook('e1', store);
    await book.load();
    return book;
  }

  test('tiket masuk sekali saja, juga setelah aplikasi dibuka ulang', () async {
    final store = MemoryStore();
    final book = await openBook(store);
    await book.saveManifest(manifest);
    final code = codeFor('t1', 'rahasia', now);

    expect((await book.check(code, at: now)).result, 'granted');
    expect((await book.check(code, at: now)).result, 'already_used');

    final reopened = await openBook(store);
    expect((await reopened.check(code, at: now)).result, 'already_used');
    expect(reopened.pending, hasLength(1));

    await reopened.markSynced(1);
    expect((await openBook(store)).pending, isEmpty);
  });

  test('menolak screenshot lama dan kode palsu', () async {
    final book = await openBook(MemoryStore());
    await book.saveManifest(manifest);

    final old = codeFor('t1', 'rahasia', now.subtract(const Duration(minutes: 5)));
    expect((await book.check(old, at: now)).result, 'expired_code');
    expect((await book.check(codeFor('t1', 'salah', now), at: now)).result, 'invalid');
    expect((await book.check('bukan-kode', at: now)).result, 'invalid');
    expect(book.pending, isEmpty);
  });
}
