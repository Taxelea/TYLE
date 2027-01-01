import 'package:flutter/material.dart';

Future<String?> askText(BuildContext context, String title, {String hint = '', int lines = 1}) {
  var value = '';
  return showDialog<String>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(title),
      content: TextField(
        autofocus: true, minLines: lines, maxLines: lines == 1 ? 1 : 10,
        decoration: InputDecoration(hintText: hint, hintMaxLines: 4),
        onChanged: (v) => value = v,
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancel')),
        FilledButton(onPressed: () => Navigator.pop(c, value.trim()), child: const Text('Save')),
      ],
    ),
  );
}
