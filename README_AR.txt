المرجع الطبي الشامل — نسخة الويب v13.0.1 (المُدقّقة والمُصلحة)
==============================================================

هذه حزمة مشروع كاملة تعمل من مجلد www/ مباشرة، وليست حزمة ملفات مسترجعة جزئية.
الملف السابق كان يصف حالة استرجاع قديمة ولا ينطبق على هذه النسخة.

طريقة التشغيل
-------------
1) افتح مجلد www/ كمشروع في Acode.
2) شغّل خادماً محلياً (أو افتح index.html عبر WebView مع صلاحية الملفات).
   مثال سريع:  python3 -m http.server 8123   ثم  http://localhost:8123/index.html
3) لا بد من تشغيله عبر HTTP/HTTPS لأن Service Worker و fetch لا يعملان عبر file://
   في معظم إصدارات WebView.

البنية
------
www/index.html                     نقطة الدخول + ترتيب تحميل السكربتات (?v= للمتصفح)
www/sw.js                          Service Worker (CACHE_NAME = medical-app-v13.0.0)
www/css/style.css                  التنسيقات الأساسية
www/js/app/search.js               محرك البحث V5.0 (توكنات + إلغاء سباق النتائج)
www/js/app/home.js                 الصفحة الرئيسية وعدّادات الأقسام
www/js/app/calculators.js          الحاسبات السريرية التسع
www/js/app/package-loader.js       محمّل الحزم V2.2 (دمج التكرارات + تقرير تحميل)
www/packages/master-index.json     فهرس 273 ملف حزمة (272 حزمة)
www/packages/diseases-taxonomy.json تصنيف 2,263 مرضاً

ملاحظات مهمة
------------
1) ترتيب تحميل منظومة Store في index.html هو:
   01-store-config.js
   02-store-data-taxonomies.js
   02b-store-data-classification-maps.js
   02c-store-classification-engine-fixed-1183.js
   03-store-data-drugs-v2.js
   04-store-data-links.js
   05-compat-StoreTaxonomies.js
   05b-medical-classifiers-bridge.js
   06-store-renderer-core.js
   07-store-detail-enhancer.js
2) ملف test-package.json موجود على القرص لكنه مستبعد من master-index.json
   ويُفلتر أيضاً داخل package-loader.js، فلا يظهر في الإنتاج.
3) عند تعديل أي ملف JS أو CSS يجب رفع رقم ?v= في index.html ورفع CACHE_NAME
   في sw.js، وإلا بقي WebView على النسخة القديمة من الكاش.
4) الحزم تُقرأ من packages/ عند الإقلاع، وIndexedDB طبقة تخزين مساندة وليست
   المصدر الوحيد؛ لهذا لا تعتمد على عدّادات IndexedDB وحدها.
5) العمل دون اتصال (offline cold start) غير مضمون: ملفات JSON مستبعدة من الكاش
   عن قصد (cache: 'no-store') لتفادي تقديم بيانات قديمة. يلزم اتصال عند أول تشغيل.
6) احتفظ بنسخة احتياطية من مشروعك قبل الاستبدال.

الإصدار
-------
v13.0.1 — راجع الملف TAQRIR_MURAJAA_V13_AR.md في جذر المشروع للتفاصيل الكاملة.
