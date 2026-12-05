# PVPT Unified Value — مسیر جاری نسخه ۳

**مرجع حاکم جدید:** [منشور دمو](rescope/DEMO-CHARTER.md)، [تصمیم‌های دامنه](rescope/SCOPE-DECISIONS.md)، [تیم](rescope/TEAM.md)، [Task Board v3](task-board.json). ۱۹ بسته دمو، ۱ بسته منتقل به پایلوت؛ ۷۳ نفرروز دمو، مسیر بحرانی ۳۹ روز کاری با منابع موازی مستقل. قرارداد فنی V2 در جزئیات سازگار معتبر است، اما الزام اتصال واقعی، ظرفیت صنعتی و استقرار، Gate دمو نیست. جدول تخمین‌ها و Gateهای زیر سابقه V2 است، نه برنامه جاری.

---

# نقشه راه اجرایی PVPT Unified Value — ۱۴۰۵/۰۹/۱۳
مبنا: 5a2964994494a950f2dbbe58e6308d2ed72cf6db. این سند طراحی پیشنهادی و backlog اجرایی است؛ نه ادعای پیاده‌سازی. قرارداد فعال قبلی، UI اصلی و داده مرجع تاریخی دست‌نخورده می‌مانند. ابتدا دمو مستقل و سپس پایلوت با مجوز واقعی.
## اصل مدل
دو نقطه ورود (تعهد-محور و چالش-محور) به **یک پرونده مداخله مشترک** با شناسه ثابت می‌رسند؛ نه دو workflow و نه تکثیر Issue. پایش EVM هم یک ورودی تشخیص است. مرجع تصویر [concept.png](concept.png) و متن کامل [source-prompt.txt](source-prompt.txt) است. برنامه اصلی P1، دموی SAP P2 و Total P3 به تدریج از read model هسته واحد مصرف می‌کنند؛ بانک تاریخی read-only باقی می‌ماند.

## تصمیم‌های اصلاحی ضروری (ADR)
- ADR-01: PV/ BAC مصوب تغییر نمی‌کند مگر rebaseline رسمی نسخه‌دار؛ تأخیر صرفاً forecast موعد و SPI/هشدار را با داده معتبر به‌روز می‌کند. CPI پایین علت نیست؛ Issue پیشنهادی بدون انتساب علت، با شاهد و بررسی انسانی.
- ADR-02: CPI واقعی = EV/AC؛ تصویب راهکار CPI واقعی و AC را تغییر نمی‌دهد. EAC سناریویی و CPI پیش‌بینی‌شده جدا از actual. اجرای راهکار صرفاً تعهد هزینه/شاهد یا سند واردشده ایجاد می‌کند، نه سند مالی فرضی و نه posting به SAP.
- ADR-03: ورود داده واقعی، SSO و امضای واقعی شرط Gate عملیاتی‌اند. mock و داده آموزشی برچسب‌خورده در Gate دمو مجاز؛ هیچ داده ناموجود صفر فرض نشود. fixture قدیمی حذف نمی‌شود؛ نمایش جدید از snapshot محاسبه‌شده یا UNKNOWN.
- ADR-04: اثر یک رویداد مالی/مرحله وصول یک بار در هر سناریو شمارش شود؛ مبلغ وصول، منفعت زمانی، هزینه ساخت، ظرفیت آزاد جدا؛ پیش‌بینی و تحقق جدا.
- ADR-05: هسته ماژولار Node/Express و SQLite دمو، migration افزایشی و API versioned؛ انتخاب PostgreSQL عملیاتی پس از تصمیم زیرساخت/همزمانی. عدم تغییر UI خانه تا allowlist مستقل.
- ADR-06: هیچ امضای دیجیتال یا حساب سازمانی شبیه‌سازی‌شده را واقعی معرفی نکن. محافظت audit در برابر تغییرات برنامه، نه ادعای مقاومت مطلق در برابر DBA. نقش و scope از نشست سرور؛ تأیید مستقل.
- ADR-07: امکان‌پذیری مقدم بر بهینه‌سازی. اول قید سخت، سپس ترتیب اهداف مصوب (مهلت/ریسک و منفعت خالص با واحد یکسان). CPI را در کنار EAC دوباره به‌عنوان منفعت جمع نکن. timeout/optimality gap گزارش شود.
- ADR-08: نگاشت چندبه‌چند تعهد/پرونده/منبع/WBS؛ الزام WBS برای هر اثر هزینه‌ای، نه برای رخداد صرفاً وصول یا منبع بدون نگاشت. پیوند ناموجود مانع محاسبه معتبر است.

