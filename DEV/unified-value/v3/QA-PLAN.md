# قرارداد آزمون مستقل هسته دموی PVPT v3
Agent QA — ۵ دسامبر ۲۰۲۶؛ دامنه: دموی آموزشی، نه Production. مبنا: منشور rescope و Task Board v3. مسئول QA مالک معیارهای پذیرش و oracle مستقل، نه مالک فرمول‌های پیاده‌سازی است.

## روش و deliverables
- تست مستقل سرویس، ذخیره‌سازی، گردش پرونده و محاسبات با Node test runner: `node --test unit/uvm-v3-integration.test.mjs`.
- اجرای تست واحد هر موتور در کنار suite فوق؛ خروجی واقعی runner و SHA نسخه باید در گزارش Agent هماهنگ‌کننده ثبت شود. Assertionها باید نتیجه مستقل از پیاده‌سازی را بسنجند، نه مقادیر خود سیستم را به آن بازگردانند.
- اجرای هر تست روی حافظه یا DB موقت مجزا؛ بانک تاریخی و Main Page تغییر نکنند. fixtureها آموزشی و با برچسب DEMO_SYNTHETIC، نه ادعای عملکرد واقعی شرکت.
- تست ناموفق، blocked یا NOT_RUN به هیچ وجه قبولی محسوب نمی‌شود. API/browser/UI/Windows و اجرای کامل بانک تاریخی چهار ادعای مجزا هستند؛ تست سرویس به معنی تست UI نیست.
- آزمون unit هر موتور برای edge case، آزمون integration برای روابط cross-object، آزمون E2E مرورگر برای قابلیت قابل‌مشاهده. تست مرورگر فقط در صورت فراهم بودن مرورگر و با شاهد اجرای واقعی.
- UVM-16 و اتصال SAP/PKI/SSO واقعی خارج از معیار release demo.

## سناریوهای کلیدی و اوراکل
| ID | جریان | assertion مستقل | بسته |
|---|---|---|---|
| V3-I01 | پروژه golden / دو دیدگاه | BAC=100، EV=PV=80، AC=95، PP=EVP=80، CP=95، CPI=80/95، CV=-15، SPI=1، EAC=118.75؛ پروژه سالم بدون Issue همچنان در سبد | UVM-02/03/04/05/06 |
| V3-I02 | تغییر تراکنش هزینه/پیشرفت | سند جدید آموزشی باعث تغییر AC و CPI می‌شود، تایید عملیات باعث تغییر PP/EV؛ داده ناموجود به صفر تعبیر نمی‌شود | UVM-03/04/05/09 |
| V3-I03 | اثر شبکه / منبع مشترک | FAT baseline20 + اختلال3 =23؛ جریان downstream 24→27 و collection 32→35؛ بازیابی 2→21؛ منبع FAT با چند تعهد و پروژه مرتبط؛ donor نقض موعد 24→25 در گزینه انتقال | UVM-07/10/13/18 |
| V3-I04 | مسیر چالش و تعهد | شناسه caseId مشترک؛ case/issue/solution/commitment links، ورود top-down به پرونده موجود بدون duplicate؛ ایجاد issue جدید bottom-up با شناسه یکتا | UVM-08/10/11 |
| V3-I05 | گردش کار / تصمیم و مشاهده | ثبت و ارزیابی، مسدود بودن گزینه ناقض قید، رد کاربر غیرمجاز/نسخه stale، تصویب گزینه شدنی، رزرو، اجرا، مشاهده مستقل و درس؛ actual CPI/AC قبل سند معتبر تغییر نکند | UVM-08/09/11/12/13/17/18/19 |
| V3-I06 | ماندگاری، rollback و reset | پس از restart همان شناسه و revision؛ رد تراکنش نامعتبر snapshot را تغییر ندهد؛ reset فقط DB آموزشی | UVM-02/06/08/12/15 |

## مدل داده و traceability
Product → Project/WBS/Order/Operation؛ Operation → Confirmation, CostPosting, KeyResource؛ DAG عملیات → Commitment. Issue به Resource/Operation وابسته؛ یک یا چند Commitment متاثر؛ Solution متعلق به یک Issue؛ Case به Issue/Commitments/Solutions/Decisions/Events/Lesson متصل. Option باید واقعاً همان Issue را هدف بگیرد؛ حل‌کننده cross-issue مردود. یک رخداد مشترک به تعدادی تعهد قابل ردیابی است ولی پول/روز به طور دلخواه جمع نمی‌شود. Candidate/approval/authorization/reservation/execute/observe/verify/learn از هم جداند. علت ریشه‌ای را موتور پیشنهاد و انسان بررسی می‌کند. مشاهده فاقد سند/شاهد، مجوز تغییر شاخص actual را ندارد.

## تست ارتباطی منفی و مرزی
- شناسه نامعتبر/مرجع گم‌شده؛ چرخه DAG؛ تکرار سند، نسخه stale، payload مبهم و actor فاقد مجوز، تصویب بدون شاهد/ارزیابی، گزینه ناشدنی، قید donor، بازه رزرو هم‌پوشان و داده نامعلوم.
- KPIهای مستقل از یکدیگر؛ ارتباط forecast و actual؛ خط مبنای تغییرناپذیر و تمایز PP و EV؛ اسناد آموزشی معتبر به‌جای hardcode.
- snapshot قبل و بعد از خطا یکسان؛ پس از reload/restart وضعیت همان پرونده بازیابی شود.
- آزمایش با چند دامنه: یک واحد، چند واحد و سازمان؛ سطح پیشنهادی به معنی اختیار نیست. نقش شبیه‌سازی شده در UI نباید دسترسی سمت سرور را دور بزند.

## معیار انتشار
قبولی هیچ Gate با این طرح‌نامه اعلام نشده است. D4 زمانی پاس است که همه الزامات must در ماتریس UVM-01…20 (به استثنای UVM-16) با تست مستقل تازه PASS باشند، E2E هر دو مسیر role switch و restart، route/UI/empty/loading/error/theme/locale/device، رگرسیون Main و داده‌ها و دستور startup/reset اجرا شوند. ۴۳٬۲۰۰ نتیجه تاریخی شاهد نسخه سابق است. اجرای subset یا unit فاقد پوشش full demo را باید با صراحت اعلام کرد. SHA، command دقیق، fixture version/hash، محیط، timestamp، expected/actual، exit code و evidence هر failure ثبت شوند.
