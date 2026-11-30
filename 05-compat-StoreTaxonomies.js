/* =========================================================
   05-compat-StoreTaxonomies.js — V17.7.3
   جسر توافق: أي كود قديم يقرأ G.StoreTaxonomies يبقى شغال
   مع ملفات التقسيم الجديدة (01-04) اللي تصدّر لـ G.App.StoreData
   يُحمّل بعد 01-04 وقبل 06
   لا يحتوي بيانات، فقط يعيد تصدير نفس الكائنات
   ========================================================= */
(function () {
  "use strict";
  const G = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  G.App = G.App || {};
  G.App.StoreData = G.App.StoreData || {};
  G.App.StoreConfig = G.App.StoreConfig || {};
  const D = G.App.StoreData;
  const C = G.App.StoreConfig;
  const M = D.ClassificationMaps || {};
  // نفس الكائنات بالضبط، بدون نسخ، عشان أي تعديل ينعكس في الجهتين
  G.StoreTaxonomies = {
    STORES: C.STORES || D.STORES,
    GENERIC_TAXONOMIES: D.GENERIC_TAXONOMIES,
    GENERIC_FALLBACK: D.GENERIC_FALLBACK,
    TESTS_ENGLISH_MAP: D.TESTS_ENGLISH_MAP,
    TESTS_PACKAGE_MAP: D.TESTS_PACKAGE_MAP,
    TESTS_ARABIC_MERGE: D.TESTS_ARABIC_MERGE,
    ORGAN_ENGLISH_MAP: D.ORGAN_ENGLISH_MAP,
    ARABIC_MERGE_ALL: D.ARABIC_MERGE_ALL,
    DRUG_SYSTEM_NORMALIZE: D.DRUG_SYSTEM_NORMALIZE,
    DRUGS_KEYWORDS: D.DRUGS_KEYWORDS,
    DRUGS_V2_ORGAN_MAP: D.DRUGS_V2_ORGAN_MAP,
    DRUGS_V2_DETAIL: D.DRUGS_V2_DETAIL,
    SYSTEM_NORMALIZE: D.SYSTEM_NORMALIZE || M.SYSTEM_NORMALIZE,
    DISEASE_KEYWORDS: D.DISEASE_KEYWORDS || M.DISEASE_KEYWORDS,
    DISEASE_DRUG_LINKS: D.DISEASE_DRUG_LINKS,
    SYMPTOM_HYBRID_LINKS: D.SYMPTOM_HYBRID_LINKS
  };
})();
