# مأمور QA/محصول — بازبینی UVM-15 و UVM-16 و قرارداد پذیرش دموی جامع
مبنا: منشور تأییدشونده Full-featured Demo / Simulated Data, Real Business Logic / Complex Backend, Simple Frontend / One Unified Model, Multiple Perspectives و Task Board v2 در MANG_07. این سند گزارش **طراحی آزمون و ممیزی دامنه** است؛ هیچ اجرای جدید، PASS اجرایی، ارزش مالی واقعی، یا آمادگی تولید ادعا نمی‌شود.

## نقش، وظایف و تحویل‌های عامل
**نقش:** مسئول مستقل قبول یا رد دموی محصول؛ بررسی ارتباط تجربه مدیرعامل و سایر نقش‌ها، منطق پویا، دوام اطلاعات و شواهد.
- تعریف معیار پذیرش رفتاری، نه شمار صفحات یا شمار سناریوها.
- تدوین ماتریس ردیابی ۲۰ بسته به آزمون و شاهد؛ کنترل همپوشانی تست‌های QA با تست واحد عوامل.
- سناریوی ارائه قابل بازاجرا، آزمون‌های منفی و مرزی، رگرسیون طراحی Main، تست persistence و یکپارچگی مبنای واقعی/آموزشی.
- تعریف release gate و خروجی یک‌فرمانی ویندوز/localhost، مسیر fallback بازپخش و محدودیت‌های شناخته‌شده.
- تفکیک معیار دموی کامل از پایلوت/تولید، بدون وابسته کردن دمو به مجوز یا اتصال واقعی SAP.
**تحویل ملموس:** این سند + در فاز اجرای QA فایل‌های پیشنهادی `DEV/unified-value/qa/feature-matrix.csv`، `scenario-manifest.json`، `oracle.json`، `release-report.md`، `evidence/index.json`، `demo-playbook.md`، `smoke-and-reset.md`، خروجی تست JSON/HTML و screenshot در مسیر مصوب. نام‌ها پیشنهادی‌اند و وجود فایل/کد آینده نیستند.

## تعیین دامنه دو بسته
| بسته | حکم | ضرورت دموی کامل | خروجی ملموس دموی هدف | پذیرش | انتقال به پایلوت/استقرار |
|---|---|---|---|---|---|
| UVM-15 | KEEP، ساده‌سازی معیار پذیرش؛ قبلاً ۸ نفرروز | آزمون یکپارچه و پذیرش کامل محصول؛ E2E هر دو مسیر و هر سه سطح، ردیابی شواهد، رگرسیون ظاهر و بانک | ماتریس همه ویژگی‌های لازمه با شناسه تست؛ ۵+۱ سناریوی داستان‌محور؛ تست واحد مالک هر موتور، تست API/UI، گزارش مستقل و command بازاجرا، playbook و reset seed | همه must-have ها PASS یا تحویل ممنوع؛ fixture deterministic/label؛ شناسه مشترک و اثر واقعی داده با مشاهده در UI؛ تصویر و گردش اسناد؛ browser evidence اجباری | ظرفیت تولیدی ۱۰۰ پروژه/۵۰۰ یا ۱۰۰۰ issue، SLA واقعی، load/penetration حرفه‌ای، HA، UAT سازمان؛ به‌عنوان شرط دمو حذف و فقط smoke اندازه‌گیری با dataset سخت‌افزار ثابت نگه‌داری شود |
| UVM-16 | DEFER-PILOT / خارج از مسیر بحرانی دمو، روز دمو=۰ | قرارداد منطقی Project/WBS/Order + posting/confirmation آموزشی و هویت شبیه‌سازی‌شده در UVM-02/04/06/12؛ هیچ connector واقعی برای نمایش لازم نیست | دمو: هیچ ساخت جدید UVM-16؛ تنها کارت مرزبندی non-operational در گزارش انتشار و فهرست ورودی‌های ضروری آینده | release دمو بدون UVM-16؛ عدم ارسال SAP، نبود credential، برچسب «آموزشی» | مجوز خواندن SAP و extract، تطبیق WBS/Order و FI/CO، تأیید صاحب داده، UAT محدود؛ SSO/AD، PKI و سخت‌سازی کامل در استقرار. ۱۰ نفرروز قدیمی فقط تخمین اولیه مهندسی پایلوت؛ انتظار مجوز و پاک‌سازی جدا، برآورد جدید پس از scoping |

