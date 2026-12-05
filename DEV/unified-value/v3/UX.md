# PVPT V3 — UI and role cartables

Scope: independent demo/uvm-v3/index.html served at / by server/uvm-v3/http.mjs. Historical Main page untouched. All current values from the scoped API; no static financial metrics. Catalog provenance separated from training operations. One case ID in both entry points.

| Hash route | Workspace controls / outputs | API |
|---|---|---|
| #overview | #refresh, #project, conventional-view and economic-view, portfolio cards, intervention alerts | snapshot, graph, alerts, performance |
| #portfolio | Project drilldown, commitment trace, material/resource classification, WBS/order & posting source, product provenance | snapshot, graph, performance, trace-by |
| #workspace | #role, #caseSearch, #caseState, #inbox, #visibleCases, #issueForm (operation, linked resource, delay/evidence), persona label | session, snapshot, command REGISTER_ISSUE |
| #case | #issue/#commitment #byIssue/#byCommit, multiple-case selection, #case, phase chips, scenario option impact, #optionForm, #actionForm, audit trace, observation and verification indicators | trace-by, trace, options, command |
| #knowledge | #lessonSearch, lessons and event history; trace links | snapshot, trace |

Three cartables: expert, management (owner/assessor/finance), executive (executive/committee). Each persona has session-derived role and scope, action form conditionally constrained by stage and role; backend validates independently. The CEO action inbox prioritizes level 3 while all authorized cases remain visible. Role change takes user to workspace. Operator may register unknown delay; server derives affected commitments. Option estimate and quality/funding remain unknown unless provided. Approval requires decision reason; separate observation and verifier. Scope/revision conflict appears in status and requires refresh. Multiple related cases are presented as candidates instead of arbitrary first match. Empty, processing, error and successful submission states. Browser has no direct data mutation.

UI supports Persian/English UI labels and RTL/LTR and light/dark themes, responsive 320px+, keyboard focus, input labeling and live status. Domain text received from training data remains in source language. No external assets, no external logo, no remote network dependency. Theme and language are per-session UI state (not persisted). All quantitative forecast/policy limitations remain as documented in engine contracts. Supplemental JSON is explicitly optional and not needed for common lifecycle.

## QA selectors
#role, #project, #case, #issue, #commitment; #byIssue, #byCommit; #action, #solution, #reason, #execute; #status, #theme, #language (data-testid=locale); #workspaceTitle (data-testid=workspace-label); [data-testid=conventional-view] / [data-testid=economic-view] display containers. #issueForm, #optionForm, #actionForm. Assessment #score-completion, #score-delivery, #score-receipt, #score-urgency, #score-scope. Review #accepted, #evidence, #reviewText; approval #scoreException; observation #remaining; lesson #lessonTitle/#lessonText/#lessonId; escalation #level/#due; vote #vote. Route via hash; role switch defaults to #workspace. Browser smoke and D4 independently recorded by QA agent, not claimed by this implementation document.

## Limitations
No production identity/SSO, no live accounting data or external SAP. No full auto-assignment SLA, absence handling or production policy data. Client role selection is educational. UI wording is bilingual; server-provided domain text and gate codes are intentionally shown as source evidence rather than translated. No historical dashboard modifications. All advanced requests not supported by current engine remain out of UI scope.
