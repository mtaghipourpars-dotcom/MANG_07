# قرارداد طراحی و پذیرش PVPT V3 — پیش از پیاده‌سازی
مبنا ef8a25e7030ef0a153f0f068f91dc4e177ccff82. وضعیت DESIGN ONLY / NOT APPROVED FOR IMPLEMENTATION. هیچ تغییر کد، UI اجرایی یا بانک جاری در این مرحله مجاز نیست. منشور V3 مرجع دامنه، task-board مرجع الزامات پذیرش، قرارداد سه چرخه مرجع بازخورد؛ موارد تولیدی در فاز پایلوت. داده آموزشی با برچسب و منشأ؛ Main تاریخی ثابت.
## تیم و تحویل
| عامل | هدف | خروجی |
|---|---|---|
| A0 Coordinator | سازگاری، کنترل دامنه و تصمیم طراحی | همین سند، ثبت نواقص و gate |
| A1 Requirements | اتمی‌سازی و ردیابی | REQUIREMENTS.md |
| A2 Lifecycle | شبیه‌سازی مسیر و شاخه منفی | LIFECYCLE.md |
| A3 Data | کفایت و provenance و fixture | DATA.md و fixture طراحی |
| A4 Architecture | مدل، API و UI و gap resolution | ARCHITECTURE-TARGET.md |
| A5 QA | oracle مستقل و معیار پذیرش | QA.md |
DAG: استخراج مبنا → تحلیل موازی الزامات/داده/معماری/چرخه/QA → ادغام و مقایسه → gate طراحی → توقف. هیچ عامل مأمور کدنویسی نیست.
## حقیقت مبنا
خروجی read-only makeSeed: 24 محصول، 105 پروژه، 615 WBS، 615 اردر، 623 عملیات، 623 تاییدیه، 105 سند، 43 منبع، 518 وابستگی، 317 تعهد، 26 چالش، 78 راهکار، 26 پرونده، 0 رویداد/رزرو/درس فعال. آرشیو درس S000325 جدا است. 1510 PASS در نسخه ثبت‌شده، 14 مرورگر BLOCKED؛ این اعداد قبولی تمام الزامات نیستند. هیچ وضعیت واقعی جاری شرکت از داده آموزشی استنباط نمی‌شود.
## معماری هدف
یک بانک مشترک، هسته محاسباتی deterministic، facade API versioned، UI نقش محور؛ دو نمای پیشرفت و اقتصاد از یک projectId/period/baseline. SAP منبع مطلوب پایلوت، هیچ posting به ERP. مسیر داده: document/confirmation → order/WBS → operation → dependency → commitment → performance; issue ↔ resource/operation ↔ affected commitment → common case → candidate + independent evidence → authority decision → reservation → execution → observation → verification → lesson → applicability review در پرونده بعدی. سه چرخه همگرا، نه سه بانک.
## قرارداد خروجی راهکار
- حالت lifecycle پرونده از state اجرای گزینه، ریسک تعهد، رزرو، نتیجه و وضعیت درس مستقل. DRAFT/REPORTED/SCOPED/ASSESSED/APPROVED/EXECUTED/OBSERVED/CLOSED؛ DECLINED و reopen با revision؛ طراحی تکمیلی partial/failed/cancelled/superseded در substate، عدم پاک کردن approval.
- top-down بدون علت: investigation provisional، بدون ساخت delay یا resource؛ تایید علت فقط با شاهد و رابطه upstream. هشدار خودکار پیشنهاد، نه ایجاد اثر یا تصویب.
- برآورد در snapshot ثابت، actual از سند مستقل تاییدشده. scope/provenance/period/currency و reversal کنترل. عدم اقدام گزینه مستقل؛ unknown منع ranking.
- forecast نسخه غیرقابل تغییر با زمان، parent revision و method؛ old snapshot بازسازی‌شده با برچسب. تأخیر همپوشان max، مستقل sum، نامعلوم unknown؛ رخداد مشترک وصول فقط یک بار.
- lesson دارای منبع/شرط کاربرد/نویسنده/بازبین و لینک outcome؛ پذیرش یا رد درس در option جدید با دلیل، freeze در مصوبه. تحقق صرفه‌جویی نیازمند شاهد؛ درس ناموفق هم معتبر. حافظه در Reset حفظ.
- اختیار واقعی در دمو از session/scopes/assignment؛ approval نه self-approval، quorum؛ expiry clock سمت سرور و timeout قابل ثبت؛ حذف داده قدیمی ممنوع.
- Portfolio search محدود، shared resource/finance/quality/commitment، donor و no-action؛ ارائه شمارش و حدود جستجو. منع جمع دو ETC هم‌پروژه بدون استقلال و منع رزرو خودکار.
## ماتریس سطح بسته و تصمیم طراحی
| شناسه | lifecycle شاهد / انتظار | راهکار نقص |
|---|---|---|
| UVM-01 | یک baseline، دو view، case مشترک، Main hash | freeze قرارداد API و trace requirement |
| 02 | seed→migration→duplicate→rollback→restart | migration افزایشی و backup؛ fixture جدید بدون تغییر کاربر |
| 03 | تاییدیه leaf→PP→reversal | وزن مستقل و as-of؛ unknown |
| 04 | سند→order/WBS→AC→reversal | حذف گردش داخلی فقط با match؛ دوره و واحد |
| 05 | BAC100 PV80 EV80 AC95→CPI .842105 EAC118.75 | versioned history، method و drilldown |
| 06 | import→compare→reimport→persist | reference provenance و دمو مستقل |
| 07 | تشخیص CPI/موعد→هشدار→پیشنهاد→ثبت | idempotent trigger؛ بدون اثر قبل تایید علت |
| 08 | دو مسیر→caseId→ارزیابی→تصویب→رزرو→اجرا→مشاهده→تایید→درس | UI و API top-down بدون پرونده، منع duplicate |
| 09 | forecast→decision→execute→verified actual→recompute | substate partial/failed/cancelled/superseded و revision |
| 10 | resource graph→overlap/independent→donor→commitment | explicit eventGroup و financialEventId؛ ابهام UNKNOWN |
| 11 | archived lesson→candidate→accept/reject→freeze→outcome→new lesson | بازیابی reset و اندازه‌گیری استفاده، بدون ادعای علی |
| 12 | session→scope→command→audit→restart | field minimization، actor server، stale/forgery denial |
| 13 | دو پرونده→combination→constraint→rank/no action | shared capacity/budget/quality و حد جستجو |
| 14 | overview→project→case→knowledge؛ language/theme | independent V3 route؛ no Main redesign |
| 15 | unit/integration/browser/regression→D4 | 14 blocked فعلی؛ تا actual PASS HOLD |
| 16 | map→approved real sample→read-only SAP→finance review | deferred pilot، نه شرط دمو |
| 17 | score/rubric→authority→escalation | unknown و threshold و timeout بدون auto-approval |
| 18 | without/with→ΔEAC و timing→verify | پول/روز مستقل و no double counting |
| 19 | L1/L2/L3→assignment→quorum→decision | تفویض محدود و successor/expiry؛ no self-approve |
| 20 | چهار فضا/سه سطح→۱۰ گام→reload | browser cross-role و RTL/LTR/dark/light |
## نمونه محاسبات طراحی
Golden FAT: P-DEMO-01, baseline BASE-01-1، I-FAT-01 توقف 3، C-FAT-01، تکمیل/تحویل/پذیرش/وصول 20/24/28/32 → 23/27/31/35. Alternate recover2, after 21/25/29/33؛ AC95 پیش از verify، AC97 بعد از سند آموزشی 2؛ EV85 اگر تاییدیه متناظر ثبت شود. EAC اولیه 118.75، forecast option 116؛ پس از EV85/AC97 EAC114.117647، نه سود محقق. اثر زمان وصول 40×.3×2/365=.065753؛ net forecast3.065753. عدم اقدام و donor blocked در مقایسه حفظ.
Top-down C-TOPDOWN-01 موعد42/finish43، investigation بدون علت هیچ تغییر عددی، confirmation 2 روز → late3. پروژه سالم P-DEMO-03 همچنان در سبد. دانش S000325 با شرط کاربرد ظرفیت/کیفیت؛ پذیرش در مصوبه و مشاهده مستقل؛ اثر علی نامعلوم. مثال سبد 2 پرونده و 10 میلیون تومان، 16 ترکیب، 6 feasible/7 blocked/3 unknown، هزینه 4، net6.131506849؛ بدون تغییر revision.
## Gate طراحی و اجرای بعدی
G0 baseline hash و scope frozen؛ G1 ردیابی تک تک requirement→scenario→fixture→contract→oracle، اگر مبهم HOLD؛ G2 انسجام FK، واحد، زمان، provenance و حالت منفی؛ G3 طراحی role/UX/access/state کامل؛ G4 plan با allowlist دقیق و tests مستقل؛ فقط پس از تایید کاربر ورود به implementation. هر مرحله بعدی regression، evidence و rollback؛ D4 فقط با browser واقعی. هیچ تغییر اجرایی در این مرحله. 

