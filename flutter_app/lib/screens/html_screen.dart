import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../models/models.dart';
import '../providers/store.dart';

class HtmlScreen extends StatefulWidget {
  const HtmlScreen(this.resource, {super.key});
  final Resource resource;
  @override
  State<HtmlScreen> createState() => _HtmlScreenState();
}

class _HtmlScreenState extends State<HtmlScreen> {
  late final WebViewController controller;

  @override
  void initState() {
    super.initState();
    controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setOnJavaScriptAlertDialog((d) async {
        await ask(d.message, cancel: false);
      })
      ..setOnJavaScriptConfirmDialog((d) => ask(d.message))
      ..loadFile(widget.resource.path!);
  }

  Future<bool> ask(String message, {bool cancel = true}) async {
    if (!mounted) return false;
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(content: Text(message), actions: [
        if (cancel) TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')),
        FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('OK')),
      ]),
    );
    return ok ?? false;
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.resource;
    final store = context.watch<Store>();
    return Scaffold(
      appBar: AppBar(title: Text(r.title)),
      body: WebViewWidget(controller: controller),
      bottomNavigationBar: SafeArea(
        child: SwitchListTile(
          title: const Text('Mark as Completed'),
          value: r.done,
          onChanged: (v) { r.done = v; store.save(); },
        ),
      ),
    );
  }
}
