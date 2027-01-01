const sections = ['Practice Sheet', 'Concept PDF', 'Digital Notes', 'Century PDF', 'Lecture Tests'];

class Question {
  Question(this.text, this.options, this.answer, this.why);
  final String text, why;
  final List<String> options;
  final int answer;
  Map<String, dynamic> toJson() => {'t': text, 'o': options, 'a': answer, 'w': why};
  factory Question.fromJson(Map j) =>
      Question(j['t'], List<String>.from(j['o']), j['a'], j['w']);
}

class Resource {
  Resource({required this.title, required this.added, this.path, this.bytes = 0,
      this.pages = 0, this.done = false, List<Question>? questions, List<String>? history})
      : questions = questions ?? [], history = history ?? [];
  String title;
  String added;
  String? path;
  int bytes, pages;
  bool done;
  List<Question> questions;
  List<String> history;
  Map<String, dynamic> toJson() => {
        'title': title, 'added': added, 'path': path, 'bytes': bytes, 'pages': pages,
        'done': done, 'q': [for (final q in questions) q.toJson()], 'h': history,
      };
  factory Resource.fromJson(Map j) => Resource(
      title: j['title'], added: j['added'], path: j['path'], bytes: j['bytes'],
      pages: j['pages'], done: j['done'],
      questions: [for (final q in j['q']) Question.fromJson(q)],
      history: List<String>.from(j['h']));
}

class Topic {
  Topic(this.name, [List<List<Resource>>? items])
      : items = items ?? List.generate(sections.length, (_) => <Resource>[]);
  final String name;
  final List<List<Resource>> items;
  Map<String, dynamic> toJson() => {
        'name': name,
        'items': [for (final s in items) [for (final r in s) r.toJson()]],
      };
  factory Topic.fromJson(Map j) => Topic(j['name'], [
        for (final s in j['items']) [for (final r in s) Resource.fromJson(r)]
      ]);
}
