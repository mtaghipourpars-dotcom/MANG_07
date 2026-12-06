# طرح آزمون چرخه عمر PVPT V3 — فقط طراحی، قبل از پیاده‌سازی
مرجع: شاخه demo/uvm-v3-core، commit ef8a25e7030ef0a153f0f068f91dc4e177ccff82؛ قرارداد سه چرخه، WP01–06، آزمون‌های unit/uvm-v3-* و economics-v3. شناسه‌های LC مستقل هستند و باید با شناسه الزام نهایی در ماتریس تطبیق پیوند داده شوند. این سند گزارش اجرای جدید نیست؛ oracle و طرح پذیرش است. تمام ارقام نمونه‌ها آموزشی‌اند، نه داده واقعی شرکت یا ادعای منفعت تحقق‌یافته.

## ۱. مدل ماشین حالت
- چرخه عملکرد: سند پایه WBS/Order/Confirmation/Cost Posting → PP/EV/PV/AC/CPI/EAC → گراف وابستگی → تعهد سالم، در خطر، نامعلوم. تغییر وضعیت فقط از داده معتبر/شاهد و ثبت رویداد؛ هیچ unknown=0.
- چرخه مداخله: شروع bottom-up گزارش چالش یا top-down تعهد در خطر → DRAFT/REPORTED → SCOPED → ASSESSED → APPROVED یا DECLINED → RESERVED (رزرو وضعیت منبع است نه الزاماً وضعیت پرونده) → EXECUTED → OBSERVED → VERIFIED (نتیجه مستقل) → LESSON → CLOSED؛ REOPEN با سابقه محفوظ. وضعیت واقعی کد و event schema از workflow.mjs تطبیق داده شود؛ نام مراحل مفهومی مستقل از enum state.
- چرخه یادگیری: مشاهده تأییدشده موفق یا ناموفق → ثبت درس و شرط کاربرد → تأیید مستقل → بازیابی در پرونده دیگر → پذیرش/رد مستدل توسط نقش مجاز → freeze مرور در تصمیم → مشاهده تأییدشده → سنجش اثر استفاده و نسبت دادن علی فقط با شاهد؛ در غیراینصورت null.
- سه چرخه یک هسته، شناسه مشترک و نسخه immutable؛ هیچ موتور تحلیلی اختیار تصویب یا ثبت actual ندارد.
- هر سناریو روی snapshot مستقل از seed، با clock ثابت، correlationId، replay manifest، expectedRevision و caseRevision اجرا شود. ترتیب آزمون: unit، service، API، browser واقعی، بررسی نقش/UI، persistence و regression. نتیجه BLOCKED برای مرورگر مساوی PASS نیست.

