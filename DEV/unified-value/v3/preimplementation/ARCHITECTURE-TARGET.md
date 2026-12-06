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
