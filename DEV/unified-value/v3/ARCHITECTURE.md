# PVPT V3 — معماری هسته دموی یکپارچه (طراحی و اجرای افزایشی)
مبنا fde20286f0bd1e26eaed6ad2e49b3323659a465f. محدوده این increment: فقط server/uvm-v3/*، unit/*v3*، DEV/unified-value/v3/*، demo/uvm-v3/* و دستور مستقل اجرا در README بسته. بدون تغییر legacy Main، source fixture، scenario bank، API یا وابستگی قبلی. این یک محیط مستقل آموزشی است، نه SAP یا Production.
## تیم و تحویل‌ها
|Agent|نقش|وظیفه|تحویل ملموس|
|---|---|---|---|
| A1 data | پایگاه داده و seed | روابط و قیود، provenance، migration/transaction/rollback | store.mjs, seed.mjs, DATA.md, unit tests |
| A2 economics | موتور اقتصادی | PP مستقل، EVM/AC/BAC، forecast، مقایسه | economics.mjs, ECONOMICS.md, tests |
| A3 resources | موتور منابع | گراف DAG، انواع منابع، قیود/رزرو، اثر تعهد | resources.mjs, RESOURCES.md, tests |
| A4 workflow | معماری مداخله و نقش | Issue/Solution/Case، انتقال، scoring، ارجاع و دانش | workflow.mjs, WORKFLOW.md, tests |
| A5 QA | آزمون مستقل | acceptance و سناریوهای مثبت/منفی و persistence | uvm-v3-integration.test.mjs, QA-PLAN.md |
| A0 Coordinator | قرارداد و اتصال | service و HTTP local, API/UI ساده، رفع تداخل، ثبت evidence | ARCHITECTURE.md, service.mjs, http.mjs, demo/uvm-v3, گزارش اجرا |
## مدل رابطه
```mermaid
erDiagram
 PRODUCT ||--o{ PROJECT : references
 PROJECT ||--o{ WBS : contains
 WBS ||--o{ ORDER : contains
 ORDER ||--o{ OPERATION : executes
 OPERATION ||--o{ CONFIRMATION : actual
 OPERATION }o--o{ RESOURCE : uses
 OPERATION }o--o{ OPERATION : precedes
 OPERATION ||--o{ COMMITMENT : determines
 PROJECT ||--o{ POSTING : cost
 RESOURCE ||--o{ ISSUE : affected
 ISSUE ||--o{ SOLUTION : alternatives
 ISSUE ||--o{ CASE : traces
 CASE }o--o{ COMMITMENT : affects
 CASE ||--o{ EVENT : versions
 CASE ||--o{ RESERVATION : allocates
 CASE ||--o{ LESSON : learns
```
شناسه Issue و Solution مستقل؛ هر گزینه فقط به issue معتبر و پرونده مربوط وابسته است. چند تعهد از یک issue و چند پرونده از یک تعهد قابل ردیابی‌اند. دو مسیر ورود باید same caseId بدهند. اثر منابع از عملیات و وابستگی‌ها بر تعهد به دست می‌آید. داده آموزشی در scope جدا و با metadata؛ داده عمومی محصول به معنی تخصیص پروژه واقعی نیست.
## قرارداد یکپارچگی
Node >=22.13 و SQLite محلی؛ سرویس واحد aggregate. موتورهای pure و محاسبه مجدد بر snapshot؛ storage مالک نسخه و قیود؛ workflow مالک transition، API فقط adapter. EVM از confirmations/postings؛ graph از operations/dependencies/resources؛ no-action در مقابل action از issue/solution؛ تصمیم انسانی بر اساس feasible، نسخه و دلیل. پیش‌بینی و actual مستقل، اثر donor کنترل، null نه صفر. نتیجه ثبت‌شده و درس به همان case/decision/observation. تمام مسیرهای تغییر فقط از service و store transaction.
## موارد پذیرش
QA-01…06: PP در برابر EV/AC؛ پروژه بدون چالش؛ دو مسیر same case؛ تعارض منبع/donor؛ تأیید/اجرا/مشاهده و درس؛ داده ناقص/نقش غیرمجاز/نسخه تعارض و restart. شواهد تاریخی محفوظ. آزمون مرورگر فقط با محیط قابل اجرا؛ ادعای کامل بودن فقط در حد آزمون‌های واقعی.

## معماری تکمیلی سه چرخه
[چرخه هدف و بازگشت دانش به مدیریت عملکرد](three-cycles/ARCHITECTURE.md) قرارداد جاری تکمیل V3 است؛ مسیرهای قبلی و Main تاریخی حفظ می‌شوند.
