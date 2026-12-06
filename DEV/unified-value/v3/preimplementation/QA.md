# قرارداد مستقل پذیرش و شبیه‌سازی V3 (طراحی، نه اجرا)
نسخه مرجع ef8a25e7030ef0a153f0f068f91dc4e177ccff82. مسئول تست مستقل از مالک موتور. شواهد تاریخی: 1510 PASS/0 FAIL unit، 14 BLOCKED مرورگر، 48 فایل تاریخی ثابت؛ 43200 نتیجه نسخه قدیم شاهد نسخه حاضر نیست. اجرای جدید در این مرحله ممنوع؛ این سند اوراکل و طرح آزمون است. شناسه QA با requirement ID مستقل است؛ هماهنگ‌کننده باید ماتریس نهایی atomic R→QA→fixture→oracle→evidence برقرار کند. همه داده‌های پیشنهادی آموزشی، نه واقعی.
## ماتریس پذیرش طراحی
|QA ID|بسته/الزام|مسیر و precondition|oracle مستقل / شرط رد|شاهد آتی|
|---|---|---|---|---|
|QA-01|UVM01,02,06|seed مرجع، 105 پروژه، تعهدات تازه، شناسه یکتا|107 یا هر عدد حدسی ممنوع؛ fixture تازه 317 تعهد، حفظ 316 قبلی، references/FK معتبر، منبع و برچسب|hash، counts، FK check|
|QA-02|UVM03-05|P-DEMO-01؛ BAC100 PV80 EV80 AC95|PP80 EV80 CP95 CPI80/95=.842105؛ SPI1 CV-15 EAC118.75؛ پروژه سالم نیز دیده شود|assert مستقل و drilldown|
|QA-03|UVM03,04,09|سند هزینه +2 ثبت نشده/ثبت شده و تحقق FAT|AC تا VERIFY مستقل 95، بعد 97؛ تایید عملیات EV85، CPI85/97 و EAC114.117647؛ forecast با actual یکی نیست|before/after DB و اسناد|
|QA-04|UVM07,08,10 WP01|تعهد C-TOPDOWN-01 موعد42، baseline43 بدون پرونده|AT_RISK 1؛ ایجاد provisional یکبار، علت/منبع null؛ forecast43 ثابت؛ تایید علت با شاهد 2 روز →45 و late3؛ هر دو مسیر caseId واحد|HTTP و browser C01|
|QA-05|UVM07,08|پروژه سالم، نقش خارج دامنه، شاهد ناقص، عملیات نامرتبط|ایجاد/تایید رد؛ snapshot بدون تغییر؛ پاسخ مجاز و بدون افشای منابع خارج scope|negative synthetic|
|QA-06|UVM08,09,12,17-19|FAT baseline20/24/28/32، توقف3، گزینه جایگزین|forecast23/27/31/35؛ recovery2 →21/25/29/33؛ انتقال donor 24→25 مسدود؛ تصویب انسانی، رزرو، اجرا، مشاهده، VERIFY مستقل، درس و close|B01..B08 و trace|
|QA-07|UVM09,10 WP04|دو رخداد یک عملیات 3 و2 روز|همگروه max=3، مستقل sum=5؛ مختلط ناشناخته UNKNOWN؛ عدم شمارش هر تعهد به عنوان رخداد مستقل|ورودی‌های جدا و DAG|
|QA-08|UVM05,09 WP04|چند revision، تغییر forecast و restart|نسخه ایجادشده frozen؛ سابقه قدیم RECONSTRUCTED نه original؛ no-action فقط candidate را حذف می‌کند|hash/read after restart|
|QA-09|UVM18,13 WP04/06|دو ردیف وصول با یک eventId، اصل مبلغ همسان|تاثیر زمانی یکبار؛ eventId متمایز جمع؛ داده متعارض یا شناسه نامعلوم UNKNOWN؛ مبلغ اصل درآمد را منفعت نگیر|oracle دستی و distinct event|
|QA-10|UVM11 WP03|درس تاریخی S000325، گزینه S-ALTERNATE در ASSESSED|خودکار انتخاب/تغییر هزینه ممنوع؛ پذیرش نیاز به دلیل و برنامه؛ رد نیاز به دلیل؛ freeze review برای همان option/revision در approval|C02 و audit row|
|QA-11|UVM11 WP03|درس موفق/ناموفق، verify، reopen، reset/restart|قبل VERIFY ثبت نامعتبر؛ قبل تایید درس close رد؛ آرشیو immutable و scoped؛ lesson VERIFIED فقط توصیه؛ بازگشایی context قبلی حفظ؛ KPI reuse شمار ثبت معتبر، منفعت علّی بدون شاهد null|tests و DB|
|QA-12|UVM12,19 WP05|محول‌کننده OWNER، ارزیاب Production|pending فقط دعوت نه پرونده؛ ACK→دسترسی، revoke/expiry→قطع؛ جانشین هم‌نقش و هم‌واحد؛ عدم پاسخ→ارجاع بدون تصویب|C04 و audit|
|QA-13|UVM13,18 WP06|C-FAT-01 و CASE-P-1405 بودجه10|16 ترکیب، 6 feasible،7 blocked،3 wait؛ انتخاب S-ALTERNATE + S-P-1405-LOCAL، cost4 net6.131506849 میلیون تومان؛ هیچ mutation|C05 و brute force دستی|
|QA-14|UVM13 WP06|بودجه صفر/null، رزرو همپوشان/مجاور، هزینه منفی|no-action مجاز؛ null انتظار شاهد نه صفر؛ همپوشانی capacity رد، بازه مجاور مستقل؛ بودجه مشترک و actual ثابت|boundary grid|
|QA-15|UVM14,20|سه چرخه و چهار workspace در سه سطح|داده زنده در هر کارت، مسیر drill-down واقعی؛ Owner/Assessor جدا؛ دو دیدگاه یک projectId/period؛ RTL/LTR، light/dark و موبایل|C06 screenshot/trace|
|QA-16|UVM02,08,12|restart، reset، stale revision، همزمانی و تراکنش شکست|reload با همان ID/revision، stale رد، rollback، reset با تایید explicit و اختیار؛ حفظ lesson arch؛ no overwrite user DB|file DB isolated|
|QA-17|UVM12|session forged/بدون token، خارج scope، masked donor|401،403،404،409 مطابق contract؛ بدون نشت مستقیم حتی trace/forecast/optimizer/knowledge؛ actor server-authenticated demo|HTTP negative|
|QA-18|UVM15 WP02|اجرای D4 روی نسخه واحد با fixture hash|14 browser spec + سناریو‌های جدید لازم بدون FAIL/BLOCKED؛ Main 48/48 byte-identical، هیچ اثر غیرمجاز|browser logs/screenshot|
|QA-19|UVM16|پایلوت SAP|DEFERRED، قبول demo نیست؛ بدون credential و write واقعی|scope decision|
|QA-20|UVM17,19|سطح1/2/3، امتیاز حدود4/7.5، اختلاف رأی|شدت مستقل از اختیار؛ quorum و review لازم، ارجاع دستی بعد timeout، عدم self verify|boundary/governance tests|
|QA-21|UVM09|partial/failed/cancelled/superseded|فقط observable states تاییدشده در مدل actual؛ وضعیت شکست ثبت مستقل، cancellation آزادسازی و پیش‌بینی نسخه جدید؛ وضعیت فاقد قرارداد صریح BLOCKED تا تصمیم طراحی|transition matrix|
|QA-22|UVM11|تکرار چالش بعد کاربرد درس|ثبت مورد جدید و relation به متن/condition قبلی؛ نرخ recurrence فقط cohort/window/exposure همسان قابل محاسبه؛ عدم شاهد null|پروتکل مقایسه|
|QA-23|UVM10,13|ارتباط تقویمی توقف مشترک بین دو عملیات یا دو علت تاریخی|عدم inference؛ UNKNOWN یا explicit dependency group؛ no false ranking|fixture overlap cross-operation|
|QA-24|UVM14,20|فرم‌ها، empty/error/loading، refresh و بازگشت نقش|هر دکمه عمل واقعی، حالت missing جدا از صفر؛ aria/keyboard، scroll محلی، overflow نه؛ refresh scope صحیح|browser desktop/mobile|
## داده مفقود و داده آزمون پیشنهادی
- QA-D01: snapshot دو نسخه پیش/پس؛ سند هزینه مبلغ 2 با project/order/WBS و تاریخ معتبر آموزشی. سند تکراری، ارز متفاوت، تاریخ بعد as-of، order غلط، مبلغ null هر کدام فرزند جدا از baseline؛ رد/UNKNOWN مطابق قرارداد، هیچ coercion.
- QA-D02: رخداد مشترک G1 با delay3 و2، رخداد G2 delay2 روی همان operation؛ max=3، sum=5؛ mixed بدون group UNKNOWN؛ رابطه cross-operation نامعلوم؛ هر کپی مستقل با provenance DEMO_SYNTHETIC.
- QA-D03: دو commitment وصول با financialEventId یکسان، amount/rate/currency یکسان؛ نسخه منفی rate متفاوت/ID null. یک timing delta مشترک، بدون ضرب تعداد commitments.
- QA-D04: actor نقش Production با invitation pending، موعد T+24h؛ successor همان نقش/واحد؛ جعل role در payload، target نامرتبط، due=T و T−1s. زمان کنترل‌شده و timezone UTC؛ ساعت کاربر معیار نیست.
- QA-D05: lesson از close مشاهده معتبر، متن و applicability و source و review revision؛ یک درس موافق و یک رد با دلیل؛ مورد شفاهی بی‌شاهد، نامزد خارج scope و stale assessment. نامزد topical تاریخی بدون FK ساختگی.
- QA-D06: ظرفیت مشترک 1، رزرو گزینه A در [10,12)، B در [11,13) conflict؛ B در [12,13) no conflict؛ budget مجموع 4، سقف 3/4/null. عدد صرفا fixture مهندسی آزمون است؛ نباید وارد آمار واقعی یا seed تاریخی شود.
- QA-D07: یک مجموعه 320/768/1440 پیکسل، زبان fa/en، تم light/dark، سه سطح و چهار workspace و personas مکمل؛ خطاهای 401/403/404/409 و empty/loading.
اصل: هر fixture یک گراف parent→child کامل دارد؛ merge به داده واقعی ممنوع. برای داده موجود تغییر فقط در کپی isolated و با oracle پیش/پس. داده جدید بدون شاهد واقعی فقط آموزشی.
## دروازه‌ها و روش اجرای بعدی (بدون پیاده‌سازی اکنون)
G0: freeze requirement inventory، source SHA و traceability؛ هر الزام MUST حداقل یک oracle مثبت، منفی و lifecycle و مالک داده. هیچ الزام orphan.
G1: بررسی مدل و fixture: IDs، FK، DAG، period/units، provenance، event identity، نقش و دسترسی. کاربرگ reconciliation counts با source. اجرای آتی فقط روی DB موقت.
G2: unit deterministic، oracle مستقل عددی؛ هر سناریو precondition/result/error/rollback. اجرای regression قبلی و جدید در یک commit؛ Fail باعث توقف gate.
G3: API integration، workflow، concurrent/stale، restart/reset، negative auth و عدم leakage. state before/after و trace حفظ. مقایسه JSON و hash.
G4 (D4): مرورگر واقعی نصب‌شده، playwright، desktop/mobile و RTL/LTR/light/dark، role/session transitions، B01..B08/C01..C06 و آزمون‌های لازم جدید، screenshot و trace failure. فایل ثابت به معنی قبولی بصری نیست. نصب مرورگر تنها با محیط مجاز؛ اگر executable unavailable تمام موارد BLOCKED ثبت و D4 HOLD.
G5: بسته Win/local startup، نسخه Node مناسب، fresh DB و upgrade، startup و restart؛ کاربرگ معیارهای gate همراه SHA checksum. بدون data real/SAP write. پذیرش سازمانی UVM16 جدا.
فرمت evidence: RequirementID، QAID، ScenarioID، FixtureID/hash، version/SHA، environment، timestamp/timezone، command، actor، input/revision، expected، observed، artifact path/hash، exit code، verdict PASS/FAIL/BLOCKED/NOT_RUN، defect ID/retest. تغییر معیار بعد از دیدن نتیجه نیازمند ADR؛ حذف assertion برای عبور ممنوع. هیچ درصد کلی صرفاً از تعداد تست؛ پوشش = تعداد MUST با همه oracles پاس / کل MUST، separately per gate.
