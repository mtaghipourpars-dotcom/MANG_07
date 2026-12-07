# ERD — مدل داده مرجع و قرارداد هدف

در سطح فیزیکی موجود: SQLite، جدول entity با id (PK)، payload (JSON)، position و ستون‌های FK؛ جداول join برای رابطه‌های آرایه‌ای. جزئیات به تفکیک collection در data-model-final.json. این ERD تغییر اجرایی یا migration نیست.

```mermaid
erDiagram
 PRODUCTS ||--o{ PROJECTS : product
 PROJECTS ||--o{ WBS : structure
 WBS o|--o{ WBS : parent
 PROJECTS ||--o{ ORDERS : owns
 WBS ||--o{ ORDERS : order_assignment
 ORDERS ||--o{ OPERATIONS : work
 WBS ||--o{ OPERATIONS : work_scope
 PROJECTS ||--o{ OPERATIONS : project_scope
 OPERATIONS ||--o{ CONFIRMATIONS : actual_quantity
 ORDERS ||--o{ POSTINGS : accounting
 WBS ||--o{ POSTINGS : cost_scope
 PROJECTS ||--o{ POSTINGS : actual_cost
 OPERATIONS ||--o{ DEPENDENCIES : from
 OPERATIONS ||--o{ DEPENDENCIES : to
 OPERATIONS ||--o{ COMMITMENTS : milestone
 PROJECTS ||--o{ COMMITMENTS : promises
 OPERATIONS }o--o{ RESOURCES : requirements
 PROJECTS ||--o{ ISSUES : owns
 OPERATIONS o|--o{ ISSUES : cause_location
 RESOURCES o|--o{ ISSUES : cause
 ISSUES ||--o{ SOLUTIONS : options
 ISSUES ||--o{ CASES : shared_case
 COMMITMENTS }o--o{ CASES : affected
 CASES }o--o{ SOLUTIONS : candidates
 RESOURCES o|--o{ SOLUTIONS : required
 COMMITMENTS o|--o{ SOLUTIONS : donor
 CASES ||--o{ EVENTS : audit
 CASES ||--o{ RESERVATIONS : approved_capacity
 RESOURCES ||--o{ RESERVATIONS : capacity
 CASES ||--o{ LESSONS : learning
 COMMITMENTS }o--o{ LESSONS : context
 CASES }o--o{ LESSONS : case_lesson_links
```

## قیود منطقی و تفاوت با مدل موجود

- هر پروژه دقیقا یک محصول دارد. یک WBS/Order فقط به یک پروژه تعلق دارد. Operation و Posting باید از نظر Project/WBS/Order همخوان باشند.
- یک commitment یک Operation ریشه دارد. Operation از چند resource استفاده می‌کند. Dependency جهت‌دار و DAG است. حوزه تغییر schedule از گراف و نه انتخاب دلخواه تعیین می‌شود.
- Issue در مسیر Top-down می‌تواند تا تأیید علت resourceId=null و delayDays=null داشته باشد؛ رابطه upstream باید پس از تأیید معتبر باشد. یک resource اختلال مشترک می‌تواند چند commitment را متأثر کند. چند علت مستقل برای یک تعهد مجاز است. FK ساده case.issueId به تنهایی یکتایی پرونده فعال را تضمین نمی‌کند؛ قید canonical case در سرویس لازم است.
- case دارای چند solution مرتبط با همان issue، و selectedSolutionId اختیاری است. approvedOption frozen است. approval, assessment, execution, observation, verification, assignments, votes, knowledgeReviews و history داخل case payload هستند؛ طراحی نباید جدول جدیدی را بدون ADR به معماری تحمیل کند.
- رزرو بازه [start,end) با ظرفیت و واحد، مالک و expiry؛ برای رزرو مصرفی ظرفیت انباشته. UTC مهلت اختیار از relative day عملیات جداست. وضعیت‌های مکمل اجرایی در قرارداد workflow تعیین می‌شود.
- event، confirmed quantity، posting، تاریخچه و archive append-only؛ درس متن ثابت و review versioned. historical_lessons به case فعال ساختگی وصل نشود. reset_lessons دارای archive context از نسخه قبل Reset.
- شناسه financialEventId کلید معنایی رخداد مشترک وصول، نه اصل درآمد و نه الزاما FK فیزیکی؛ identity باید مستند باشد. یک رخداد چند prerequisite می‌تواند داشته باشد.
- مقادیر واقعی از شاهد independently verified به همان period/asOf/currency می‌آیند. پیش‌بینی و سند هزینه واقعی جدا هستند. فقدان مقدار null، نه صفر.