---

# دفتر الزامات اتمی و قابلیت ردیابی — طراحی پیش از پیاده‌سازی

مبنا: منشور DEMO-CHARTER، Task Board UVM-01..20، قرارداد three-cycles/ARCHITECTURE و RELEASE، کد وضعیت ثبت‌شده ef8a25e. این سند طراحی است؛ PASS تاریخی معادل پذیرش تازه یا اثبات پوشش تک تک الزامات نیست. 20 بسته والد (19 دمو + 1 تعویق)، زیرالزام اتمی به شناسه والد متصل است. ستون «شاهد» مسیر کد یا تست کاندید است نه تأیید اجرای جدید. وضعیت C=پیاده‌سازی موجود قابل مشاهده، P=شکاف/بخشی، B=پذیرش مسدود، D=خارج از دامنه. معیار پذیرش هر سطر سناریوی مستقل با ورودی → اقدام → خروجی، منفی، تاریخچه است؛ همه سناریوهای مثبت/منفی بر DB موقت اجرا شوند. منابع واقعی موجود immutable و فرض آموزشی دارای data_class DEMO_SYNTHETIC.

| ID | الزام | شاهد کاندید و وضعیت | داده/چرخه و معیار پذیرش |
|---|---|---|---|
| UVM-01.01 | هسته واحد پروژه و ارزش | service.mjs C | P-DEMO-01→دو نما→projectId/asOf/revision یکسان |
| UVM-01.02 | هر دو مسیر یک پرونده | topdown.mjs, workflow.mjs C | آغاز بالا/پایین→trace-by همان caseId؛ تکرار بدون duplicate |
| UVM-01.03 | حفاظت Main و مرجع | legacy-integrity C | hash قبل/بعد 48 فایل برابر |
| UVM-01.04 | قرارداد API/ERD و traceability نسخه‌دار | ARCHITECTURE.md P | هر ID→entity/API/UI/test؛ API version explicit و backward compatibility |
| UVM-02.01 | schema افزایشی SQLite و FK یکتا | store.mjs C | seed→migration→restart→رد orphan/duplicate→rollback |
| UVM-02.02 | پیوند WBS/Order/operation/confirmation/posting | store.mjs C | سند با operation و order موجود، FK معیوب رد؛ lineage تا project |
| UVM-02.03 | پیوند challenge/solution/case/decision/observation/lesson | store/workflow C | ثبت→نسخه مستقل→trace→restart؛ شناسه بیگانه رد |
| UVM-02.04 | history append-only، تراکنش و reset امن | store.mjs C | ثبت→قطع restart→audit→reset با archive درس؛ rollback خطا |
| UVM-03.01 | وزن فیزیکی مستقل وزن بودجه | economics calculateProgress C | فعالیت با وزن 80/20 و بودجه 30/70؛ PP=80 و EV=30 |
| UVM-03.02 | Plan/Actual as-of و scope | economics C | تاییدیه قبل/بعد تاریخ؛ آینده حذف؛ WBS والد/برگ دوباره‌شماری نشود |
| UVM-03.03 | reversal، تکرار و unknown | economics C | برگشت مستند→مقدار اصلاح؛ سند تکراری/ناقص→رد یا unknown؛ صفر مستقل |
| UVM-04.01 | AC اسناد verified و currency/period | economics aggregateActualCost C | سند 95 + verified 2→97؛ سند تأییدنشده بی‌اثر |
| UVM-04.02 | انتقال داخلی matched و reversal | economics C | matched pair حذف اثر داخلی؛ unmatched مشخص؛ اختلاف ارز رد |
| UVM-04.03 | actual جدا از committed و forecast | economics/workflow C | approve/reserve/execute→AC ثابت؛ verify posting→AC جدید |
| UVM-05.01 | BAC,PV,EV,AC و PP/EVP/CP | economics C | Golden BAC100/PV80/EV80/AC95→PP/EVP=80, CP=95 |
| UVM-05.02 | CPI/SPI/CV/SV/ETC/EAC/VAC | economics C | CPI=.842105, SPI=1, CV=-15, SV=0, ETC=23.75, EAC=118.75, VAC=-18.75؛ مخرج صفر null |
| UVM-05.03 | forecast immutable و نسخه/فرض | forecast-version/store C | revision n→n+1، snapshot قدیم عیناً ثابت؛ reconstructed label برای legacy |
| UVM-06.01 | seed deterministic و provenance | portfolio/seed C | 105 پروژه، 317 تعهد تازه، 6 خانواده؛ import دو بار بدون duplicate |
| UVM-06.02 | بانک مرجع تاریخی read-only | scenario-lab/legacy-integrity C | 43200 سناریو حفظ؛ عدم واقعی‌نمایی داده‌های آموزشی |
| UVM-06.03 | پروژه سالم، منبع مشترک و تنوع نتیجه | portfolio test C | سالم بدون issue دیده؛ تضاد donor و outcome ناقص جدا |
| UVM-07.01 | تشخیص انحراف KPI/موعد از snapshot | service.alerts C | CPI=.8421→هشدار؛ >= آستانه→عدم هشدار؛ unknown→نیاز داده |
| UVM-07.02 | trigger همه انواع و rule/version | service.alerts P | CV/موعد/عدم دسترسی/unknown→شناسه rule version و علت قابل ردیابی؛ تعریف policy پیش از کد |
| UVM-07.03 | Draft پیشنهادی idempotent بدون علت جعلی | topdown.mjs P | تعهد C-TOPDOWN-01→پرونده provisional؛ خودکار trigger پیشنهاد همه هشدارها هنوز قرارداد لازم |
| UVM-08.01 | lifecycle وضعیت و revision | workflow C | DRAFT→REPORTED→SCOPED→ASSESSED→APPROVED→EXECUTED→OBSERVED→CLOSED |
| UVM-08.02 | شاخه رد/no-action/reopen | workflow C | ASSESSED→DECLINED→CLOSED؛ reopen تاریخچه قبلی را بازنویسی نکند |
| UVM-08.03 | ثبت چالش پایین به بالا با منبع | workflow C | operation/resource معتبر→ثبت→trace تعهد متأثر؛ منبع نامربوط رد |
| UVM-08.04 | مسیر تعهد در خطر با علت unknown | topdown C | C-TOPDOWN-01→UNCONFIRMED و delay/resource null→تأیید شاهد→همان caseId |
| UVM-08.05 | ارزیابی و guard اجرای مصوب/رزرو | workflow C | اجرای قبل approve یا رزرو لازم رد؛ revision stale رد |
| UVM-09.01 | مصوبه نسخه forecast بدون تغییر actual | service/forecast C | EAC پیش‌بینی و موعد نسخه‌دار؛ AC95 ثابت |
| UVM-09.02 | verify مستقل و AC/EV/EAC جدید | lifecycle C | مشاهده هزینه2/تأییدیه5→پیش از verify ثابت، بعد AC97 EV85، ریسک باقی |
| UVM-09.03 | اجرای جزئی/شکست/لغو/جایگزینی | workflow P | partial/failed سبب انحراف واقعی نه closure خودکار؛ cancel/supersede با حفظ نسخه و release رزرو؛ state transition contract تکمیل |
| UVM-10.01 | DAG/CPM و float بحرانی | resources graphImpact C | مسیر موازی با float؛ cycle رد؛ تغییر downtime→موعد جدید |
| UVM-10.02 | منابع و ظرفیت مشترک donor | resources C | انتقال ظرفیت→تأخیر پروژه اهداکننده→مسدود |
| UVM-10.03 | همپوشان max، مستقل sum | forecast C | 3/2 روز same eventGroup→3؛ independent→5؛ mixed legacy→unknown |
| UVM-10.04 | همبستگی تقویمی چند عملیات | forecast P | رخداد واقعی مشترک در دو عملیات سری/موازی باید فقط اثر مجاز شبکه داشته باشد؛ نیاز interval-event ID و قاعده calendar، عدم حدس |
| UVM-11.01 | ثبت درس مبتنی بر مشاهده و مصوبه | workflow C | verify→lesson draft→review independent→verified؛ پیش از verify رد |
| UVM-11.02 | بازیابی درس و شرط کاربرد | knowledge C | S000325→match موضوع FAT با provenance؛ عدم ادعای FK جعلی؛ query معکوس |
| UVM-11.03 | بررسی درس در گزینه امروز و freeze | knowledge/workflow C | ACCEPTED+plan یا REJECTED+rationale→approve selected option review snapshot؛ اثر مالی خودکار صفر |
| UVM-11.04 | آرشیو Reset و restart، حفظ شکست | store/knowledge C | failure→lesson verified→reset→archive→restart→reuse |
| UVM-11.05 | اثر استفاده مجدد و کاهش تکرار | knowledge P | baseline counterfactual و observation independent؛ عدم شواهد→null؛ KPI reuse≠saving |
| UVM-11.06 | یادگیری به عملکرد بازگردد | three-cycles UI P | درس→check/plan→تصمیم→verify→درس جدید و update forecast؛ automation پیشگیرانه هنوز تعهد نشده |
| UVM-12.01 | scope سرور و persona آموزشی | access/contract/http C | actor forged/role conflict/cross-scope→403/404؛ scope خواندن/نوشتن |
| UVM-12.02 | self approval/verification منع | workflow C | نقش/شناسه عامل قبلی→رد review مستقل |
| UVM-12.03 | revision و audit append-only | store/workflow C | stale revision رد، restart history ثابت |
| UVM-13.01 | no-action در رتبه‌بندی | resources/portfolio-optimizer C | بدون گزینه شدنی→no action، zero baseline نه صفر داده مفقود |
| UVM-13.02 | قیود پیش از ranking و tie deterministic | optimizer C | high score infeasible رد؛ unknown not ranked؛ tie stable |
| UVM-13.03 | shared capacity و expiry | resources/governance C | overlap reject، adjacent accept، deadline گذشته invalid؛ ISO و روز نسبی جدا |
| UVM-13.04 | ترکیب چندپرونده بودجه/اثر donor | portfolio optimizer C | 2 پرونده 16 ترکیب؛ سقف10، هزینه4، net6.1315 M_TOMAN پیش‌بینی |
| UVM-13.05 | bounded search و هزینه مشترک | optimizer C | max8، truncate label؛ مشترک ETC پروژه بدون تفکیک رد؛ read-only |
| UVM-14.01 | دو نمای شاخص هم‌مبنا و drilldown | index.html P | projectId/asOf/revision یکسان؛ تغییر شاهد→نمای actual جدید؛ browser مسدود |
| UVM-14.02 | loading/error/empty/unknown | index.html P | خطای server، نبود داده، null→label مناسب؛ browser مسدود |
| UVM-14.03 | RTL/LTR/light/dark/responsive | browser harness B | ابعاد موبایل/دسکتاپ، زبان، تم، خوانایی؛ Main unchanged |
| UVM-15.01 | Unit/Integration مستقل | 1510 historical C | بازاجرای کامل و oracle مستقل؛ هیچ fail |
| UVM-15.02 | D4 واقعی همه مسیرها | QA 14 BLOCKED B | Chromium نصب در محیط مجاز→B01..B08,C01..C06→PASS کامل، نه fallback fake |
| UVM-15.03 | startup/restart/reset و source hash | QA P | یک فرمان اجرا، DB موقت، reset درس محفوظ، SHA هسته/UI یکسان |
| UVM-16.01 | SAP/SSO/داده واقعی پایلوت | charter D | مستند اتصال آینده، هیچ credentials یا write ERP در دمو |
| UVM-17.01 | ISS/IS/SS و unknown | workflow C | حاشیه 4,7.5، unknown range؛ شدت مستقل از اختیار |
| UVM-17.02 | authority tier و override | workflow/governance C | ISS بالا L1 ممکن؛ دو واحد کم ISS L2؛ hard L3؛ دلیل override |
| UVM-18.01 | EAC no-action/action هم‌مبنا | economics evaluateEconomicOption C | EAC0=AC+ETC0 و EAC1=AC+ETC1+SC اگر جدا؛ SC دوباره نشود |
| UVM-18.02 | منفعت زمان وصول نه اصل پول | forecast collectionTiming C | مبلغ40/نرخ.3/بازیابی2→0.065753 M_TOMAN؛ مشترک event یک بار، مستقل جمع، unknown صریح |
| UVM-18.03 | جدایی forecast و realized | economics/workflow C | پیشنهاد/مصوبه اثر predicted؛ ثبت actual فقط verified؛ سود تحقق یافته نیاز شاهد |
| UVM-19.01 | L1/L2/L3 و unit routing | governance/workflow C | تک واحد، چندواحد، خارج اختیار؛ scope تعیین مسیر؛ نه امتیاز صرف |
| UVM-19.02 | delegation/successor/timeout | governance C | invite→ACK→expiry→جانشین یا escalation؛ revoked access؛ زمان server |
| UVM-19.03 | کمیته و رأی/دلیل | workflow C | L3 quorum مستقل؛ رأی مخالف محفوظ؛ بدون quorum/دلیل/شاهد رد |
| UVM-19.04 | scheduler مهلت | governance P | timeout فعلاً فرمان انسانی؛ طراحی future scheduler idempotent با clock server، خارج از شرط حداقلی دموی دستی |
| UVM-20.01 | 3 سطح کارتابل، 4 workspace | access/index P | Expert/Owner/Assessor/Executive، inbox scoped؛ UI browser باز |
| UVM-20.02 | ثبت ساده و فرم‌های typed | index P | هر نقش گام مجاز، ثبت ≤2 صفحه، advanced JSON فقط استثنا؛ پذیرش کاربر |
| UVM-20.03 | 10 گام و دو ورودی یک شناسه و persistence | browser B | demo end-to-end هر نقش، reload/restart و evidence screenshot |

