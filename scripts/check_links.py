"""Check local HTML/CSS/ES module URLs and manifest paths without fetching externals."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('href', 'src') and value:
                self.urls.append(value)


def check():
    checked, errors = 0, []
    paths = list(ROOT.glob('*.html')) + list((ROOT / 'pages').glob('*.html'))
    paths += list((ROOT / 'assets').rglob('*.js')) + list((ROOT / 'assets').rglob('*.css'))
    for path in paths:
        source = path.read_text(encoding='utf-8')
        if path.suffix == '.html':
            parser = Links()
            parser.feed(source)
            urls = parser.urls
        elif path.suffix == '.js':
            urls = re.findall(r'(?:from\s*|import\s*\()\s*[\'\"]([^\'\"]+)', source)
        else:
            urls = re.findall(r'url\([\'\"]?([^\)\'\"]+)', source)
        for url in urls:
            parsed = urlsplit(url)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            checked += 1
            if parsed.path.startswith('/'):
                errors.append(f'{path.name}: root-absolute URL {url}')
            elif not (path.parent / unquote(parsed.path)).exists():
                errors.append(f'{path.relative_to(ROOT)}: missing {url}')
    manifest = json.loads((ROOT / 'data/manifest.json').read_text(encoding='utf-8'))
    for entry in manifest['datasets']:
        checked += 1
        if not (ROOT / entry['path']).is_file():
            errors.append(f"Missing dataset: {entry['path']}")
    for error in errors:
        print('FAIL', error)
    print(f'{"PASS" if not errors else "FAIL"} link check: {checked} local references, {len(errors)} errors')
    return bool(errors)


if __name__ == '__main__':
    sys.exit(check())
