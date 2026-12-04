# Feasibility Contract

> **مرجع جاری طراحی هدف PVPT (۴ دسامبر ۲۰۲۶):** مأموریت، مدیریت عملکرد اقتصادی تمام پروژه‌ها و تعهدات، حتی بدون چالش است؛ Issue/Solution/Knowledge سازوکار مداخله‌اند. [نقشه راه و قراردادهای هسته واحد](../../../../DEV/unified-value/README.md) و [سه سطح، سه کارتابل و چهار فضای کار](../../../../DEV/unified-value/GOVERNANCE-AND-CARTABLES.md) در تعارض مفهومی بر طرح قدیمی مقدم‌اند؛ این سند همچنان مرجع رفتار نسخه پیشین/جزئیات سازگار است. هیچ قابلیت طراحی هدف به‌عنوان پیاده‌شده تلقی نشود. Main و داده تاریخی محفوظ؛ اجرای کار فقط با allowlist همان مرحله.


A result should include:
- result ID, case/scenario/option ID;
- baseline snapshot ID, engine version, policy version, run time and seed;
- status: FEASIBLE, NOT_FEASIBLE, INSUFFICIENT_EVIDENCE, or NO_FEASIBLE_OPTION at case level;
- gate-by-gate status and blocker code;
- affected resource, unit, quantity and time bucket;
- source evidence and confidence/quality;
- displaced feasible commitments/opportunity cost when calculable;
- explanation and next constraint-change/escalation;
- immutable reference to the exact input snapshot.

Do not collapse NOT_FEASIBLE and INSUFFICIENT_EVIDENCE. Unknown capacity cannot prove either feasibility or physical infeasibility; mark evidence insufficient and prevent selection until resolved.