## چرخه پذیرش هر شناسه
1. ثبت requirement با version, owner, source و acceptance ID؛ حالت OPEN.
2. قرارداد و ورودی fixture نسخه‌دار؛ reviewer مستقل oracle قبل از اجرا تأیید؛ حالت DESIGN_READY.
3. dry-run منطقی بر داده آموزشی؛ مثبت، منفی، مرزی، unknown، تکرار و restart حسب ماهیت؛ خروجی expected و پیش‌شرط. این مرحله فقط design, نه ساخت برنامه.
4. در فاز بعد اجرای actual، ثبت expected/actual، revision/hash، log، role و verdict PASS/FAIL/BLOCKED. هر خطا defect ID به همان requirement.
5. اصلاح محدود با migration غیرمخرب و تست بازگشت همه scope؛ gate مستقل، نه صرف شمار تست؛ وضعیت ACCEPTED تنها با شواهد.
6. تغییر الزام → نسخه جدید و invalidation شاهد قبلی؛ تاریخچه قبلی حفظ. UVM16 DEFERRED به معنی PASS نیست.

## تصمیم‌های طراحی لازم قبل از پیاده‌سازی
- تفکیک «چالش محتمل» از «علت تأییدشده»، policy version و idempotent key برای trigger پیشنهاد؛ هیچ اثر مالی قبل از شاهد.
- اجرای partial/failed/cancelled/superseded و reservation release باید جدول transition کامل با guard و audit داشته باشد؛ وضعیت نتیجه جدا از وضعیت پرونده، no-action مستقل.
- همبستگی outage سراسری با event ID و بازه زمانی و تقویم؛ اگر رابطه معلوم نیست null. داده تاریخی unclassified را overwrite نکنید.
- نتیجه درس: ثبت reviewId در مصوبه و outcome؛ کاهش تکرار با denominator و دوره هم‌مبنا و شاهد مستقل؛ عدم شواهد null؛ عدم ادعای causal از صرف acceptance.
- مهلت و جانشینی: scheduler اگر به دامنه افزوده شد، command idempotent و optimistic revision، بدون auto-approval؛ اکنون مسیر دستی دمو پذیرفتنی است.
- نسخه API و traceability اتمیک، UI visual/main baseline و D4 واقعی باید پیش از پذیرش تعریف و سپس اجرا شود؛ محدودیت ابزار فعلی BLOCKED.

