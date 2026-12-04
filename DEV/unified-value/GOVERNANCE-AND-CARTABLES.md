# قرارداد هدف PVPT — مدیریت عملکرد اقتصادی و حاکمیت مداخله
تاریخ ۴ دسامبر ۲۰۲۶ | نسخه ۲.۰ طراحی هدف (نه قابلیت موجود). مرجع مأموریت: تأیید صریح کاربر و source-cartables-prompt.txt. قرارداد مکمل TECHNICAL-CONTRACT.md؛ در تعارض با متن پیوست، قواعد اصلاحی این سند مقدم‌اند. Main Page و داده/شواهد تاریخی بدون تغییر.

## ۱. تحلیل مفهومی و حکم
مدیریت عملکرد اقتصادی شامل پایش پیشگیرانه تمام پروژه‌ها و تعهدات (حتی بدون Issue)، کنترل کارایی و پیش‌بینی هزینه/موعد و مدیریت مداخله است. چالش یک ابزار تشخیص/اصلاح انحراف یا فرصت بهبود است، نه هدف مستقل. سه سطح شدت و اختیار تصمیم یکی نیستند؛ شدت بالا به معنی لزوم تصمیم مدیرعامل نیست اگر اختیار حل در واحد موجود باشد، ولی هشدار سازمانی قابل مشاهده است. مشکل کوچک بین دو واحد می‌تواند L2 باشد؛ چالش استراتژیک یا ایمنی L3 حتی با ISS پایین. دو نقطه ورود تعهد و Issue + هشدار EVM به پرونده مشترک با شناسه یکتا. مسئله، گزینه، تعهد، رخداد مالی و پرونده موجودیت مستقل با رابطه چندبه‌چند؛ هیچ نسخه موازی پرونده بر اثر ارجاع ساخته نشود.
## ۲. وضعیت فعلی و شکاف
| الزام متن | شاهد موجود | حکم |
|---|---|---|
| ثبت منبع، Issue، ارزیابی سه بعد/گزینه | demo/app-engine.js:1261–1278,1305–1313,1540–1615 | ثبت آموزشی سفارشی؛ منبع از عملیات، همه داده واقعی احراز نشده |
| مسیر ارجاع | demo/case-governance.js:4–13؛ route خروجی unit/senior/committee/review/monitor | مقدماتی؛ نه ISS وزنی، نه اختیار/پذیرش/ارجاع چندواحدی پایدار |
| اقدام/عدم اقدام | demo/app-engine.js:1164–1212، scenario-lab/run.py:34–73 | محاسبه اثر و قید آموزشی؛ اتصال EAC/AC یکپارچه ناقص |
| چهار فضای کار | demo/total-system/app.js:437–514 | نقش‌های دمو، همان caseId، بدون هویت سازمانی |
| گردش و تاریخچه | server/total-demo.js:12–29,230–297؛ server/workspace-db.js:65–179,548–607 | وضعیت و نسخه مصوبه/مشاهده/رزرو/درس پایدار؛ ارزیابی از بانک ثابت و actor از payload |
| KPI اقتصادی | demo/sap-commitments/model.js:54–62؛ scenario-lab/finance.py:88–103 | مثال آموزشی؛ مدل مشترک و محاسبه پویا برای همه پروژه‌ها مفقود |
| امتیازدهی ISS/IS/SS، نظرات چندذینفعی، quorum، SSO/PKI | قرارداد جدید | اثبات‌نشده؛ نیازمند کد و تست |
## ۳. فرآیند مشترک ۱۰ گام
| گام | مسئول / ورودی | خروجی، کنترل پذیرش | کار |
|---|---|---|---|
| 1 | مسئول منبع/هشدار EVM/مالک تعهد، رخداد و شاهد | پیش‌نویس و گزارش با زمان، منبع، تعهدهای محتمل و شناسه | UVM-07/08 |
| 2 | کارشناس، ارزیابی مقدماتی | تکمیل/تحویل/وصول + اثر هزینه، واحد و range؛ unknown صریح | UVM-17/18 |
| 3 | کارشناس/ارزیاب، بررسی گزینه | عدم اقدام + ترجیحاً ≥۲ گزینه مستقل؛ استثنای مستند no feasible، بدون گزینه ساختگی | UVM-18 |
| 4 | مدیر واحد، دامنه/اختیار و policy | پیشنهاد و تأیید سطح، دلیل، owner، due، نسخه | UVM-17 |
| 5 | مدیران مرتبط یا کمیته | اسناد تکمیلی نسخه‌دار، assignment، پذیرش، نظر و اختلاف؛ بدون بازنویسی شاهد کارشناس | UVM-19 |
| 6 | ارزیاب و تصمیم‌گیر | hard gates، SS و مقایسه، امضای مصوبه/رد یا پذیرش عدم اقدام، snapshot immutable | UVM-13/18/19 |
| 7 | مالک اجرا و کارشناس | رزرو قطعی، دستور، زمان اجرا، هزینه تعهدشده/سند معتبر، وضعیت | UVM-09/13 |
| 8 | شاهد کارشناس و بازبین مستقل | observation و اثر واقعی/نامعلوم، مقایسه مصوب، ریسک باقیمانده، بازتطبیق EVM | UVM-09/12 |
| 9 | کارشناس، مدیر تأییدکننده | lesson مرتبط به observation/decision/commitment/resource؛ نسخه/دامنه؛ رد/اصلاح | UVM-11 |
| 10 | مالک پرونده با مجوز | close با تعهد باز/ریسک پذیرفته‌شده؛ بازگشایی با revision؛ انتشار read model اقتصادی | UVM-08/09/14 |
داده ناقص مانع ثبت هشدار نیست؛ مانع تصویب معتبر اقتصادی است. اگر ایمنی/الزام فوری، اقدام اضطراری فقط طبق policy و ثبت شاهد/مجوز، سپس review. عدم اقدام نیز گزینه واقعی با ریسک پذیرفته‌شده و تاریخ بازبینی است؛ صفر هزینه مداخله به معنی صفر خسارت نیست.

