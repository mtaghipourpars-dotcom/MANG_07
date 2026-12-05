# گزارش مستقل پذیرش D4 — PVPT Demo v3
تاریخ: ۵ دسامبر ۲۰۲۶ | محیط آموزشی و داده‌گذاری ساختگی برچسب‌دار، نه پایلوت عملیاتی.

## مأموریت، تحویل‌ها و حکم
- نقش QA: ثبت شواهد مستقل، پذیرش یا رد نسخه؛ بدون تغییر سورس برنامه و داده تاریخی.
- تحویل قابل اجرا: `scripts/uvm-v3-browser-d4.mjs` (هشت جریان مرورگر با Chromium واقعی، DB موقت مستقل برای هر سناریو، assert و screenshot/trace در اجرای موفق یا ناموفق)، `scripts/uvm-v3-d4-integrity.mjs` (hash مستقل تمام ۴۸ پرونده قدیمی)، این گزارش و JSONهای runtime.
- **HOLD / NO-GO برای Gate D4.** اجرای واقعی Playwright در این محیط تا مرحله launch پیش رفت، اما executable موردنیاز وجود ندارد. ۰ PASS / ۰ FAIL / ۸ BLOCKED؛ هیچ‌یک از آزمون‌های مرورگر اجرا نشده و هیچ screenshot تازه‌ای تولید نشده است. این نتیجه خطای رفتار UI را اثبات یا رد نمی‌کند.
- راه مستقل دیگر: wrapper `/usr/bin/chromium --version` با `exec: /usr/lib/chromium/chromium: not found` مواجه شد. Browser مستقلی که باز شد نتوانست به `http://127.0.0.1:4399` وصل شود (net::ERR_CONNECTION_REFUSED)؛ مشاهده tab نیز به دلیل URL policy رد شد. محدودیت رعایت و مسیر غیرمجاز دنبال نشد.
- فایل `runtime/legacy-integrity.json` اثبات byte-identical برای ۴۸/۴۸ asset تاریخی، نه تطابق تصویری یا تست عملکرد UI تاریخی، است. پایه: `fde20286f0bd1e26eaed6ad2e49b3323659a465f`.
- شواهد بازاجرای بانک تاریخی `../finalization/historical-bank-rebuild.json`: ۴۳٬۲۰۰ سناریو (۷۵ anchor، ۳۸۸٬۸۰۰ effects، ۲۰۸٬۸۰۰ events). `../finalization/historical-unittest.txt`: پنج تست با OK. بانک تاریخی با هسته جدید یکی نیست و این شمارش به معنی ۴۳٬۲۰۰ آزمون مرورگر یا پوشش کامل V3 نیست.

## ماتریس D4 — سطح شواهد و وضعیت کل بسته
PASS هر اجرای جزئی به معنی تأیید کل بسته نیست. مشخصات نهایی تست‌ها دقیقاً در فایل مربوط هستند. شاهد اجرای تازه همه unit/integration: `../finalization/unit-regression.txt` (1480/1480 PASS؛ 0 FAIL). این جدول معیار و محدودیت را مستقل از تعداد تست ثبت می‌کند.

