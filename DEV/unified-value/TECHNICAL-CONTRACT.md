# قرارداد پیشنهادی هسته واحد (UVM-01 — review required)

## ERD منطقی و قواعد هویت
```mermaid
erDiagram
 PRODUCT ||--o{ PROJECT_PRODUCT : maps
 PROJECT ||--o{ PROJECT_PRODUCT : maps
 PROJECT ||--o{ WBS : contains
 WBS ||--o{ WBS : parents
 WBS ||--o{ PRODUCTION_ORDER : contains
 PRODUCTION_ORDER ||--o{ OPERATION : contains
 OPERATION ||--o{ CONFIRMATION : evidence
 OPERATION ||--o{ RESOURCE_DEPENDENCY : requires
 RESOURCE ||--o{ RESOURCE_DEPENDENCY : supplies
 PROJECT ||--o{ COMMITMENT : promises
 COMMITMENT ||--o{ COMMITMENT_DEPENDENCY : requires
 RESOURCE ||--o{ COMMITMENT_DEPENDENCY : supports
 ISSUE ||--o{ CASE_ISSUE : relates
 INTERVENTION_CASE ||--o{ CASE_ISSUE : contains
 COMMITMENT ||--o{ CASE_COMMITMENT : affected
 INTERVENTION_CASE ||--o{ CASE_COMMITMENT : traces
 ISSUE ||--o{ ISSUE_IMPACT : causes
 SOLUTION ||--o{ SOLUTION_IMPACT : changes
 INTERVENTION_CASE ||--o{ CASE_SOLUTION : alternatives
 SOLUTION ||--o{ CASE_SOLUTION : candidate
 INTERVENTION_CASE ||--o{ DECISION : versions
 DECISION ||--o{ RESERVATION : authorizes
 DECISION ||--o{ OBSERVATION : compared
 OBSERVATION ||--o{ LESSON : learns
 WBS ||--o{ COST_POSTING : attributed
 WBS ||--o{ PROGRESS_SNAPSHOT : measures
 PROJECT ||--o{ PERFORMANCE_SNAPSHOT : measures
 PROJECT ||--o{ COST_FORECAST : forecasts
 INTERVENTION_CASE ||--o{ COST_FORECAST : influences
```
همه شناسه‌ها immutable، FK، scope/data_class/source_ref/as_of/owner/quality. ارزش‌های پولی با decimal یا integer در واحد پایه و ارز مشخص، تاریخ ISO و زمان UTC؛ نمایش محلی جدا. هر اثر دارای target WBS/commitment/financial_event، واحد، baselineVersion، فرض/منبع، assessmentRevision؛ چند منبع یا چند تعهد با link مستقل. جدول forecast append-only با parent version، scenario/method، as_of، basis snapshot، case/decision revision و وضعیت. سند هزینه واقعی جدا از estimate/encumbrance، source document identity و reversal reference. Lesson link به case/commitment/resource؛ audit برای هر تغییر دامنه با actor/role/at/reason/before/after/correlation، immutable در سطح API و permissions. بانک تاریخی read-only.

## قرارداد موتور
- PP = 100 * sum(q_confirmed_i * weight_i)/sum(q_planned_i * weight_i) با وزن دارای واحد سازگار، تعریف دامنه و rule برگشت/تأیید؛ مخرج صفر یا شاهد ناقص نامعلوم. جمع فقط leaf operation؛ از دوباره‌شماری والد/فرزند جلوگیری.
- EV = sum(BAC_i * earned_fraction_i)، PV = sum(BAC_i * planned_fraction_i) در یک as-of و baseline مصوب، earned rule نسخه‌دار 0/100،50/50 یا درصد تأییدشده. PP و EV مستقل. EVP=EV/BAC*100؛ CP=AC/BAC*100؛ CPI=EV/AC؛ SPI=EV/PV؛ CV=EV-AC؛ SV=EV-PV؛ هر مخرج صفر null.
- AC=sum(posting signed amount in common currency and period through as-of) پس از تطبیق و حذف گردش داخلی مستند؛ اختلاف ارز/دوره بدون سند تبدیل معتبر exclude + reason، نه صفر؛ scope و completeness صریح.
- EAC=AC+ETC یا AC+(BAC-EV)/CPI در صورت معتبر بودن فرض، ETC>=0؛ VAC=BAC-EAC؛ TCPI=(BAC-EV)/(BAC-AC) یا هدف EAC مصوب، مخرج نامعتبر null. هر EAC دارای method و assumption.
- هنگام تصویب: EAC_without=AC+ETC_without؛ EAC_with=AC+ETC_with+incremental_cost در صورت عدم شمول هزینه راهکار در ETC. ΔEAC=EAC_without-EAC_with. پیش‌بینی با basis یکسان؛ actual CPI بدون تغییر. هنگام اجرا expense commitment جدا؛ CostPosting فقط از شاهد تأییدشده؛ هنگام observation، مقایسه forecast/actual هم‌مبنا و بازبینی AC/EV با رخداد معتبر. نسبت اثربخشی observed benefit/approved benefit فقط در مقادیر هم‌مبنا و مخرج مثبت؛ مقدار منفی/صفر جدا.
- DAG: finish(node)=duration+max(finish(predecessors)); cycle رد؛ missing propagates. cash_timing=principal*annual_rate*recovered_days/day_count در صورت witness و اصل مبلغ معتبر؛ مبلغ وصول‌شده و ظرفیت آزاد جدا؛ event id یکتا.

