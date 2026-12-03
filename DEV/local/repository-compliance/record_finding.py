"""Persist the observed related-page defect and its regression proof in the new audit bank."""
import argparse
import json
import sqlite3
from pathlib import Path
from contextlib import closing

p=argparse.ArgumentParser()
p.add_argument('bank',type=Path)
p.add_argument('run_report',type=Path)
p.add_argument('acceptance',type=Path)
args=p.parse_args()
report=json.loads(args.run_report.read_text(encoding='utf-8'))
checks=json.loads(args.acceptance.read_text(encoding='utf-8'))['checks']
assert len(checks)==7 and all(r['exitCode']==0 for r in checks)
with closing(sqlite3.connect(args.bank)) as db, db:
    db.execute('PRAGMA foreign_keys=ON')
    assert db.execute('SELECT expected_count FROM educational_audit_run WHERE run_id=?',(report['run_id'],)).fetchone()==(43200,)
    db.execute("""CREATE TABLE IF NOT EXISTS educational_audit_defect (
        run_id TEXT NOT NULL REFERENCES educational_audit_run(run_id), defect_id TEXT NOT NULL,
        state TEXT NOT NULL, observation TEXT NOT NULL, decision TEXT NOT NULL, lesson TEXT NOT NULL,
        evidence TEXT NOT NULL, PRIMARY KEY(run_id,defect_id)) WITHOUT ROWID""")
    db.execute("""CREATE VIEW IF NOT EXISTS educational_audit_coverage AS
        SELECT t.run_id,s.stage,s.gate,s.decision,s.execution,s.outcome,t.outcome AS test_outcome,count(*) AS cases
        FROM educational_audit_test t JOIN scenario s ON s.id=t.scenario_id
        GROUP BY t.run_id,s.stage,s.gate,s.decision,s.execution,s.outcome,t.outcome""")
    row=(report['run_id'],'AUD-UI-01','REMEDIATED','Related screen footer incorrectly said records persisted only in the browser.',
         'Correct copy to identify server-local SQLite; assert on all ten related primary routes.',
         'Treat storage and source boundary copy as a testable user-facing contract.',
         'final-acceptance.json; tests/demo-smoke.spec.js; visual-comparison.json')
    db.execute('INSERT INTO educational_audit_defect VALUES (?,?,?,?,?,?,?) ON CONFLICT(run_id,defect_id) DO NOTHING',row)
    assert db.execute('SELECT * FROM educational_audit_defect WHERE run_id=? AND defect_id=?',row[:2]).fetchone()==row
    assert db.execute('PRAGMA integrity_check').fetchone()==('ok',)
    assert not db.execute('PRAGMA foreign_key_check').fetchall()
print('AUD-UI-01 persisted')
