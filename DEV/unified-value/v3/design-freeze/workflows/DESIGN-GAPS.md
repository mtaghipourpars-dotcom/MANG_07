# A4 — تصمیم‌های تکمیلی، شواهد و موارد باز
مبنا cdd0108؛ تغییرات صرفاً طراحی. هیچ ادعای رفع کد یا آزمون اجراشده ندارد.

| ID / requirement | شاهد مبنا | قرارداد هدف و اوراکل |
|---|---|---|
| WF-G01 / 08.03 | workflow.mjs REGISTER_ISSUE فقط وجود شناسه‌ها؛ service.mjs command پیوند downstream را مشتق می‌کند؛ store.mjs validateSnapshot تطابق project/resource را کنترل می‌کند و خطا rollback می‌شود | کنترل موجود در storage را حفظ؛ preflight در API برای پیام روشن؛ ناسازگار 422 و تراکنش بدون تغییر |
| WF-G02 / 09.03 | workflow.mjs EXECUTE/OBSERVE/VERIFY و REOPEN؛ فاقد انتقال صریح لغو مصوبه/اجرای ناقص/جایگزینی و ارسال مجدد مشاهده رد شده | ADR-WF-01: substate اجرای پایان‌یافته COMPLETED/PARTIAL/FAILED فقط در مشاهده؛ لغو قبل اجرا؛ supersede بعد مشاهده تأییدشده؛ resubmit پس از رد؛ همه revision و actual قبلی حفظ؛ رجوع به transition-contracts.json |
| WF-G03 / 08.05 | service.mjs reservationRequired از resourceId و hasReservation از وجود یک رزرو؛ workflow.mjs EXECUTE fallback یک رزرو | تمام تقاضاهای resource/material/funding که طبق قرارداد به رزرو نیاز دارند کنترل شوند؛ execution فقط با رزرو معتبر همان option/revision و demand؛ رزرو منقضی یا جزئی کافی نیست |
| WF-G04 / 09.02 | service.mjs VERIFY actual می‌نویسد، OBSERVE فقط ثبت payload؛ rejection مانع actual ولی مسیر اصلاح مشاهده ندارد | resubmit جدید، append history؛ VERIFY با witness مستقل، period/links/currency و یکتایی سند؛ رد/تکرار داده نه تغییر AC/EV |
| WF-G05 / 12.03 | service.mjs expectedRevision fallback به snapshot جاری؛ access.mjs فقط اعتبار نوع در صورت وجود | target write نیازمند expectedRevision صریح؛ پشتیبانی UI قرارداد؛ reopen/cancel/supersede preserve immutable episode |
| WF-G06 / 11.01 | workflow.mjs LEARN applicability اختیاری و REVIEW_LESSON تغییر status مستقیم | require applicability/condition؛ review rationale/evidence append؛ یک status VERIFIED immutable مگر revision جدید، نه overwrite |
| WF-G07 / 11.06 | knowledge.mjs review و workflow.mjs APPROVE freeze وجود دارد؛ OBSERVE witness applicationPlan ساختاریافته ندارد | رکورد evidence اختیاری با reviewId مصوب، action, witness؛ accepted/rejected/unknown در تأیید مستقل؛ هیچ انتساب مالی خودکار |
| WF-G08 / 17.02,19.01 | classifyLevel hardL3/outsideUnitAuthority می‌پذیرد ولی governance.mjs deriveGovernanceContext فقط units | ADR-WF-02: حفظ L2 بر اساس scope و L3 explicit escalation؛ سیاست آموزشی hardL3 نیازمند fixture مستدل؛ حدود واقعی اختیار پایلوت |
| WF-G09 / 19.04 | governance.mjs و workflow.mjs timeout با فرمان انسانی | manual به‌عنوان دمو؛ scheduler استقرار deferred، idempotent target؛ عدم auto approval |
| WF-G10 / 12.01 | access.mjs safeCase/evaluation scoped projection دارد؛ forecast-version.mjs projectForecastVersion فقط projectId خواسته‌شده؛ nested و historical output نیاز به آزمون مستقل دارند | هر nested trace/forecast/lesson/optimizer field به scope؛ blocked/unknown بدون افشای شناسه پنهان؛ independent negative test و HOLD تا قرارداد پروژه تأیید |
| WF-G11 / 19.03 | workflow.mjs ADDITIONAL_INFO unit actor را ذخیره می‌کند، APPROVE latest per unit | review واحد فقط با actor واقعی همان required unit/assignment؛ رأی L3 مستقل و reason؛ منع تغییر assessment بدون رأی دوباره |
| WF-G12 / 12.03 | service.mjs reserve event شکل متفاوت (actor/no at)، workflow.mjs LEARN createdAt از clock واقعی | schema audit مشترک با actorId/actorRole/at UTC/version/prev/new/reason؛ read history immutable؛ همه timestamps از یک clock سرور در transaction |

### ADR-WF-01 (پیشنهاد طراحی)
حالت case موجود ثابت بماند؛ وضعیت نتیجه و تصویب مستقل باشند. Reopen فقط CLOSED؛ REQUEST_REASSESSMENT از ASSESSED؛ CANCEL_APPROVAL فقط قبل اجرا؛ SUPERSEDE_DECISION فقط بعد مشاهده تأییدشده و با حفظ actual؛ RESUBMIT_OBSERVATION فقط پس از رد. هیچ تغییر تاریخچه/تکرار ledger. توقف یا لغو بعد شروع اجرا با مشاهده PARTIAL یا FAILED ثبت شود. DECLINE شاخه عدم اقدام است، نه outcome اجرا. گزینه عدم اقدام در مقایسه اقتصادی حتی اگر پرونده رد نشود محفوظ است. تغییر سیاست با تصمیم معماری کنترل شود.

### قرارداد مشترک API
POST /api/command برای فرمان‌های workflow، POST /api/topdown/open و /confirm برای مسیر بالا به پایین، POST /api/knowledge/review برای دانش؛ GET /api/trace/:id، /api/trace-by/issue/:id و /api/trace-by/commitment/:id. عملیات target-only پیشنهادی در endpoint موجود command پس از مجوز پیاده‌سازی و تثبیت allowlist. خطاهای 400/403/404/409/422 طبق قرارداد؛ baseline پیام/کد بعضی خطاها متفاوت است. تمام تست‌های اجرایی تازه NOT_RUN.
