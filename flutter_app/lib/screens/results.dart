import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/store.dart';
import '../theme/theme.dart';

class Results extends StatefulWidget {
  const Results(this.test, this.answers, this.taken, this.limit, {super.key});
  final Resource test;
  final Map<int, int> answers;
  final int taken, limit;
  @override
  State<Results> createState() => _ResultsState();
}

class _ResultsState extends State<Results> {
  late final int score = [
    for (var i = 0; i < widget.test.questions.length; i++)
      if (widget.answers[i] == widget.test.questions[i].answer) i
  ].length;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      widget.test
        ..done = true
        ..history.add('${today()}: $score/${widget.test.questions.length} in ${widget.taken}s');
      context.read<Store>().save();
    });
  }

  @override
  Widget build(BuildContext context) {
    final qs = widget.test.questions;
    final a = widget.answers;
    final accuracy = a.isEmpty ? 0.0 : score / a.length;
    return Scaffold(
      appBar: AppBar(title: const Text('Results')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Text('$score / ${qs.length}', style: tabular.copyWith(fontSize: 48, color: gold(context))),
        Text('Correct $score, wrong ${a.length - score}, skipped ${qs.length - a.length}'),
        Text('Time ${widget.taken}s${widget.limit == 0 ? ', untimed' : ' of ${widget.limit}s'}', style: tabular),
        const SizedBox(height: 12),
        Text('Accuracy ${(accuracy * 100).round()}%', style: tabular),
        LinearProgressIndicator(value: accuracy, minHeight: 8),
        for (var i = 0; i < qs.length; i++)
          ExpansionTile(
            leading: Icon(a[i] == qs[i].answer ? Icons.check_circle : Icons.cancel,
                color: a[i] == qs[i].answer ? Colors.green : red),
            title: Text(qs[i].text),
            childrenPadding: const EdgeInsets.all(16),
            children: [
              Text('Your answer: ${a[i] == null ? 'Skipped' : qs[i].options[a[i]!]}'),
              Text('Correct answer: ${qs[i].options[qs[i].answer]}'),
              Text(qs[i].why),
            ],
          ),
      ]),
    );
  }
}
