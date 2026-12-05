# اجرای دموی مستقل PVPT V3 — تکمیل سبد و کارتابل‌ها
Node.js 22.13+؛ بدون نصب dependency اضافی برای خود V3:
```sh
npm run demo:v3
```
http://127.0.0.1:4398/ — DB مستقل .pvpt/uvm-v3.sqlite. متغیر PORT و PVPT_UVM_V3_DB مجاز؛ بانک قدیمی پذیرفته نمی‌شود. DB seed-1 شناخته‌شده به صورت افزایشی و تراکنشی به seed-2 ارتقا می‌یابد؛ رویدادهای کاربر و شناسه‌ها محفوظ. بازنشانی صرفاً با نقش Executive و confirm:true و revision جاری از API؛ داده آموزشی.

## مسیر استفاده
- نمای اقتصادی: وضعیت سبد، هشدارها، مقایسه PP/EV/CPI/EAC با یک خط مبنا.
- سبد پروژه و تعهدات: عملیات، WBS، اردر، سند هزینه، منابع، تعهد و ردیابی.
- کارتابل نقش فعال: چهار فضای کاری در سه سطح؛ Expert، Owner، Assessor، Executive. Finance و Committee شخصیت‌های آموزشی فرعی‌اند.
- پرونده مشترک: دو ورودی از چالش و تعهد، گزینه‌ها، ارزیابی، تأیید، رزرو، اجرا، مشاهده، تأیید مستقل، درس.
- دانش و شواهد: جست‌وجو و سابقه. فارسی/انگلیسی، تم روشن/تاریک و چیدمان واکنش‌گرا.

API: /api/session، /api/workspace، /api/snapshot، /api/graph، /api/alerts، /api/performance (bulk) و /api/performance/:id، /api/options/:id، /api/trace/:id، /api/trace-by/:kind/:id، /api/command. HTTP loopback-only؛ نشست و اختیار آموزشی نه هویت تولیدی.

## تست
```sh
npm run test:v3
node --test unit/*.test.mjs
npm install
npx playwright install chromium
node scripts/uvm-v3-d4-integrity.mjs
node scripts/uvm-v3-browser-d4.mjs
```
برای نصب مرورگر به شبکه مجاز نیاز است. گزارش‌ها: [تکمیل](finalization/RELEASE-STATUS.md)، [پوشش داده](PORTFOLIO.md)، [اختیار](ROLE-ACCESS.md)، [D4](d4/D4-RELEASE-REPORT.md). UI مستقل است؛ Main قدیمی تغییر نکرده و به معنای اتصال به هسته جدید نیست. D4 تا اجرای واقعی و رفع شکاف‌ها HOLD است.