**پیشنهاد تخمین UVM-15:** ۵ تا ۷ نفرروز (پیشنهاد برنامه‌ریزی ۶)، به شرط تحویل آزمون‌های واحد و Integration همراه هر بسته، توسعه‌دهندگان رفع خطا را در تخمین خود منظور کنند، reuse اسکریپت‌ها/fixture و عدم ایجاد دموهای موازی. ۱ نفرروز طراحی و oracle، ۲ E2E و integration، ۱ UI/regression، ۱ شواهد/راهنما و ۱ بازآزمون. QA از F0 هم‌زمان شروع کند اما gate نهایی وابسته به ۱۸ بسته دیگر دمو و خود آزمون QA است. شکنندگی محیط مرورگر باید قبل از gate حل شود؛ در ممیزی قبلی ۲۲ blocked بوده، PASS حساب نشوند. زمان نیازمند بازبینی پس از انتخاب stack/fixture نهایی است، نه تعهد زمان.

## ماتریس پذیرش پیشنهادی همه ۲۰ بسته (قبولی واقعی بعد از اجرا)
| ID | شرط ملموس دموی لازم | آزمون حداقلی/اوراکل مستقل |
|---|---|---|
| 01 | معماری واحد، فهرست must/should و قرارداد Main، نمونه شناسه مشترک، دو نمای پروژه بر یک data read-model | contract traceability ۱۰۰٪ must؛ schema/API/version؛ هیچ شرط pilot در release demo |
| 02 | مدل پایدار و مشترک project/WBS/order/resource/commitment/issue/option/case/action/observation/lesson با FK | migrate/reset دو بار، reload/restart، FK orphan و duplicate reject، اثر حفظ snapshot؛ داده اصلی read-only |
| 03 | PP مستقل از وزن بودجه و محاسبه confirmation as-of | تغییر مقدار/وزن عملیات -> PP؛ رد صفر مخرج و داده missing؛ برگشت/duplicate؛ تغییر PP لزوماً EV نشود |
| 04 | Cost ledger آموزشی با واحد/دوره/نسخه و سند/برگشت | جمع ledger به‌طور دستی/decimal؛ رقم هزینه مصوبه AC نیست؛ جلوگیری از دوباره‌شماری/duplicate؛ unknown≠0 |
| 05 | چهار KPI مستقل + PV/EV/AC/BAC، CPI و forecast EAC قابل تغییر | مثال قرمز اقتصادی/سبز زمانی؛ مخرج صفر null؛ EAC و CPI مستقل از هزینه مصوبه؛ تغییر input به UI |
| 06 | fixture آموزشی deterministic متناسب با محصول، منشأ واقعی فقط موارد قابل احراز و label واضح؛ حفظ بانک ۴۳۲۰۰ | reimport idempotent، hash مرجع بدون تغییر، هیچ synthetic به‌عنوان actual واقعی، coverage anchorهای موجود |
| 07 | هشدار اقتصادی/تعهد/منبع -> پیشنهاد Issue و ورود به case مشترک | سه دسته trigger، duplicate/replay و unknown، تغییر forecast بدون تغییر baseline؛ ایجاد Issue نه صرفاً alert |
| 08 | پرونده/گردش واحد با شناسه ثابت از دو ورودی و وضعیت‌های نتیجه | سناریوی معکوس از مورد مشترک، guard و denial، reject/close/reopen با تاریخچه، ذخیره پس از restart |
| 09 | approve/execute/observe داده و نسخه Forecast را پویا کند | اثر پیش‌بینی‌شده در EAC، AC/CPI تنها با سند معتبر آموزشی، مشاهده مستقل، مصوبه immutable، مانده ریسک |
| 10 | گراف وابستگی منابع/تعهدات با مسیر و اثر مشترک | shared FAT/donor، cycle detect، missing propagation؛ اثر مالی رخداد واحد یک بار |
| 11 | درس‌حتماً متصل به outcome/decision/commitment/resource، جستجو هر دو مسیر | جستجوی درس از تعهد و چالش و منبع همان ID؛ نتیجه نامعتبر نباید lesson موفق تلقی شود |
| 12 | تغییر نقش نمایشی با authorization سمت سرور، scope، audit append-only | دسترسی role خارج scope ممنوع، self-verify رد، role تعویض UI بدون انتقال اختیار غیرمجاز؛ عدم نیاز SSO واقعی |
| 13 | مقایسه گزینه، قیدهای قطعی، اثر سبد و رزرو مشترک | no feasible، transfer donor blocked، cash shortfall، overlap concurrent؛ تصمیم انسانی و هیچ auto-posting |
| 14 | دو دیدگاه متداول/ارزش‌محور و UI حرفه‌ای چهار فضای کار | browser E2E دو view همان project ID، drill-down، desktop/mobile، فارسی/انگلیسی، light/dark، loading/empty/error/unknown |
| 15 | گزارش QA، سناریوها و traceability سرتاسری + بسته تحویل | همه mustها با اجرا PASS، release evidence؛ ۲۲ blocked پیشین با اجرا حل یا release hold |
| 16 | خارج از دامنه release demo | در پایلوت واقعی داده مجاز و تطبیق مستقل FI/CO و UAT؛ هیچ blocking بر UVM-15 یا release demo |
| 17 | طبقه‌بندی و ارجاع سه سطح، امتیاز توضیح‌پذیر ساده با شاهد و hard gate | مرز score/unknown، سطح پیشنهادی ≠ اختیار، escalation بالاتر و override دلیل‌دار |
| 18 | مقایسه no-action/option/approved/observed با هزینه/زمان/ریسک/نقدینگی تفکیک شده | oracle ΔEAC، قیمت هزینه جداگانه یک بار، مبلغ وصول ≠ منفعت، delay→cash timing با داده شاهد |
| 19 | تصمیم سلسله‌مراتبی، صف و تأیید چندواحدی، mock صریح | L1/L2/L3، رد و ارجاع، quorum نسخه‌دار ساده، رأی مخالف، actor واقعی‌نمایی نشده؛ بدون PKI سازمانی |
| 20 | سه کارتابل و چهار فضای کار، صف نقش/owner/assessor، فرم روان و ناوبری | گردش نقش‌ها همان caseId، queue مالک، autosave/reload اگر در UI قرارداد شده، focus/error validation و mobile |

