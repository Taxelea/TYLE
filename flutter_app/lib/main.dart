import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'providers/store.dart';
import 'screens/home.dart';
import 'theme/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = Store(await SharedPreferences.getInstance());
  runApp(ChangeNotifierProvider.value(value: store, child: const TaxeleaApp()));
}

class TaxeleaApp extends StatelessWidget {
  const TaxeleaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Taxelea',
        debugShowCheckedModeBanner: false,
        theme: appTheme(false),
        darkTheme: appTheme(true),
        themeMode: context.watch<Store>().dark ? ThemeMode.dark : ThemeMode.light,
        home: const Home(),
      );
}
