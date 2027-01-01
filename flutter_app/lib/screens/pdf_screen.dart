import 'dart:io';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:syncfusion_flutter_pdfviewer/pdfviewer.dart';
import '../models/models.dart';
import '../providers/store.dart';

class PdfScreen extends StatefulWidget {
  const PdfScreen(this.resource, {super.key});
  final Resource resource;
  @override
  State<PdfScreen> createState() => _PdfScreenState();
}

class _PdfScreenState extends State<PdfScreen> {
  final controller = PdfViewerController();
  var page = 1;

  void zoom(double step) =>
      controller.zoomLevel = (controller.zoomLevel + step).clamp(1.0, 3.0);

  @override
  Widget build(BuildContext context) {
    final r = widget.resource;
    final store = context.watch<Store>();
    return Scaffold(
      appBar: AppBar(title: Text(r.title), actions: [
        IconButton(onPressed: () => zoom(-0.25), icon: const Icon(Icons.zoom_out)),
        IconButton(onPressed: () => zoom(0.25), icon: const Icon(Icons.zoom_in)),
      ]),
      body: SfPdfViewer.file(
        File(r.path!),
        controller: controller,
        onPageChanged: (d) => setState(() => page = d.newPageNumber),
        onDocumentLoaded: (d) {
          r.pages = d.document.pages.count;
          store.save();
        },
      ),
      bottomNavigationBar: SafeArea(
        child: SwitchListTile(
          title: const Text('Mark as Completed'),
          subtitle: Text('Page $page of ${r.pages}'),
          value: r.done,
          onChanged: (v) { r.done = v; store.save(); },
        ),
      ),
    );
  }
}
