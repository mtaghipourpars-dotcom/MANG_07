# سند ۳ — برنامه دموی جامع PVPT (Total System)

**مخزن:** mtaghipourpars-dotcom/MANG_07  
**شاخه:** demo/repository-compliance  
**نسخه بررسی‌شده:** f16823ef76f806bd2765d0f32e18d5f3810bfac8  
**روش:** بازخوانی کد، API، قرارداد و گزارش‌های ثبت‌شده در ۳ دسامبر ۲۰۲۶. اعداد آزمون از شواهد همان نسخه نقل می‌شوند؛ اجرای آزمون تازه انجام نشده است.

## ۱. هدف برنامه (Purpose — Why)

دموی جامع برای نمایش گردش پایدار و قابل ردیابی پرونده‌های آموزشی در کنار بانک بزرگ سناریوها ایجاد شده است. در این برنامه چهار فضای کار، وضعیت مشترک یک پرونده، اثر مستقیم و جانبی بر تعهد، قید امکان‌پذیری، وضعیت رزرو، مصوبه، مشاهده و درس‌آموخته قابل بررسی‌اند. [T1، T2، T3]

هدف دوم نشان دادن قابلیت اثبات رفتار سیستم در هزاران وضعیت تعریف‌شده است. مدل داده از مجموعه نسخه‌دار مراجع و پروفایل‌ها ساخته می‌شود و ابزار مستقل بازاجرا رفتار واقعی API را ثبت می‌کند. تولید بانک محاسباتی و اجرای واقعی پرونده دو فرآیند مجزا هستند. [T4، T5]

## ۲. معماری (Architecture — Where and how)

| مؤلفه | مسئولیت و ارتباط | شاهد |
|---|---|---|
| Entry point | /demo/total-system/؛ index.html | T1، T6 |
| Presentation | app.js + style.css؛ فارسی/انگلیسی و روشن/تاریک؛ بخش چهار نقش، بانک، شواهد مالی و رزرو | T1، T2 |
| HTTP backend | server/total-demo.js؛ Express router با پیشوند /api/total-demo | T3، T6 |
| Engine | server/residual-risk.js؛ ریسک باقی‌مانده بر اساس اثر سناریو و مشاهده | T3 |
| Scenario bank | SQLite فقط‌خواندنی در زمان اجرای برنامه؛ پیش‌فرض .pvpt/total-demo.sqlite | T3، T6 |
| Workspace DB | SQLite خواندن/نوشتن، نشست و شناسه سناریو؛ پیش‌فرض .pvpt/demo.sqlite | T6، T7 |
| Scenario factory | scenario-lab/run.py و build_bank.py؛ ساخت قطعی بانک و بررسی شواهد مرجع | T4 |
| Analytical lab | executive.py، finance.py، governance.py، reservation.py؛ تولید شواهد آموزشی | T4 |
| Audit replay | reexecute.py، audit_analysis.py، audit_store.py؛ ثبت نتیجه، دلیل و درس آزمون | T5 |

### جریان داده و تفکیک ذخیره‌سازی

1. build_bank.py داده‌ها و آثار محاسبه‌شده را با summary.json و executive.json موجود مقایسه می‌کند. تنها در صورت تطبیق و سلامت SQLite فایل جدید بانک منتشر می‌شود. [T4]
2. سرور بانک را با readOnly: true باز می‌کند و طبقه DEMO_SYNTHETIC را بررسی می‌کند. فقدان بانک به 503 منتهی می‌شود. [T3]
3. UI از API سناریو، اثر، پرونده و روابط را می‌خواند. بدین ترتیب داده ثابت سناریو با اقدامات همان فضای کار ترکیب و نمایش داده می‌شود. [T2، T3]
4. اقدام کاربر به POST /cases/:id/actions و درخواست رزرو به POST /cases/:id/reservations ارسال می‌شود. سرور گذار، نسخه و قید سناریو را بررسی می‌کند. اطلاعات مصوبه، مشاهده، رزرو، تعارض و درس در workspace SQLite ثبت می‌شود. [T3، T7]
5. نتایج بازاجرای آزمون به‌وسیله ابزار آفلاین آزمایشگاه در جدول‌های educational_audit_run، educational_audit_test و educational_audit_event ثبت می‌شوند. این ابزار از HTTP واقعی برنامه استفاده می‌کند. راه‌اندازی عادی در صورت نبود بانک، بانک سناریو را می‌سازد؛ بازاجرای کامل آزمون یک فرمان جداگانه است. [T5، T8]

