"""Produce a source-indexed inventory of repository contracts and implementation elements."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[3]
paths = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
records = []
clauses = []
for name in sorted(filter(None, paths)):
    p = ROOT / name
    raw = p.read_bytes()
    records.append({'path': name, 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()})
    if p.suffix not in ('.md', '.json', '.js', '.mjs', '.py', '.html', '.yaml', '.yml'):
        continue
    for i, line in enumerate(raw.decode('utf-8', errors='replace').splitlines(), 1):
        stripped = line.strip()
        if p.suffix == '.md' and (re.match(r'^(?:[-*] |\d+\. |\|)', stripped) or re.search(r'\b(?:must|shall|never|required|TODO)\b|باید|ممنوع|الزام|ضروری', stripped, re.I)):
            clauses.append({'id': f'SRC{len(clauses)+1:05}', 'source': f'{name}:{i}', 'text': stripped,
                            'classification': 'source-clause; resolve against active contract and historical scope'})
        elif re.search(r'TODO|FIXME', stripped) and p.suffix in ('.js','.mjs','.py','.html'):
            clauses.append({'id': f'SRC{len(clauses)+1:05}', 'source': f'{name}:{i}', 'text': stripped, 'classification':'implementation-note'})
app = (ROOT/'demo/app-engine.js').read_text(encoding='utf-8')
start = app.index('const SUBS={')
end = app.index('\n};',start)
views = []
for m in re.finditer(r"^\s*(\w+):\[(.*)\],?$", app[start:end], re.M):
    for v, label in re.findall(r"\['([^']+)','([^']+)'\]", m[2]):
        views.append({'page': m[1], 'view':v, 'label':label, 'source':f'demo/app-engine.js:{app[:start+m.start()].count(chr(10))+1}'})
for name in ('demo/index.html','demo/sap-commitments/index.html','demo/total-system/index.html'):
    assert (ROOT/name).is_file()
api = json.loads((ROOT/'DEV/api-contract.json').read_text(encoding='utf-8'))
schema = []
for rec in records:
    name = rec['path']
    if not (name.startswith(('server/', 'scenario-lab/')) and name.endswith(('.js','.py'))):
        continue
    txt = (ROOT/name).read_text(encoding='utf-8')
    for m in re.finditer(r'CREATE\s+(TABLE|VIEW|INDEX)\s+(?:IF NOT EXISTS\s+)?(\w+)',txt,re.I):
        schema.append({'kind':m[1].upper(),'name':m[2],'source':f'{name}:{txt[:m.start()].count(chr(10))+1}'})
out = {'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
       'files':records,'source_clauses':clauses,'legacy_views':views,'api':api,'schema_objects':schema}
dest=Path(__file__).with_name('source-inventory.json')
dest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:len(v) for k,v in out.items() if isinstance(v,list)}))
