"""Inspect real SQLite schema, constraints, indexes, rows and required reference coverage."""
import argparse
import json
from pathlib import Path
import sqlite3
from contextlib import closing

def inspect(path):
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)) as db:
        objects = []
        for name,kind,sql in db.execute("SELECT name,type,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name"):
            row=dict(name=name,type=kind,sql=sql)
            if kind in ('table','view'):
                row.update(count=db.execute('SELECT count(*) FROM "'+name+'"').fetchone()[0],
                           fields=db.execute('PRAGMA table_info("'+name+'")').fetchall(),
                           fk=db.execute('PRAGMA foreign_key_list("'+name+'")').fetchall(),
                           indexes=db.execute('PRAGMA index_list("'+name+'")').fetchall())
            objects.append(row)
        return {'name':path.name,'integrity':db.execute('PRAGMA integrity_check').fetchall(),
                'foreign_key_errors': db.execute('PRAGMA foreign_key_check').fetchall(),
                'user_version': db.execute('PRAGMA user_version').fetchone()[0],
                'objects':objects}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('databases',type=Path,nargs='+');args=p.parse_args()
    reports=[inspect(path) for path in args.databases]
    args.output.write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    for report in reports:
        print(report['name'],report['integrity'],len(report['foreign_key_errors']),len(report['objects']))
    raise SystemExit(any(r['integrity']!= [('ok',)] or r['foreign_key_errors'] for r in reports))
