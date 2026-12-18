import 'package:flutter/material.dart';

import 'core/api.dart';
import 'core/session.dart';
import 'core/storage.dart';
import 'core/theme.dart';
import 'features/auth/login_screen.dart';
import 'features/booth/booth_screen.dart';
import 'features/gate/gate_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final session = Session(Api(), const SecureStore())..restore();
  runApp(StaffApp(session: session));
}

class StaffApp extends StatelessWidget {
  const StaffApp({super.key, required this.session});

  final Session session;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SynapseTick Staf',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: ListenableBuilder(
        listenable: session,
        builder: (context, _) {
          if (!session.ready) return const Scaffold(body: Center(child: CircularProgressIndicator()));
          final user = session.user;
          if (user == null) return LoginScreen(session: session);
          return Scaffold(
            appBar: AppBar(
              title: Text(user.canSell ? 'Kasir booth' : 'Gerbang'),
              actions: [IconButton(icon: const Icon(Icons.logout), tooltip: 'Keluar', onPressed: session.signOut)],
            ),
            body: user.canSell ? BoothScreen(key: ValueKey(user.id), session: session) : GateScreen(key: ValueKey(user.id), session: session),
          );
        },
      ),
    );
  }
}
