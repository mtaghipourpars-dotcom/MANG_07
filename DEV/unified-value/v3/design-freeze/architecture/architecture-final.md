# PVPT V3 architecture freeze — design contract only
Baseline cdd010889caa075d3d673146241de6b9c20b4824. منابع: START-HERE-MANG-07.md، DEV/unified-value/rescope/DEMO-CHARTER.md، task-board.json، v3/three-cycles/ARCHITECTURE.md، server/uvm-v3/*.mjs. مسیر جدید مستقل فقط دمو. طرح مرجع Main و 48 فایل تاریخی محافظت شده هیچ تغییری ندارند. اجرای واقعی و پذیرش D4 همچنان NOT_RUN/BLOCKED؛ این سند مجوز توسعه نیست.
## Architecture and responsibilities
- یک پردازه Node >=22.13 با SQLite داخلی، schema marker PVPT_UVM_V3_DEMO؛ فایل پیش‌فرض .pvpt/uvm-v3.sqlite خارج از fixture و legacy. HTTP فقط 127.0.0.1:4398 پیش‌فرض، UI مستقل demo/uvm-v3/index.html. PostgreSQL، اتصال واقعی SAP و SSO/PKI deferred.
- HTTP adapter ثبت session آموزشی و mask؛ service مالک orchestration واحد؛ engines pure؛ store مالک transaction/revision/lineage. هیچ UI موتور اقتصادی جدا یا نوشتن مستقیم بانک ندارد.
- actor فقط از session، نقش چهارگانه و scope سرور؛ grant دعوت بدون افشای case، ACK دسترسی محدود، انقضا/لغو دسترسی را قطع می‌کند. سه سطح تصمیم L1/L2/L3 مستقل از ISS و سه کارتابل expert/manager/ceo با چهار workspace Expert/Owner/Assessor/Executive.
- خط مبنا و دو نمای عملکرد از projectId/as-of/revision واحد؛ پیشرفت فیزیکی ≠ EV/BAC ≠ AC/BAC؛ outcome و forecast قابل تفکیک، منافع پیش‌بینی‌شده ≠ منفعت تحقق‌یافته؛ actual فقط از posting/confirmation دارای شاهد مستقل.
- یک case برای هر علت فعال تاییدشده؛ چند علت مستقل می‌توانند یک تعهد را تهدید کنند؛ انتخاب cause هنگام ambiguity لازم. top-down بدون علت واقعی، پرونده provisional با null resource/delay؛ confirm همان caseId و downstream DAG؛ گزینه قبل علت تاییدشده ممنوع.
## Module map
| module | input → output | owner |
|---|---|---|
| contract, seed, portfolio | fixture version and provenance → reference snapshot | A2 |
| store | validate all IDs, ownership, FK, scope-independent constraints, append-only history → revision | A2 |
| economics | WBS leaf budget, operation confirmation + posting → PP, PV, EV, AC, ratios | A3 |
| resources, forecast, forecast-version | operation dependency graph, resource, issue group, approved/verified outcome → forecast and immutable version | A3 |
| portfolio-optimizer | bounded cases and funding, hard constraints → feasible combinations and no-action | A3 |
| workflow, governance, topdown | scoped command and reviewed evidence → state, assignment, revision, case | A4 |
| knowledge | verified archived/live lesson → scoped candidate and review frozen in approval | A4 |
| access, http, service | session and request → projected authenticated read or transaction result | A1 |
| demo/uvm-v3/index.html | API responses → role-specific interactive views | A5 |
## ERD
```mermaid
erDiagram
 PRODUCT ||--o{ PROJECT : classifies
 PROJECT ||--o{ WBS : owns
 WBS ||--o{ WBS : contains
 WBS ||--o{ ORDER : contains
 ORDER ||--o{ OPERATION : executes
 OPERATION ||--o{ CONFIRMATION : evidence
 ORDER ||--o{ POSTING : costs
 OPERATION }o--o{ RESOURCE : uses
 OPERATION }o--o{ OPERATION : precedes
 OPERATION ||--o{ COMMITMENT : determines
 PROJECT ||--o{ ISSUE : detects
 RESOURCE |o--o{ ISSUE : affects
 ISSUE ||--o{ SOLUTION : offers
 ISSUE ||--o{ CASE : traces
 CASE }o--o{ COMMITMENT : affects
 CASE }o--o{ SOLUTION : compares
 CASE ||--o{ EVENT : audits
 CASE ||--o{ RESERVATION : holds
 CASE ||--o{ LESSON : learns
 LESSON }o--o{ COMMITMENT : concerns
 LESSON }o--o{ CASE : reviewed_in
```
Physical storage current 16 entity tables with payload JSON plus FK columns; 5 join tables (operation_resources, case_commitments, case_solutions, lesson_commitments, case_lessons). historical_lessons and reset_lessons independent immutable archive; uvm_history immutable snapshots; no fabricated identity linkage for historical lesson. Decisions/observations, assignments and reviews currently versioned nested case data, not independent SQL tables. Evidence: store.mjs:11-40,62-120,145-175,193-241; workflow.mjs:158-317. Target retain compatible payload shape; additive nested properties and guards only when explicitly permitted by implementation allowlist. Do not implement schema redesign solely for normalization.
## Sequence: three cycles
```mermaid
sequenceDiagram
 participant U as Authorized workspace
 participant H as HTTP scope
 participant S as Service
 participant E as Pure engines
 participant D as SQLite
 U->>H: Read project or commitment
 H->>S: projectId + asOf
 S->>D: current immutable revision
 S->>E: PP/EV/AC + DAG
 E-->>U: shared period and risk
 U->>H: Issue or AT_RISK investigation
 H->>S: reason, witness, revision
 S->>D: same case ID / append event
 U->>H: compare + assess + review lesson
 S->>E: evaluate feasibility & incremental economic value
 E-->>U: options and independent no action
 U->>H: authorized approval then reserve then execute
 H->>D: transaction via service
 U->>H: observe, independent verify
 S->>D: valid evidence and immutable forecast
 U->>H: LEARN, review, close
 H->>D: lesson lineage
 U->>H: related lesson on later case
 H-->>U: source/applicability/result
```
## Contract freeze decisions
1. Existing API routes and payloads remain stable. Proposed alias /api/uvm/v1/* from registry follows original target governance document; one service and storage. Explicit version header, unknown route 404; no new business behavior in adapter. Alias and typed error shape are implementation tasks, not observed capabilities.
2. Case scope and global expectedRevision enforce optimistic transaction; invalid/stale command no write; HTTP status and error are stable; general idempotency semantics must not convert conflict to accepted. Replay exception explicit for topdown open.
3. Effect on common event: same verified event group max, independent sum, mixed/cross-operation unknown until calendar proof. Preserve old evidence; no fabricated event groups.
4. Partial, failed, cancelled, superseded are execution substates distinct from case status; retain decision, reserve release and evaluated forecast versions. See A4 final transition contract for exact guards. No new status enum by inference.
5. Knowledge review is evidence for decision, not decision itself; no causal savings or recurrence reduction without comparison cohort and independent outcome. Reset archives, not destroys knowledge.
6. No auto-approval; time-dependent commands server UTC with explicit demo simulation day kept separate; automatic scheduler is deferred.
7. Search bounded eight cases and declared combination cap; full enumeration claim only when not truncated. Feasible before rank; compare no action; reject shared whole-project ETC without separability.
8. Missing field is UNKNOWN, not zero. Comparison period/units/lineage required before aggregation. Source flags from fixture: only public catalog may be PUBLIC_VERIFIED, demo operations DEMO_SYNTHETIC, real internal records refused.
## Open boundaries
- Alias API, required expectedRevision, structured error codes and common read snapshot consistency are design targets; implementation and fresh browser verification remain future. API schema currently field-described rather than complete exhaustive JSON validation, therefore full machine contract readiness depends on A0/A4/A5 review and schema generation.
- Alerts rule version and generalized draft from all rule classes must be reviewed with A3 to avoid treating an economic alert as a proven physical cause.
- Exact typed command payloads in A4 transition contract and A5 screen contracts must match API registry. Any divergence is a blocked design gate, not discretionary implementation.
- Per-requirement AR rows are design oracle walkthroughs, not executed tests. Exact fixture variants and expected calculations need independent A2/A6 reconciliation; no PASS assigned here.
