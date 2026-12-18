import 'package:flutter/material.dart';

import '../../core/api.dart';
import '../../core/session.dart';
import '../../core/theme.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.session});

  final Session session;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  late final _server = TextEditingController(text: widget.session.api.baseUrl);
  final _email = TextEditingController();
  final _password = TextEditingController();
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    _server.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.session.signIn(_server.text, _email.text, _password.text);
    } on ApiException catch (e) {
      _error = e.message;
    }
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('SynapseTick', style: TextStyle(fontSize: 34, fontWeight: FontWeight.w800)),
                  const Text('Untuk petugas gerbang dan kasir booth', style: TextStyle(color: Palette.muted)),
                  const SizedBox(height: 24),
                  TextField(controller: _email, keyboardType: TextInputType.emailAddress, autocorrect: false, decoration: const InputDecoration(labelText: 'Email')),
                  const SizedBox(height: 12),
                  TextField(controller: _password, obscureText: true, onSubmitted: (_) => _submit(), decoration: const InputDecoration(labelText: 'Password')),
                  const SizedBox(height: 16),
                  if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(_error!, style: const TextStyle(color: Palette.brickText))),
                  FilledButton(onPressed: _busy ? null : _submit, child: Text(_busy ? 'Memeriksa' : 'Masuk')),
                  ExpansionTile(
                    tilePadding: EdgeInsets.zero,
                    title: const Text('Alamat server', style: TextStyle(fontSize: 14)),
                    children: [TextField(controller: _server, keyboardType: TextInputType.url, autocorrect: false, decoration: const InputDecoration(labelText: 'URL API'))],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