### قراردادهای API فعال

همه مسیرها نسبت به /api/total-demo هستند. [T3، T9]

| متد و مسیر | داده یا عملکرد |
|---|---|
| GET /summary | شمار سناریو و مقادیر فیلتر |
| GET /scenarios | صفحه‌بندی، فیلتر و فهرست سناریو |
| GET /scenarios/:id | جزئیات مرجع، رویداد و اثر |
| GET /scenarios/:id/relationships | روابط مشتق‌شده تعهد، چالش، گزینه و اثر مستقیم/جانبی |
| GET /executive | شواهد آموزشی مالی، قول‌ها، ظرفیت و تصمیم |
| GET /reservations | وضعیت رزرو و تلاش‌های رزرو در فضای کار |
| GET /cases/:id | وضعیت، نسخه، تاریخچه، اقدام‌های مجاز و ریسک باقی‌مانده |
| POST /cases/:id/actions | ثبت گذار یک پرونده آموزشی |
| POST /cases/:id/reservations | بررسی و ثبت رزرو یا تعارض |

GET /api/health و GET /api/workspace در سرور مشترک‌اند. خطاهای قرارداد شامل 400 ورودی نامعتبر، 403 اقدام نامجاز، 404 شناسه ناموجود، 409 تعارض نسخه یا رزرو، 428 نیاز به فضا و 503 عدم دسترسی بانک هستند. [T6، T9]

## ۳. دامنه برنامه (Scope — What)

### دامنه سناریو و وضعیت‌ها

فضای تعریف‌شده در بانک ۷۵ مرجع × ۸ مرحله × ۳ گزینه × ۱۲ پروفایل × ۲ حالت است؛ در مجموع ۴۳٬۲۰۰ سناریو. مراحل مهندسی، تأمین، آزادسازی موجودی، ساخت، کیفیت/آزمون کارخانه، ارسال، پذیرش و وصول‌اند. گزینه‌ها تسریع، جایگزین و انتقال ظرفیت هستند. شناسه Sxxxxxx و طبقه DEMO_SYNTHETIC بخشی از قراردادند. [T4، T9، T10]

گردش واقعی پرونده در server/total-demo.js:

DRAFT → REPORTED → SCOPED → ASSESSED → APPROVED → EXECUTED → OBSERVED → CLOSED

شاخه دیگر: ASSESSED → DECLINED → CLOSED. تصویب فقط برای سناریوی FEASIBLE و تصمیم مدل APPROVED و مشاهده فقط با نتیجه VERIFIED یا PARTIALLY_VERIFIED مجاز است. وضعیت پرونده از status قید یا اجرای مدل مستقل است. [T3]

### داده مالی و منابع

شواهد مالی آموزشی از آزمایشگاه finance و executive به بانک وارد می‌شود. ارزش اثر بهای ساخت، منفعت زمان وصول، مبلغ دریافت‌شده و ظرفیت آزادشده جدا هستند. محاسبه DAG برای جلوگیری از جمع دو بار اثر مشترک به‌کار می‌رود. رزرو عملیاتی این دمو در SQLite فضای کار با کنترل هم‌پوشانی و انقضا انجام می‌شود. این داده‌ها برای نمایش و مقایسه‌اند؛ تأیید SAP یا مالی داخلی در این نسخه وجود ندارد. [T3، T4، T7، T10]

### حدود پیاده‌سازی و شواهد آزمون