---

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

---

# طرح داده آزمون یکپارچه — پیش از پیاده‌سازی V3

## D-01 مبنا و مرز اعتبار
مرجع: server/uvm-v3/seed.mjs، portfolio.mjs، store.mjs و unit/uvm-v3-*.test.mjs. نسخه آموزشی ۱۰۵ پروژه و ۳۱۷ تعهد؛ ۲۴ مدل محصول و منابع پنج‌گانه. ارقام این سند *فرضیه آموزشی* و نه وضعیت واقعی پارس هستند. کاتالوگ PUBLIC_VERIFIED به تنهایی هیچ تخصیص/تعهد یا مبلغ واقعی را ثابت نمی‌کند؛ داده واقعیِ فاقد شاهد UNKNOWN/INTERNAL SOURCE REQUIRED است. داده‌های پیشنهادی زیر فقط تعریف fixture طراحی‌اند؛ نه بارگذاری DB یا کد اجرایی.

## D-02 مدل و اصول اعتبار
| موجودیت | الزام اعتبار |
|---|---|
| Product/Project | شناسه یکتا، محصول موجود، واحد مالک، تاریخ برش، baseline ثابت، BAC و واحد پول |
| WBS/Order/Operation | هر عملیات متعلق به پروژه و WBS/Order همان پروژه؛ وزن و بودجه غیرمنفی؛ وزن فیزیکی مستقل از مبلغ EV |
| Confirmation/Posting | تاریخ و منبع، verified، مقدار/سند یکتا، برگشت با اشاره به سند اصلی؛ نامعلوم صفر نیست |
| Resource | شناسه، نوع، مالک، ظرفیت، واحد متناسب، زمان دسترسی و صلاحیت |
| Dependency/Commitment | گراف بدون چرخه؛ موعد و operation معتبر؛ وصول با financialEventId در صورت تعدد |
| Issue/Case/Solution | منبع به همان عملیات متصل، case و issue مشترک، رابطه رخداد صریح، گزینه به issue، ETC بدون/با اقدام و هزینه مستقل |
| Approval/Reservation/Observation | نسخه، نقش، دلیل، شاهد؛ رزرو زمان‌دار با ظرفیت و عدم تعارض؛ مشاهده به تصمیم؛ تأیید مستقل |
| Lesson/KnowledgeReview | درس به مصوبه و مشاهده؛ نسخه منجمد در تصمیم؛ applicability و دلیل؛ عدم جعل رابطه هویتی |
| History/Archive | append-only؛ شناسه پیشین و منشأ حفظ شود؛ بازسازی قدیمی با برچسب RECONSTRUCTED |

