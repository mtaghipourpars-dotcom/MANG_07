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
