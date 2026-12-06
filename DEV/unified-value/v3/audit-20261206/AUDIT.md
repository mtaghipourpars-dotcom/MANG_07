# ممیزی V3 و یادگیری — ۱۵ آذر ۱۴۰۵
مبنا 85f55aa4477b48cd148bc16e064a918477ed3e10. دامنه: منشور rescope و ۲۰ بسته task-board؛ نه استقرار واقعی. وضعیت‌ها: «پوشش آزموده» یعنی معیار هسته با شواهد موجود، نه پذیرش D4؛ «جزئی» یعنی حداقل یک معیار الزام باز؛ «تعویق» خارج از دمو. عدم ادعای پوشش ۱۰۰٪.

## انطباق
| بسته | وضعیت | شاهد دقیق | مانده |
|---|---|---|---|
| UVM-01 | جزئی | ARCHITECTURE.md؛ service.mjs:16–76؛ دو مسیر؛ legacy integrity | قرارداد versioned API و traceability اتمیک همه الزامات، یکپارچه‌سازی Main |
| UVM-02 | پوشش آزموده | store.mjs:130–240؛ integration + seed-upgrade | پذیرش مرورگر restart و reset؛ gate مستقل |
| UVM-03 | پوشش آزموده | economics.mjs:93؛ unit/economics-v3.test.mjs | drilldown مرورگر |
| UVM-04 | پوشش آزموده | economics.mjs:144؛ lifecycle / integration | تأیید واقعی مالی در پایلوت؛ UI |
| UVM-05 | جزئی | economics.mjs:197؛ golden test | API تاریخچه forecast مستقل / مقایسه دوره |
| UVM-06 | پوشش آزموده | portfolio.mjs؛ PORTFOLIO-COVERAGE.json؛ 108 تست | فقط مراجع موجود، نه فهرست جاری واقعی |
| UVM-07 | جزئی | service.mjs:29؛ alert و REGISTER_ISSUE | پیشنهاد خودکار idempotent، ارتباط هشدار به ایجاد پرونده |
| UVM-08 | جزئی | workflow.mjs:157–304؛ lifecycle test؛ trace-by HTTP | UX top-down برای تعهد در معرض خطر بدون پرونده، مرورگر |
| UVM-09 | جزئی | service.mjs:19–27,62–74؛ workflow approve/verify | حالات مستقل partial/failed/cancelled/superseded؛ forecast series |
| UVM-10 | جزئی | resources.mjs:100,182,228,289؛ grid | تفکیک همپوشانی و چند رخداد مستقل؛ service max |
| UVM-11 | جزئی، اصلاح‌شده | workflow LEARN/REVIEW_LESSON؛ historical_lessons؛ GET /api/knowledge؛ knowledge test | پیشگیری از تکرار، تحلیل اثر استفاده مجدد، UI browser؛ reset فعال V3 فقط در history باقی می‌ماند |
| UVM-12 | پوشش آزموده در دمو | access.mjs؛ HTTP؛ unit/uvm-v3-access.test.mjs | هویت تولیدی خارج دامنه؛ field masking کامل بازرسی نشده |
| UVM-13 | جزئی | resources.mjs:228,324؛ reserve service؛ matrix | تصمیم بهینه همزمان چندپرونده، expiry یکپارچه با زمان |
| UVM-14 | جزئی | demo/uvm-v3/index.html؛ UX.md | browser mobile/desktop؛ Main قدیمی ثابت و متصل نشده؛ کامل بودن ترجمه |
| UVM-15 | HOLD | regression.txt؛ scenarios.json؛ گزارش D4 | ۸ آزمون مرورگر BLOCKED در نسخه مبنا؛ Chromium غایب |
| UVM-16 | تعویق | منشور و task-board | پایلوت داده واقعی و SAP |
| UVM-17 | جزئی | workflow.mjs:16–52,225–234 | timeout و override کامل؛ trigger پویا |
| UVM-18 | جزئی | economics.mjs:222؛ resources.mjs:182؛ scenarios.json | تحلیل چند رخداد مالی مستقل و سبد؛ تحقق ارزش مالی مستقل |
| UVM-19 | جزئی | workflow.mjs:225–256؛ L3 quorum test | delegation و timeout و routing واقعی واحدها؛ context QUALITY/FINANCE ثابت |
| UVM-20 | جزئی | access.mjs:7–35؛ demo/uvm-v3/index.html | همه نقش‌ها/۱۰ گام در browser، LTR/RTL و تم |