تمام رکوردهای آزمون جدید data_class=DEMO_SYNTHETIC، source_system=PVPT_DESIGN_TEST، source_reference=design-fixtures/<ID>، source_owner=QA، as_of=2026-12-01، quality_status=TEST_FIXTURE، confidence=null. تاریخ نسبی برنامه با UTC مهلت اختیار مخلوط نشود. مبلغ M_TOMAN و نرخ اعشاری سالانه؛ هیچ جمع چندارزی بدون نرخ/تاریخ مجاز نیست.

## D-03 پوشش داده موجود
| Fixture | شواهد پوشش | وضعیت |
|---|---|---|
| P-DEMO-01/I-FAT-01/C-FAT-01 | BAC100/EV80/AC95، چهار تعهد، ۳ گزینه؛ FAT20→23، CASH32→35؛ جایگزین 2 روز بازیابی، انتقال ظرفیت donor مسدود | کافی برای چرخه اصلی، شاهد جدید را جدا تولید کنید |
| P-DEMO-02/C2-DEL | منبع مشترک FAT با موعد24؛ گزینه انتقال، ۱ روز افزایش | کافی برای donor |
| P-DEMO-03/C3-CASH | پروژه سالم بدون پرونده، وصول روز20؛ ثبت چالش آزمون دو روز→22 | کافی برای سلامت و شروع پایین‌به‌بالا |
| P-1395/C-TOPDOWN-01 | تعهد آموزشی بدون چالش، موعد42، خط مبنا43، ریسک1 | کافی برای شروع بالا‌به‌پایین؛ در بانک تازه موجود، بانک فعلی کاربر نباید خودکار بازنویسی شود |
| CASE-P-1405 + C-FAT-01 | ۱۶ ترکیب، بودجه10، ۶ شدنی/۷ مسدود/۳ نیازمند شاهد؛ هزینه4، ارزش تخمینی6.131506849 | کافی برای شبیه‌سازی سبد محدود |
| LEGACY-S000325-7 | یک درس تاریخی FAT با شرط کاربرد، نسخه تصمیم4/مشاهده6/close7 | کافی برای موضوع دانش، نه اثبات واقعی کاهش تکرار |
| tests forecast/governance/optimizer | همپوشانی و مستقل، وصول مشترک، مهلت UTC، تخصیص، reset، role/negative | بخش عمده موجود؛ سناریوی browser هنوز NOT ACCEPTED |

## D-04 پیشنهاد بسته داده‌های مکمل (مستقل از seed رسمی)
هر baseline از makeSeed با clone مستقل شروع شود؛ تغییرها فقط روی کپی هر سناریو اعمال شوند. شناسه TEST-* خارج از شناسه مرجع. سناریوهای زیر design oracle مستقل دارند و نباید به یک DB عملیاتی واحد به صورت هم‌زمان تزریق شوند. اجرای طراحی در ذهن/جدول، نه اجرای کد.