## قرارداد پیشنهادی API (فریز پس از review)
پیشوند /api/uvm/v1؛ تمام endpoints بر اساس هویت سمت سرور، access scope و class. خطا 400 ورودی، 401 احراز، 403 اختیار، 404 موجودیت، 409 revision/conflict، 422 قید یا داده ناقص، 503 وابستگی.
- GET /projects/:id/performance?asOf=&baselineId= → PP, EVP, CP, CPI, PV, EV, AC, BAC, SPI, CV, SV, EAC, ETC, VAC, TCPI, completeness, sourceRefs.
- GET /commitments/:id/cases و GET /issues/:id/cases → همان caseId؛ GET /cases/:id → state/revision/links/actions/options/effects/decision/observation/lesson/remainingRisk.
- POST /issues → manual/draft از رخداد شاهد؛ POST /cases → links و idempotency key؛ POST /cases/:id/impacts و /solutions → version+source؛ POST /cases/:id/actions → expectedRevision, action, reason, evidenceRefs؛ actor از token نه payload.
- POST /cases/:id/reservations → approvedDecisionVersion, resource, start/end, owner, expiry؛ قید سبد مشترک؛ atomic; reject با conflict ids.
- POST /import/confirmations و /import/cost-postings → داده مجاز با source identity/idempotency؛ read-only SAP connector؛ عدم posting.
- GET /projects/:id/forecasts و GET /commitments/:id/lessons → history نسخه‌دار؛ GET /portfolio/decisions → گزینه feasible و صف مدیر براساس authority.
- POST /portfolio/optimize → snapshot+objectivePolicy+constraints؛ recommendation only؛ عدم رزرو/تصویب خودکار.

## Sequence، ۶ trigger و state
```mermaid
sequenceDiagram
 participant SAP as منبع تاییدشده
 participant Core as Performance Core
 participant Case as Shared Case
 participant M as مدیر
 SAP->>Core: confirmation/cost evidence
 Core->>Case: CPI/CV breach: proposal only
 Case->>Case: link resource/commitment/WBS
 M->>Case: review, approve feasible option
 Case->>Core: approved forecast version
 M->>Case: reserve and execute
 SAP->>Core: verified actual posting / confirmation
 M->>Case: observe and verify
 Case->>Core: compare and recompute
 Case->>Case: close with linked lesson
```
T1 CPI breach، T2 CV breach، T3 commitment delay (forecast only، no baseline rewrite)، T4 approve → forecast، T5 execute → encumbrance/evidence request، T6 verified observation or posting → updated performance/forecast. یکتایی event key و transactional outbox، retry/replay idempotent، out-of-order reject/reconcile، approved forecast immutable.
DRAFT→REPORTED→SCOPED→ASSESSED→APPROVED→EXECUTED→OBSERVED→CLOSED؛ ASSESSED→DECLINED→CLOSED؛ reopen ایجاد revision با مجوز مستقل، تاریخچه قبلی immutable. تفکیک option candidate/approval/reservation/actual implementation؛ close بدون نتیجه فقط decline با دلیل، بدون lesson اثربخشی جعلی.

## Fixtures و آزمون پذیرش
فقط نمونه صریح کاربر P-1405 آموزشی با BAC=100، EV=80، AC=95؛ CPI=.842105؛ پس از تصویب هزینه برآوردی 2 و منفعت ناخالص 8، در صورت تعریف هم‌مبنا خالص 6 است. EAC جدید عددی نیست تا ETC بدون اقدام و تعریف شمول هزینه معلوم باشد. با سند واقعی آموزشی 2.5 و EV بدون تغییر، AC=97.5 و CPI=.8205128؛ صرفه‌جویی مشاهده‌شده 6 اگر ناخالص باشد، خالص 3.5 و نسبت به پیش‌بینی خالص 6 برابر .5833؛ اگر 6 خالص باشد نسبت 1، طبقه صریح لازم است. هیچ هزینه/EV جدید از صرف کلیک approve/execute ایجاد نمی‌شود.
حداقل پنج E2E: (1) مسیر cost deviation، (2) مسیر resource/issue، (3) commitment delayed، (4) گزینه غیرممکن به دلیل تعارض رزرو یا نقدینگی، (5) دو رخداد مشترک وصول/برگشت سند و داده ناقص. هر تست شامل expected و actual و history و reload/restart، actor، evidence و assert مستقل. تست browser در محیط دارای executable؛ گزارش قبلی ۲۲ blocked Chromium را قبولی حساب نکن.

## افزوده نسخه ۲ — حاکمیت و کارتابل
[GOVERNANCE-AND-CARTABLES.md](GOVERNANCE-AND-CARTABLES.md) قرارداد مکمل و حاکم برای معیار سطح/اختیار، ارجاع، scoring، مقایسه اقدام/عدم اقدام، scope و کمیته و ۱۰ گام است. سه route /expert، /manager (Owner و Assessor)، /ceo فقط هدف طراحی‌اند؛ API و جدول جدید هنوز پیاده نشده‌اند. پیگیری اقتصادی کلیه پروژه‌ها حتی بدون پرونده اجباری است. هیچ تصویب یا ثبت هزینه واقعی از scoring یا trigger صادر نمی‌شود.