## سناریوهای اجراشده
فرمان node scripts/uvm-v3-audit-scenarios.mjs در حافظه، داده آموزشی. خروجی گام‌ها، نقش، نسخه، PP/EV/AC/CPI/EAC و موعدها در scenarios.json.
- FAT: P-DEMO-01، I-FAT-01، C-FAT-01، C1-CASH. PP80، EV80، AC95، CPI .842105، EAC118.75 میلیون تومان. موعد تکمیل/تحویل/پذیرش/وصول 20/24/28/32؛ بدون اقدام 23/27/31/35. S-EXPEDITE EAC118، S-ALTERNATE 116 و S-TRANSFER 115 اما blocked donor. تصویب گزینه جایگزین، رزرو، اجرا، مشاهده ۱ روز تأخیر، ثبت سند آموزشی ۲ و تأییدیه FAT. پیش از VERIFY مقدار AC95 و پس از آن 97؛ EV85، CPI .8762887، EAC114.117647 (روش CPI ثابت نه EAC سناریوی مصوب). موعدها 21/25/29/33؛ کسری ۱ روز باقی است. LEARN و REVIEW_LESSON و CLOSE موفق. منفعت پیش‌بینی شده ۳ میلیون تومان هزینه و .065753 میلیون تومان زمان؛ نه منفعت محقق‌شده.
- ثبت از پایین: AUD-NEW روی OP-03-FAT، R-FAT-ALT؛ وصول پروژه سالم P-DEMO-03 از روز۲۰ به۲۲؛ مسیر تعهد C3-CASH به همان AUD-NEW-CASE بدون duplicate.
- شکست راهکار: unit/uvm-v3-knowledge.test.mjs؛ تأخیر باقی‌مانده ۳ روز، وصول۳۵، تأیید مستقل نتیجه ناموفق؛ قبل از VERIFY ثبت درس ممنوع، قبل از REVIEW بستن ممنوع؛ reopen و restart درس حفظ شد؛ query ۵ رابطه.
- ارجاع L3، no-action، conflict donor و stale/self-verify در lifecycle و access tests بازاجرا شده‌اند. سناریوی شکست واقعی شرکت ادعا نشده.

## درس تاریخی
آرشیو workspace.sqlite.gz جدول total_demo_lessons دقیقاً یک رکورد S000325، close=7، observation=6، decision=4 دارد؛ همان رکورد در board-replay-evidence.json final.lessons نیز موجود. بانک سناریوی 43200 جدول lesson ندارد. V3 seed قبلی lessons=[]؛ عدم انتقال confirmed. اصلاح: legacy-lessons.json با متن/شرط کاربرد و approval/observation کامل و SHA-256 منبع؛ import idempotent/read-only به historical_lessons، بدون caseId ساختگی، سابقه V3 تازه در lessons عادی. API GET /api/knowledge با q و by/id (project/resource/issue/commitment/case) با scope؛ آرشیو فقط topical. UI knowledge و مرتبط در case؛ شرط کاربرد در فرم LEARN؛ مرجع شاهد جدید از observation. تست archive restart/reset، عدم ادغام و جستجو؛ مرورگر تأیید نشده. درس‌های ذخیره‌شده در دستگاه کاربر خارج از آرشیو در دسترس نیستند. Reset پرونده‌های فعال V3 را پاک می‌کند (snapshot تاریخچه می‌ماند)؛ بازیابی از تاریخچه reset هنوز UI ندارد. درس‌های جدید این ممیزی در DB آزمون هستند، نه جعل موفقیت در seed. تکرارپذیری با فرمان فوق.

## اولویت اصلاح
P0: D4 واقعی و آزمون UI؛ top-down ایجاد پرونده برای هشدار بدون issue؛ اصلاح بازخورد وضعیت و تاریخچه پیش‌بینی. P1: چند رخداد مستقل/رزرو expiry، اختیار واقعی واحد و تفویض، portfolio optimizer، اجرای کامل حالت‌های راهکار؛ بازیابی درس از تاریخچه reset و احضار درس پیش از تصمیم. P2: اثبات اجرای اقدام پیشگیرانه بر اساس درس و KPI تکرار، پالایش ترجمه. UVM-16 پس از پایلوت.