## ۲. سناریوهای end-to-end و حالات منفی
| شناسه | ورودی/آماده‌سازی و رخداد | مسیر و oracle | شاهد پذیرش |
|---|---|---|---|
| LC-01 | پروژه آموزشی P-DEMO-01، BAC100، PV80، EV80، AC95 | گزارش عملکرد → PP80٪/EVP80٪/CP95٪، CPI=80/95، EAC=118.75؛ AC از posting نه forecast | snapshot گراف و KPI همراه source ID و asOf |
| LC-02 | پروژه سالم P-DEMO-03 بدون چالش | پایش و drilldown → موعد سالم و KPI مستقل؛ عدم الزام به ایجاد پرونده | UI/API پروژه سالم |
| LC-03 | حذف فرضی شاهد لازم، عدد نامعلوم یا مخرج صفر | KPI/forecast نامعلوم؛ عدم تبدیل به صفر؛ علت و فهرست منبع ناقص | output null + reason |
| LC-04 | سند واقعی آموزشی با ارقام/واحد نامعتبر، duplicate، تاریخ آینده، reversal و internal transfer | رد ورودی ناسازگار؛ تکرار idempotent یا تعارض؛ as-of و حذف گردش داخلی؛ عدم بازنویسی baseline | آزمون اقتصاد و audit |
| LC-05 | توقف I-FAT-01 ثبت شده در منبع R-FAT | bottom-up: REPORT → SCOPE → پرونده C-FAT-01 و چهار تعهد پایین‌دست؛ همان شناسه از مسیر top-down | trace-by-issue/commit و version |
| LC-06 | تعهد C-TOPDOWN-01 روی پروژه P-1395؛ due=42 و baseline=43 | مالک درخواست بازکردن investigation؛ cause=UNCONFIRMED و resource/delay=null؛ forecast=43 باقی؛ همان درخواست دوباره ID یکسان؛ بدون علت تأییدشده راهکار ممنوع | HTTP open و trace |
| LC-07 | تأیید علت LC-06 با OP-P-1395-FAT/R-P-THERMAL-TEST، شاهد معتبر آموزشی و delay=2 | همان caseId، SCOPED، پیش‌بینی=45، lateness=3؛ گراف تعهدات پایین‌دست محاسبه می‌شود | HTTP confirm، forecast before/after |
| LC-08 | LC-06 بدون شاهد یا منبع نامرتبط یا عملیات خارج پروژه/بالادست، تعهد سالم، تعهد UNKNOWN، کارشناس خارج اختیار، revision قدیمی، پرونده رقیب فعال | درخواست رد، هیچ تغییر DB یا تأخیر اضافه؛ duplicate فعال به CAUSE_ALREADY_REGISTERED؛ تعهد سالم/UNKNOWN فاقد risk قطعی | status+error+unchanged snapshot |
| LC-09 | راهکارهای C-FAT-01 سه گزینه و no-action | EAC بدون اقدام119، تعمیر118، جایگزین116، انتقال115؛ انتقال با جابه‌جایی تعهد اهداکننده مسدود است؛ بهترین گزینه شدنی جایگزین؛ ارزش هزینه3 + زمان 0.065753 آموزشی | evaluation و blockers |
| LC-10 | گزینه خارج از issue/case، فاقد معیار/صلاحیت/ظرفیت/بودجه، unknown و قیمت نامعلوم | رد link و hard gate؛ unknown به wait evidence؛ رتبه‌بندی به معنی تصویب نیست | trace گزینه و rule |
| LC-11 | ارزیابی چند معیار، review کیفیت و مالی و نقص یکی از آنها | تا تأمین شاهد واحد مرتبط تصویب ممنوع؛ scoring exception باید دلیل داشته باشد و hard gate را دور نزند | role/criteria/evidence |
| LC-12 | مسیر L2/L3، کمیته quorum، رأی منفی یا کمبود quorum | عدم تصویب خودکار؛ quorum لازم؛ ثبت رأی/نظر مستدل immutable؛ escalation مجاز | audit actor و case |
| LC-13 | نقش expert تلاش برای APPROVE/VERIFY/DELEGATE؛ خواندن پروژه خارج scope | رد 403/404 مطابق قرارداد؛ بدون تغییر snapshot؛ server guard مستقل از UI | HTTP test مثبت/منفی هر نقش |
| LC-14 | دعوت تفویض، deadline آینده، successor هم‌نقش و هم‌واحد | PENDING فقط دعوت بدون افشای پرونده؛ ACK_ASSIGNMENT توسط شخص تعیین‌شده → حق دسترسی محدود؛ REVOKE آن را حذف می‌کند | role workspace + audit |
| LC-15 | تفویض خارج واحد یا به خود، جانشین نامعتبر، deadline گذشته، تکرار دعوت | رد درخواست؛ عدم افزایش authority؛ عدم تغییر state | deterministic clock |
| LC-16 | عدم ACK تا موعد؛ TIMEOUT_ASSIGNMENT قبل/بعد موعد؛ successor موجود/فاقد | قبل موعد رد؛ بعد موعد ثبت timeout و دعوت successor یا escalation max L3؛ هیچ تصویب خودکار؛ clock واقعی server، نه ورودی جعلی | event history/UTC |
| LC-17 | APPROVE بدون رزرو سپس EXECUTE، ظرفیت مشترک و expiry | اجرا بدون رزرو معتبر رد؛ رزرو مستقل، overlap یک SLOT رد، adjacency مجاز؛ expired reservation در اجرا مجاز نیست | reservation state و trace |
| LC-18 | تأیید S-ALTERNATE، رزرو، اجرا، مشاهده هزینه آموزشی2 و تاخیر1 | قبل VERIFY، AC=95؛ پس از تأیید مالی AC=97؛ تاییدیه FAT با ثبت مستقل EV85 و PP85، CPI=85/97، EAC=114.1176؛ تعهدهای baseline20/24/28/32 →23/27/31/35 قبل، 21/25/29/33 بعد؛ تأخیر باقی 1 | timeline نسخه، actual/forecast جدا |
| LC-19 | راهکار ناموفق؛ observe remainingDelay=3 | حتی با تأیید مشاهده، recovery=0؛ وصول35؛ نتیجه ناموفق درس سازمانی است نه شکست اعتبار سیستم | lesson و remainingRisk |
| LC-20 | OBSERVE بدون شاهد، VERIFY توسط اجراکننده، سند هزینه تکراری یا خارج WBS/order | رد/انتظار شاهد؛ actual ثابت؛ تکرار تراکنش duplicate نشود | API replay و audit |
| LC-21 | DECLINE / عدم اقدام | دلیل لازم؛ forecast بدون اقدام محفوظ؛ reservation/actual جعلی ایجاد نشود؛ بستن مطابق معیار | state و history |
| LC-22 | LEARN قبل VERIFY، CLOSE پیش از REVIEW | رد؛ پس از VERIFY درس پیشنهادی با شرط کاربرد و decision/observation refs؛ REVIEW مستقل؛ CLOSE، سپس REOPEN حفظ history | negative+positive |
| LC-23 | درس تاریخی LEGACY-S000325-7 و پرونده FAT جدید | topical match با منشأ تاریخی نه identity؛ متن و شرط کاربرد عیناً؛ caseId جعلی ساخته نشود | snapshot archive SHA و search |
| LC-24 | مرور درس در ASSESSED توسط OWNER، گزینه S-ALTERNATE، دلیل و برنامه کاربرد | review version append-only؛ APPROVE freeze مرورهای همان گزینه/assessment؛ درس به تنهایی AC یا پیش‌بینی را تغییر ندهد | knowledge API + approval |
| LC-25 | رد درس، پذیرش بدون plan، گزینه متعلق به پرونده دیگر، lesson خارج scope، stale revision، مرور پس از approval | رد درس با دلیل ذخیره؛ خطا در ورودی نامعتبر؛ عدم تغییر قید سخت و عدم rewrite مرور قبلی | negative tests |
| LC-26 | نتیجه verified پس از پذیرش درس | شمار accepted=1، remainingDelayDays=1؛ valueAttributedToLesson=null و recurrenceReduction=null تا وجود شاهد علی؛ مقایسه صرف با گذشته کافی نیست | metrics provenance |
| LC-27 | Reset آموزشی با اختیار/تأیید، Restart، بازیابی درس تائیدشده از archive؛ resetهای قدیمی | active seed تازه؛ آرشیو درس، scope و provenance محفوظ؛ بازیابی old reset از history؛ lesson غیرمعتبر فقط سابقه نه candidate | file DB و restart |
| LC-28 | چند حادثه همپوشان یک عملیات: delays A=3، B=2، eventGroup یکسان | max=3؛ نه 5؛ DAG propagation یک بار به هر تعهد | grouped forecast pure |
| LC-29 | A=3، B=2 با گروه مستقل | sum=5؛ mixed legacy/new → UNKNOWN؛ چند گزارش legacy max با برچسب سازگاری | version و unknown |
| LC-30 | مشاهده باقی‌مانده پس از approval، سپس تراکنش جدید | original frozen forecast با زمان/نسخه؛ بازسازی نسخه قدیم برچسب RECONSTRUCTED؛ snapshot/forecast قدیمی تغییر نکند | تاریخچه دو نسخه |
| LC-31 | دو تعهد وصول مالی یک رخداد؛ principal40، rate30%، recovery2 | منفعت زمانی=40×.3×2/365 فقط یک بار؛ دو رخداد مستقل=دو برابر؛ ناسازگاری amount/rate/identity نامعلوم | receipt ID و component |
| LC-32 | سبد C-FAT-01 و CASE-P-1405، بودجه10 | 16 ترکیب، 6 شدنی/7 مسدود/3 انتظار شاهد، انتخاب S-ALTERNATE + S-P-1405-LOCAL؛ هزینه4، منفعت6.131506849؛ no-action حاضر؛ read-only، human approval لازم | optimizer JSON |
| LC-33 | بودجه2/0/null | بودجه2 فقط یک انتخاب هزینه2؛ صفر بدون مداخله؛ null WAIT_EVIDENCE؛ نه صفر خودکار | budget basis |
| LC-34 | دو راهکار در بازه یکسان منبع SLOT، سپس بازه چسبیده | overlap block، adjacency pass؛ نقدینگی و موجودی مصرف‌شدنی به صورت aggregate، رزروهای expired خارج hold | shared resource graph |
| LC-35 | اهداکننده شناوری2، هر گزینه delay1.5 | هر گزینه جداگانه feasible؛ مجموع3 > float2 → bundle blocked | donor commitment evidence |
| LC-36 | گزینه‌های هم‌پروژه با ETC مشترک، net negative، maxCombinations=1، tie | overlapping ETC رد؛ no-action preferred برای negative؛ search limit truncated بدون ادعای optimal؛ tie deterministic؛ هیچ write خودکار | optimizer output + input equality |
| LC-37 | browser 4 persona × زبان fa/en × theme × desktop/mobile؛ مسیرهای عملیاتی B01..B08/C01..C06 | صفحه بدون overflow، درستی direction، نقش و action، refresh بعد تغییر، دانش و forecast، عدم افشای scope | screenshot, trace, playwright JSON; فقط واقعی |
| LC-38 | crash/restart، stale snapshot concurrent requests، rollback بعد failure | تراکنش اتمیک؛ حداکثر یکی از stale concurrent write پذیرفته؛ event append-only؛ restart داده محفوظ | database hash + integrity/FK |
| LC-39 | بررسی Main و 48 مرجع قبلی | hash ثابت و بدون تغییر seed تاریخی؛ fixture جدید آموزشی به صورت additive؛ مهاجرت بانک قدیم بدون reset مخرب | git diff, integrity script |
| LC-40 | کل آزمون‌های واحد/API و سناریوهای بالا، اجرای مستقل از تیم طراحی | PASS فقط بر اساس نتایج تازه، 14 مرورگر فعلی BLOCKED تا اجرای واقعی؛ production gate و SAP pilot جدا | rubric و release HOLD/GO |

