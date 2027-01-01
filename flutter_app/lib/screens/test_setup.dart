import 'package:flutter/material.dart';
import '../models/models.dart';
import '../theme/theme.dart';
import 'test_screen.dart';

/// Mandatory timer setup shown before every test.
class TestSetup extends StatefulWidget {
  const TestSetup(this.test, {super.key});
  final Resource test;
  @override
  State<TestSetup> createState() => _TestSetupState();
}

class _TestSetupState extends State<TestSetup> {
  var minutes = 10, seconds = 0, untimed = false;

  Widget stepper(String label, int value, int max, ValueChanged<int> set) => Row(children: [
        Expanded(child: Text(label)),
        IconButton(onPressed: value > 0 ? () => setState(() => set(value - 1)) : null, icon: const Icon(Icons.remove)),
        Text('$value', style: tabular),
        IconButton(onPressed: value < max ? () => setState(() => set(value + 1)) : null, icon: const Icon(Icons.add)),
      ]);

  @override
  Widget build(BuildContext context) {
    final total = minutes * 60 + seconds;
    return Scaffold(
      appBar: AppBar(title: Text(widget.test.title)),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        Wrap(spacing: 8, children: [
          for (final m in [5, 10, 15, 30, 60])
            ChoiceChip(
              label: Text('$m min'),
              selected: !untimed && minutes == m && seconds == 0,
              onSelected: (_) => setState(() { minutes = m; seconds = 0; untimed = false; }),
            ),
        ]),
        if (!untimed) ...[
          stepper('Minutes', minutes, 180, (v) => minutes = v),
          stepper('Seconds', seconds, 59, (v) => seconds = v),
        ],
        SwitchListTile(
          title: const Text('Untimed Practice Mode'),
          value: untimed,
          onChanged: (v) => setState(() => untimed = v),
        ),
        for (final h in widget.test.history.reversed.take(5)) Text(h, style: tabular),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: untimed || total > 0
              ? () => Navigator.pushReplacement(context, MaterialPageRoute(
                  builder: (_) => TestScreen(widget.test, untimed ? 0 : total)))
              : null,
          child: const Text('Start test'),
        ),
      ]),
    );
  }
}
