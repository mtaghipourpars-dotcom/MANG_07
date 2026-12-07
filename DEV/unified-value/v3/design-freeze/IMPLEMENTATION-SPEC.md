# قرارداد اجرای آتی (غیرفعال؛ نیازمند فرمان صریح مالک)
مبنا cdd010889caa075d3d673146241de6b9c20b4824. این سند برنامه کار است، نه مجوز تغییر. از stack موجود Node >=22.13 / SQLite / ESM / HTML-CSS-JS و Playwright استفاده شود؛ انتقال PostgreSQL یا SAP واقعی در پایلوت. ابتدا manifest و design-signoff و open-items را بخوان؛ اگر NOT READY است هیچ مرحله اجرایی آغاز نشود. مسیرهای زیر نامزد allowlist هستند؛ قبل از اجرای هر مرحله A0 باید مسیر و تابع و رفتار دقیق هر diff را از قرارداد نهایی استخراج و در ledger تصویب کند. سایر فایل‌ها ممنوع، بخصوص 48 فایل protected. هر گام روی DB موقت مستقل، حفظ بانک کاربر و آرشیو. هیچ تغییر خودکار Main.
|Step|WP / requirement package|مالک|ورودی|عمل و محدوده نامزد|پذیرش / شاهد|وابسته|
|---|---|---|---|---|---|---|
|S00|all|A0/A6|manifest, signoff, protected hash|بررسی SHA/قفل stack، ثبت baseline و allowlist|artifact hash و gate؛ عدم تغییر کد|design approval|
|S01|WP02 UVM02,06|A2|data contracts, fixtures|server/uvm-v3/seed.mjs و store.mjs فقط migration افزایشی، در صورت نیاز|FK/unique و fresh/upgrade/reset/restart؛ DB موقت؛ حفظ archive؛ unit resource-store/seed-upgrade|S00|
|S02|WP04 UVM03–05,09,10,18|A3|engine contracts/oracles|economics.mjs forecast.mjs forecast-version.mjs resources.mjs؛ فقط رفتار تاییدشده|GS03/04/05/09، oracle عددی، unit economics/forecast|S01|
|S03|WP01 UVM07–10|A4|state/route contracts|topdown.mjs workflow.mjs service.mjs؛ پرونده مشترک و transition|GS01/02/07، API و تاریخچه، عدم duplicate و rollback|S02|
|S04|WP03 UVM11|A4|knowledge contract|knowledge.mjs و service.mjs/store.mjs در محدوده archive و review|GS06/10؛ lesson origin، accept/reject، decision snapshot؛ unit knowledge-loop|S03|
|S05|WP05 UVM12,17,19|A4|authority/access contract|access.mjs governance.mjs service.mjs|negative actor/scope/timeout/quorum، عدم خودتصویب؛ unit governance/access|S03|
|S06|WP06 UVM13,18|A3|optimizer contract|portfolio.mjs portfolio-optimizer.mjs|GS08، hard gates، no-action، bounded search و no mutation|S02,S03,S05|
|S07|WP05 UVM14,20|A5|screen specifications|فقط demo/uvm-v3 و HTTP facade server/uvm-v3/http.mjs در حد قرارداد؛ Main ثابت|هر صفحه، action، scope، زبان، تم، 320/768/1440، screenshot|S04,S05,S06|
|S08|WP02 UVM15|A6|QA contracts|unit/*v3*.test.mjs و مسیر D4 موجود طبق allowlist؛ بدون حذف assertion|npm run test:v3، D4 مرورگر واقعی، همه GS، trace و گزارش PASS/FAIL/BLOCKED|S07|
|S09|all|A0/A6|evidence same SHA|راهنمای Windows/localhost و بسته checksum؛ scripts فقط اگر نقص مستند|npm run demo:v3 و npm run localhost طبق قرارداد؛ smoke، بسته قابل اجرا|S08|
UVM16 در پایلوت خارج از gate دمو. فایل‌های اجرای واقعی تست، کد و migration در طراحی حاضر تغییر نمی‌کنند. برای هر Step، ورودی دقیق قرارداد، فایل/تابع، expected/actual، command، exit code، SHA، artifact، RequirementID و scenarioID ثبت شود. شکست: توقف وابستگان، ticket، اصلاح محدود، بررسی دوباره؛ بازگشت با revert تغییر همان مرحله و بازگردانی DB موقت از snapshot؛ بانک و شاخه کاربر هرگز reset/force-push نشود. Gate اجرا تنها با تست واقعی، D4 بدون مرورگر HOLD.