## ۴. سه سطح اختیار، سه کارتابل، چهار فضای کار
| سطح چالش | معیار | اختیار |
|---|---|---|
| L1 درون واحد | یک واحد مسئول، در سقف اختیار، بدون اثر بیرونی/قید سخت نقض‌شده | مدیر واحد |
| L2 چند واحد | اثر/نیازمند تخصیص ≥۲ واحد، یا سقف واحد کافی نیست ولی اختیار مشترک موجود است | مالک پرونده + تأیید حوزه‌های الزامی بر اساس policy؛ نه اتفاقاً اولویت بالا |
| L3 سازمانی | نقض سقف اختیارات مشترک/تعهد استراتژیک/ریسک فراتر از اختیار، درخواست CEO یا قید مصوب | کمیته یا صاحب اختیار تفویض‌شده |
قاعده اولویت: hard L3 > L2 > L1؛ ISS >=7.5 (پیشنهاد L3 برای review)، 4<=ISS<7.5 (پیشنهاد review L2)، ISS<4 ممکن است L1 باشد تنها در دامنه اختیار. دامنه واقعی واحدها مستقل از CrossUnitFactor؛ آستانه‌ها پیشنهاد آموزشی تا تصویب. score ناقص → PENDING_REVIEW و فوریت جدا، هرگز L1 پیش‌فرض. escalation دستی/خودکار درخواست است نه تصویب. supervisor/SLA و جانشین time-bound؛ escalation به دلیل عدم پاسخ یا تعارض. تنزل با تصویب مرجع سطح بالاتر و بازبینی risk/reservation. L1→L3 مستقیم در قید فوری/استراتژیک بدون انتظار سطح ۲. history از سطح/به سطح، actor، دلیل، policyVersion، revision، شاهد، deadline، owner، ack، signature status.

