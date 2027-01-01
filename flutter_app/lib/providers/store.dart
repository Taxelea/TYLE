import 'dart:convert';
import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';

String today() => DateTime.now().toIso8601String().substring(0, 10);

const chapters = [
  'Calculation Booster', 'Percentage', 'Ratio & Proportion', 'Partnership', 'Simple Interest',
  'Compound Interest', 'Installment', 'Profit & Loss', 'Discount', 'Number System', 'LCM & HCF',
  'Average', 'Weighted Average & Alligation', 'Time & Work', 'Time & Distance',
  'Data Interpretation', 'Algebra', 'Equations, Surds & Indices', 'Plane Geometry',
  'Mensuration 2D & 3D', 'Trigonometry', 'Coordinate, Stats & AP/GP/HP',
];

class Store extends ChangeNotifier {
  Store(this.prefs) {
    dark = prefs.getBool('dark') ?? true;
    final raw = prefs.getString('topics');
    topics = raw == null ? [] : [for (final t in jsonDecode(raw)) Topic.fromJson(t)];
    if (!(prefs.getBool('chaptersAdded') ?? false)) {
      // Chapters come first, in order. Existing containers and their files are kept.
      final old = [...topics];
      topics = [
        for (final name in chapters)
          old.firstWhere((t) => t.name == name, orElse: () => Topic(name)),
        ...old.where((t) => !chapters.contains(t.name)),
      ];
      save();
      prefs.setBool('chaptersAdded', true);
    }
  }
  final SharedPreferences prefs;
  late bool dark;
  late List<Topic> topics;

  void save() {
    prefs.setBool('dark', dark);
    prefs.setString('topics', jsonEncode([for (final t in topics) t.toJson()]));
    notifyListeners();
  }

  /// Copies the chosen PDF or HTML files into app storage so they survive restarts.
  Future<List<Resource>> attach() async {
    final picked = await FilePicker.platform.pickFiles(
        type: FileType.custom, allowedExtensions: ['pdf', 'html', 'htm'], allowMultiple: true);
    if (picked == null) return [];
    final dir = await getApplicationDocumentsDirectory();
    final added = <Resource>[];
    for (final file in picked.files) {
      if (file.path == null) continue;
      final ext = file.name.split('.').last.toLowerCase();
      final copy = await File(file.path!)
          .copy('${dir.path}/${DateTime.now().microsecondsSinceEpoch}.$ext');
      added.add(Resource(title: file.name, added: today(), path: copy.path, bytes: file.size));
    }
    return added;
  }
}
