# اجرای مستقل هسته PVPT V3
Node.js 22.13+؛ بدون نصب dependency اضافی:
```
node server/uvm-v3/http.mjs
```
http://127.0.0.1:4398/ — DB مستقل .pvpt/uvm-v3.sqlite. متغیر PORT و PVPT_UVM_V3_DB مجاز؛ بانک قدیمی پذیرفته نمی‌شود. برای reset فقط از API نقش Executive و confirm:true همراه revision استفاده کنید؛ داده آموزشی.
تست:
```
node --test unit/*v3*.test.mjs
```
مسیر UI: انتخاب پروژه، مشاهده PP/EV/CPI/EAC، منابع و تعهد، ورود از Issue یا Commitment به C-FAT-01، تغییر نقش و ثبت اقدام. فرم داده تکمیلی برای حالت‌های تخصصی. API /api/session با persona آموزشی؛ /api/snapshot، /api/graph، /api/alerts، /api/performance/:id، /api/options/:id، /api/trace/:id، /api/trace-by/:kind/:id، /api/command. HTTP loopback-only. قابلیت موجود این increment به معنی قبولی کامل D4 نیست؛ UI browser هنوز آزموده نشده، RBAC read در سطح تمام داده آموزشی است، ریز scope و UX دو زبانه و اتصال Main در backlog.
