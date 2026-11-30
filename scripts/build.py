"""Package only public static assets. Never publish tests, tooling or user data."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
target = root / 'dist'
target.mkdir(exist_ok=True)
for name in ('index.html', '404.html', '.nojekyll', 'pages', 'assets', 'data'):
    source = root / name
    if source.is_dir():
        shutil.copytree(source, target / name, dirs_exist_ok=True)
    else:
        shutil.copy2(source, target / name)
print('Static build ready: dist/')