| کارتابل/route پیشنهادی | فضای کار | scope و عملیات مجاز |
|---|---|---|
| /expert | Expert | موارد شخصی/واحد مجاز یا assignment صریح؛ ثبت رخداد، پیشنهاد اثر و گزینه، اجرا فقط طبق مصوبه، مشاهده، درس؛ بدون تصویب/تغییر سند مالی |
| /manager | Owner | تعهدات کل دامنه، حتی سالم و ۲۴/۷۲ ساعت؛ scope، پذیرش مسئولیت، پیگیری اجرا، درخواست شاهد/ارجاع، تأیید در سقف اختیار |
| /manager | Assessor | ارزیاب حوزه؛ اطلاعات تکمیلی، scoring، ظرفیت/کیفیت/مالی، بررسی اثر و شاهد؛ تأیید مستقل در حوزه مجاز، نه خودتأییدی |
| /ceo | Executive | دید کل مجاز و شاخص تجمیعی؛ صف تصمیم فقط موارد نیازمند اختیار؛ committee membership/quorum؛ نمای مدیریتی نه اجرای عملیاتی |
مالک و ارزیاب دو فضای کار در یک کارتابل مدیریت؛ persona انتخابی در دمو فقط نمایشی، RBAC واقعی بر اساس هویت و assignment سمت سرور. کارشناس دامنه واحد/پرونده محول‌شده؛ مدیر داده واحد و موارد بین واحدی مجاز؛ CEO دید سازمانی با محدودیت فیلدهای حساس، نه اختیار نامحدود. مالی صحت هزینه/وصول؛ برنامه‌ریزی موعد/ظرفیت؛ کیفیت/HSE قیود؛ مدیر تصمیم‌گیر تأیید؛ امنیت/IT identity. بده‌بستان اطلاعات با redaction سمت سرور؛ audit read/access مستقل از audit تغییر، حداقل داده و retention، خطای 403 بدون افشای موجودیت.