## سناریوهای نمایشی قابل آزمون (ورودی آموزشی با source ref)
**این‌ها specification هستند نه داده واقعی، نتیجه اجرای جدید یا سناریوی از قبل ثبت‌شده.** از seed فعلی S000325 و فایل EVM مرجع می‌توان استفاده کرد، اما اثبات ادغام مشترک باید با dataset جدید یکپارچه و oracle مستقل باشد. در داده‌های جدید آموزشی، تولید deterministic توسط Data Steward و نسخه/جدول مرجع تصویب شود؛ اعداد محاسباتی hardcode نشوند.
| شناسه | جریان و بازیگران | شاهد قابل‌مشاهده / اوراکل |
|---|---|---|
| QA-01 | پروژه بدون issue: مدیرعامل دو نمای متداول/ارزش‌محور؛ مالک پیگیری | همان شناسه و تاریخ برش؛ مثال آموزشی BAC=100، EV=PV=80، AC=95؛ CPI≈0.8421، CV=-15، EAC=118.75 با فرض CPI ثابت؛ سبز زمانی فقط با PP/forecast مستقل؛ هشدار هزینه از داده محاسبه نه متن ثابت |
| QA-02 | کارشناس اختلال test_cell ثبت کند → مالک/ارزیاب → L1 در حدود اختیار → تصمیم → اجرا → مشاهده → درس | مسیر پایین به بالا؛ S000325 در بانک فعلی برای مرجع timing (۳ روز، ۲ بازیابی، ۱ باقی)؛ همان caseId و لینک همه تعهدات؛ تغییر ورودی توقف/شناوری نتیجه را واقعاً تغییر دهد |
| QA-03 | مدیرعامل از تعهد در خطر → شناسایی چالش و ارجاع به مالک/کارشناس → بررسی L2 چند واحد → ثبت مصوبه | همان پرونده QA-02 بدون duplicate (برای assertion)، یا fixture مستقل با رخداد shared؛ drill-down و مسیر بالا به پایین تا درس؛ رضایت مالک و ارزیاب مستقل |
| QA-04 | تغییر اولویت/انتقال ظرفیت → L3 تصمیم مدیریتی → گزینه‌های متعدد | نمای no action، تسریع/جایگزین/انتقال؛ donor delivery deadline breached (مرجع S000349) => blocked حتی با اثر مقصد بهتر؛ اختلاف رأی/عدم مجوز/رزرو همپوشان؛ no feasible مسیر معتبر |
| QA-05 | پیش‌بینی EAC، اجرا و مشاهده واقعی آموزشی متفاوت، تأیید مستقل | approved snapshot immutable؛ قبل از شاهد CPI واقعی ثابت؛ پس از ثبت سند/confirmation تغییر محاسبات؛ باقی‌مانده اثر و نتیجه ضعیف/ناموفق؛ درس با provenance؛ تسویه اختلاف پیش‌بینی و نتیجه |
| QA-06 | شرایط منفی و recovery: unknown، مهلت، رد، reopen، restart | داده ناقص بدون ساخت رقم؛ decline/no-action قابل پیگیری؛ session سوئیچ نقش بدون افشای نامجاز؛ بازیابی نسخه بعد از reload+restart؛ اجرای مجدد seed بدون تغییر منبع |
سناریوها علاوه بر E2E اصلی، تست ورودی mutate، edge/negative API، واحد و integration دارند. مقادیر expected مستقل از موتور تولید خروجی ثبت شوند. هر سناریو حداقل یک screenshot از نقاط ورود و خروج، API/DB snapshot نسخه‌دار، ثبت فرمان، commit و شناسه تست/fixture.

