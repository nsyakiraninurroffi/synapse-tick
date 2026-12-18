/// Penyimpanan kunci-nilai. Dipisah agar logika gerbang bisa diuji tanpa perangkat.
abstract class KeyValueStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}