گزارش بازاجرای ۳ دسامبر ۲۰۲۶ با شناسه 20261203T073546204691Z-e32d0168b010 تعداد ۴۳٬۲۰۰ PASS، ۲۷۳٬۶۰۰ رویداد ممیزی، ۲۳۰٬۴۰۰ اقدام مطابق و ۷٬۲۰۰ درس مبتنی بر مشاهده را ثبت کرده است. پوشش ۹ وضعیت و ۹ گذار ثبت شده است. این شواهد برای فضای محدود تعریف‌شده سناریو هستند. [T11]

| موضوع | مرز |
|---|---|
| هویت و اختیار | Cookie و نقش نمایشی؛ هویت فرد و تفویض سازمانی **UNVERIFIED** |
| انتقال واقعی پروژه/سفارش | روابط مشتق از بانک؛ physicalOrderId طبق قرارداد null؛ شناسه واقعی سفارش **UNVERIFIED** |
| رزرو بین فضاهای مستقل | رزرو در فضای کار؛ اشتراک سبد سازمانی بین نشست‌ها **UNVERIFIED** |
| FI/CO و SAP | شواهد مدل آموزشی؛ منبع سند، تأیید مالی و اتصال واقعی **UNVERIFIED** |
| یادگیری | یادداشت آزمون و درس پرونده ذخیره می‌شوند؛ اعتبار سازمانی و نتیجه واقعی **UNVERIFIED** |
| بهره‌برداری | پذیرش انسانی، امنیت تولید، استقرار و اجرای بومی ویندوز مستقل **UNVERIFIED** |

شواهد مرز: T3، T7، T9، T12.

## ۴. شیوه استفاده (Usage — Who and how)

| کاربر یا فضای تعریف‌شده | کاربرد |
|---|---|
| expert — رخداد و منبع | ثبت مشاهده و بررسی مسئله و منشأ |
| owner — مالک تعهد | بررسی دامنه، ثبت اجرا و مشاهده |
| assessor — ارزیاب حوزه | ارزیابی اثر، قیود و گزینه |
| executive — تصمیم‌گیر | تصویب/رد آموزشی با دلیل و مرور نتایج |
| QA و توسعه | مرور/فیلتر بانک، اجرای تکرارشونده، تطبیق وضعیت و شواهد ممیزی |

شواهد: T2، T3، T5، T9. نقش‌ها در دمو قابل انتخاب‌اند و تخصیص حقیقی آن‌ها به افراد واقعی **UNVERIFIED** است.

راه‌اندازی: `npm run localhost` و سپس `http://127.0.0.1:3000/demo/total-system/`. مسیر کار: انتخاب سناریو از بانک ← مشاهده پرونده ← اجرای اقدام‌های مجاز چهار نقش ← مشاهده مصوبه و نتیجه ← ثبت درس. برای بازسازی کامل آزمون در مسیر تازه: `python scenario-lab/reexecute.py --output .pvpt/audit-new --workers 12`. [T2، T5، T8]

## ۵. یادداشت ردیابی شواهد

| شناسه | فایل/ماژول/رابط | محدوده شاهد |
|---|---|---|
| T1 | demo/total-system/index.html:8–25 | ورودی، لینک بازگشت اصلی، بخش‌ها و ترجیحات |
| T2 | demo/total-system/app.js:71–112، 126، 264–313، 458–513، 618–664، 767، 800 | UI نقش‌ها، API، تاریخچه، loading/empty/error، عمل و رزرو |
| T3 | server/total-demo.js:7–29، 51–109، 111–299؛ server/residual-risk.js | read-only bank، وضعیت، ۹ endpoint و محاسبه ریسک |
| T4 | scenario-lab/run.py:20–90؛ build_bank.py:18–73؛ executive.py؛ finance.py؛ governance.py؛ reservation.py | تولید فضای آزمون و شواهد |
| T5 | scenario-lab/reexecute.py:142؛ audit_store.py؛ audit_analysis.py؛ DEV/local/audit/README.md | بازاجرای HTTP، ذخیره دلایل و درس‌ها |
| T6 | server.js:8–38، 63–118 | سرور، نشست و مسیرها |
| T7 | server/workspace-db.js:65–179 (جداول)، openWorkspaceDb:349 | ذخیره اقدامات، مصوبات، مشاهده، رزرو، تلاش‌ها و درس |
| T8 | scripts/localhost.mjs؛ package.json؛ DEV/local/audit/README.md | اجرای محلی و تفاوت راه‌اندازی با بازاجرا |
| T9 | DEV/api-contract.json؛ DEV/technical-spec.json | قرارداد ماشینی رابط و نقش |
| T10 | docs/09_TOTAL_DEMO/README.md؛ scenario-lab/evidence/summary.json | دامنه، مالی، قرارداد تصمیم |
| T11 | DEV/local/repository-compliance/scenario-audit.json؛ independent-sql.json | نتایج ثبت‌شده نسخه |
| T12 | DEV/local/repository-compliance/validation-matrix.json؛ DEV/local/compliance.md | شکاف‌ها و حدود پذیرش |