## تخمین منابع و زمان
۱۳۲ نفرروز مهندسی (۱۲۲ دمو، ۱۰ پایلوت اولیه)، بدون زمان اخذ مجوز، پاکسازی داده و انتظار مالی/IT. بر اساس DAG و فرض تخصیص مستقل، مسیر بحرانی ۶۴ روز کاری تا دمو، ۷۴ تا پایلوت اولیه؛ حدود ۱۳–۱۶ هفته دمو و ۱۵–۱۸ هفته پایلوت اولیه پس از فراهم بودن ورودی‌ها. برآورد نه تعهد زمانی؛ ۱ معمار/مدیر محصول نیمه‌وقت، ۱ بک‌اند/DB، ۱ موتور، ۱ frontend، ۱ QA پاره‌وقت، مالی/ERP/برنامه‌ریزی و IT به عنوان مالکان مستقل داده و تأیید. با منابع کمتر زمان افزایش می‌یابد.

| ID | فاز | Issue | موضوع | مالک پیشنهادی | نفرروز | وابستگی |
|---|---|---|---|---|---:|---|
| UVM-01 | F0 | [#3](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/3) | معماری، قراردادها و دامنه | Architect | 3 | — |
| UVM-02 | F1 | [#4](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/4) | مدل داده و migration | Backend/DB | 8 | UVM-01 |
| UVM-03 | F1 | [#5](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/5) | Progress Engine | Analytics | 6 | UVM-02 |
| UVM-04 | F1 | [#2](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/2) | Cost Engine و تطبیق مالی | Finance/Backend | 7 | UVM-02 |
| UVM-05 | F1 | [#6](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/6) | EVM و پیش‌بینی پایه | Analytics | 7 | UVM-03، UVM-04 |
| UVM-06 | F1 | [#9](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/9) | Adapter داده و منابع مرجع | Data Steward | 5 | UVM-02 |
| UVM-07 | F2 | [#8](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/8) | تشخیص انحراف و Trigger | Backend/Analytics | 5 | UVM-05، UVM-06 |
| UVM-08 | F2 | [#7](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/7) | پرونده مشترک و workflow | Backend | 8 | UVM-02، UVM-06 |
| UVM-09 | F2 | [#10](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/10) | Forecast متصل به مداخله | Analytics/Backend | 8 | UVM-05، UVM-08 |
| UVM-10 | F2 | [#13](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/13) | منابع کلیدی و اثر شبکه | Planning/Analytics | 6 | UVM-02، UVM-08 |
| UVM-11 | F3 | [#12](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/12) | درس‌آموخته و جستجوی دانش | Backend | 4 | UVM-08، UVM-09، UVM-10 |
| UVM-12 | F3 | [#11](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/11) | RBAC، Audit و SSO boundary | Security/Backend | 8 | UVM-02، UVM-08 |
| UVM-13 | F3 | [#16](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/16) | Portfolio Optimizer | Analytics/Planning | 8 | UVM-09، UVM-10، UVM-12 |
| UVM-14 | F3 | [#17](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/17) | UI سه سطح/چهار فضای کار | Frontend | 10 | UVM-05، UVM-08، UVM-09، UVM-11، UVM-12، UVM-13 |
| UVM-15 | F4 | [#15](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/15) | آزمون یکپارچه و ممیزی مجدد | QA | 8 | UVM-03، UVM-04، UVM-05، UVM-06، UVM-07، UVM-08، UVM-09، UVM-10، UVM-11، UVM-12، UVM-13، UVM-14 |
| UVM-16 | F5 | [#14](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/14) | اتصال SAP/مالی و پایلوت واقعی | ERP/Finance/IT | 10 | UVM-15 |

## Gateهای الزام‌آور
| Gate | شاهد پذیرش | وضعیت فعلی |
|---|---|---|
| F0 | ADR و ERD، API و ماتریس traceability؛ قرارداد محاسبات و scope تأیید مستقل | طراحی اولیه ثبت؛ منتظر review |
| F1 | migration/rollback، PP≥20/EVM≥30/Cost≥15 تست؛ سند منبع، null، چند پروژه/دوره، چهار KPI مستقل | PLANNED |
| F2 | ۶ trigger با رفتار اصلاح‌شده؛ ۱۰ تست چرخه forecast؛ دو نقطه ورود همان شناسه، گیت‌های وضعیت، نسخه و عدم دوباره‌شماری | PLANNED |
| F3 | دانش، رزرو، RBAC دمو، ۵ تست optimizer، UI role/RTL/LTR/theme، Main بدون تغییر غیرمجاز | PLANNED |
| F4 | ≥۵ E2E، پوشش کد موتور ≥۸۰٪، ۱۰۰ پروژه <۲s و ۵۰۰ issue <۵s با dataset و سخت‌افزار ثابت، regression بانک و UI، ممیزی مستقل | PLANNED |
| F5 | داده SAP/مالی تأییدشده، هویت واقعی، UAT و امضای واقعی فقط در دامنه مصوب | BLOCKED تا ورودی تأییدشده |

## معیار ممیزی مجدد
همان وزن‌های ممیزی: اثربخشی ۲۵، EVM/کارایی ۲۵، ارزش مداخله ۲۰، اتصال حلقه‌ها ۲۰، تاریخچه و حاکمیت ۱۰؛ مبنا ۵۰، هدف ≥۹۰ با شواهد. هر مرحله کامل ۱، جزئی نیم، مفقود صفر: هر دو مسیر ۸/۸ هدف دمو؛ در سازمان فقط با شاهد واقعی. ۸۱٫۲۵/۷۵ امتیاز پایه مسیرها. پوشش الزامات فنی، آمادگی دمو، آمادگی عملیاتی سه سنجه جدا. اعداد هدف هنوز حاصل نشده‌اند.
## اجرای مرحله‌ای
ماشین ابتدا فقط UVM-01 را review و contract freeze کند. تغییر قرارداد فقط با ADR و ثبت آزمون. برای هر Issue: input/action/output/file/test/evidence/dependency/gate، سپس اجرای تست و گزارش نتیجه؛ عدم عبور از Gate تا رفع نقص. رفع نقص در همان scope؛ شاخه مستقل توسعه و بدون merge/deploy. ثبت گزارش در DEV/unified-value/evidence/ با SHA، timestamp، command، expected/actual، status و failure. در صورت نبود منبع واقعی، ادامه آزمون آموزشی و اعلام blocked واقعی. هیچ ادعای ۱۰۰٪ صرفاً از تعداد تست‌ها.


## نسخه ۲ — حاکمیت سه سطح و سه کارتابل
تصمیم صریح کاربر: گذار به مدیریت عملکرد اقتصادی سازمان. قرارداد [GOVERNANCE-AND-CARTABLES.md](GOVERNANCE-AND-CARTABLES.md) همراه قرارداد فنی و [فهرست وضعیت اسناد](DOCUMENT-REGISTER.md) مرجع جدید است. سه سطح اختیار چالش با سه سطح سازمانی مستقل؛ چهار فضای کاری در سه کارتابل. ISS/IS/SS و مقایسه اقدام/عدم اقدام فقط معیار تصمیم‌یار، نه جایگزین EVM یا قید سخت. UVM-15 به همه وظایف تکمیلی وابسته است.
| ID | فاز | Issue | موضوع | مالک | نفرروز | وابستگی |
|---|---|---|---|---|---:|---|
| UVM-17 | F2 | [#18](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/18) | طبقه‌بندی، امتیازدهی و مسیر ارجاع | Domain/Planning | 6 | UVM-07، UVM-08، UVM-10 |
| UVM-18 | F2 | [#21](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/21) | مقایسه اقدام و عدم اقدام و ارزیابی اقتصادی | Analytics/Finance | 4 | UVM-05، UVM-09، UVM-10 |
| UVM-19 | F3 | [#20](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/20) | اختیار چندواحدی و کمیته راهبری | Backend/Security | 6 | UVM-08، UVM-12، UVM-17، UVM-18 |
| UVM-20 | F3 | [#19](https://github.com/mtaghipourpars-dotcom/MANG_07/issues/19) | قرارداد UX سه کارتابل و چهار فضای کار | Frontend/QA | 5 | UVM-14، UVM-17، UVM-18، UVM-19 |

Gate F2 افزوده: UVM-17/18، تست مرز نمره و مقایسه هم‌مبنا. Gate F3 افزوده: UVM-19/20، ارجاع/کمیته، RBAC، سه کارتابل/چهار فضا و حفظ Main. Gate F4 افزوده: پنج E2E سه سطح، عملکرد ۱۰۰۰ چالش/۵۰۰ ISS/۲۰ گزینه، آزمون مرورگر و امنیت و ۱۰ گام. Gate F5 واقعی همچنان مسدود تا مجوز/داده/سیاست سازمانی.