## ۳. داده و شکاف سناریوها
- fixture موجود برای LC01,02,05–07,09,18,23,24,32 کافی است. source tags DEMO_SYNTHETIC و references منبع حفظ شود؛ فایل‌های historical/read-only تغییر نکنند.
- LC03,04,08,10–17,19–22,25–31,33–38 نیازمند variant جداست؛ اغلب در unit موجود نمونه دارد. variant پیشنهادی فقط clone از seed موجود با patch حداقلی و expected oracle؛ ذخیره seedId/version، provenance، unit، date، فهرست patchها، expected status و digest. اعداد مثال ساختگی معتبر برای تست هستند نه آمار عملیاتی.
- داده کمبود واقعی: زمان واقعی واحد/شیفت، نرخ مالی معتبر، شناسه رخداد مالی و receipt واقعی، مدارک capacity/quality/source cost، اختیارات واقعی HR/AD؛ pilot باید آن‌ها را با مالک و تاییدکننده دریافت کند، نه مقدار فرضی به نام شرکت.
- نقص طراحیِ باز: همپوشانی بین عملیات مختلف در یک calendar outage شناسه واحد ندارد؛ توسعه event interval registry با دامنه operation، event identity، time zone و correlation شرط‌دار؛ تا آن زمان UNKNOWN و ممنوعیت جمع غیرقابل اثبات. حالت partial/cancel/supersede را با append-only action/approval version و مرجع reversal طراحی کن، نه تغییر actual بدون سند. timeout daemon فعلاً خارج demo؛ طراحی scheduler idempotent با UTC و audit، هیچ auto approval. دانش اثر علی و recurrence نیازمند cohort/قبل-بعد همسان و شاهد مستقل؛ absent ⇒ null. کنترل versioned API، محدودیت بهینه‌ساز و audit scope را در قرارداد نهایی ثبت کن.
- برای مرورگر واقعی: ابتدا setup مورد تایید Playwright/Chromium، سپس runner با پوشه evidence اختصاصی؛ 14 blocked فعلی را PASS تلقی نکن. D4 فقط پس از PASS همه معیارهای MUST.
