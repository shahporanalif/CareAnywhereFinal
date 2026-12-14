"""Stage only the four reviewed browser files. Never update trust pins automatically."""
from pathlib import Path
import hashlib
import json
import shutil

here = Path(__file__).resolve().parent
frontend = here.parents[1] / 'frontEnd/react'
files = json.loads((frontend / 'src/utils/ai/triManifest.json').read_text())
source = here / 'work/rag/tri'
target = frontend / 'public/aiModels/tribne'
for spec in files:
    path = source / spec['path']
    with path.open('rb') as data:
        digest = hashlib.file_digest(data, 'sha256').hexdigest()
    if path.stat().st_size != spec['bytes'] or digest != spec['hash']:
        raise ValueError(f'Unverified artifact {path}. Review exporter versions and rerun evaluation.')
for spec in files:
    dst = target / spec['path']
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source / spec['path'], dst)
print('Verified', len(files), 'files in', target)