| شناسه | تعریف داده یا تغییر نسبت به fixture | خروجی مورد انتظار |
|---|---|---|
| DF-01 | I-FAT-01 eventGroup=OUTAGE-A; TEST-I-OVERLAP با همان resource/operation/project و delay5، group OUTAGE-A؛ TEST-I-INDEPENDENT با delay2 group SETUP-B، بدون case فعال | delay=max(3,5)+2=7؛ تکمیل FAT27، تحویل31، پذیرش35، وصول39؛ رفع گزارش سه‌روزه به تنهایی وصول39 را تغییر نمی‌دهد |
| DF-02 | clone DF01 و حذف eventGroup گزارش overlap | مجهول، نه جمع یا صفر؛ رتبه‌بندی نیازمند شاهد |
| DF-03 | C1-CASH و TEST-CASH-DUP همان پروژه و op، هر دو financialEventId=TEST-RECEIPT-A، amount40، annualRate=.3 | بازیابی2 روز، ارزش زمان وصول فقط یک بار 40×.3×2/365=.0657534246575؛ eventId متفاوت دو برابر؛ اختلاف مبلغ یا نبود eventId در وصول متعدد → UNKNOWN |
| DF-04 | S-P-1405-LOCAL resourceId=R-FAT-ALT,start20,end21,quantity1,unit=SLOT؛ S-ALTERNATE موجود همان بازه | در سطح فردی شدنی، ترکیب مسدود؛ انتقال start/end به 21/22 مجاز |
| DF-05 | بودجه سبد 2، null، 0 بر همان دو case | 2 فقط یک مداخله؛ null WAIT_EVIDENCE؛ 0 no-action بدون هزینه |
| DF-06 | TEST-RES-EXPIRE روی R-FAT-ALT qty1 SLOT، [20,21)، case C-FAT-01، expiresAt=2026-12-05T09:00:00Z؛ تست clock 08:59:59 و 09:00:00؛ نوع زمان نسبی 9 را در clone دیگر | پیش از موعد ظرفیت پر؛ در موعد آزاد؛ بدون clock متناظر UNKNOWN؛ هیچ رزرو واقعی ایجاد نمی‌شود |
| DF-07 | TEST-POST-VERIFIED به P-DEMO-01 WBS-01 ORD-01 مبلغ2، kind SOURCE، تاریخ برش؛ فقط پس از VERIFY؛ مشاهده remainingDelayDays=1 | پیش از تأیید AC95، پس از AC97؛ سند تکراری/نامعتبر رد، لاگ و نسخه ثابت |
| DF-08 | بررسی درس قدیمی legacy:LEGACY-S000325-7 برای S-ALTERNATE، دلیل و برنامه کاربرد؛ رد همان درس برای S-EXPEDITE | approval فقط بررسی گزینه منتخب را freeze کند؛ اثر اقتصادی منتسب به درس=null؛ رد دلیل لازم؛ نقش خارج اختیار یا revision قدیمی رد |
| DF-09 | اجرای ناموفق با delay باقی‌مانده3؛ TEST-LESSON-FAIL پس از VERIFY و review مستقل، close، reopen، Reset، restart | درس معتبر حتی با نتیجه ناموفق؛ وصول35؛ حفظ سابقه lesson به تصمیم/مشاهده؛ حفظ در آرشیو؛ قابلیت بازبینی |
| DF-10 | دو پرونده مستقل روی یک پروژه با ETC کل پروژه، بدون تفکیک دامنه | ترکیب OVERLAPPING_PROJECT_COST_BASIS blocked؛ فقط بعد از سند دامنه مستقل می‌توان طراحی اقتصادی تفصیلی را توسعه داد |
| DF-11 | بودجه کافی ولی همه گزینه‌ها qualified=false؛ سپس unknown evidence | no feasible intervention؛ در حالت unknown انتظار شاهد؛ عدم تصویب و ارجاع انسانی |
| DF-12 | موعد یا ظرفیت نامعلوم، تأییدیه یا سند مالی بدون verified، هزینه چندارزی بدون نرخ | هر KPI مرتبط UNKNOWN و دلیل مشخص؛ هیچ مقدار نامعتبر جایگزین صفر نشود |

## D-05 داده‌های مفقود برای فاز تولید و پایلوت
جدول نمونه‌سازی واقعی نمی‌شود: قرارداد/موعد/مبلغ مصوب، ظرفیت و شیفت واقعی، اسناد SAP FI/CO/PP/PS با کلید مرجع و cut-off، قواعد اعتبارسنجی مالی و مجوزهای رسمی، نرخ هزینه پول مصوب مالی، زمان‌بندی UTC/تقویم صنعتی، رخدادهای مشترک بین عملیات با evidence calendar، تفکیک ETC، داده طولی برای انتساب اثر درس. برای داده طولی، هر episode دارای exposure در شرایط مشابه، intervention، شاهد قبل/بعد و confounder است؛ بدون نمونه کافی و counterfactual اثر علت‌ومعلولی گزارش نشود.

## D-06 Gate داده
پیش از کدنویسی: فهرست fixtureها/نسخه/hash، mapping الزام→سناریو→fixture→oracle، یکتایی/FK، کنترل DAG، تطبیق مبلغ و واحد، تفکیک تاریخ نسبی و UTC، ثبت برچسب synthetic، عدم تغییر fixture واقعی و Main. هر منفی invalid-input صرفاً payload آزمایشی است و نباید persisted شود. تست run تازه بعداً در فاز مجاز پیاده‌سازی؛ PASS تاریخی 1510 به منزله پذیرش fixture طراحی جدید نیست. D4 مرورگر همچنان HOLD تا اجرای واقعی.

---

# طراحی معماری مقصد V3 — قبل از پیاده‌سازی
مبنا: شاخه demo/uvm-v3-core، commit ef8a25e7030ef0a153f0f068f91dc4e177ccff82 طبق ثبت مرحله قبل؛ شواهد موجود در pvpt-cycle-v3. سند پیشنهادی است؛ هیچ کد، داده اجرای جاری یا Main در این مرحله تغییر نمی‌کند. 1510 آزمون واحد/HTTP قبلی و 14 آزمون browser BLOCKED، نه قبولی D4.

## A. قرارداد معماری سه چرخه
- SoR فعلی فقط SQLite آموزشی و fixture مرجع؛ SAP S/4HANA 2022 on-prem مقصد پایلوت UVM16، read-only در فاز اول و بدون ادعای موجود بودن API. نگاشت SAP و تایید مالی بعد از دسترسی واقعی.
- لایه داده و قیود مستقل؛ موتور اقتصاد، dependency/forecast، optimizer و دانش pure یا transactional؛ API façade نقش‌محور؛ UI مصرف‌کننده snapshot.
- چرخه عملکرد: ثبت پیشرفت/هزینه/تعهد/منبع → محاسبه انحراف → علامت ریسک بر اساس داده، نه استنتاج علت.
- چرخه مداخله: خطر یا چالش → پرونده یکتا → تشخیص مستند → گزینه و قیود → تصویب انسانی → رزرو معتبر → اجرا → مشاهده → بازبینی مستقل → ثبت نتیجه → بستن.
- چرخه یادگیری: نتیجه مستقل → درس همراه شرط کاربرد و شاهد → review مستقل → تطبیق درس در پرونده بعدی → پذیرش/رد و دلیل → برنامه کاربرد در گزینه → freeze بررسی در نسخه مصوبه → ثبت اثر راستی‌آزمایی‌شده و برگرداندن آن به عملکرد.
- معیار موفقیت چرخه: زنجیره trace واقعی و عدم جعل صرفه‌جویی؛ نتیجه کاربرد درس در KPI اقتصادی فقط با شاهد معتبر و counterfactual مستقل؛ نرخ کاربرد ≠ نرخ موفقیت ≠ ارزش منتسب.
- واحد داده ثابت: currency M_TOMAN یا واحد صریح؛ زمان تقویمی UTC برای governance و relative day برای مدل برنامه، بدون تبدیل ضمنی. unknown هرگز صفر نیست. همه منبع‌ها، کلاس داده، نسخه، تاریخ برش و سطوح اعتماد صریح.