[منبع نسخه ثابت در GitHub](https://github.com/mtaghipourpars-dotcom/MANG_07/tree/f16823ef76f806bd2765d0f32e18d5f3810bfac8)

---

## پیوست — مقایسه سه برنامه

| Program | Purpose | Architectural Layer | Key Interfaces | Primary Usage |
|---|---|---|---|---|
| PVPT Main | نمای مدیریتی و فضای بررسی پروژه/چالش/راهکار | Presentation + client domain + shared backend | /، /api/catalog، /api/workspace | مرور دمو و تمرین مدیریت پروژه و ارزش |
| SAP Commitments PoC | اثبات مفهوم تعهد تا درس‌آموخته | Presentation + مستقل model.js و view.js در مرورگر | /demo/sap-commitments/، PvptSapDemo | آموزش رابطه WBS، تعهد، منبع و تصمیم |
| PVPT Total System | گردش پایدار پرونده و بانک سناریوهای آموزشی قابل ممیزی | Presentation + REST backend + SQLite + offline analytical lab | /demo/total-system/، /api/total-demo/*، دو DB | تمرین گردش نقش‌ها، بررسی سناریو و شواهد آزمون |

شواهد مقایسه: M1–M4 از سند ۱؛ S1–S5 از سند ۲؛ T1–T9 از سند ۳.

## نقشه متنی ارتباط معماری

```text
MANG_07 repository
  scripts/localhost.mjs → server.js (Express, host shared)
    ├─ / → demo/index.html → app-engine.js
    │     GET /api/catalog → SQLite reference_datasets
    │     GET/PUT /api/workspace → SQLite workspace_sections
    │
    ├─ /demo/sap-commitments/ → model.js → view.js
    │     PvptSapDemo + state in browser memory
    │     [no observed runtime API or database calls]
    │
    └─ /demo/total-system/ → app.js
          ├─ /api/total-demo → server/total-demo.js
          │      ├─ READ → .pvpt/total-demo.sqlite
          │      └─ READ/WRITE → .pvpt/demo.sqlite (total_demo_* tables)
          └─ brand link → /

Two JSON inputs → scenario-lab/build_bank.py
                    → .pvpt/total-demo.sqlite (published scenario bank)

scenario-lab/reexecute.py → HTTP case API
                    → educational audit records in generated audit bank

SAP S/4HANA actual data / identity / finance verification
                    → UNVERIFIED; future operational integration
```

سه برنامه سه سامانه مستقر جداگانه نیستند؛ سه ورودی قابل اجرا در مخزن واحدند. برنامه اصلی و دموی جامع از سرور و لایه فضای کار مشترک استفاده می‌کنند، اما مدل ذخیره پرونده متفاوت است. دموی تعهدات به‌صورت مستقل در حافظه صفحه اجرا می‌شود. لینک بازگشت دموی جامع به صفحه اصلی در index.html وجود دارد؛ انتقال خودکار پرونده یا ذخیره مشترک میان هر سه برنامه در کد بررسی‌شده احراز نشده است. شواهد: M1، M3، M4، S2–S5، T1، T3، T6، T7.