## Quality gates متناسب با شعار «دموی کامل، نه Production»
| Gate | خروجی و معیار عبور |
|---|---|
| D0، freeze scope | مصوبه منشور، task board و allowlist، ماتریس ویژگی‌ها و داستان‌های دمو، DB schema/contract؛ هر requirement owner + artifact + test |
| D1، foundation | fixture و provenance ثابت، seed/reset معتبر، اجزای PP/EV/Cost آزموده، ۴ KPI و EAC قابل محاسبه |
| D2، vertical slice | دو مسیر پرونده مشترک، موتور اثر و مداخله واقعی محاسباتی، no-action و approved/observed، تغییر KPI قابل مشاهده یا unknown صحیح |
| D3، role/portfolio/UX | سه سطح/چهار فضا، گیت امکان‌پذیری و رزرو سبد، درس جستجو، دو view، نقش و access واقعی سمت سرور در boundary آموزشی؛ ظاهر Main غیرمجاز تغییر نکند |
| D4، full demo release | QA-01…06 در محیط اجرا + تست‌های واحد/یکپارچه + smoke startup/reset + browser desktop/mobile RTL/LTR/theme؛ هیچ must FAIL/BLOCKED؛ گزارش known limitations؛ PASS همه featureهای مصوب با شواهد تازه |
| P، پایلوت جدا | source read-only SAP/مالی دارای مجوز و reconcile/UAT واقعی؛ اثبات منفعت و تصمیم درباره گسترش؛ بدون پیش‌شرط دمو |
| O، استقرار جدا | enterprise identity/PKI، backup/restore/HA و مانیتورینگ، امنیت و capacity واقعی، rollout/change management |

Gateهای قبلی F0…F5 به‌عنوان تاریخچه محفوظ؛ Gate D0…D4 قرارداد پیشنهادی جدید دمو، نه قبولی اعلام‌شده. تعداد تست واحد یا benchmark صرفاً شاخص کمکی است؛ هر rule must مستقل آزموده شود. ۴۳٬۲۰۰ سناریوی بانک قبلی evidence همان نسخه است، نه پوشش اثبات‌شده برای هسته جدید؛ regression deterministic و نمونه‌گیری طبقه‌بندی‌شده از بانک، سپس بازاجرای کامل فقط اگر قرارداد/معنای بانک یا موتور مشترک تغییر کند. اگر ادعای همه سناریوها در نسخه جدید ارائه می‌شود، اجرای کامل و نتایج جدید لازم است.

## قرارداد evidence/تحویل
`requirement_id, task_id, test_id, phase, scenario_id, fixture_sha256, commit_sha, run_id, exact_command, environment, timestamp, expected, actual, status, artifact_path, owner` .
- Status فقط NOT_RUN/PASS/FAIL/BLOCKED/DEFERRED؛ پایلوت DEFERRED نه PASS؛ موارد blocked demo مانع release.
- در گزارش آمادگی سه وضعیت capability demo / operational data / business benefit جدا. تعداد آزمون، آمادگی واقعی، ROI و امتیاز تحقق هدف اقتصادی در یک درصد تجمیع نشوند.
- One-click/run command برای Windows/localhost در محیطی که در README تعریف می‌شود؛ dependency checks، port/DB path/UTF-8، reset فقط DB آموزشی و تأیید explicit، seed version و rollback. محیط Windows اگر واقعاً قابل اجرا نیست NOT_RUN؛ packaging یا فایل دانلودی معادل آزمون عملی Win نیست.
- شواهد تاریخی دست‌نخورده؛ نتایج جدید با commit و نسخه جدا. no silent merge/deploy.