## B. مدل مقصد، کلیدها، قیود و مرز موجود
| Entity/Relation | کلید/رابطه و قید مقصد | وضع فعلی و تغییر طراحی |
|---|---|---|
| Product/Project/WBS/Order/Operation | ID ثابت؛ پروژه همه فرزندان سازگار؛ operation type/sequence/duration | موجود؛ تمام خانواده‌های محصول و دید پروژه سالم باید مستقل آزمون شوند |
| Evidence/Confirmation/Posting | source ID، زمان ثبت/اجرای موثر، کلاس، hash اختیاری، reviewer؛ اصلاح با سند معکوس/نسخه جدید | موجودیت فعلی موجود؛ قرارداد evidence ID و قیود duplication و cutoff دقیق شود |
| Resource/Reservation | منبع owner/type، capacity/interval/unit؛ رزرو option+case، begin/end، expiry، state، نسخه | موجود؛ expiry UTC مستقل از relative day، رزرو اتمیک پایگاه؛ منع overbooking |
| Commitment | ID، project/operation، نوع، baseline deadline، amount/currency/financialEventId، status | موجود؛ cutoff و event identity صریح، تعهد بدون چالش مستقل |
| Issue | issueId، operation/resource، causeStatus، evidence، eventGroup، delay | موجود؛ cause موقت null، بدون تغییر forecast تا شاهد؛ تقویم correlation میان عملیات هنوز نیازمند طراحی |
| Case | caseId، issueId یکتا در چرخه فعال، links commitment/solution، state/revision، unit | موجود؛ duplicate retry idempotent، بازگشایی نسخه دار، تاریخچه ثابت |
| Option/Assessment | solutionId/issueId، اثر/هزینه/منابع، فرض‌ها، score و hard gate؛ assessment revision | موجود؛ override فقط داده غیرسخت، در تغییر ورودی invalidate شود |
| Decision/Reservation/Execution/Observation | تصمیم frozen شامل input snapshot، گزینه/قید/نظر دانش؛ execution و observation مستقل | موجود؛ partial/failed/cancel/supersede را به transitionهای صریح اضافه کنید؛ actual بدون تایید مستقل ممنوع |
| ForecastVersion | ID/revision/asOf/modelTag/projectId، reconstructed/original distinction، immutable values | WP04 موجود؛ مقایسه بین سناریو و نسخه فعلی با timestamp و مدل |
| KnowledgeLesson/KnowledgeReview | lessonId+version، topic، applicability/evidence/author/reviewer، source/relation؛ review(caseId, optionId, lessonId, rationale, plan), frozen approval | WP03 موجود؛ آرشیو legacy بدون FK جعلی، reset archive append-only؛ assessment بعدی lesson outcome با evidence مستقل |
| AuthorityAssignment | case/persona/unit/start/due/status/successor، actor و effective scope | WP05 موجود؛ timeout manager command فعلی؛ scheduler فقط در فاز بعد و هرگز تصویب خودکار |
| PortfolioRun | input revision/cutoff، candidate scope، constraints، fundingBudget، clock، search limit، optimality/truncation indicator، outcome | WP06 محاسبه read-only؛ پیشنهاد ثبت audit run در صورت نیاز، نه تغییر پرونده یا تصویب |
| LearningImpact | source lessonVersion → application review → decision → outcome؛ qualified comparison/evidence؛ recurrence/cost/time metric یا null | گپ مقصد؛ بدون داده واقعی attribution null؛ قیاس آموزشی جدا |

## C. قرارداد API هدف (نسخه فعلی را نشکنید)
مسیرهای حاضر در http.mjs و طراحی تکمیلی. برای تغییر schema نسخه API صریح یا سازگاری backward؛ GET read-only. همه درخواست‌ها به جز health/session با Bearer؛ actor فقط از سرور. 401 بدون session، 404 یکسان برای inaccessible/missing، 403 مجوز عمل، 409 conflict/stale revision، 422 violation داده. body محدود؛ شناسه و enum کنترل. قبل از mutation revision و authorization دوباره با snapshot جاری محاسبه شود. شناسه idempotency برای retry؛ conflicting payload → 409.
| API | ورودی و خروجی مقصد | قید پذیرش |
|---|---|---|
| GET /api/health ; POST /api/session | readiness/state class؛ demo persona | فقط demo؛ SSO خارج دامنه |
| GET /api/workspace ; /snapshot | actor/scope/revision, projected data | هیچ جزئیات پرونده و پروژه پنهان |
| GET /api/graph ; /alerts ; /performance [/:id] | asOf، baseline/current forecast، unknown/quality tags | snapshot هم‌نسخه، کل سبد محاسبه سپس projection |
| GET /api/trace/:id ; /trace-by/issue/:id ; /trace-by/commitment/:id | case identity و links، scope | چند پرونده مرتبط → فهرست نه arbitrary pick |
| POST /api/topdown/open ; /confirm | commitmentId، expectedRevision، reason؛ confirm evidence/operation/resource/delay/revision | idempotent، خطر واقعی مدل و علت ناشناخته، منبع معتبر |
| GET /api/options/:id | cost/time/receipt impact, blockers، version | رتبه فقط feasible؛ donor harm، no-action، unknown |
| POST /api/command | caseId/action/revision/expectedRevision + payload اختصاصی | state-machine و scope، approver/verifier مستقل، audit append-only |
| GET /api/forecast/:projectId | تاریخچه original/reconstructed، revision/model | محدود به پروژه؛ جزئیات nested پنهان نیز projection؛ داده immutable |
| GET /api/knowledge ; /knowledge/case/:id ; POST /knowledge/review | سرچ موضوعی یا ID، relevance، review lesson/option/reason/applicationPlan | lesson تاریخی فقط topical؛ review قبل approve و freeze |
| POST /api/portfolio/optimize | caseIds<=8، budget، simulationDay و maxCombinations | Executive only، bound و deterministic، no-action محفوظ؛ read-only |
| POST /api/reset | confirm/revision | Executive، آرشیو immutable، فقط DB آموزشی؛ بدون reset خودکار |
| پیشنهاد GET /api/v3/learning-impact | review/decision/outcome، matched comparator، evidence، attributableBenefit nullable | بازگشت دانش قابل حسابرسی؛ اگر شاهد نیست null |
| پیشنهاد GET /api/v3/health/acceptance | build/revision، داده و gates، نتیجه مرورگر | D4 HOLD تا شاهد واقعی، نه نمایش سبز آماری |

