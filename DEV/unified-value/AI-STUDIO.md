# فرمان ماشین — PVPT Full-featured Demo v3

ابتدا [منشور](rescope/DEMO-CHARTER.md)، [تصمیم دامنه](rescope/SCOPE-DECISIONS.md)، [قرارداد فنی](TECHNICAL-CONTRACT.md)، [حاکمیت](GOVERNANCE-AND-CARTABLES.md)، [Task Board v3](task-board.json) و [QA مستقل](rescope/qa-scope.md) را بخوان. هر تعارض دامنه با منشور v3 حل می‌شود؛ داده آموزشی منسجم و برچسب‌خورده مجاز، جعل واقعیت ممنوع؛ دمو نیاز به SAP/SSO/PKI واقعی ندارد. UVM-16 DEFERRED و شرط D4 نیست. ۱۹ کار دمو بر اساس DAG؛ از UVM-01 و قرارداد file-level آغاز کن؛ Gateهای D0–D4 در QA. اصل Main محفوظ؛ هیچ کد خارج allowlist.

## سابقه دستور V2 (فقط جزئیات سازگار)
# فرمان ماشین — PVPT Unified Value v2
ابتدا START-HERE-MANG-07.md و DEV/unified-value/README.md، TECHNICAL-CONTRACT.md، GOVERNANCE-AND-CARTABLES.md، task-board.json و DOCUMENT-REGISTER.md را بخوان. این مسیر جایگزین اجرای بی‌قید promptهای قدیمی نیست؛ اسناد تاریخی برای شاهد باقی می‌مانند.
۱. UVM-01 ابتدا review؛ traceability الزام → قرارداد → فایل و تست مورد انتظار. از task-board اولین کار مجاز با تمام dependencies PASS را پیدا کن؛ برای آن file-level allowlist دقیق و plan ثبت کن. بدون اجازه scope هیچ فایل دیگری را تغییر نده.
۲. هسته واحد Node/Express + SQLite مستقل، بدون rewrite سه برنامه و بدون تغییر Main. موجودیت‌ها و موتورهای مستقل با نسخه و داده traceable؛ نمونه‌های قبلی read-only؛ بدون تولید داده واقعی/حدس.
۳. آزمون تعریف‌شده همان task و regression وابسته را اجرا کن. اگر ابزار/داده نیست BLOCKED؛ برنامه تست را به‌عنوان اجرا گزارش نکن. ثبت command, sha, input, expected, actual, outcome, elapsed, evidence.
۴. داده واقعی SAP/SSO/PKI و پذیرش انسانی Gate مستقل F5 است؛ دمو به نام تولید عرضه نشود. تصمیم‌ها با انسان؛ actual فقط شاهد تأییدشده. هیچ posting ERP.
۵. در صورت رفع نقص، بازآزمون تا PASS؛ ثبت handoff و ledger. بعد از Gate F4 ممیزی با rubric ثابت و report؛ هر gap باز صریح. نسخه موجود و تصاویر/مدارک تاریخی حفظ شوند.
