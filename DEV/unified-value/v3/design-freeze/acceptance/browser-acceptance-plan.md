# طرح پذیرش واقعی مرورگر D4 — نه اجرای آزمون
آخرین گزارش سه چرخه: `../three-cycles/RELEASE.md` 1510 unit پاس تاریخی و 14 مرورگر BLOCKED. منبع دقیق JSON: `DEV/unified-value/v3/cycles/qa/runtime/browser-results.json`. در این مرحله هیچ مرورگر، DB اجرایی یا harness اجرا نمی‌شود. D4 اجرایی HOLD می‌ماند؛ طراحی پیش‌نیاز آن با اجرای آن یکی نیست.

## محیط و فرمان‌ها برای مرحله آتی مجاز
- نسخه واحد SHA و Hash تمام سورس و Fixtureها. Node >=22.13 مطابق package.json، Playwright مطابق lockfile و Chromium executable معتبر. `PVPT_CHROMIUM` فقط اگر executable موجود و مجاز است.
- در worktree آزمون، نصب وابستگی و Chromium با محیط مجاز؛ سپس `node --test unit/*.test.mjs` و `node scripts/uvm-v3-d4-integrity.mjs` و `node scripts/uvm-v3-browser-d4.mjs`.
- هر آزمون داده آموزشی جدا در temp DB؛ ذخیره screenshot/trace/console/network/DB digest در پوشه evidence مشخص. اجرای واقعی جدید با commit واحد کافی است، گزارش قدیمی مجاز نیست.
- بسته تاریخی 43200 سناریو مستقل است؛ نتیجه آن جایگزین آزمون V3 نیست.
- در صورت launch failure، BLOCKED و exit code ثبت شود؛ fallback DOM/static یا HTTP را PASS بصری ننامید.

## گسترش طراحی آزمون پذیرش
| ID | آزمون | معیار |
|---|---|---|
| D4-01 | مسیر B01..B08 و C01..C06 موجود | همه PASS تازه با مرورگر واقعی؛ فایل browser-baseline.json شناسه کامل دارد |
| D4-02 | هر route × role × viewport × locale × theme | exhaustive حاصل ضرب برای shell و state، مسیرهای E2E متناسب با اختیارات؛ 320/768/1440px، fa/en، light/dark. ثبت تعداد نهایی از inventory عامل UI پیش از اجرا |
| D4-03 | cross-role data read و action | دسترسی unauthorized از API و UI رد؛ pending invitation فقط metadata؛ refresh و revocation بدون نشت |
| D4-04 | partial/failed/cancel/supersede | state مشاهده شده و history، reservation released/expired طبق قرارداد، نه actual جعلی |
| D4-05 | learning reuse | knowledge candidate با provenance، rationale و plan، selected-option freeze؛ reopen/reset/restart حفظ دانش؛ عدم انتساب خودکار منفعت |
| D4-06 | Main قدیمی | 48 hash برابر + visual و تعامل واقعی نسبت به baseline. اثر غیرمستقیم کد مشترک نیز بررسی شود. اختلاف غیرمجاز fail |
| D4-07 | input validation | loading، unknown جدا از صفر، خطاهای 401/403/404/409، retry بدون duplicate، screen reader semantics، focus، keyboard، هیچ overflow افقی |
| D4-08 | شبکه وابستگی و منشأ شاخص | هر پروژه/دوره/asOf مشترک بین دو نما؛ drilldown سند، confirmation، WBS، baseline و snapshot؛ evidence کامل |
| D4-09 | localhost package | startup تازه و upgrade DB کپی، توقف/راه‌اندازی مجدد، fresh session، حفظ history، README و checksums؛ Python UTF8 در Windows در صورت استفاده بسته تاریخی |

## گیت
هر اجرای D4 باید شامل oracle قبل از اجرا، expected/observed، test ID، source SHA، fixture hash، revision، timestamp، command، exit code و evidence path/hash باشد. هر FAIL/BLOCKED/NOT_RUN حیاتی → HOLD. معیارهای طراحی جدید هنوز NOT_RUN.