## ۵. امتیازدهی و مقایسه
ISS اولیه = .25 C+.25 D+.25 R+.15 U+.10 X. هر نمره 0..10 از rubric نسخه‌دار، شاهد و basis؛ C/D از روز تأخیر نسبی به تحمل تعریف‌شده (clip 10*d/tolerance)، R تفکیک مبلغ در معرض خطر و تأخیر وصول با حد تحمل مصوب (مثلاً max دو شاخص نرمال‌شده نه جمع پول و روز)، U از زمان مانده تا آخرین مهلت مداخله (rubric مصوب)، X از تعداد واحد مستقل (rubric مصوب، count جدا). tolerance/وزن/rubric واقعی ناموجود → unknown، نه صفر؛ range خروجی min/max اگر ورودی range. آستانه 4 و 7.5 و وزن‌ها پیشنهادی نسخه‌دار. اثر هزینه در IS و VaR/EAC جدا، hard gate سقف مالی مستقل.
IS ذینفعان = .20 severity+.20 urgency+.20 financial+.15 scope+.15 strategic+.10 irreversibility (برگشت‌ناپذیری، نه برگشت‌پذیری). هر رأی همراه شاهد و نسخه؛ میانگین وزنی با وزن مصوب، انحراف معیار وزنی، اختلاف/نظر مخالف و عدم پاسخ؛ عدم پاسخ حذف خاموش نیست؛ quorum و رأی مستقل لازم. ISS معادل IS نیست و هیچ‌یک مبلغ اقتصادی نیست.
SS = .25 effectiveness+.20 costUtility+.15 feasibility+.15 speed+.10 riskUtility+.10 sideEffectUtility+.05 strategicFit. utility هزینه/ریسک/زمان معکوس با rubric مصوب؛ گزینه infeasible حتی نمره 10 رد، unknown در WAIT_EVIDENCE. وزن‌ها به‌عنوان پیشنهاد دمو؛ مقایسه رتبه فقط با snapshot/version یکسان و complete. اختیار انسانی، دلیل مخالفت، tie-break طبق policy. نمره بالا به معنی ارزش خالص بالاتر نیست.
| شاخص | بدون اقدام | گزینه/مصوب | مشاهده واقعی | تفاوت |
|---|---|---|---|---|
| تکمیل/تحویل | forecast date یا range | forecast date | actual date/evidence | روز بازیابی |
| وصول | تاریخ، مبلغ در معرض خطر | تاریخ/مبلغ مورد انتظار | دریافت تأییدشده | جهت و مبلغ جدا |
| بهای ساخت | EAC0=AC+ETC0 | EAC1=AC+ETC1+SC (فقط اگر SC در ETC1 نیست) | AC و ETC جدید با شاهد | EAC0−EAC1 |
| منفعت زمانی | ارزش زمانی خط مبنا | ارزش زمانی گزینه | منفعت تأییدشده | جدا از اصل وصول |
| CPI | actual EV/AC در تاریخ برش مشترک | CPI forecast با فرض explicit | actual EV/AC جدید | نسبت؛ نه پول |
| ظرفیت | وضعیت رزرو/ساعات | ظرفیت موردنیاز/آزاد | شاهد واقعی | ساعت مستقل |
مالی: منفعت خالص = تفاوت EAC به علاوه منفعت زمانی/منافع مستقل اثبات‌شده؛ هر اثر event id واحد، نه جمع تأخیر همه گره‌ها. عدم‌اقدام، گزینه‌ها، مصوبه و مشاهده مستقل و نسخه‌دار. اثر قطعی/احتمالی/unknown جدا. اثربخشی زمانی = recovered observed / recovered approved اگر مخرج مثبت و counterfactual مشترک؛ اثر هزینه‌ای مشابه؛ score ترکیبی فقط با وزن مصوب و شاخص کامل؛ 85% از «یک روز به جای دو روز» قابل استنتاج نیست.
## ۶. Workflow و ERD تکمیلی
state پایه DRAFT→REPORTED→SCOPED→ASSESSED→APPROVED→EXECUTED→OBSERVED→CLOSED حفظ. DECLINED→CLOSED با دلیل؛ جزئیات substate: INITIAL_ASSESSED/LEVEL_PROPOSED/LEVEL_APPROVED/IN_UNIT_REVIEW/MULTI_UNIT_REVIEW/STEERING_REVIEW/SOLUTION_SELECTED/LESSON_REVIEW. level و state و assignment و outcome/runtime status مستقل. گذار review نیاز شاهد سه بعد یا unknown صریح؛ approve فقط با scope/authority, comparable baseline, feasible, decision rationale و score کامل یا استثنای مصوب policy؛ execute پس از مصوبه/رزرو لازم؛ observe و verify مستقل؛ close بعد lesson review یا رد مستند. rollback با رویداد compensating و reopen revision؛ نه حذف تاریخچه.
جداول تکمیلی adjunct به مدل متحد: case_assignment(case_id,role,scope,user,due,ack,status), level_assessment(case_id,revision,policy_id,ISS components/ranges,approved_level), additional_info(case_id,actor,revision,source), stakeholder_score(case_id,option_id nullable,reviewer,criteria,policy_version,revision), comparison(case_id,option_id,basis_revision,metrics,evidence), escalation_event(case_id,from_level,to_level,reason,owner,ack,at,signature_ref), committee_session(id,policy_id,quorum,agenda), committee_vote(session_id,case_id,member,revision,vote,reason,signature_status), committee_decision(case_id,session_id,option_id,decision_revision,minutes_ref). همه FK و provenance؛ مؤلفه‌های policy و normalization نسخه‌دار؛ no duplicates؛ signature واقعی با PKI معتبر فقط، mock صریح. quorum و قواعد رأی/اعتراض/غیبت از policy تصویب‌شده، اگر سیاست سازمان امضای همه را لازم دانست گیت all signed؛ عدم حضور موجب توقف/ارجاع نه امضای جعلی.
API پیشنهادی /api/uvm/v1: GET /inbox?workspace=; POST /cases/:id/level-assessments, /assignments, /ack, /additional-info, /scores, /escalations, /comparisons; GET /cases/:id/trace; POST /committee/:id/votes, /decisions; GET /executive/portfolio. DACL role+scope+field؛ optimistic revision، idempotency، append audit و outbox atomic. هیچ تغییر Main بدون allowlist.
## ۷. Wireframe و کاربرد
کارشناس: [کارت اقدامات من | ثبت رخداد] → [۱ منبع/تعهد/شاهد/زمان] → [۲ اثر سه‌بعدی/هزینه/گزینه‌ها/ISS preview] → ارسال/پیش‌نویس. Autosave نسخه‌دار سرور؛ inline validation و راهنما؛ [اجرای مصوبه | نتیجه | درس]؛ unknown صریح.
مدیر: [صف پذیرش/مهلت | تعهد 24/72h | هشدار EVM | اجرا]؛ تب Owner / Assessor؛ [پرونده مشترک + شاهد] [Additional Info + review level] [مقایسه و گزینه‌های feasible] [ارجاع/تصویب در اختیار] [نتیجه/درس]. جدول sort/filter و compare chart.
مدیرعامل: [Main موجود بدون بازطراحی] → صفحات جزئیات: (۱) چهار KPI مستقل و پوشش داده، (۲) کارت مداخله اولویت PNR/اثر/اختیار، (۳) مانیتور راهکار، (۴) پروژه/تعهدات، drilldown WBS/Order، (۵) کمیته/صف تصمیم، (۶) دانش/ریشه‌ها. ۶ ویجت هدف در صفحات مربوط، نه افزودن غیرمجاز به Main. CEO مشاهده همه ریسک‌های مجاز، تصمیم فقط مورد نیاز. تجمیع CPI=sum EV/sum AC و SPI=sum EV/sum PV هم‌مبنا/ارز/دوره، پوشش ناقص نشان داده شود؛ PP وزنی با دامنه واقعی؛ موعد وصول/تحویل milestone جدا از PP؛ KPI واحد از نسبت جمع، نه متوسط نسبت‌ها. UI فارسی/انگلیسی، روشن/تاریک، موبایل، keyboard/focus، error/empty/loading/stale. بدون لوگوی غیرمجاز.
## ۸. پذیرش و تست
- ۱۰۰٪ گام‌های ۱۰گانه در حالت‌های مجاز؛ سه سطح و سه کارتابل از همان case؛ no orphan; هر transition audit؛ چهار فضای کار نقش‌محور.
- ISS/IS/SS test مرز 0/4/7.5/10، وزن ناقص، unknown/range، یک/دو واحد، override hard، اختلاف رأی، گزینه infeasible با SS بالا؛ دقت 95% فقط با برچسب مرجع مستقل واقعی؛ در دمو 100% تطابق rule oracle.
- حداقل ۵ E2E: L1 و close؛ L2 و اختلاف نظر/جانشین؛ L3 و quorum/غیبت؛ direct escalation و تنزل/reopen؛ عدم پاسخ/نقص داده/رد گزینه/تعارض رزرو؛ مسیر EVM→case و Commitment→case همان ID. تست‌های منفی self-approval، unauthorized unit، stale revision، bypass API، expiry و missing financial proof؛ compare/export/sort/filter/autosave و reload.
- نمونه پیوست ISS=6.5/IS=7.2/SS=8.2/EAC=98/CPI=.85/Effectiveness=85% بدون ورودی کامل قابل محاسبه نیستند؛ به عنوان expected oracle استفاده نشوند. تست از fixture آموزشی موجود S000325: 3 روز بدون اقدام، 1 روز باقی‌مانده، 2 روز بازیابی؛ بدون مبلغ منبع، منفعت اقتصادی unknown. داده ساختگی جدید ممنوع مگر test vector صریح و برچسب‌خورده، بدون ورود به مستردیتا.
- KPI عملکرد: 1000 challenge <5s dashboard؛ 500 ISS <2s؛ 20 option <1s؛ محیط، dataset و cold/warm/p95 ثبت. تست browser دسکتاپ/موبایل و امنیت مجزا؛ نه ادعای پاس بدون شاهد. Gate عملیاتی با SAP/Finance/SSO/PKI واقعی و UAT مستقل.
## ۹. ردیابی الزامات پیوست
بخش ۱.۲.۱–۱.۲.۱۰ → گام‌های ۱–۱۰ جدول بالا؛ بخش ۲ → UVM-17/19؛ بخش ۳–۴ → UVM-12/14/20؛ بخش ۵ → UVM-17/18/13؛ بخش ۶–۷ → UVM-02/08/09/19؛ بخش ۸–۹ → UVM-15 + آزمون هر کار؛ بخش ۱۰–۱۲ → مدارک، task-board، gate و ممیزی. سند source-cartables-prompt.txt مرجع تاریخی درخواست، نه oracle عددی. هیچ اجرای عملیاتی ادعا نمی‌شود.
