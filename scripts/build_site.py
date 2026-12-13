"""Build in an isolated directory; never copy generated files over repository sources."""
import argparse
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--hugo', default='hugo')
parser.add_argument('--base-url')
args = parser.parse_args()
subprocess.run(['python3', str(ROOT / 'scripts/build_catalog.py')], check=True, cwd=ROOT)
work = ROOT / '.build'
if work.exists():
    shutil.rmtree(work)
work.mkdir()
for name in ['layouts', 'static']:
    shutil.copytree(ROOT / name, work / name)
for name in ['content', 'data']:
    shutil.copytree(ROOT / 'exampleSite' / name, work / name)
# Retire the old JSON-with-YAML-extension catalog to avoid Hugo data-key collisions.
(work / 'data/webstack.yml').unlink(missing_ok=True)
shutil.copy2(ROOT / 'exampleSite/config.toml', work / 'hugo.toml')
command = [args.hugo, '--source', str(work), '--destination', str(ROOT / 'public'), '--cleanDestinationDir']
if args.base_url:
    command.extend(['--baseURL', args.base_url])
subprocess.run(command, check=True, cwd=ROOT)
