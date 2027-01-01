import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/store.dart';
import '../theme/theme.dart';
import '../widgets/dialogs.dart';
import 'html_screen.dart';
import 'pdf_screen.dart';
import 'test_setup.dart';

class Home extends StatelessWidget {
  const Home({super.key});

  Future<void> addTopic(BuildContext context) async {
    final store = context.read<Store>();
    final name = await askText(context, 'New topic container', hint: 'Chapter name');
    if (name == null || name.isEmpty) return;
    store.topics.add(Topic(name));
    store.save();
  }

  Future<void> addResource(BuildContext context, Topic t, int s) async {
    final store = context.read<Store>();
    var typed = false;
    if (s == 4) {
      final choice = await showDialog<bool>(
        context: context,
        builder: (c) => SimpleDialog(title: const Text('Add a test'), children: [
          SimpleDialogOption(onPressed: () => Navigator.pop(c, false), child: const Text('Upload PDF or HTML')),
          SimpleDialogOption(onPressed: () => Navigator.pop(c, true), child: const Text('Type questions')),
        ]),
      );
      if (choice == null || !context.mounted) return;
      typed = choice;
    }
    if (typed) {
      final r = Resource(title: '', added: today());
      final title = await askText(context, 'Test name');
      if (title == null || title.isEmpty || !context.mounted) return;
      final raw = await askText(context, 'Questions, one per line',
          hint: 'Question | A | B | C | D | correct (1-4) | explanation', lines: 5);
      if (raw == null) return;
      for (final line in raw.split('\n')) {
        final p = line.split('|').map((e) => e.trim()).toList();
        final a = p.length == 7 ? int.tryParse(p[5]) : null;
        if (a != null && a >= 1 && a <= 4) {
          r.questions.add(Question(p[0], p.sublist(1, 5), a - 1, p[6]));
        } else if (line.trim().isNotEmpty) {
          if (context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Test not saved. Check this line: $line')));
          }
          return;
        }
      }
      if (r.questions.isEmpty) return;
      r.title = title;
      t.items[s].add(r);
    } else {
      t.items[s].addAll(await store.attach());
    }
    store.save();
  }

  static bool isHtml(Resource r) =>
      r.path != null && (r.path!.endsWith('.html') || r.path!.endsWith('.htm'));

  Future<void> remove(BuildContext context, Topic t, int s, Resource r) async {
    final store = context.read<Store>();
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(title: Text('Remove ${r.title}?'), actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')),
        FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Remove')),
      ]),
    );
    if (ok != true) return;
    t.items[s].remove(r);
    store.save();
  }

  String meta(Resource r, int s) {
    if (r.path == null) return '${r.questions.length} questions, added ${r.added}';
    if (isHtml(r)) return 'HTML, ${(r.bytes / 1048576).toStringAsFixed(1)} MB, added ${r.added}';
    final pages = r.pages == 0 ? 'open to count pages' : '${r.pages} pages';
    return '$pages, ${(r.bytes / 1048576).toStringAsFixed(1)} MB, added ${r.added}';
  }

  @override
  Widget build(BuildContext context) {
    final store = context.watch<Store>();
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Row(children: [
          Image.asset('assets/taxelea_icon.png', width: 32),
          const SizedBox(width: 10),
          const Text('Taxelea'),
        ]),
        actions: [
          IconButton(
            tooltip: 'Switch theme',
            icon: Icon(store.dark ? Icons.light_mode : Icons.dark_mode),
            onPressed: () { store.dark = !store.dark; store.save(); },
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => addTopic(context),
        label: const Text('New Topic Container'),
        icon: const Icon(Icons.add),
      ),
      body: ListView(padding: const EdgeInsets.fromLTRB(12, 12, 12, 96), children: [
        for (final t in store.topics)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            decoration: BoxDecoration(border: Border.all(color: scheme.outlineVariant), borderRadius: BorderRadius.circular(14)),
            child: Material(
              color: scheme.surface,
              borderRadius: BorderRadius.circular(14),
              clipBehavior: Clip.antiAlias,
              child: ExpansionTile(
                key: PageStorageKey(t),
                shape: const Border(),
                title: Text(t.name),
                children: [
                  Container(
                    margin: const EdgeInsets.only(left: 20),
                    decoration: BoxDecoration(border: Border(left: BorderSide(color: gold(context)))),
                    child: Column(children: [
                      for (var s = 0; s < sections.length; s++)
                        ExpansionTile(
                          shape: const Border(),
                          title: Text(sections[s]),
                          trailing: Text('${t.items[s].length}', style: tabular.copyWith(color: gold(context))),
                          children: [
                            for (final r in t.items[s])
                              ListTile(
                                title: Text(r.title),
                                subtitle: Text(meta(r, s), style: tabular),
                                trailing: r.done ? Icon(Icons.verified, color: gold(context)) : null,
                                onTap: () => Navigator.push(context, MaterialPageRoute(
                                    builder: (_) => r.path == null ? TestSetup(r) : isHtml(r) ? HtmlScreen(r) : PdfScreen(r))),
                                onLongPress: () => remove(context, t, s, r),
                              ),
                            TextButton.icon(
                              onPressed: () => addResource(context, t, s),
                              icon: const Icon(Icons.add),
                              label: const Text('Add Resource'),
                            ),
                          ],
                        ),
                    ]),
                  ),
                ],
              ),
            ),
          ),
      ]),
    );
  }
}
