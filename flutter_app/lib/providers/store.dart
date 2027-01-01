import 'dart:convert';
import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';

String today() => DateTime.now().toIso8601String().substring(0, 10);

class Store extends ChangeNotifier {
  Store(this.prefs) {
    dark = prefs.getBool('dark') ?? true;
    final raw = prefs.getString('topics');
    topics = raw == null
        ? [_sample('Percentage', '25% of 240 is?', ['48', '60', '72', '96'], 1, '25% is one quarter: 240 / 4 = 60.'),
           _sample('Profit & Loss', 'Cost 200, sale 250. Profit percent?', ['20%', '25%', '30%', '50%'], 1, '50 / 200 = 25%.'),
           _sample('Ratio & Proportion', 'Split 100 in ratio 2:3. Smaller share?', ['20', '30', '40', '60'], 2, '2/5 of 100 = 40.')]
        : [for (final t in jsonDecode(raw)) Topic.fromJson(t)];
  }
  final SharedPreferences prefs;
  late bool dark;
  late List<Topic> topics;

  static Topic _sample(String name, String q, List<String> o, int a, String why) {
    final t = Topic(name);
    t.items[4].add(Resource(title: 'Warm-up test', added: today(), questions: [Question(q, o, a, why)]));
    return t;
  }

  void save() {
    prefs.setBool('dark', dark);
    prefs.setString('topics', jsonEncode([for (final t in topics) t.toJson()]));
    notifyListeners();
  }

  /// Copies the chosen PDF into app storage so it survives restarts.
  Future<bool> attach(Resource r) async {
    final picked = await FilePicker.platform
        .pickFiles(type: FileType.custom, allowedExtensions: ['pdf']);
    final file = picked?.files.single;
    if (file?.path == null) return false;
    final dir = await getApplicationDocumentsDirectory();
    final copy = await File(file!.path!)
        .copy('${dir.path}/${DateTime.now().microsecondsSinceEpoch}.pdf');
    r..path = copy.path..bytes = file.size..pages = 0;
    if (r.title.isEmpty) r.title = file.name;
    return true;
  }
}
