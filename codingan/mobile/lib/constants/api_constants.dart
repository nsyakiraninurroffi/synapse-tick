/// Candidate API Base URLs to auto-detect working connection
final List<String> candidateBaseUrls = [
  'http://127.0.0.1:3001/api',     // ADB reverse (USB & Wireless ADB - rock solid)
  'http://192.168.0.139:3001/api', // Current Wi-Fi IP of Laptop
  'http://localhost:3001/api',     // Localhost
  'http://10.0.2.2:3001/api',      // Android Emulator fallback
];

String activeBaseUrl = candidateBaseUrls.first;

class ApiEndpoints {
  static String get login => '$activeBaseUrl/auth/login';
  static String get register => '$activeBaseUrl/auth/register';
  static String get socialLogin => '$activeBaseUrl/auth/social-login';
  static String get me => '$activeBaseUrl/auth/me';
  static String get gateVerify => '$activeBaseUrl/gate/verify';
  static String get gateSync => '$activeBaseUrl/gate/sync';
  static String get gateDownload => '$activeBaseUrl/gate/download';
  static String get vendorPay => '$activeBaseUrl/vendors/pay';
  static String get vendorTransactions => '$activeBaseUrl/vendors/transactions';
  static String get walletBalance => '$activeBaseUrl/wallet/balance';
}
