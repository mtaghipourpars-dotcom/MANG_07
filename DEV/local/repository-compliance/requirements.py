"""Active requirement-led compliance register; source index separately preserves historical clauses."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).parent

# Each entry ties active acceptance to a repository clause, code and a reproducible check.
rows = [
('Other','must','Preserve reference main page and baseline interaction','START-HERE-MANG-07.md:7','demo/index.html; demo/main.png','visual-smoke.spec.js, page-audit.mjs','partial','Visual reference comparison required'),
('UI','must','All 11 primary destinations and 49 related views render','demo/app-engine.js:9','demo/app-engine.js:1014','page-audit.mjs','partial','Existing primary test omits issues and solutions and does not visit every subview'),
('UI','must','Six canonical product families, searchable catalogue','AGENTS.md:15','demo/app-engine.js:356','tests/product-project-model.spec.js; tests/demo-smoke.spec.js','implemented',''),
('UI','must','Truth indicators on project and finance data','AGENTS.md:16','demo/app-engine.js:430','tests/demo-smoke.spec.js','implemented',''),
('UI','must','Related page footer correctly describes persistence','docs/06_AI_STUDIO/APP_ARCHITECTURE_AND_DATA.md:14','demo/app-engine.js:181','page-audit.mjs','different','Footer claims browser-only storage but API uses SQLite'),
('UI','must','RTL/LTR and light/dark for total demo','DEV/technical-spec.json:19','demo/total-system/app.js','tests/total-system.spec.js','implemented',''),
('UI','must','Four shared role workspaces at three organizational levels','docs/09_TOTAL_DEMO/README.md:21','demo/total-system/app.js','tests/total-demo-workspaces.spec.js','implemented',''),
('UI','must','Scenario listing, filters and paging','DEV/api-contract.json:10','demo/total-system/app.js; server/total-demo.js:135','tests/total-system.spec.js','implemented',''),
('UI','must','Loading, empty and error states with no invented fallback','docs/06_AI_STUDIO/ACCEPTANCE_GATES.md:9','demo/total-system/app.js:140','tests/total-system.spec.js; page-audit.mjs','partial','All related legacy state combinations need verification'),
('UI','must','Keyboard navigation, focus, labels and contrast','docs/06_AI_STUDIO/ACCEPTANCE_GATES.md:11','demo/index.html; demo/total-system/index.html','tests/demo-regression.spec.js; page-audit.mjs','partial','Full keyboard/contrast audit not evidenced'),
('UI','must','Responsive reference matrix 1536x1024, 1280x800, 1024x768, 768x1024, 390x844','docs/06_AI_STUDIO/SCREEN_REFERENCE_CONTRACT.md:25','demo/app-engine.css; demo/total-system/style.css','page-audit.mjs','partial','Five sizes need fresh measurement'),
('Logic','must','Challenge entry and multiple order impacts with unknown values','docs/07_MANG_07/IMPLEMENTATION.md:19','demo/app-engine.js:1295','tests/mang07-case.spec.js','implemented',''),
('Logic','must','Assess hard constraints before approval, freeze forecast','docs/07_MANG_07/IMPLEMENTATION.md:26','demo/app-engine.js; server/total-demo.js','tests/mang07-case.spec.js; tests/total-system.spec.js','implemented',''),
('Logic','must','Separate approval, reservation, execution and observation','docs/09_TOTAL_DEMO/README.md:12','server/total-demo.js; server/workspace-db.js','tests/total-system.spec.js','implemented',''),
('Logic','must','Relationships navigable between challenge, commitment, option and donor','docs/09_TOTAL_DEMO/README.md:9','server/total-demo.js:159','tests/total-system.spec.js; tests/total-demo-workspaces.spec.js','partial','Operational many-to-many identifiers unavailable; derived educational projection exists'),
('Logic','must','Reservation overlap/adjacency/expiry in portfolio','docs/09_TOTAL_DEMO/README.md:13','server/workspace-db.js; scenario-lab/reservation.py','tests/total-system.spec.js; scenario-lab/test_reservation.py','partial','Live resource scope is per workspace; operational organization-wide scope unconfirmed'),
('Logic','must','Residual risk unknown until evidence, immutable observation/snapshot','docs/09_TOTAL_DEMO/README.md:14','server/residual-risk.js; server/workspace-db.js','unit/residual-risk.test.mjs; tests/total-system.spec.js','implemented',''),
('Logic','must','Cost/EV/CPI traced to approved internal evidence','docs/09_TOTAL_DEMO/README.md:15','scenario-lab/finance.py','tests/total-system.spec.js','partial','Educational model only; authentic source absent'),
('Logic','must','Collection DAG deduplicates shared financial event','docs/09_TOTAL_DEMO/README.md:16','scenario-lab/finance.py','tests/total-system.spec.js','implemented',''),
('Logic','must','Four economic measures distinguished','docs/09_TOTAL_DEMO/README.md:17','scenario-lab/finance.py','tests/total-system.spec.js','implemented',''),
('Security','must','Identity, authority, scope, expiry, independent verification','docs/09_TOTAL_DEMO/README.md:10','server.js; server/total-demo.js','tests/total-system.spec.js; tests/total-demo-lessons.spec.js','partial','Simulated roles; no approved individual identity/authority'),
('Logic','must','Assignment/deputy/deadline and escalation','docs/09_TOTAL_DEMO/README.md:28','scenario-lab/governance.py','tests/total-system.spec.js','partial','Reviewed precomputed scenarios, not operational routing'),
('Database','must','SQLite migrations from empty, persistence and revision conflicts','DEV/technical-spec.json:8','server/workspace-db.js; scripts/localhost.mjs','tests/mang07-database.spec.js; DEV/local/qa/verify.py','implemented',''),
('Database','must','Scenario data from approved versioned source, 43,200 scenarios','docs/09_TOTAL_DEMO/README.md:39','scenario-lab/build_bank.py; scenario-lab/audit_oracle.py','scenario-lab/test_build_bank.py; page-audit.mjs','implemented',''),
('Database','must','Persist actual audit result, rationale, lesson and event per scenario','DEV/local/audit/README.md:30','scenario-lab/reexecute.py; scenario-lab/audit_store.py','DEV/local/qa/check_reexecution.py','partial','Fresh default bank lacks audit evidence until explicit reexecution or package'),
('Database','must','No fabricated operational records; null is unknown','AGENTS.md:17','data/; scenario-lab/build_bank.py','tests/product-project-model.spec.js','implemented',''),
('Backend','must','Nine API routes, stable response contract, validation/error status','DEV/api-contract.json:9','server/total-demo.js','tests/total-system.spec.js','implemented',''),
('Security','must','Same-origin workspace mutation, stale write denial, isolation','DEV/api-contract.json:7','server.js; server/workspace-db.js','tests/mang07-database.spec.js; tests/total-system.spec.js','implemented',''),
('Security','must','Production backup, monitoring, authorization and recovery','docs/06_AI_STUDIO/ACCEPTANCE_GATES.md:42','docs/06_AI_STUDIO/SECURITY_AND_DEPLOYMENT.md','DEV/local/compliance.md','partial','Production identity and backup restoration not validated'),
('Other','must','Observed human UAT','DEV/technical-spec.json:39','DEV/local/qa/verify.py','DEV/local/qa/results.json','missing','Human approval unavailable'),
('Other','must','Single-command local launch with sample env','DEV/README.md:6','scripts/localhost.mjs; .env.example','DEV/local/qa/verify.py','implemented',''),
('Other','must','Commit-bound evidence and final regression','DEV/technical-spec.json:40','DEV/local/qa/verify.py','DEV/local/qa/verify.py','partial','Need fresh run for selected source'),
('Database','must','Actual approved SAP/WBS/finance data with provenance','DEV/README.md:17','scenario-lab/finance.py','DEV/local/compliance.md','missing','No approved SAP extract or operational mappings'),
('UI','must','Independent SAP commitments demonstrator four workspaces','docs/08_SAP_COMMITMENTS/06_ROLE_UI_FA.md:7','demo/sap-commitments/view.js','page-audit.mjs','partial','Separate route is illustrative and in-memory as specified')
]
result=[]
for i,(cat,priority,desc,source,code,test,status,gap) in enumerate(rows,1):
    path, number=source.rsplit(':',1)
    lines=(ROOT/path).read_text(encoding='utf-8').splitlines()
    result.append(dict(id=f'R{i:02}',category=cat,priority=priority,description=desc,source=source,source_excerpt=lines[int(number)-1] if int(number)<=len(lines) else '',code=code,test=test,baseline=status,gap=gap))
(OUT/'requirements.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(len(result),sum(x['baseline']=='implemented' for x in result))