## D. ماتریس UI هدف
هیچ تغییری در Main تاریخی، shared asset، scenario bank. فقط demo/uvm-v3 مستقل در localhost؛ UI bilingual RTL/LTR، light/dark، responsive، keyboard focus، status aria-live. تمام داده‌ها API-derived؛ هیچ KPI ثابت. وضعیت hidden/disabled نباید substitute امنیت backend.
| صفحه | کنترل/خروجی | تست پذیرش |
|---|---|---|
| overview | سه چرخه، KPI/alerts، تعداد درس و review، link به پرونده/دانش، provenance | نقش‌ها، drilldown، empty/unknown، تغییر پیش‌بینی پس از تایید |
| portfolio | پروژه سالم و پرریسک، WBS/order/posting، value/commitment، history original/reconstructed، optimizer | حدود تخصیص، ناممکن/unknown/no-action، اعداد پیش‌بینی نه تحقق |
| workspace | کارتابل عملیات/مدیران/ارشد، filters، pending assignment، register issue | persona switch، route scoped، stale revision، expired assignment |
| case | entry issue/commitment، opening unconfirmed، confirm، options، action/trace، lesson reuse قبل مصوبه | همه انتقال‌ها، دسترسی، دلیل رد، no-action، بدیل، rescope، independent verification |
| knowledge | topic و ID search، live/legacy/reset archive، conditions، evidence، review relevance، lesson-use outcome | restart/reset حفظ داده، عدم ادغام FK، search فارسی/انگلیسی، ناشناخته بودن causal benefit |
| گپ UI | صفحه تاریخچه تصمیم و پیش‌بینی به table/chart قابل خواندن؛ فیلتر trace و نمایش دلایل hard gate؛ عدم افشای hidden nested records | تست 320px تا desktop، screenshots، browser interactions تمام کنترل‌ها |

## E. شکاف‌ها و تصمیم طراحی (نه پیاده‌سازی)
1. D4: 14 سناریو پیشین launch نشده‌اند چون Chromium executable موجود نبود. تست HTTP جایگزین مرورگر نیست؛ نصب مجاز یا اجرای CI مجاز و artifact hash/commit؛ اگر همان محدودیت باقی ماند HOLD.
2. مدل correlation: eventGroup فعلی overlap max در یک operation؛ برای cross-operation outage، OccurrenceCalendar(resourceId,start/end,calendar,tz,evidence) و propagation وابستگی به DAG، نه جمع کورکورانه. برای داده بدون grouping unknown؛ مدل و تست retention مشخص.
3. گردش کار outcome: وضعیت اجرای جزئی/لغو/جایگزینی جدا؛ release reservation مرتبط، حفظ approval/observation/forecast تاریخی؛ خروجی verification به KPI و درس. scope/review پس از تغییر گزینه/شاهد invalidate شود.
4. Learning attribution: reuse ثبت شده ولی اثبات کاهش تکرار نیست؛ cohort/blind comparison با baseline windows و evidence; حداقل 2 precedent/independent comparator در fixture آموزشی و sampled unknown. برنامه کاربرد درس شامل owner/due/indicator/verification؛ KPI کاربرد واقعی بر مبنای verified review نه count خام.
5. Governance timeout: فعلی manager command؛ طراحی scheduler idempotent با clock injection، lock، key assignment+deadline؛ صرفا alert/escalation/assignment طبق سیاست، هرگز approve/execute خودکار.
6. Portfolio: فعلی جستجوی محدود <=8 و شرط ETC استقلال. مقصد هر run نشان دهد exhaustive/truncated، تعداد evaluated، cutoff، budget scope و blocker explanation؛ هدف maximize expected net value تحت قیود سخت، بدون موفقیت صنعتی ادعایی. تعارض های چند receipt و correlation ابتدا evidence.
7. مهاجرت DB: fixture آموزشی جدید فقط fresh/reset؛ طراحی additive migration opt-in/snapshot backup، جلوگیری از بازنویسی user dataset. اجرای Reset صرفا با تایید کاربر مجاز.
8. کنترل امنیت: demo personas آزاد، مناسب محیط محلی؛ منع عرضه تولیدی. projection nested forecast/knowledge and error masking بررسی؛ pagination و session TTL هدف پایلوت، SSO/real actor mapping UVM16.
9. سازگاری مستندات: DATA.md هنوز سه پروژه و 10 تعهد قدیمی روایت می‌کند، RELEASE/seed فعلی 105 پروژه و 317 تعهد؛ به‌روزرسانی سند با seed inventory machine-generated در فاز پیاده‌سازی (بدون دستکاری fixture مرجع).

## F. ترتیب اجرا بعد از تصویب طراحی
G0 freeze source hash، inventory requirements، data dictionary، شناخت نسخه مرجع و historical Main hash؛ G1 contracts/trace matrix و fixture oracle review؛ G2 schema migration روی DB clone و rollback test؛ G3 engine forecast/economics + pure tests؛ G4 lifecycle/governance + transaction/idempotency tests؛ G5 knowledge/audit و optimizer قیود با integration tests؛ G6 API and scoped UI مستقل؛ G7 regression 1510 baseline + تمام سناریوهای جدید + browser D4 + hash integrity؛ G8 demo release با manifest, SHA, ZIP و گزارش واقعی تصمیم Go/No-Go. هیچ گیت بدون evidence عبور نمی‌کند. اجرای production pilot و SAP بیرون دامنه release دمو.

---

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
