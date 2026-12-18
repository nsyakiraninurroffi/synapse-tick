import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

/// Kamera pemindai QR ditambah isian manual sebagai cadangan.
class CodeInput extends StatefulWidget {
  const CodeInput({super.key, required this.label, required this.onCode, this.enabled = true});

  final String label;
  final bool enabled;
  final ValueChanged<String> onCode;

  @override
  State<CodeInput> createState() => _CodeInputState();
}

class _CodeInputState extends State<CodeInput> {
  final _manual = TextEditingController();
  String _lastCode = '';
  DateTime _lastAt = DateTime(0);

  @override
  void dispose() {
    _manual.dispose();
    super.dispose();
  }

  void _detected(BarcodeCapture capture) {
    final code = capture.barcodes.isEmpty ? null : capture.barcodes.first.rawValue;
    if (code == null || !widget.enabled) return;
    // Kamera membaca QR yang sama berkali-kali; abaikan selama 4 detik.
    if (code == _lastCode && DateTime.now().difference(_lastAt) < const Duration(seconds: 4)) return;
    _lastCode = code;
    _lastAt = DateTime.now();
    widget.onCode(code);
  }

  void _submit() {
    final code = _manual.text.trim();
    if (code.isEmpty || !widget.enabled) return;
    _manual.clear();
    widget.onCode(code);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(14),
          child: SizedBox(
            height: 260,
            child: MobileScanner(
              onDetect: _detected,
              errorBuilder: (context, error, child) => const ColoredBox(
                color: Colors.black,
                child: Center(child: Text('Kamera tidak tersedia. Isi kode secara manual.', style: TextStyle(color: Colors.white))),
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _manual,
          onSubmitted: (_) => _submit(),
          decoration: InputDecoration(
            labelText: widget.label,
            suffixIcon: IconButton(icon: const Icon(Icons.check), tooltip: 'Periksa', onPressed: _submit),
          ),
        ),
      ],
    );
  }
}
