"""Validate schemas, references, coverage and cross-file consistency (not semantics)."""
import json
import sys
from pathlib import Path
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]


def validate(root=ROOT):
    def read(path):
        return json.loads((root / path).read_text(encoding='utf-8'))
    manifest = read('data/manifest.json')
    schemas = {kind: read(f'schemas/{kind}.schema.json') for kind in
               ('manifest', 'kana', 'vocabulary', 'grammar', 'conversation')}
    for schema in schemas.values():
        Draft202012Validator.check_schema(schema)
    Draft202012Validator(schemas['manifest']).validate(manifest)
    item_ids, question_ids, dataset_ids, paths = set(), set(), set(), set()
    loaded = {kind: [] for kind in ('kana', 'vocabulary', 'grammar', 'conversation')}
    words = set()
    for entry in manifest['datasets']:
        assert entry['id'] not in dataset_ids, f"Duplicate dataset ID: {entry['id']}"
        dataset_ids.add(entry['id'])
        path = entry['path']
        assert path not in paths, f'Duplicate dataset path: {path}'
        paths.add(path)
        resolved = (root / path).resolve()
        assert resolved.is_relative_to((root / 'data' / entry['type']).resolve()), path
        dataset = read(path)
        Draft202012Validator(schemas[entry['type']]).validate(dataset)
        assert dataset['id'] == entry['id'] and dataset['title'] == entry['title'], path
        for item in dataset['items']:
            assert item['id'] not in item_ids, f"Duplicate item ID: {item['id']}"
            item_ids.add(item['id'])
            assert item['level'] == entry['level'] and item['category'] == entry['category'], item['id']
            if entry['type'] == 'vocabulary':
                assert item['word'] not in words, f"Duplicate word: {item['word']}"
                words.add(item['word'])
            if entry['type'] == 'conversation':
                roles = {role['id'] for role in item['roles']}
                assert len(roles) == len(item['roles']), item['id']
                assert all(line['speaker'] in roles for line in item['lines']), item['id']
            for question in item.get('questions', []):
                assert question['id'] not in question_ids, question['id']
                question_ids.add(question['id'])
                assert question['answer'] in question['options'], question['id']
            loaded[entry['type']].append(item)
    actual_paths = {path.relative_to(root).as_posix() for path in (root / 'data').glob('*/*.json')}
    assert paths == actual_paths, f'Orphaned/missing data: {paths ^ actual_paths}'
    vocabulary_ids = {item['id'] for item in loaded['vocabulary']}
    grammar_ids = {item['id'] for item in loaded['grammar']}
    for item in loaded['conversation']:
        assert set(item['vocabularyIds']) <= vocabulary_ids, item['id']
        assert set(item['grammarIds']) <= grammar_ids, item['id']
    for script in ('hiragana', 'katakana'):
        basic = [i for i in loaded['kana'] if i['script'] == script and i['group'] == 'basic']
        assert len(basic) == 46 and len({i['symbol'] for i in basic}) == 46, script
        coordinates = [(i['row'], i['column']) for i in basic]
        assert len(coordinates) == len(set(coordinates)), f'Duplicate coordinate: {script}'
    assert len(loaded['vocabulary']) >= 150
    assert len(loaded['grammar']) >= 20
    assert len(loaded['conversation']) >= 6
    # Templates are complete datasets, validated against the same production schemas.
    for kind in ('vocabulary', 'grammar', 'conversation'):
        Draft202012Validator(schemas[kind]).validate(read(f'templates/{kind}.template.json'))
    return {kind: len(items) for kind, items in loaded.items()} | {'datasets': len(paths), 'questions': len(question_ids)}


if __name__ == '__main__':
    try:
        print('PASS content validation:', json.dumps(validate(), ensure_ascii=False))
    except Exception as error:
        print(f'FAIL content validation: {error}', file=sys.stderr)
        sys.exit(1)