| بسته | آزمون منطقی/خدمتی و شاهد | آزمون مرورگر (همه BLOCKED) | وضعیت باقی‌مانده |
|---|---|---|---|
| UVM-01 | ARCHITECTURE.md، DATA.md، WORKFLOW.md؛ baseline hash | B01,B02 | traceability کل نسخه و visual NOT_RUN |
| UVM-02 | V3-I06 در unit/uvm-v3-integration.test.mjs؛ seed-upgrade | B06 | reset/restart مشاهده‌شده در مرورگر BLOCKED |
| UVM-03 | unit/economics-v3.test.mjs و V3-I01/I02 | B01 | نمایش/قابلیت drill-down BLOCKED |
| UVM-04 | economics tests ledger/reversal/as-of/currency | B01,B03 | کنترل واقعی UI مستقل از forecast BLOCKED |
| UVM-05 | golden EVM, CPI/EAC/unknown unit و V3-I01 | B01 | هر دو view UI همان پروژه BLOCKED |
| UVM-06 | portfolio + seed-upgrade + runtime/legacy-integrity.json | B06 | integrity 48/48 PASS؛ اجرای UI سبد BLOCKED |
| UVM-07 | service alerts/graph, HTTP regression؛ ثبت issue دستی | B08 | auto issue از trigger باید با شاهد مجزا اثبات شود؛ صرف هشدار کافی نیست |
| UVM-08 | V3-I04/I06، lifecycle state/negative | B02,B03,B06,B08 | هر دو مسیر روی UI، lifecycle کامل BLOCKED |
| UVM-09 | lifecycle approved/actual separation and verification | B03 | نتیجه/نمایش browser BLOCKED |
| UVM-10 | V3-I03؛ unit/uvm-v3-resource-store.test.mjs؛ grid | B02,B08 | اثر شبکه در UI BLOCKED |
| UVM-11 | lifecycle independent review + trace by both paths | B02,B03 | جستجوی knowledge و drilldown browser BLOCKED |
| UVM-12 | unit/uvm-v3-access.test.mjs؛ HTTP session authorization | B03,B06,B07 | نقش/مجوز در رابط BLOCKED؛ SSO پایلوت خارج از دامنه |
| UVM-13 | grid، resource-store، shared interval/donor block | B03,B07 | اثبات همه حالات portfolio و گزینه در UI BLOCKED |
| UVM-14 | UI جدید باید با فهرست کنترل و دو نما بررسی شود | B01,B04,B05 | desktop/mobile/RTL/LTR/theme/loading/empty/error BLOCKED |
| UVM-15 | گزارش حاضر و خروجی‌های runtime؛ legacy bank 43200 rebuilt | B01..B08 | **HOLD** |
| UVM-16 | تصمیم منشور rescope | — | **DEFERRED PILOT** نه PASS |
| UVM-17 | lifecycle ISS unknown/authority و escalation | B03,B07 | نمایش امتیاز و ارجاع browser BLOCKED |
| UVM-18 | economics cost vs cash، option gates | B03,B07 | cascade/donor و مقایسه UI BLOCKED |
| UVM-19 | lifecycle L3 quorum و L2 review | B03,B07 | اختلاف رأی/جانشین/مهلت نیازمند شاهد مجزا؛ browser BLOCKED |
| UVM-20 | workspace policy access + UI inventory | B02,B03,B04,B05,B08 | ۴ فضای کاری/۳ کارتابل/UX واقعی BLOCKED |

## دستور بازاجرا در محیط مجهز (بدون داده واقعی)
پیش‌نیاز Node >=22.13 و وابستگی Playwright مطابق package.json. این اجرای harness به DB جدید در پوشه temp متصل است، گزینه‌های واقعی شرکت، SAP و بانک تاریخی را تغییر نمی‌دهد. هر failure مستقل ثبت می‌شود؛ exit code 1 یعنی gate مرورگر رد/مسدود شده است.

```powershell
npm install
npx playwright install chromium
node scripts/uvm-v3-d4-integrity.mjs
node scripts/uvm-v3-browser-d4.mjs
```

در Linux با Chromium ازپیش نصب شده، `PVPT_CHROMIUM` را به مسیر executable معتبر تنظیم کنید. `PVPT_D4_EVIDENCE` برای پوشه خروجی اختیاری؛ runtime نتیجه ماشین، timestamp، source SHA-256، status آزمون‌ها، trace و screenshot را می‌سازد. برای محیط تولیدی اجرا نشود؛ این script فایل DB موقت خودش را بعد از پایان هر تست حذف می‌کند. اگر نسخه Playwright از قبل در مسیر دیگری موجود است، `PVPT_PLAYWRIGHT_MODULE` مسیر فایل index.mjs آن است. نصب مرورگر با شبکه مجاز روی ماشین آزمون انجام شود.

**شرط خروج از HOLD:** اجرای واقعی browser روی نسخه مورد تحویل، رفع fail (در صورت وجود)، اجرای مجدد regression همه، صحت مشترک هر دو مسیر و هر چهار workspace، اثبات نقش‌های تصمیم/امضاهای آموزشی و guardها؛ موارد مستقل باقی‌مانده هر بسته فوق نیز باید شاهد fresh داشته باشند. ۱۰۰ درصد یا آمادگی دمو به عنوان ادعای قطعی گزارش نشده است.
