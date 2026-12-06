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
