import 'dart:async';
import 'package:flutter/material.dart';
import '../models/models.dart';
import '../theme/theme.dart';
import 'results.dart';

class TestScreen extends StatefulWidget {
  const TestScreen(this.test, this.limit, {super.key});
  final Resource test;
  final int limit; // seconds, 0 = untimed
  @override
  State<TestScreen> createState() => _TestScreenState();
}

class _TestScreenState extends State<TestScreen> {
  // A stopwatch plus wall clock keeps time correct if the app is backgrounded.
  var banked = Duration.zero;
  DateTime? since = DateTime.now();
  late final Timer ticker;
  var index = 0, submitted = false;
  final answers = <int, int>{};
  final flags = <int>{};

  int get used => (banked + (since == null ? Duration.zero : DateTime.now().difference(since!))).inSeconds;
  int get left => widget.limit - used;

  @override
  void initState() {
    super.initState();
    ticker = Timer.periodic(const Duration(milliseconds: 500), (_) {
      if (widget.limit > 0 && left <= 0) {
        submit();
      } else {
        setState(() {});
      }
    });
  }

  @override
  void dispose() {
    ticker.cancel();
    super.dispose();
  }

  void togglePause() => setState(() {
        if (since == null) {
          since = DateTime.now();
        } else {
          banked += DateTime.now().difference(since!);
          since = null;
        }
      });

  void submit() {
    if (submitted) return;
    submitted = true;
    ticker.cancel();
    final route = ModalRoute.of(context)!;
    Navigator.popUntil(context, (r) => r == route); // close any open sheet or dialog
    final taken = widget.limit > 0 ? used.clamp(0, widget.limit) : used;
    Navigator.pushReplacement(context, MaterialPageRoute(
        builder: (_) => Results(widget.test, answers, taken, widget.limit)));
  }

  Future<void> confirm(String title, VoidCallback yes) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(title: Text(title), actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Keep going')),
        FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Yes')),
      ]),
    );
    if (ok == true && mounted && !submitted) yes();
  }

  void navigator() => showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        builder: (c) => SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(c).height * .7),
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Text('Red: answered. Gold: flagged. Plain: unanswered.'),
                const SizedBox(height: 12),
                Wrap(spacing: 8, children: [
                  for (var i = 0; i < widget.test.questions.length; i++)
                    ActionChip(
                      label: Text('${i + 1}', style: tabular),
                      backgroundColor: flags.contains(i) ? gold(c) : answers.containsKey(i) ? red : null,
                      onPressed: () { Navigator.pop(c); setState(() => index = i); },
                    ),
                ]),
              ]),
            ),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final q = widget.test.questions[index];
    final count = widget.test.questions.length;
    final shown = widget.limit == 0 ? used : left.clamp(0, widget.limit);
    final urgent = widget.limit > 0 && left < 60;
    final color = urgent
        ? red.withAlpha(DateTime.now().millisecond < 500 ? 255 : 120)
        : widget.limit > 0 && left <= widget.limit * .2 ? Colors.amber.shade700 : gold(context);
    final clock = '${(shown ~/ 60).toString().padLeft(2, '0')}:${(shown % 60).toString().padLeft(2, '0')}';
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) confirm('Leave without saving this attempt?', () => Navigator.pop(context));
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(clock, style: tabular.copyWith(color: color)),
          actions: [
            IconButton(onPressed: togglePause, icon: Icon(since == null ? Icons.play_arrow : Icons.pause)),
            IconButton(
              onPressed: () => setState(() => flags.contains(index) ? flags.remove(index) : flags.add(index)),
              icon: Icon(flags.contains(index) ? Icons.flag : Icons.outlined_flag, color: gold(context)),
            ),
            IconButton(onPressed: navigator, icon: const Icon(Icons.grid_view)),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(4),
            child: LinearProgressIndicator(value: answers.length / count),
          ),
        ),
        body: since == null
            ? const Center(child: Text('Paused'))
            : ListView(padding: const EdgeInsets.all(20), children: [
                Text('Question ${index + 1} of $count', style: tabular),
                const SizedBox(height: 12),
                Text(q.text, style: Theme.of(context).textTheme.titleLarge),
                for (var i = 0; i < q.options.length; i++)
                  ListTile(
                    leading: Icon(answers[index] == i ? Icons.radio_button_checked : Icons.radio_button_off),
                    title: Text(q.options[i]),
                    selected: answers[index] == i,
                    onTap: () => setState(() => answers[index] = i),
                  ),
              ]),
        bottomNavigationBar: SafeArea(
          child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            TextButton(onPressed: index > 0 ? () => setState(() => index--) : null, child: const Text('Previous')),
            FilledButton(onPressed: () => confirm('Submit the test?', submit), child: const Text('Submit test')),
            TextButton(onPressed: index < count - 1 ? () => setState(() => index++) : null, child: const Text('Next')),
          ]),
        ),
      ),
    );
  }
}
